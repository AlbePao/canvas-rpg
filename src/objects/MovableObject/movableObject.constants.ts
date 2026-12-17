import type { StandingFrame } from '../../lib/Animations/animations.types';
import { SCREEN_TRANSITION_END, SCREEN_TRANSITION_START } from '../../lib/ScreenTransition/screenTransition.constants';
import type { Directions } from '../../types/directions';
import { BATTLE_END, BATTLE_START } from '../Battle/battle.constants';
import { PAUSE_OFF, PAUSE_ON } from '../PauseMenu/pauseMenu.constants';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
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

// Locking events
export const MOVABLE_OBJECT_LOCK_SOURCES: MovableObjectLockSource[] = [
  [BATTLE_START, 'battle'],
  [CUTSCENE_START, 'cutscene'],
  [PAUSE_ON, 'pause'],
  [TEXT_BOX_OPEN, 'textBox'],
  [SCREEN_TRANSITION_START, 'transition'],
];

export const MOVABLE_OBJECT_UNLOCK_SOURCES: MovableObjectLockSource[] = [
  [BATTLE_END, 'battle'],
  [CUTSCENE_END, 'cutscene'],
  [PAUSE_OFF, 'pause'],
  [TEXT_BOX_CLOSE, 'textBox'],
  [SCREEN_TRANSITION_END, 'transition'],
];
