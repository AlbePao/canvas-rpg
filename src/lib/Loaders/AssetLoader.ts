import type { AssetLoaded, AssetsRegistry, AssetsToLoad } from '../GameRegistry/gameRegistry.types';
import { Vector2 } from '../Vector2';
import { AssetResource } from './AssetResource';

export async function loadAssetResources(data: AssetsToLoad): Promise<AssetsRegistry> {
  const entries = await Promise.all(
    Object.entries(data).map(async ([key, { src, frameSize, position, ...asset }]): Promise<[string, AssetLoaded]> => [
      key,
      {
        ...asset,
        frameSize: frameSize ? new Vector2(frameSize.x, frameSize.y) : undefined,
        position: position ? new Vector2(position.x, position.y) : undefined,
        resource: await AssetResource.load(key, src),
      },
    ]),
  );
  return new Map(entries);
}
