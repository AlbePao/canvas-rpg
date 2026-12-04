export interface ReadonlyRegistry<V> {
  get(key: string): V;
  getOptional(key: string): V | null;
  has(key: string): boolean;
}
