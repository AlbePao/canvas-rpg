import type { Level } from '../../objects/Level';
import { Input } from '../Input';
import { GameSettingsStore } from './GameSettingsStore';
import { DEFAULT_CANVAS_HEIGHT, DEFAULT_CANVAS_WIDTH } from './game.constants';
import type { GameCanvasSize, GameConfig, GameSettings, GameSettingsKey } from './game.types';

function createGame(): Readonly<{
  settings: GameSettings;
  containerId: string;
  containerSizes: Readonly<GameCanvasSize>;
  input: Input;
  level: Level | null;
  configure: (config: GameConfig) => void;
  setLevel: (newLevel: Level | null) => void;
  updateSetting: (settingKey: GameSettingsKey, value: string | boolean | number) => Promise<void>;
}> {
  let containerId = '';
  const containerSizes: GameCanvasSize = { canvasWidth: 0, canvasHeight: 0 };
  let level: Level | null = null;

  return {
    get settings(): GameSettings {
      return GameSettingsStore.settings;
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

    configure(config: GameConfig): void {
      containerId = config.containerId;
      containerSizes.canvasWidth = config.canvasWidth ?? DEFAULT_CANVAS_WIDTH;
      containerSizes.canvasHeight = config.canvasHeight ?? DEFAULT_CANVAS_HEIGHT;
    },

    setLevel(newLevel: Level | null): void {
      level = newLevel;
    },

    async updateSetting(settingKey: GameSettingsKey, value: string | boolean | number): Promise<void> {
      return GameSettingsStore.update(settingKey, value);
    },
  } as const;
}

export const Game = createGame();
