import { Events } from '../../lib/Events';
import { GameRegistry } from '../../lib/GameRegistry';
import type { CollectibleItemData } from '../Item/item.types';
import { HERO_COLLECTS_ITEM } from './hero.constants';

export function emitHeroItemCollect(itemKey: string, skipCollectAnimation = false): void {
  // This function is used to trigger collect animation if hero collects item from a chest or an npc
  Events.emit<CollectibleItemData>(HERO_COLLECTS_ITEM, {
    // Placeholder id since this function is used only to trigger animation
    id: `collected-${itemKey}`,
    itemKey,
    frame: GameRegistry.items.get(itemKey).frame,
    skipCollectAnimation,
  });
}
