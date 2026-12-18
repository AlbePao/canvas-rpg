import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import { loadTestImage } from '../../test/assetFixtures';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelBuilder } from '../LevelBuilder';
import { LevelTile } from '../LevelTile';
import { Main } from '../Main';
import { Battle } from './Battle';
import { BATTLE_END, BATTLE_START } from './battle.constants';

describe('battlefield layout', () => {
  beforeAll(async () => {
    Game.configure({ containerId: 'game', canvasWidth: 320, canvasHeight: 180 });
    const resource = await loadTestImage();
    GameRegistry.assets.load({
      arrows: { resource },
      tileset: { resource },
      background: { resource },
      hero: { resource },
      shadow: { resource },
    });
    GameRegistry.arrowDirections.load({ right: 0 });
    GameRegistry.tiles.load({ ice: 0, tallGrassBgSnow: 0 });
  });

  it('places the dividing tiles at the canvas pixel center', () => {
    const drawTiles = vi.spyOn(LevelTile.prototype, 'draw');
    const battle = new Battle({
      background: 'background',
      addsFlag: 'battle',
      team: [],
      rewardsData: { text: [], money: 0, itemKeys: [], experience: 0 },
    });

    const drawImage: CanvasRenderingContext2D['drawImage'] = vi.fn();
    battle.draw({ drawImage } as CanvasRenderingContext2D, 0, 0);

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

  it('releases the old level once and restores the hero to its previous cell after battle', () => {
    GameRegistry.levels.load({
      'battle-field': {
        id: 'battle-field',
        heroDefaultPosition: { x: 0, y: 0 },
        gameObjects: [],
        tiles: {},
        walls: [],
      },
    });
    const main = new Main();
    const oldLevel = new LevelBuilder({ id: 'battle-field', heroStartPosition: { x: 3, y: 1 } });
    const destroy = vi.spyOn(oldLevel, 'destroy');
    const battle = new Battle({
      background: 'background',
      addsFlag: 'battle',
      team: [],
      rewardsData: { text: [], money: 0, itemKeys: [], experience: 0 },
    });

    try {
      main.ready();
      Events.emit(CHANGE_LEVEL, oldLevel);
      Events.emit(BATTLE_START, battle);
      expect(Game.level).toBeNull();
      Events.emit(BATTLE_END);
      expect(Game.level?.hero?.position).toEqual(new Vector2(48, 16));
      expect(destroy).toHaveBeenCalledOnce();
    } finally {
      main.destroy();
      Game.setLevel(null);
      Events.clear();
    }
  });
});
