import { GameRegistry } from '../GameRegistry';
import { decodeStoredJson } from '../GameSchemas/schema.utils';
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

      const result = decodeStoredJson(saveFile, ProgressDataSchema);
      if (!result.success) {
        const message = result.kind === 'json' ? 'contains invalid JSON' : 'has an invalid structure';
        console.error(`Progress: saved game ${message} and cannot be loaded.`, result.error);
        return null;
      }

      if (!GameRegistry.hasLevelId(result.data.levelId)) {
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
