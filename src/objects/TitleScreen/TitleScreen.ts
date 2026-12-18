import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { Inventory } from '../../lib/Inventory';
import { LevelStateManager } from '../../lib/LevelStateManager';
import { GameLoader } from '../../lib/Loaders';
import type { ProgressData } from '../../lib/Progress/progress.types';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { StoryFlags } from '../../lib/StoryFlags';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelBuilder } from '../LevelBuilder';
import type { LevelBuilderConfig } from '../LevelBuilder/levelBuilder.types';
import { SelectionBox } from '../SelectionBox';
import type { TitleScreenConfig, TitleScreenOption, TitleScreenOptionValue } from './titleScreen.types';

export class TitleScreen extends SelectionBox<TitleScreenOptionValue> {
  private readonly _saveFile: ProgressData | null;

  constructor(config: TitleScreenConfig) {
    const { saveFile } = config;
    const { canvasWidth, canvasHeight } = Game.containerSizes;

    const options: TitleScreenOption[] = [
      saveFile ? { key: 'loadGame', text: 'Load Game' } : null,
      { key: 'newGame', text: 'New Game' },
    ].filter((option): option is TitleScreenOption => !!option);

    super({
      id: 'title-screen',
      options,
    });
    this.position.x = (canvasWidth - this.boxWidth) / 2;
    this.position.y = (canvasHeight - this.boxHeight) / 2;

    this._saveFile = saveFile;
  }

  protected override onOptionSelect(): void {
    const { key } = this.getSelectedOption();

    if (key === 'loadGame') {
      this._loadGame();
      return;
    }

    this._startGame({ id: GameRegistry.getFirstLevelId() });
  }

  private _loadGame(): void {
    if (!this._saveFile) {
      throw new DOMException('TitleScreen: no save file to load.', 'InvalidStateError');
    }

    const {
      levelId,
      hero: { position, facingDirection },
    } = this._saveFile;

    this._startGame({ id: levelId, heroStartPosition: position, heroFacingDirection: facingDirection }, this._saveFile);
  }

  private _startGame(config: LevelBuilderConfig, saveFile?: ProgressData): void {
    this.lockIndicator();

    new ScreenTransition(
      async () => {
        try {
          await GameLoader.retainLevelNeighborhood(config.id);
          const level = saveFile ? this._restoreLevel(config, saveFile) : new LevelBuilder(config);
          Events.emit<LevelBuilder>(CHANGE_LEVEL, level);
          this.destroy();
        } catch (error) {
          this.unlockIndicator();
          throw error;
        }
      },
      { transition: 'fadeBlack' },
    );
  }

  private _restoreLevel(config: LevelBuilderConfig, saveFile: ProgressData): LevelBuilder {
    const previousInventory = Inventory.getAll();
    const previousFlags = StoryFlags.flags;
    const previousLevels = LevelStateManager.state;

    try {
      Inventory.restore(saveFile.hero.inventory);
      StoryFlags.restore(saveFile.storyFlags);
      LevelStateManager.state = saveFile.levelsState;
      return new LevelBuilder(config);
    } catch (error) {
      Inventory.restore(previousInventory);
      StoryFlags.restore(previousFlags);
      LevelStateManager.state = previousLevels;
      throw error;
    }
  }
}
