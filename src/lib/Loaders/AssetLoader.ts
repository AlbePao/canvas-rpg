import type { AssetLoaded, AssetsRegistry, AssetsToLoad } from '../GameRegistry/gameRegistry.types';
import { Vector2 } from '../Vector2';
import { resolvePublicUrl } from './publicUrl';

export async function loadAssetResources(data: AssetsToLoad): Promise<AssetsRegistry> {
  const result: AssetsRegistry = new Map<string, AssetLoaded>();
  const loadPromises: Promise<void>[] = [];

  for (const [key, assetData] of Object.entries(data)) {
    const { src, frameSize, position, ...otherData } = assetData;
    const img = new Image();

    const loadedAsset: AssetLoaded = {
      ...otherData,
      frameSize: frameSize ? new Vector2(frameSize.x, frameSize.y) : undefined,
      position: position ? new Vector2(position.x, position.y) : undefined,
      resource: {
        image: img,
        isLoaded: false,
      },
    };

    loadPromises.push(
      new Promise<void>((resolve, reject) => {
        img.onload = (): void => {
          loadedAsset.resource.isLoaded = true;
          resolve();
        };
        img.onerror = (): void => {
          reject(new Error(`AssetLoader: failed to load asset "${key}" from "${src}"`));
        };
        img.src = resolvePublicUrl(src);
      }),
    );

    result.set(key, loadedAsset);
  }

  await Promise.all(loadPromises);
  return result;
}
