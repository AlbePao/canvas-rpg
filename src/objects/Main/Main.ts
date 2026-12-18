import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { userPressEscapeKey } from '../../lib/Input/input.utils';
import type { ProgressData } from '../../lib/Progress/progress.types';
import type { Battle } from '../Battle';
import { BATTLE_END, BATTLE_START } from '../Battle/battle.constants';
import { Camera } from '../Camera';
import type { Level } from '../Level';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelBuilder } from '../LevelBuilder';
import type { LevelBuilderConfig } from '../LevelBuilder/levelBuilder.types';
import type { MenuScreen } from '../MenuScreen';
import { MENU_SCREEN_CLOSE, MENU_SCREEN_OPEN } from '../MenuScreen/menuScreen.constants';
import { CUTSCENE_END, CUTSCENE_START } from '../MovableObject/movableObject.constants';
import type { PauseMenu } from '../PauseMenu';
import { PAUSE_OFF, PAUSE_ON } from '../PauseMenu/pauseMenu.constants';
import type { SelectionBox } from '../SelectionBox';
import { SELECTION_BOX_CLOSE, SELECTION_BOX_OPEN } from '../SelectionBox/selectionBox.constants';
import type { SelectionBoxCloseData } from '../SelectionBox/selectionBox.types';
import type { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import { TitleScreen } from '../TitleScreen';
import type { MainScreen } from './main.types';

export class Main extends GameObject {
  private _currentScreen: MainScreen = 'TITLE';
  readonly camera = new Camera();

  private readonly _textBoxes = new Set<TextBox>();
  private readonly _selectionBoxes = new Set<SelectionBox>();
  private _isCutscenePlaying = false;
  private _isPaused = false;

  private _activePauseMenu: PauseMenu | null = null;

  // Cached HUD/non-HUD split so drawObjects/drawForeground don't re-filter `children` every frame
  private _hudChildren: GameObject[] = [];
  private _nonHudChildren: GameObject[] = [];

  constructor() {
    super({
      id: 'main',
    });
  }

  override addChild(gameObject: GameObject): void {
    super.addChild(gameObject);
    if (gameObject.drawLayer === 'hud') {
      this._hudChildren.push(gameObject);
    } else {
      this._nonHudChildren.push(gameObject);
    }
  }

  protected override removeChild(gameObject: GameObject): void {
    super.removeChild(gameObject);
    this._hudChildren = this._hudChildren.filter((child) => child !== gameObject);
    this._nonHudChildren = this._nonHudChildren.filter((child) => child !== gameObject);
  }

  override ready(): void {
    this._handleLevelChange();
    this._handleTextBox();
    this._handleSelectionBox();
    this._handleBattle();
    this._handleCutscene();
    this._handlePause();
    this._handleMenuScreen();
  }

  private _handleLevelChange(): void {
    Events.on<Level>(CHANGE_LEVEL, this, (newLevelInstance) => {
      this._setLevel(newLevelInstance);
    });
  }

  private _handleTextBox(): void {
    // Launch text box handler
    Events.on<TextBox>(TEXT_BOX_OPEN, this, (textBox) => {
      this.addChild(textBox);
      this._textBoxes.add(textBox);

      // unsubscribe from this text box after it's destroyed
      Events.once<TextBox>(
        TEXT_BOX_CLOSE,
        this,
        (closed) => closed === textBox,
        () => {
          textBox.destroy();
          this._textBoxes.delete(textBox);
        },
      );
    });
  }

  private _handleSelectionBox(): void {
    Events.on<SelectionBox>(SELECTION_BOX_OPEN, this, (selectionBox) => {
      this.addChild(selectionBox);
      this._selectionBoxes.add(selectionBox);

      // unsubscribe from this selection box after it's destroyed
      Events.once<SelectionBoxCloseData>(
        SELECTION_BOX_CLOSE,
        this,
        ({ box }) => box === selectionBox,
        () => {
          selectionBox.destroy();
          this._selectionBoxes.delete(selectionBox);
        },
      );
    });
  }

  private _handleBattle(): void {
    Events.on<Battle>(BATTLE_START, this, (battle) => {
      const level = Game.level;
      if (!level?.hero) {
        throw new DOMException('No level is currently loaded when starting a battle', 'InvalidStateError');
      }

      const { id, hero } = level;
      // Save level id and hero position before battle starts so we can restore it after battle ends
      const levelConfig: LevelBuilderConfig = {
        id,
        heroStartPosition: hero.gridCoords,
        heroFacingDirection: hero.facingDirection,
      };

      // Destroy the current level instance to free up memory
      level.destroy();
      Game.setLevel(null);
      this._currentScreen = 'BATTLE';
      this.addChild(battle);

      // unsubscribe from this battle after its end
      const endingSub = Events.on(BATTLE_END, this, () => {
        // Restore level state after battle ending and destroy battle instance to free up memory
        this._setLevel(new LevelBuilder(levelConfig));
        battle.destroy();
        Events.off(endingSub);
      });
    });
  }

  private _handleCutscene(): void {
    Events.on(CUTSCENE_START, this, () => {
      this._isCutscenePlaying = true;

      const endingSub = Events.on(CUTSCENE_END, this, () => {
        this._isCutscenePlaying = false;
        Events.off(endingSub);
      });
    });
  }

  private _handlePause(): void {
    // Launch pause menu handler
    Events.on(PAUSE_ON, this, () => {
      this._isPaused = true;
      void this._loadPauseMenu();
    });
  }

  private async _loadPauseMenu(): Promise<void> {
    try {
      const { PauseMenu } = await import('../PauseMenu');

      const pauseMenu = new PauseMenu();
      this._activePauseMenu = pauseMenu;
      this.addChild(pauseMenu);

      // unsubscribe from this pause menu after it's destroyed
      const endingSub = Events.on(PAUSE_OFF, this, () => {
        pauseMenu.destroy();
        this._activePauseMenu = null;
        this._isPaused = false;
        Events.off(endingSub);
      });
    } catch (error) {
      console.error('Main: failed to load pause menu.', error);
      this._isPaused = false;
    }
  }

  private _handleMenuScreen(): void {
    // Launch menu screen handler. A menu screen can be opened from everywhere in the game (e.g., from title screen, pause menu, etc.) and it will be handled by Main class
    Events.on<MenuScreen>(MENU_SCREEN_OPEN, this, (menuScreen) => {
      const currentScreen = this._currentScreen;
      this._currentScreen = 'MENU_SCREEN';
      this.addChild(menuScreen);

      // unsubscribe from this menu screen after it's destroyed
      Events.once<MenuScreen>(
        MENU_SCREEN_CLOSE,
        this,
        (closed) => closed === menuScreen,
        () => {
          menuScreen.destroy();
          this._currentScreen = currentScreen;
        },
      );
    });
  }

  override step(): void {
    if (userPressEscapeKey() && this._canTogglePause()) {
      Events.emit(this._isPaused ? PAUSE_OFF : PAUSE_ON);
    }
  }

  private _canTogglePause(): boolean {
    if (
      this._currentScreen !== 'LEVEL' ||
      this._selectionBoxes.size > 0 ||
      this._isCutscenePlaying ||
      this._textBoxes.size > 0 ||
      (this._isPaused && !this._activePauseMenu?.canDismiss)
    ) {
      return false;
    }

    return true;
  }

  startTitleScreen(saveFile: ProgressData | null): void {
    this.addChild(new TitleScreen({ saveFile }));
  }

  private _setLevel(newLevelInstance: Level): void {
    // If level is set programmatically from CHANGE_LEVEL event (e.g., from title screen or a cutscene), set automatically current screen as level
    if (this._currentScreen !== 'LEVEL') {
      this._currentScreen = 'LEVEL';
    }

    if (Game.level) {
      Game.level.destroy();
    }

    Game.setLevel(newLevelInstance);
    this.addChild(newLevelInstance);
  }

  drawBackground(ctx: CanvasRenderingContext2D): void {
    Game.level?.background?.drawImage(ctx, 0, 0);
  }

  drawObjects(ctx: CanvasRenderingContext2D): void {
    for (const child of this._nonHudChildren) {
      child.draw(ctx, 0, 0);
    }
  }

  drawForeground(ctx: CanvasRenderingContext2D): void {
    for (const child of this._hudChildren) {
      child.draw(ctx, 0, 0);
    }
  }
}
