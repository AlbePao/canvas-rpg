import { neighborCell } from '../../lib/Game/game.utils';
import type { GameObject } from '../../lib/GameObject';
import { WallCoordSchema } from '../../lib/GameSchemas/common.schema';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelNpc, LevelObjects } from './levelBuilder.types';

export function parseGridCoordinates(coords: string): GridUnits2D {
  if (!WallCoordSchema.safeParse(coords).success) {
    throw new TypeError(`LevelBuilder: invalid grid coordinates "${coords}"`);
  }

  const [xValue, yValue] = coords.split(',');
  const x = Number(xValue);
  const y = Number(yValue);

  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new TypeError(`LevelBuilder: invalid grid coordinates "${coords}"`);
  }

  return { x, y };
}

export function resolveNpcSpawnPosition(
  config: LevelNpc,
  heroPosition: GridUnits2D,
  isWalkable: (cell: GridUnits2D) => boolean,
): LevelNpc {
  if (config.x !== heroPosition.x || config.y !== heroPosition.y) {
    return config;
  }

  const behaviorConfig = config.behaviorConfig;
  const nextWalkIndex = behaviorConfig?.findIndex(({ type }) => type === 'walk') ?? -1;

  if (!behaviorConfig || nextWalkIndex < 0) {
    throw new RangeError(`LevelBuilder: NPC "${config.id}" shares the hero's spawn cell and has no walk path`);
  }

  const nextBehavior = behaviorConfig[nextWalkIndex];
  if (nextBehavior?.type !== 'walk') {
    throw new RangeError(`LevelBuilder: NPC "${config.id}" has no next walk behavior`);
  }

  const nextPosition = neighborCell({ x: config.x, y: config.y }, nextBehavior.direction);
  if (!isWalkable(nextPosition)) {
    throw new RangeError(
      `LevelBuilder: NPC "${config.id}" cannot move from the hero's spawn cell to its next path cell (${nextPosition.x},${nextPosition.y})`,
    );
  }

  const nextBehaviorIndex = (nextWalkIndex + 1) % behaviorConfig.length;
  const resumedBehaviorConfig = [
    ...behaviorConfig.slice(nextBehaviorIndex),
    ...behaviorConfig.slice(0, nextBehaviorIndex),
  ];

  return {
    ...config,
    ...nextPosition,
    facingDirection: nextBehavior.direction,
    behaviorConfig: resumedBehaviorConfig,
  };
}

export function prepareLevelObject(config: LevelObjects, state: LevelObjectState | null): LevelObjects | null {
  if (state && state.type !== config.type) {
    throw new TypeError(`LevelBuilder: incompatible state type for object "${config.id}"`);
  }

  if (state?.removed) {
    return null;
  }

  if (config.type === 'Chest' && state?.type === 'Chest') {
    return { ...config, status: state.status ?? config.status };
  }

  return config;
}

export function createLevelObject(config: LevelObjects): GameObject {
  switch (config.type) {
    case 'CollectibleItem':
      return new CollectibleItem(config);

    case 'Chest':
      return new Chest(config);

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
