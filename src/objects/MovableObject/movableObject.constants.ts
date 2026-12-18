import type { StandingFrame, WalkingFrame } from '../../lib/Animations/animations.types';
import { SCREEN_TRANSITION_END, SCREEN_TRANSITION_START } from '../../lib/ScreenTransition/screenTransition.constants';
import type { Directions } from '../../types/directions';
import { BATTLE_END, BATTLE_START } from '../Battle/battle.constants';
import { PAUSE_OFF, PAUSE_ON } from '../PauseMenu/pauseMenu.constants';
import type { MovableObjectLockSource } from './movableObject.types';

// Behavior events
export const BEHAVIOR_END = 'BEHAVIOR_END';
export const DEFAULT_WALKING_SPEED = 1; // Logical pixels per fixed update

// Cutscene events
export const CUTSCENE_START = 'CUTSCENE_START';
export const CUTSCENE_END = 'CUTSCENE_END';

export const BEHAVIOR_SCHEDULE_DELAY = 10;
export const BEHAVIOR_RETRY_DELAY = 250;
export const CUTSCENE_BEHAVIOR_RETRY_DELAY = 1000;

export const STANDING_FRAMES: Record<Directions, StandingFrame> = {
  up: 'standUp',
  down: 'standDown',
  left: 'standLeft',
  right: 'standRight',
};

export const WALKING_FRAMES: Record<Directions, WalkingFrame> = {
  up: 'walkUp',
  down: 'walkDown',
  left: 'walkLeft',
  right: 'walkRight',
};

export const MOVABLE_OBJECT_LOCK_SOURCES: readonly MovableObjectLockSource[] = [
  ['battle', BATTLE_START, BATTLE_END],
  ['cutscene', CUTSCENE_START, CUTSCENE_END],
  ['pause', PAUSE_ON, PAUSE_OFF],
  ['transition', SCREEN_TRANSITION_START, SCREEN_TRANSITION_END],
];
