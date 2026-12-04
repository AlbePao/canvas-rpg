import { Events } from '../../lib/Events';
import type { GameObject } from '../../lib/GameObject';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { GameLoader } from '../../lib/Loaders';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import type { Level } from '../Level/Level';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { Npc } from '../Npc';
import type { LevelObjects, LevelTransitionConfig } from './levelBuilder.types';

// Fades the screen out, loads the next level's data, then hands the new level over through CHANGE_LEVEL
export function startLevelTransition({ fromLevelId, toLevelId, createLevel, onFailure }: LevelTransitionConfig): void {
  new ScreenTransition(async () => {
    try {
      await GameLoader.prepareLevelTransition(fromLevelId, toLevelId);
      Events.emit<Level>(CHANGE_LEVEL, createLevel());
    } catch (error) {
      onFailure();
      throw error;
    }
  });
}

export function createLevelObject(config: LevelObjects, state: LevelObjectState | null): GameObject {
  switch (config.type) {
    case 'CollectibleItem':
      return new CollectibleItem(config);

    case 'Chest':
      return new Chest({ ...config, status: state?.status ?? config.status });

    case 'Npc':
      return new Npc(config);

    case 'Decoration':
      return new Decoration(config);

    case 'Exit':
      return new Exit(config);

    default: {
      const unhandled: never = config;
      throw new TypeError(`LevelBuilder: unhandled game object type "${String(unhandled)}"`);
    }
  }
}
