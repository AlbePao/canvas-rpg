import { Storage } from '../Storage';
import { DEFAULT_GAME_SETTINGS, GAME_SETTINGS_STORAGE_KEY } from './game.constants';
import { GameSettingsSchema } from './game.schema';
import type { GameSettings, GameSettingsKey } from './game.types';
import { safeJsonParse } from './game.utils';

function createGameSettingsStore(): Readonly<{
  settings: GameSettings;
  load: () => Promise<void>;
  update: (settingKey: GameSettingsKey, value: string | boolean | number) => Promise<void>;
}> {
  let settings = DEFAULT_GAME_SETTINGS;
  let settingsUpdate: Promise<void> = Promise.resolve();

  const resetSettings = async (error: unknown): Promise<void> => {
    console.error('Game: saved settings are invalid; restoring defaults.', error);
    await Storage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_GAME_SETTINGS));
    settings = DEFAULT_GAME_SETTINGS;
  };

  return {
    get settings(): GameSettings {
      return settings;
    },

    async load(): Promise<void> {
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
    },

    async update(settingKey: GameSettingsKey, value: string | boolean | number): Promise<void> {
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

      settingsUpdate = update.then(
        () => undefined,
        () => undefined,
      );
      return update;
    },
  } as const;
}

export const GameSettingsStore = createGameSettingsStore();
