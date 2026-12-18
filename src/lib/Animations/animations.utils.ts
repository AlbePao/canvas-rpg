import type { ReadonlyRecord } from '../../types/readonlyRecord';
import type { AnimationConfig } from '../FrameIndexPattern/frameIndexPattern.types';
import type { AssetData } from '../GameRegistry/gameRegistry.types';

export function isFrameInBounds(frame: number, hFrames: number, vFrames?: number): boolean {
  return Number.isSafeInteger(frame) && frame >= 0 && (vFrames === undefined || frame < hFrames * vFrames);
}

export function validateAnimationFrames(
  assetKey: string,
  { hFrames = 1, vFrames }: Pick<AssetData, 'hFrames' | 'vFrames'>,
  animations: ReadonlyRecord<string, AnimationConfig>,
): void {
  for (const [name, animation] of Object.entries(animations)) {
    for (const { frame } of animation.frames) {
      if (!isFrameInBounds(frame, hFrames, vFrames)) {
        throw new RangeError(`Animation "${name}": frame ${frame} is out of bounds for asset "${assetKey}"`);
      }
    }
  }
}
