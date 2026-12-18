import { GameRegistry } from '../../lib/GameRegistry';
import { Sprite } from '../Sprite';
import type { BackdropFrames } from './boxBackdrop.types';

export function createBackdropFrames(): BackdropFrames {
  const asset = GameRegistry.assets.get('backdrop');

  const createFrame = (frame: number): Sprite =>
    Sprite.fromAsset(asset, {
      id: `backdrop-frame-${frame}`,
      frame,
    });

  return [
    createFrame(0),
    createFrame(1),
    createFrame(2),
    createFrame(3),
    createFrame(4),
    createFrame(5),
    createFrame(6),
    createFrame(7),
    createFrame(8),
  ];
}
