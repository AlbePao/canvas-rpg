import type { GameObject } from '../../lib/GameObject';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelObjects } from './levelBuilder.types';

type LevelObjectFactory<T extends LevelObjects> = (config: T, state: LevelObjectState | null) => GameObject;
type LevelObjectType = LevelObjects['type'];
type AnyLevelObjectFactory = LevelObjectFactory<LevelObjects>;

type LevelObjectFactories = Record<LevelObjectType, AnyLevelObjectFactory>;

function isLevelObjectType<T extends LevelObjectType>(
  config: LevelObjects,
  type: T,
): config is Extract<LevelObjects, { type: T }> {
  return config.type === type;
}

function createLevelObjectFactory<T extends LevelObjectType>(
  type: T,
  factory: LevelObjectFactory<Extract<LevelObjects, { type: T }>>,
): AnyLevelObjectFactory {
  return (config, state) => {
    if (!isLevelObjectType(config, type)) {
      throw new TypeError(`LevelBuilder: factory for "${type}" received an incompatible game object`);
    }

    return factory(config, state);
  };
}

const LEVEL_OBJECT_FACTORIES: LevelObjectFactories = {
  CollectibleItem: createLevelObjectFactory('CollectibleItem', (config) => new CollectibleItem(config)),
  Chest: createLevelObjectFactory('Chest', (config, state) => new Chest({ ...config, status: state?.status })),
  Npc: createLevelObjectFactory('Npc', (config) => new Npc(config)),
  Decoration: createLevelObjectFactory('Decoration', (config) => new Decoration(config)),
  Exit: createLevelObjectFactory('Exit', (config) => new Exit(config)),
};

export function createLevelObject(config: LevelObjects, state: LevelObjectState | null): GameObject {
  if (!Object.prototype.hasOwnProperty.call(LEVEL_OBJECT_FACTORIES, config.type)) {
    throw new TypeError(`LevelBuilder: unhandled game object type "${String(config.type)}"`);
  }

  const factory = LEVEL_OBJECT_FACTORIES[config.type];

  return factory(config, state);
}
