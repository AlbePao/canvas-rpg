export interface ReadonlyRegistry<V> {
  load(data: Record<string, V> | Map<string, V>): void;
  get(key: string): V;
  getOptional(key: string): V | null;
  has(key: string): boolean;
}

export interface MutableRegistry<V> extends ReadonlyRegistry<V> {
  keys(): string[];
  delete(key: string): boolean;
}
