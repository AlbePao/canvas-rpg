import type { Directions } from '../../types/directions';
import type { GameObjectConfig } from '../GameObject/gameObject.types';
import type { GridUnits2D, PixelUnits2D } from '../Vector2/vector2.types';
import { GRID_SIZE } from './game.constants';

// Keys that must never be used in `obj[key] = value` assignments built from external/JSON-sourced
// data, since they can repoint an object's own prototype (or shadow Object.prototype members).
const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Parses a JSON string like `JSON.parse`, dropping any `__proto__`/`constructor`/`prototype`
 * keys to prevent prototype pollution when the source is untrusted (e.g. browser storage).
 */
export function safeJsonParse<T>(value: string): T {
  return JSON.parse(value, (key, val: unknown) => (isUnsafeObjectKey(key) ? undefined : val)) as T;
}

export function isUnsafeObjectKey(key: string): boolean {
  return UNSAFE_OBJECT_KEYS.has(key);
}

export function objectKeys<T extends object>(obj: T): (keyof T)[] {
  return Object.keys(obj) as (keyof T)[];
}

export function gridUnitsToPixels(value: number): number {
  return value * GRID_SIZE;
}

export function pixelsToGridUnits(value: number): number {
  return value / GRID_SIZE;
}

export function pixelsToContainingCell(position: PixelUnits2D): GridUnits2D {
  return { x: Math.floor(pixelsToGridUnits(position.x)), y: Math.floor(pixelsToGridUnits(position.y)) };
}

export function pixelsToGridCellExact(position: PixelUnits2D): GridUnits2D {
  const x = pixelsToGridUnits(position.x);
  const y = pixelsToGridUnits(position.y);
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new RangeError(`Position (${position.x}, ${position.y}) is not aligned to the grid`);
  }
  return { x, y };
}

export function neighborCell(cell: GridUnits2D, direction: Directions): GridUnits2D {
  switch (direction) {
    case 'left':
      return { x: cell.x - 1, y: cell.y };
    case 'right':
      return { x: cell.x + 1, y: cell.y };
    case 'up':
      return { x: cell.x, y: cell.y - 1 };
    case 'down':
      return { x: cell.x, y: cell.y + 1 };
  }
}

export function checkDuplicateIds(gameObjects: GameObjectConfig[]): boolean {
  const seenIds = new Set<string>();
  const hasDuplicatedIds = gameObjects.some(({ id }) => {
    if (seenIds.has(id)) {
      return true;
    }
    seenIds.add(id);
    return false;
  });

  return hasDuplicatedIds;
}
