import type { MovableObjectBehavior, MovableObjectConfig } from '../MovableObject/movableObject.types';

export type NpcConfig = MovableObjectConfig<NpcBehavior> & {
  npc: string;
};

export type NpcBehavior = MovableObjectBehavior<
  'stand' | 'walk',
  {
    duration?: number;
    speed?: number; // Multiplier of the default walking speed
  }
>;
