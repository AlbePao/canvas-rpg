import type { GameObject } from '../../lib/GameObject';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelObjects } from './levelBuilder.types';

type LevelObjectFactory<T extends LevelObjects> = (config: T, state: LevelObjectState | null) => GameObject;

// Mapped over every `type` of `LevelObjects`: adding a new level object type fails to compile until it is registered here
type LevelObjectFactories = {
  [K in LevelObjects['type']]: LevelObjectFactory<Extract<LevelObjects, { type: K }>>;
};

const LEVEL_OBJECT_FACTORIES: LevelObjectFactories = {
  CollectibleItem: (config) => new CollectibleItem(config),
  Chest: (config, state) => new Chest({ ...config, status: state?.status }),
  Npc: (config) => new Npc(config),
  Decoration: (config) => new Decoration(config),
  Exit: (config) => new Exit(config),
};

export function createLevelObject(config: LevelObjects, state: LevelObjectState | null): GameObject {
  const factory = LEVEL_OBJECT_FACTORIES[config.type] as LevelObjectFactory<LevelObjects> | undefined;

  if (!factory) {
    throw new TypeError(`LevelBuilder: unhandled game object type "${String(config.type)}"`);
  }

  return factory(config, state);
}
