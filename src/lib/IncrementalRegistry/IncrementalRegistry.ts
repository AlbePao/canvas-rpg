import { Registry } from '../Registry';
import type { MutableRegistry } from './incrementalRegistry.types';

export class IncrementalRegistry<V> extends Registry<V> implements MutableRegistry<V> {
  override load(data: Record<string, V> | Map<string, V>): void {
    for (const [key, value] of data instanceof Map ? data : Object.entries(data)) {
      this.map.set(key, value);
    }
  }

  keys(): string[] {
    return [...this.map.keys()];
  }

  delete(key: string): boolean {
    return this.map.delete(key);
  }
}
