import type { ReadonlyRegistry } from '../Registry/registry.types';

export interface MutableRegistry<V> extends ReadonlyRegistry<V> {
  load(data: Record<string, V> | Map<string, V>): void;
  keys(): string[];
  delete(key: string): boolean;
}
