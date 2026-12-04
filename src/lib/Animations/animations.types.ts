import type { FrameIndexPattern } from '../FrameIndexPattern';
import type {
  ANIMATION_COLLECT_FRAMES,
  ANIMATION_STANDING_FRAMES,
  ANIMATION_WALKING_FRAMES,
} from './animations.constants';

export type AnimationsPatterns = ReadonlyMap<string, FrameIndexPattern>;

export type StandingFrame = (typeof ANIMATION_STANDING_FRAMES)[number];

export type WalkingFrame = (typeof ANIMATION_WALKING_FRAMES)[number];

export type CollectFrame = (typeof ANIMATION_COLLECT_FRAMES)[number];

export type AnimationFrame = StandingFrame | WalkingFrame | CollectFrame;
