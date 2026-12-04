import type { Level } from '../../objects/Level';
import { Main } from '../../objects/Main';
import { GameLoop } from '../GameLoop';
import { GameRegistry } from '../GameRegistry';
import { Input } from '../Input';
import { GameLoader } from '../Loaders';
import { Progress } from '../Progress';
import type { ProgressData } from '../Progress/progress.types';
import { Storage } from '../Storage';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_STORAGE_KEY,
} from './game.constants';
import { GameSettingsSchema } from './game.schema';
import type { GameCanvasSize, GameConfig, GameSettings, GameSettingsKey } from './game.types';
import { safeJsonParse } from './game.utils';

function createGame(): Readonly<{
  settings: GameSettings;
  containerId: string;
  containerSizes: Readonly<GameCanvasSize>;
  input: Input;
  level: Level | null;
  setLevel: (newLevel: Level | null) => void;
  initializeGame: (config: GameConfig) => Promise<void>;
  updateSetting: (settingKey: GameSettingsKey, value: string | boolean | number) => Promise<void>;
}> {
  let settings = DEFAULT_GAME_SETTINGS;
  let settingsUpdate: Promise<void> = Promise.resolve();
  let containerId = '';
  const containerSizes: GameCanvasSize = { canvasWidth: 0, canvasHeight: 0 };
  let level: Level | null = null;

  const loadSettings = async (): Promise<void> => {
    const savedSettings = await Storage.getItem(GAME_SETTINGS_STORAGE_KEY);

    if (savedSettings === null) {
      await Storage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      return;
    }

    let parsedSettings: unknown;

    try {
      parsedSettings = safeJsonParse<unknown>(savedSettings);
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }

      await resetSettings(error);
      return;
    }

    const result = GameSettingsSchema.safeParse(parsedSettings);
    if (!result.success) {
      await resetSettings(result.error);
      return;
    }

    settings = result.data;
  };

  const resetSettings = async (error: unknown): Promise<void> => {
    console.error('Game: saved settings are invalid; restoring defaults.', error);
    await Storage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_GAME_SETTINGS));
    settings = DEFAULT_GAME_SETTINGS;
  };

  return {
    get settings(): GameSettings {
      return settings;
    },

    get containerId(): string {
      return containerId;
    },

    get containerSizes(): Readonly<GameCanvasSize> {
      return containerSizes;
    },

    input: new Input(),

    get level(): Level | null {
      return level;
    },

    setLevel(newLevel: Level | null): void {
      level = newLevel;
    },

    async initializeGame(config: GameConfig): Promise<void> {
      const { containerId: id, canvasWidth = DEFAULT_CANVAS_WIDTH, canvasHeight = DEFAULT_CANVAS_HEIGHT } = config;

      // Set the game configs
      containerId = `#${id}`;
      containerSizes.canvasWidth = canvasWidth;
      containerSizes.canvasHeight = canvasHeight;

      let saveFile: ProgressData | null;
      try {
        await GameLoader.loadData();
        saveFile = await Progress.getSaveFile();
        await GameLoader.prepareLevelsFromTitleScreen([
          ...(saveFile ? [saveFile.levelId] : []),
          GameRegistry.getFirstLevelId(),
        ]);
      } catch (error) {
        console.error('Game initialization failed:', error);
        throw error;
      }

      // Grabbing the container to create canvas inside
      const gameContainer = document.querySelector<HTMLDivElement>(containerId);

      if (!gameContainer) {
        throw new DOMException('Game: game container not found', 'NotFoundError');
      }

      gameContainer.style.width = `${canvasWidth * 3.5}px`;
      gameContainer.style.height = `${canvasHeight * 3.5}px`;

      // Creating the canvas to draw to
      const canvas = document.createElement('canvas');
      canvas.setAttribute('id', 'game-canvas');
      canvas.setAttribute('width', `${canvasWidth}`);
      canvas.setAttribute('height', `${canvasHeight}`);
      canvas.style.width = `${canvasWidth * 3.5}px`;
      canvas.style.height = `${canvasHeight * 3.5}px`;
      canvas.style.backgroundColor = '#333';
      canvas.style.imageRendering = 'pixelated';

      gameContainer.appendChild(canvas);

      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new DOMException('Game: canvas context is not defined', 'NotSupportedError');
      }

      // Load game settings or set defaults
      await loadSettings();

      // Load the title screen
      const mainScene = new Main();
      mainScene.startTitleScreen(saveFile);

      // Establish update and draw loops
      const update = (delta: number): void => {
        mainScene.stepEntry(delta);
        this.input.update();
      };

      const draw = (): void => {
        // Clear anything stale
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw the sky
        mainScene.drawBackground(ctx);

        // Save the current state
        ctx.save();

        // Offset by camera position (quantize to integer pixels to prevent jitter)
        const cameraX = Math.floor(mainScene.camera.position.x);
        const cameraY = Math.floor(mainScene.camera.position.y);
        ctx.translate(cameraX, cameraY);

        // Draw objects in the mounted scene
        mainScene.drawObjects(ctx);

        // Restore to original state
        ctx.restore();

        // Draw anything above the game world
        mainScene.drawForeground(ctx);
      };

      // Start the game
      const gameLoop = new GameLoop(update, draw);
      gameLoop.start();
    },

    async updateSetting(settingKey: GameSettingsKey, value: string | boolean | number): Promise<void> {
      const update = settingsUpdate.then(async () => {
        const result = GameSettingsSchema.safeParse({
          ...settings,
          [settingKey]: value,
        });

        if (!result.success) {
          throw new Error(`Game: invalid value for setting "${settingKey}". ${result.error.message}`);
        }

        await Storage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(result.data));
        settings = result.data;
      });

      // Keep later updates runnable after a failure while returning the original rejection to its caller.
      settingsUpdate = update.then(
        () => undefined,
        () => undefined,
      );
      return update;
    },
  } as const;
}

export const Game = createGame();
