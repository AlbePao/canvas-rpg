import type { MovableObjectConfig } from '../MovableObject/movableObject.types';

export type HeroConfig = Omit<MovableObjectConfig, 'behaviorConfig'>;
