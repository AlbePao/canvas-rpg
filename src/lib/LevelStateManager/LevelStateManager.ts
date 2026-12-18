import { isUnsafeObjectKey } from '../Game/game.utils';
import type { LevelObjectState, LevelsState, LevelsStateMap, LevelStateMap } from './levelStateManager.types';

function createLevelStateManager(): {
  state: LevelsState;
  readonly getObjectState: (levelId: string, objectId: string) => LevelObjectState | null;
  readonly setObjectState: (levelId: string, objectId: string, objState: LevelObjectState) => void;
} {
  let state: LevelsStateMap = new Map<string, LevelStateMap>();

  const getLevel = (levelId: string): LevelStateMap => {
    let level = state.get(levelId);

    if (!level) {
      level = new Map<string, LevelObjectState>();
      state.set(levelId, level);
    }

    return level;
  };

  return {
    get state(): LevelsState {
      const serialized: LevelsState = {};

      state.forEach((levelMap, levelId) => {
        if (isUnsafeObjectKey(levelId)) {
          return;
        }

        serialized[levelId] = Object.fromEntries(levelMap.entries());
      });

      return serialized;
    },

    set state(newState: LevelsState) {
      state = new Map(
        Object.entries(newState)
          .filter(([levelId]) => !isUnsafeObjectKey(levelId))
          .map(([levelId, levelObj]) => [levelId, new Map(Object.entries(levelObj))]),
      );
    },

    getObjectState(levelId: string, objectId: string): LevelObjectState | null {
      return state.get(levelId)?.get(objectId) ?? null;
    },

    setObjectState(levelId: string, objectId: string, objState: LevelObjectState): void {
      const level = getLevel(levelId);
      const current = level.get(objectId);

      if (current && current.type !== objState.type) {
        throw new TypeError(`LevelStateManager: incompatible state type for "${levelId}/${objectId}"`);
      }

      level.set(objectId, {
        ...current,
        ...objState,
      });
    },
  } as const;
}

export const LevelStateManager = createLevelStateManager();
