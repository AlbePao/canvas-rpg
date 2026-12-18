// Loaded first to mirror the app's boot order: `Game` pulls in the whole object graph and resolves its circular imports
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import '../Game';
import { GameRegistry } from '../GameRegistry';
import { Storage } from '../Storage';
import { Progress } from './Progress';
import type { ProgressData } from './progress.types';

const SAVE_FILE_KEY = 'saveData';

const potion = { itemKey: 'potion1', name: 'Potion', type: 'consumable', frame: 0 } as const;

function createSaveData(overrides: Partial<ProgressData> = {}): ProgressData {
  return {
    levelId: 'level1',
    storyFlags: ['TALKED_TO_A'],
    levelsState: {
      level1: {
        chest1: { type: 'Chest', status: 'open' },
        item1: { type: 'CollectibleItem', removed: true },
        npc1: { type: 'Npc', removed: true },
        npc2: { type: 'Npc', removed: false },
      },
    },
    hero: {
      position: { x: 2, y: 3 },
      facingDirection: 'down',
      inventory: [{ itemKey: potion.itemKey, quantity: 2 }],
    },
    ...overrides,
  };
}

describe('Progress', () => {
  beforeAll(() => {
    GameRegistry.loadLevelsIdsRegistry(['level1']);
    GameRegistry.items.load({ [potion.itemKey]: potion });
  });

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await Storage.clear();
  });

  it('returns null when nothing has been saved', async () => {
    await expect(Progress.getSaveFile()).resolves.toBeNull();
  });

  it('writes and reads only item IDs and quantities', async () => {
    const data = createSaveData();

    await Progress.save(data);

    await expect(Storage.getItem(SAVE_FILE_KEY)).resolves.toBe(JSON.stringify(data));
    await expect(Progress.getSaveFile()).resolves.toEqual(data);
  });

  it('rejects legacy inventory records without deleting the stored save', async () => {
    const data = createSaveData();
    const legacy = JSON.stringify({
      ...data,
      hero: { ...data.hero, inventory: [{ ...potion, quantity: 2 }] },
    });
    await Storage.setItem(SAVE_FILE_KEY, legacy);

    await expect(Progress.getSaveFile()).resolves.toBeNull();
    await expect(Storage.getItem(SAVE_FILE_KEY)).resolves.toBe(legacy);
  });

  it('propagates storage errors instead of treating them as invalid saves', async () => {
    const storageError = new DOMException('Storage disabled', 'SecurityError');
    vi.spyOn(Storage, 'getItem').mockRejectedValueOnce(storageError);

    await expect(Progress.getSaveFile()).rejects.toBe(storageError);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('refuses to save invalid data', async () => {
    const invalid = createSaveData({ levelId: '' });

    await expect(Progress.save(invalid)).rejects.toThrow();
    await expect(Storage.getItem(SAVE_FILE_KEY)).resolves.toBeNull();
  });

  it('ignores a save file that is not valid JSON', async () => {
    await Storage.setItem(SAVE_FILE_KEY, '{not json');

    await expect(Progress.getSaveFile()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });

  it('ignores a save file with an invalid structure', async () => {
    await Storage.setItem(SAVE_FILE_KEY, JSON.stringify({ levelId: 'level1' }));

    await expect(Progress.getSaveFile()).resolves.toBeNull();
  });

  it.each([
    { status: 'open' },
    { type: 'CollectibleItem', status: 'open' },
    { type: 'Chest', status: 'invalid' },
    { type: 'Npc', status: 'open' },
  ])('rejects an invalid or legacy object state: %j', async (objectState) => {
    const data = createSaveData();
    await Storage.setItem(
      SAVE_FILE_KEY,
      JSON.stringify({ ...data, levelsState: { level1: { object1: objectState } } }),
    );

    await expect(Progress.getSaveFile()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });

  it('ignores a save file pointing to an unknown level', async () => {
    await Storage.setItem(SAVE_FILE_KEY, JSON.stringify(createSaveData({ levelId: 'removedLevel' })));

    await expect(Progress.getSaveFile()).resolves.toBeNull();
  });

  it('ignores a save file containing an unknown item', async () => {
    const data = createSaveData();
    data.hero.inventory = [{ itemKey: 'removedItem', quantity: 1 }];
    await Storage.setItem(SAVE_FILE_KEY, JSON.stringify(data));

    await expect(Progress.getSaveFile()).resolves.toBeNull();
  });
});
