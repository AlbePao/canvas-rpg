import { safeJsonParse } from '../Game/game.utils';
import { GameRegistry } from '../GameRegistry';
import { Storage } from '../Storage';
import { ProgressDataSchema } from './progress.schema';
import type { ProgressData } from './progress.types';

const SAVE_FILE_KEY = 'saveData';

function createProgress(): Readonly<{
  save: (data: ProgressData) => Promise<void>;
  getSaveFile: () => Promise<ProgressData | null>;
}> {
  return {
    async save(data: ProgressData): Promise<void> {
      const validatedData = ProgressDataSchema.parse(data);
      await Storage.setItem(SAVE_FILE_KEY, JSON.stringify(validatedData));
    },

    async getSaveFile(): Promise<ProgressData | null> {
      const saveFile = await Storage.getItem(SAVE_FILE_KEY);

      if (saveFile === null) {
        return null;
      }

      let parsedData: unknown;

      try {
        parsedData = safeJsonParse<unknown>(saveFile);
      } catch (error) {
        if (!(error instanceof SyntaxError)) {
          throw error;
        }

        console.error('Progress: saved game contains invalid JSON and cannot be loaded.', error);
        return null;
      }

      const result = ProgressDataSchema.safeParse(parsedData);
      if (!result.success) {
        console.error('Progress: saved game has an invalid structure and cannot be loaded.', result.error);
        return null;
      }

      if (!GameRegistry.getLevelIds().includes(result.data.levelId)) {
        console.error(`Progress: saved level "${result.data.levelId}" is not present in the loaded game data.`);
        return null;
      }

      const invalidItem = result.data.hero.inventory.find(({ itemKey }) => !GameRegistry.items.has(itemKey));
      if (invalidItem) {
        console.error(`Progress: saved item "${invalidItem.itemKey}" is not present in the loaded game data.`);
        return null;
      }

      return result.data;
    },
  } as const;
}

export const Progress = createProgress();
