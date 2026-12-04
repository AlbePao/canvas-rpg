export interface LevelSchemas {
  assetKeys: string[];
  decorationKeys: string[];
  itemKeys: string[];
  levelsIds: string[];
  tileKeys: string[];
}

export interface ParsedConfigWithKeys<T> {
  data: T;
  keys: string[];
}
