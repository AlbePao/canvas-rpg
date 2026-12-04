import type { GameObject } from '../../lib/GameObject';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelObjects } from './levelBuilder.types';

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

    default:
      return assertNever(config);
  }
}

function assertNever(value: never): never {
  throw new TypeError(`LevelBuilder: unhandled game object type "${String(value)}"`);
}
