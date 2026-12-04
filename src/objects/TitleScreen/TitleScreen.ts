import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { fromGridSize } from '../../lib/Game/game.utils';
import { GameRegistry } from '../../lib/GameRegistry';
import { Inventory } from '../../lib/Inventory';
import { LevelStateManager } from '../../lib/LevelStateManager';
import { GameLoader } from '../../lib/Loaders';
import type { ProgressData } from '../../lib/Progress/progress.types';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { StoryFlags } from '../../lib/StoryFlags';
import { calculateTextWidth } from '../../lib/Text';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelBuilder } from '../LevelBuilder';
import type { LevelBuilderConfig } from '../LevelBuilder/levelBuilder.types';
import { SelectionBox } from '../SelectionBox';
import type { TitleScreenConfig, TitleScreenOption, TitleScreenOptionValue } from './titleScreen.types';

export class TitleScreen extends SelectionBox<TitleScreenOptionValue> {
  private readonly _saveFile: ProgressData | null = null;
  private _isStarting = false;

  constructor(config: TitleScreenConfig) {
    const { saveFile } = config;
    const { canvasWidth, canvasHeight } = Game.containerSizes;

    const options: TitleScreenOption[] = [
      saveFile ? { key: 'loadGame', text: 'Load Game' } : null,
      { key: 'newGame', text: 'New Game' },
    ].filter((option): option is TitleScreenOption => !!option);

    const width = Math.max(...options.map(({ text }) => calculateTextWidth(text)));
    const height = options.length + GRID_SIZE;

    super({
      id: 'title-screen',
      options,
      x: fromGridSize(canvasWidth / 2 - width),
      y: fromGridSize(canvasHeight / 2 - height),
    });

    this._saveFile = saveFile;
  }

  protected override onOptionSelect(): void {
    const { key } = this.options[this.currentOptionIndex];

    if (key === 'loadGame') {
      this._loadGame();
      return;
    }

    this._startGame({ id: GameRegistry.getFirstLevelId() });
  }

  private _loadGame(): void {
    if (!this._saveFile) {
      return;
    }

    const {
      levelId,
      storyFlags,
      levelsState,
      hero: { position, facingDirection, inventory },
    } = this._saveFile;

    LevelStateManager.state = levelsState;

    for (const flag of storyFlags) {
      StoryFlags.add(flag);
    }

    for (const { itemKey, quantity } of inventory) {
      Inventory.add(itemKey, quantity);
    }

    this._startGame({
      id: levelId,
      heroStartPosition: position,
      heroFacingDirection: facingDirection,
    });
  }

  private _startGame(config: LevelBuilderConfig): void {
    if (this._isStarting) {
      return;
    }

    this._isStarting = true;

    new ScreenTransition(
      async () => {
        try {
          await GameLoader.retainLevelNeighborhood(config.id);
          Events.emit<LevelBuilder>(CHANGE_LEVEL, new LevelBuilder(config));
          this.destroy();
        } catch (error) {
          this._isStarting = false;
          throw error;
        }
      },
      { transition: 'fadeBlack' },
    );
  }
}
