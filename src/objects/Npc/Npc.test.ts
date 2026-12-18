/// <reference types="node" />

import { readFile } from 'node:fs/promises';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import {
  parseAssets,
  parseDecorationsFrameMap,
  parseItemsRegistry,
  parseTilesFrameMap,
} from '../../lib/GameSchemas/config.schema';
import { createLevelMapSchema } from '../../lib/GameSchemas/levelMap.schema';
import { StoryFlags } from '../../lib/StoryFlags';
import { HERO_COLLECTS_ITEM, HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import type { CollectibleItemData } from '../Item/item.types';
import { createLevelObject } from '../LevelBuilder/levelBuilder.utils';
import type { SelectionBox } from '../SelectionBox';
import { SELECTION_BOX_CLOSE, SELECTION_BOX_OPEN } from '../SelectionBox/selectionBox.constants';
import type { SelectionBoxCloseData } from '../SelectionBox/selectionBox.types';
import { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_END, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import { Npc } from './Npc';

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

describe('NPC dialogue options', () => {
  beforeAll(() => {
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({
      shadow: { resource },
      ow4: { resource },
      smallNpc: { resource, hFrames: 2, vFrames: 2 },
      backdrop: { resource, hFrames: 3, vFrames: 3 },
      arrows: { resource, hFrames: 4, vFrames: 1 },
      font: { resource },
    });
    GameRegistry.arrowDirections.load({ up: 0, down: 1, left: 2, right: 3 });
    GameRegistry.chars.load(
      Object.fromEntries(
        Array.from({ length: 95 }, (_, index) => [String.fromCharCode(index + 32), { frame: 0, width: 5 }]),
      ),
    );
    GameRegistry.items.load({ sword: { itemKey: 'sword', name: 'Sword', type: 'equipable', frame: 0 } });
  });

  afterEach(() => {
    Events.clear();
    vi.restoreAllMocks();
  });

  it('rejects animations outside the NPC sprite sheet when constructed', () => {
    vi.spyOn(GameRegistry, 'getAnimationConfig').mockReturnValue({
      walkDown: { duration: 100, frames: [{ time: 0, frame: 4 }] },
    });

    expect(() => new Npc({ id: 'small-npc', npc: 'smallNpc' })).toThrow(
      'Animation "walkDown": frame 4 is out of bounds for asset "smallNpc"',
    );
  });

  it('accepts an NPC animation at the last frame of its sprite sheet', () => {
    vi.spyOn(GameRegistry, 'getAnimationConfig').mockReturnValue({
      walkDown: { duration: 100, frames: [{ time: 0, frame: 3 }] },
    });

    const npc = new Npc({ id: 'small-npc', npc: 'smallNpc' });
    npc.destroy();
  });

  it('preserves and applies the sword choice from the real level JSON', async () => {
    const [level, assets, items, decorations, tiles] = await Promise.all([
      readJson('../../../public/json/levels/tilesetLevel.json'),
      readJson('../../../public/json/config/assets.json'),
      readJson('../../../public/json/config/items.json'),
      readJson('../../../public/json/config/decorationsFrameMap.json'),
      readJson('../../../public/json/config/tilesFrameMap.json'),
    ]);
    const parsedLevel = createLevelMapSchema({
      assetKeys: parseAssets(assets).keys,
      levelsIds: ['tilesetLevel', 'tilesetLevel2'],
      itemKeys: parseItemsRegistry(items).keys,
      decorationKeys: parseDecorationsFrameMap(decorations).keys,
      tileKeys: parseTilesFrameMap(tiles).keys,
    }).parse(level);
    const config = parsedLevel.gameObjects.find((object) => object.type === 'Npc' && object.id === 'npc4');
    if (config?.type !== 'Npc') {
      throw new Error('NPC npc4 is missing from the level');
    }

    const npc = createLevelObject(config);
    expect(npc).toBeInstanceOf(Npc);
    const observer = new GameObject({ id: 'observer' });
    const onTextBox = vi.fn<(box: TextBox) => void>();
    const onSelectionBox = vi.fn<(box: SelectionBox) => void>();
    const onSelection = vi.fn<(data: SelectionBoxCloseData) => void>();
    const onItem = vi.fn<(item: CollectibleItemData) => void>();
    const updateLines = vi.spyOn(TextBox.prototype, 'updateLines');
    Events.on(TEXT_BOX_OPEN, observer, onTextBox);
    Events.on(SELECTION_BOX_OPEN, observer, onSelectionBox);
    Events.on(SELECTION_BOX_CLOSE, observer, onSelection);
    Events.on(HERO_COLLECTS_ITEM, observer, onItem);
    npc.ready();

    const otherObject = new GameObject({ id: 'overlapping-object', x: config.x, y: config.y });
    Events.emit(HERO_REQUESTS_ACTION, otherObject);
    expect(onTextBox).not.toHaveBeenCalled();

    Events.emit<GameObject>(HERO_REQUESTS_ACTION, npc);
    const textBox = onTextBox.mock.calls[0]?.[0];
    if (!textBox) {
      throw new Error('NPC dialogue was not opened');
    }
    const unrelatedBox = new TextBox({ id: textBox.id, text: ['Another dialogue'] });
    Events.emit(TEXT_BOX_END, unrelatedBox);
    expect(onSelectionBox).not.toHaveBeenCalled();

    Events.emit(TEXT_BOX_END, textBox);
    const selectionBox = onSelectionBox.mock.calls[0]?.[0];
    if (!selectionBox) {
      throw new Error('Selection box was not opened');
    }

    for (const code of ['ArrowDown', 'ArrowDown', 'Enter']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { code }));
      selectionBox.step(0);
      document.dispatchEvent(new KeyboardEvent('keyup', { code }));
      Game.input.update();
    }

    expect(onSelection.mock.calls[0]?.[0].option?.key).toBe('collected_sword');
    expect(onSelection.mock.calls[0]?.[0].option?.payload?.itemKey).toBe('sword');
    expect(updateLines.mock.lastCall?.[0].text).toEqual(["Yup, it's yours"]);
    expect(StoryFlags.has('COLLECTED_SWORD')).toBe(true);
    Events.emit(TEXT_BOX_CLOSE, unrelatedBox);
    expect(onItem).not.toHaveBeenCalled();

    Events.emit(TEXT_BOX_CLOSE, textBox);
    expect(onItem.mock.calls[0]?.[0].itemKey).toBe('sword');
    npc.destroy();
    otherObject.destroy();
    observer.destroy();
  });
});
