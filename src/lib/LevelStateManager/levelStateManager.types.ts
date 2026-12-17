import type { ChestStatus } from '../../objects/Chest/chest.types';

export type LevelObjectState = {
  removed?: boolean;
} & ({ type: 'Chest'; status?: ChestStatus } | { type: 'CollectibleItem' } | { type: 'Npc' });

export type LevelsState = Record<string, Record<string, LevelObjectState>>;

export type LevelStateMap = Map<string, LevelObjectState>;
export type LevelsStateMap = Map<string, LevelStateMap>;
