import type { Directions } from '../../types/directions';
import type { InteractiveObjectConfig } from '../InteractiveObject/interactiveObject.types';

export type MovableObjectConfig<B = MovableObjectBehavior> = InteractiveObjectConfig & {
  facingDirection?: Directions;
  behaviorConfig?: B[];
};

export type MovableObjectBehavior<T = unknown, E = Record<string, unknown>> = {
  type: T;
  direction: Directions;
} & E;

export type MovableObjectLockReason = 'battle' | 'cutscene' | 'pause' | 'transition';

export type MovableObjectLockSource = readonly [MovableObjectLockReason, string, string];
