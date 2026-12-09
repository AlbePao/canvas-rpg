import { validateAnimationFrames } from '../Animations/animations.utils';
import { GameRegistry } from '../GameRegistry';
import {
  LevelsIdsSchema,
  parseAnimations,
  parseArrowDirectionFrameMap,
  parseAssets,
  parseCharsFrameMap,
  parseChestStatusFrameMap,
  parseDecorationsFrameMap,
  parseItemsRegistry,
  parseTilesFrameMap,
  validateConfigFrames,
} from '../GameSchemas';
import { loadAssetResources } from './AssetLoader';
import type { LoadedConfigResult, ResourceFetcher } from './gameLoader.types';

export class ConfigLoader {
  constructor(private readonly _fetcher: ResourceFetcher) {}

  /**
   * Fetches, validates and registers all the global game configurations.
   */
  async loadAll(): Promise<LoadedConfigResult> {
    const [
      animationsData,
      arrowDirectionData,
      assetsData,
      charsData,
      chestStatusData,
      decorationsData,
      itemsData,
      levelsIdsData,
      tilesData,
    ] = await Promise.all([
      this._fetcher.fetchJson('/json/config/animations.json'),
      this._fetcher.fetchJson('/json/config/arrowDirectionFrameMap.json'),
      this._fetcher.fetchJson('/json/config/assets.json'),
      this._fetcher.fetchJson('/json/config/charsFrameMap.json'),
      this._fetcher.fetchJson('/json/config/chestStatusFrameMap.json'),
      this._fetcher.fetchJson('/json/config/decorationsFrameMap.json'),
      this._fetcher.fetchJson('/json/config/items.json'),
      this._fetcher.fetchJson('/json/config/levelsIds.json'),
      this._fetcher.fetchJson('/json/config/tilesFrameMap.json'),
    ]);

    const { data: animations } = parseAnimations(animationsData);
    const { data: arrowDirections } = parseArrowDirectionFrameMap(arrowDirectionData);
    const { data: assets, keys: assetKeys } = parseAssets(assetsData);
    const { data: chars } = parseCharsFrameMap(charsData);
    const { data: chestStatuses } = parseChestStatusFrameMap(chestStatusData);
    const { data: decorations, keys: decorationKeys } = parseDecorationsFrameMap(decorationsData);
    const { data: items, keys: itemKeys } = parseItemsRegistry(itemsData);
    const levelsIds = LevelsIdsSchema.parse(levelsIdsData);
    const { data: tiles, keys: tileKeys } = parseTilesFrameMap(tilesData);
    validateConfigFrames(assets, items, tiles, chars);
    const heroAsset = assets['hero'];
    const tilesetAsset = assets['tileset'];

    if (!heroAsset || !tilesetAsset) {
      throw new TypeError('ConfigLoader: missing required hero or tileset asset.');
    }

    validateAnimationFrames('hero', heroAsset, animations.hero);
    validateAnimationFrames('tileset', tilesetAsset, animations.tiles);

    const processedAssets = await loadAssetResources(assets);

    // Load the validated data into the GameRegistry
    GameRegistry.loadAnimationsRegistry(animations);
    GameRegistry.loadLevelsIdsRegistry(levelsIds);

    // Load the validated data into their respective registries. Note: The levels registry is loaded separately in the LevelLoader, so we don't load it here.
    GameRegistry.arrowDirections.load(arrowDirections);
    GameRegistry.assets.load(processedAssets);
    GameRegistry.chars.load(chars);
    GameRegistry.chestStatuses.load(chestStatuses);
    GameRegistry.decorations.load(decorations);
    GameRegistry.items.load(items);
    GameRegistry.tiles.load(tiles);

    return {
      levelSchemas: {
        assetKeys,
        decorationKeys,
        itemKeys,
        levelsIds,
        tileKeys,
      },
    };
  }
}
