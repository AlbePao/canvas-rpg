import type { Directions } from '../../types/directions';
import type { ReadonlyRecord } from '../../types/readonlyRecord';

// Input events
export const DIRECTION_TAP = 'DIRECTION_TAP';

export const HOLD_THRESHOLD = 120; // milliseconds

export const KEY_TO_DIRECTION: ReadonlyRecord<string, Directions> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export const KEY_CODES_BY_DIRECTION: Record<Directions, string[]> = {
  up: [],
  down: [],
  left: [],
  right: [],
};
for (const [code, direction] of Object.entries(KEY_TO_DIRECTION)) {
  KEY_CODES_BY_DIRECTION[direction].push(code);
}
