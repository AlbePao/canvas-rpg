import type { GameSettings } from './game.types';

export const DEFAULT_CANVAS_WIDTH = 320;
export const DEFAULT_CANVAS_HEIGHT = 180;
export const GRID_SIZE = 16;

export const GAME_SETTINGS_STORAGE_KEY = 'gameSettings';
export const GAME_SETTINGS_BATTLE_ANIMATIONS_OPTIONS = {
  ON: { text: 'On', value: true },
  OFF: { text: 'Off', value: false },
} as const;
export const GAME_SETTINGS_TEXT_SPEED_OPTIONS = {
  SLOW: { text: 'Slow', value: 40 },
  NORMAL: { text: 'Normal', value: 80 },
  FAST: { text: 'Fast', value: 120 },
  VERY_FAST: { text: 'Very fast', value: 160 },
} as const;

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  battleAnimations: GAME_SETTINGS_BATTLE_ANIMATIONS_OPTIONS.ON.value,
  textSpeed: GAME_SETTINGS_TEXT_SPEED_OPTIONS.NORMAL.value, // milliseconds per character
};
