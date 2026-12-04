import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { HOLD_THRESHOLD } from '../../lib/Input/input.constants';
import { CollectibleItem } from '../Item';
import type { CollectibleItemData } from '../Item/item.types';
import { Level } from '../Level/Level';
import { HERO_COLLECTS_ITEM } from './hero.constants';
import { Hero } from './Hero';

describe('Hero movement', () => {
  let level: Level | null = null;

  beforeAll(() => {
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({
      hero: { resource },
      items: { resource },
      shadow: { resource },
    });
    GameRegistry.items.load({
      potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 },
    });
  });

  afterEach(() => {
    for (const code of ['ArrowRight', 'ArrowUp']) {
      document.dispatchEvent(new KeyboardEvent('keyup', { code }));
    }

    level?.destroy();
    level = null;
    Game.setLevel(null);
    Events.clear();
    vi.restoreAllMocks();
  });

  it('reaches the current cell before turning and collects its item', () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
    now += HOLD_THRESHOLD;
    Game.input.update();

    level = new Level({ id: 'hero-movement' });
    Game.setLevel(level);

    const hero = new Hero({ id: 'hero' });
    const item = new CollectibleItem({
      id: 'potion',
      x: 1,
      y: 0,
      itemKey: 'potion',
      skipCollectAnimation: true,
    });
    const observer = new GameObject({ id: 'observer' });
    const onCollected = vi.fn<(data: CollectibleItemData) => void>();

    level.addChild(hero);
    level.addChild(item);
    hero.ready();
    item.ready();
    Events.on(HERO_COLLECTS_ITEM, observer, onCollected);

    hero.step(16.67);
    for (let step = 0; step < GRID_SIZE - 2; step += 1) {
      hero.step(16.67);
    }
    expect(hero.position.x).toBe(GRID_SIZE - 2);

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    hero.step(16.67);

    expect(hero.position.x).toBe(GRID_SIZE - 1);
    expect(hero.position.y).toBe(0);
    expect(hero.destinationPosition.x).toBe(GRID_SIZE);
    expect(hero.destinationPosition.y).toBe(0);

    hero.step(16.67);

    expect(hero.position.x).toBe(GRID_SIZE);
    expect(hero.position.y).toBe(0);
    expect(onCollected).toHaveBeenCalledOnce();
    expect(onCollected.mock.calls[0]?.[0]).toMatchObject({ itemKey: 'potion', id: 'potion' });
  });
});
