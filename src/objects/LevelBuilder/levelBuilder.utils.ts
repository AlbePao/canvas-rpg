import type { GameObject } from '../../lib/GameObject';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import type { TileCoords } from '../../lib/Vector2/vector2.types';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelObjects } from './levelBuilder.types';

export function parseGridCoordinates(coords: string): TileCoords {
  const [xValue, yValue] = coords.split(',');

  if (xValue === undefined || yValue === undefined) {
    throw new TypeError(`LevelBuilder: invalid grid coordinates "${coords}"`);
  }

  const x = Number(xValue);
  const y = Number(yValue);

  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new TypeError(`LevelBuilder: invalid grid coordinates "${coords}"`);
  }

  return [x, y];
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
