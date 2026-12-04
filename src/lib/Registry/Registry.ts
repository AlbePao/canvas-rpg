import type { MutableRegistry, ReadonlyRegistry } from './registry.types';

export class Registry<V> implements ReadonlyRegistry<V> {
  private _map = new Map<string, V>();
  private _isLoaded = false;

  constructor(private readonly _name: string) {}

  load(data: Record<string, V> | Map<string, V>): void {
    if (this._isLoaded) {
      throw new DOMException(`Registry "${this._name}" has already been loaded.`, 'InvalidStateError');
    }

    if (data instanceof Map) {
      this._map = new Map(data);
    } else {
      this._map = new Map(Object.entries(data));
    }

    this._isLoaded = true;
  }

  get(key: string): V {
    const value = this._map.get(key);

    if (!value && value !== 0) {
      throw new DOMException(`Key "${key}" does not exist in registry "${this._name}".`, 'NotFoundError');
    }

    return value;
  }

  getOptional(key: string): V | null {
    return this._map.get(key) ?? null;
  }

  has(key: string): boolean {
    return this._map.has(key);
  }
}

/**
 * IncrementalRegistry supports merging data via multiple load() calls.
 * Used for lazily loading data that is added to the registry incrementally.
 */
export class IncrementalRegistry<V> implements MutableRegistry<V> {
  private _map = new Map<string, V>();

  constructor(private readonly _name: string) {}

  load(data: Record<string, V> | Map<string, V>): void {
    this._map = new Map([...this._map, ...(data instanceof Map ? data : Object.entries(data))]);
  }

  get(key: string): V {
    const value = this._map.get(key);

    if (!value && value !== 0) {
      throw new DOMException(`Key "${key}" does not exist in registry "${this._name}".`, 'NotFoundError');
    }

    return value;
  }

  getOptional(key: string): V | null {
    return this._map.get(key) ?? null;
  }

  has(key: string): boolean {
    return this._map.has(key);
  }

  keys(): string[] {
    return [...this._map.keys()];
  }

  delete(key: string): boolean {
    return this._map.delete(key);
  }
}
