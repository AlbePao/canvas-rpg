import { afterEach, describe, expect, it } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import { loadTestImage } from '../../test/assetFixtures';
import { Hero } from '../Hero';
import { HERO_POSITION } from '../Hero/hero.constants';
import { Level } from '../Level';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { Camera } from './Camera';

describe('Camera coordinates', () => {
  afterEach(() => {
    Events.clear();
  });

  it('centers level grid positions and pixel movement positions consistently', async () => {
    Game.configure({ containerId: 'game', canvasWidth: 320, canvasHeight: 180 });
    const resource = await loadTestImage();
    GameRegistry.assets.load({ hero: { resource }, shadow: { resource } });
    const camera = new Camera();
    const level = new Level({ id: 'camera-test' });
    level.heroStartPosition = { x: 1, y: -2 };
    level.addChild(new Hero({ id: 'hero', x: 1, y: -2 }));

    Events.emit(CHANGE_LEVEL, level);
    expect(camera.position).toMatchObject({ x: 136, y: 114 });

    Events.emit(HERO_POSITION, new Vector2(16, -32));
    expect(camera.position).toMatchObject({ x: 136, y: 114 });
    camera.destroy();
    level.destroy();
  });
});
