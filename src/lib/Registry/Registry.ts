import type { ReadonlyRegistry } from './registry.types';

export class Registry<V> implements ReadonlyRegistry<V> {
  protected map = new Map<string, V>();
  private _isLoaded = false;

  constructor(private readonly _name: string) {}

  load(data: Record<string, V> | Map<string, V>): void {
    if (this._isLoaded) {
      throw new DOMException(`Registry "${this._name}" has already been loaded.`, 'InvalidStateError');
    }

    if (data instanceof Map) {
      this.map = new Map(data);
    } else {
      this.map = new Map(Object.entries(data));
    }

    this._isLoaded = true;
  }

  get(key: string): V {
    const value = this.map.get(key);

    if (!value && value !== 0) {
      throw new DOMException(`Key "${key}" does not exist in registry "${this._name}".`, 'NotFoundError');
    }

    return value;
  }

  getOptional(key: string): V | null {
    return this.map.get(key) ?? null;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }
}
