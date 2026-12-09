import { describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import type { CollectibleItemData } from '../Item/item.types';
import { HERO_COLLECTS_ITEM } from './hero.constants';
import { emitHeroItemCollect, isHeroOverlapping } from './hero.utils';

describe('hero utilities', () => {
  it('detects overlap only when both grid coordinates match', () => {
    expect(isHeroOverlapping(new Vector2(16, 32), new Vector2(16, 32))).toBe(true);
    expect(isHeroOverlapping(new Vector2(16, 32), new Vector2(16, 16))).toBe(false);
  });

  it('emits the item frame and animation preference when collecting from an interaction', () => {
    GameRegistry.items.load({
      'hero-utils-test-item': { itemKey: 'hero-utils-test-item', name: 'Test item', type: 'consumable', frame: 7 },
    });
    const listener = new GameObject({ id: 'hero-utils-listener' });
    const onCollect = vi.fn<(data: CollectibleItemData) => void>();
    Events.on(HERO_COLLECTS_ITEM, listener, onCollect);

    emitHeroItemCollect('hero-utils-test-item');

    expect(onCollect).toHaveBeenCalledWith({
      id: 'collected-hero-utils-test-item',
      itemKey: 'hero-utils-test-item',
      frame: 7,
      skipCollectAnimation: false,
    });

    emitHeroItemCollect('hero-utils-test-item', true);
    expect(onCollect.mock.calls[1]?.[0].skipCollectAnimation).toBe(true);
    listener.destroy();
  });
});
