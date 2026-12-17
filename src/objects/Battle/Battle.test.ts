import { describe, expect, it, vi } from 'vitest';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { LevelTile } from '../LevelTile';
import { Battle } from './Battle';

describe('battlefield layout', () => {
  it('places the dividing tiles at the canvas pixel center', () => {
    Game.configure({ containerId: 'game', canvasWidth: 320, canvasHeight: 180 });
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({ arrows: { resource }, tileset: { resource }, background: { resource } });
    GameRegistry.arrowDirections.load({ right: 0 });
    GameRegistry.tiles.load({ ice: 0, tallGrassBgSnow: 0 });
    const drawTiles = vi.spyOn(LevelTile.prototype, 'draw');
    const battle = new Battle({
      background: 'background',
      addsFlag: 'battle',
      team: [],
      rewardsData: { text: [], money: 0, itemKeys: [], experience: 0 },
    });

    battle.draw({} as CanvasRenderingContext2D, 0, 0);

    expect(drawTiles).toHaveBeenCalledTimes(11);
    const tilePositions = drawTiles.mock.instances.map((instance) => {
      if (!(instance instanceof LevelTile)) {
        throw new TypeError('Expected a battlefield tile');
      }
      return instance.position.x;
    });
    expect(tilePositions).toEqual(Array<number>(11).fill(160));
    battle.destroy();
    drawTiles.mockRestore();
  });
});
