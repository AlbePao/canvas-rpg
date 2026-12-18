import type { CharsFrameMapRegistry } from '../lib/GameRegistry/gameRegistry.types';
import { AssetResource } from '../lib/Loaders/AssetResource';

export const TEST_PIXEL_IMAGE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=';

export function loadTestImage(): Promise<AssetResource> {
  return AssetResource.load('fixture', TEST_PIXEL_IMAGE);
}

export function createAsciiFontFixture(): CharsFrameMapRegistry {
  return Object.fromEntries(
    Array.from({ length: 95 }, (_, index) => [String.fromCharCode(index + 32), { frame: 0, width: 5 }]),
  );
}
