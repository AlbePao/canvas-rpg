import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { HOLD_THRESHOLD } from '../../lib/Input/input.constants';
import { Inventory } from '../../lib/Inventory';
import { GameLoader } from '../../lib/Loaders';
import { Progress } from '../../lib/Progress';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { Storage } from '../../lib/Storage';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import { createAsciiFontFixture, loadTestImage } from '../../test/assetFixtures';
import { CollectibleItem } from '../Item';
import type { CollectibleItemData } from '../Item/item.types';
import { Level } from '../Level/Level';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelBuilder } from '../LevelBuilder';
import { PauseMenu } from '../PauseMenu';
import { PAUSE_OFF, PAUSE_ON, PAUSE_SAVE_GAME } from '../PauseMenu/pauseMenu.constants';
import { SelectionBox } from '../SelectionBox';
import { SettingsMenu } from '../SettingsMenu';
import { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_END, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import { TitleScreen } from '../TitleScreen';
import { Hero } from './Hero';
import { HERO_COLLECTS_ITEM, HERO_ENTERS_CELL } from './hero.constants';

describe('Hero movement', () => {
  let level: Level | null = null;

  beforeAll(async () => {
    const resource = await loadTestImage();
    GameRegistry.assets.load({
      hero: { resource },
      items: { resource },
      shadow: { resource },
      backdrop: { resource },
      arrows: { resource },
      font: { resource },
    });
    GameRegistry.arrowDirections.load({ up: 0, down: 0, left: 0, right: 0 });
    GameRegistry.chars.load(createAsciiFontFixture());
    GameRegistry.items.load({
      potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 },
    });
    GameRegistry.loadLevelsIdsRegistry(['hero-movement']);
    GameRegistry.levels.load({
      'hero-movement': {
        id: 'hero-movement',
        heroDefaultPosition: { x: 0, y: 0 },
        gameObjects: [],
        walls: [],
        tiles: {},
      },
    });
  });

  afterEach(() => {
    for (const code of ['ArrowRight', 'ArrowUp']) {
      document.dispatchEvent(new KeyboardEvent('keyup', { code }));
    }
    Game.input.update();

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

  it.each([
    [
      { x: 1, y: 2 },
      { x: 32, y: 32 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ],
    [
      { x: -1, y: 2 },
      { x: -32, y: 32 },
      { x: -1, y: 2 },
      { x: -2, y: 2 },
    ],
    [
      { x: 0, y: 0 },
      { x: 0, y: -16 },
      { x: 0, y: 0 },
      { x: 0, y: -1 },
    ],
  ])('persists the previous cell while moving from %j to %j', async (start, destination, previous, arrived) => {
    level = new Level({ id: 'hero-movement' });
    Game.setLevel(level);
    const hero = new Hero({ id: 'hero', ...start });
    const initialPixels = hero.position.duplicate();
    level.addChild(hero);
    hero.ready();
    hero.setNewDestination(destination.x, destination.y);
    for (let step = 0; step < GRID_SIZE - 1; step += 1) {
      hero.step(16.67);
    }

    Events.emit(PAUSE_ON);
    await Progress.save({
      levelId: level.id,
      storyFlags: [],
      levelsState: {},
      hero: { position: hero.gridCoords, facingDirection: hero.facingDirection, inventory: [] },
    });
    const saved = await Storage.getItem('saveData');
    expect(saved).not.toBeNull();
    expect(JSON.parse(saved ?? '')).toMatchObject({ hero: { position: previous } });
    const loaded = await Progress.getSaveFile();
    expect(loaded).not.toBeNull();
    if (!loaded) {
      throw new Error('Expected saved progress');
    }
    const restored = new LevelBuilder({ id: loaded.levelId, heroStartPosition: loaded.hero.position });
    expect(restored.hero?.position).toMatchObject(initialPixels);
    restored.destroy();
    await Storage.removeItem('saveData');

    Events.emit(PAUSE_OFF);
    hero.step(16.67);
    expect(hero.gridCoords).toEqual(arrived);
  });

  it('passes the previous cell to the pause menu save flow', async () => {
    level = new Level({ id: 'hero-movement' });
    Game.setLevel(level);
    const hero = new Hero({ id: 'hero', x: -1, y: 2 });
    level.addChild(hero);
    hero.ready();
    hero.setNewDestination(-32, 32);
    hero.step(16.67);

    const save = vi.spyOn(Progress, 'save').mockResolvedValue();
    const observer = new GameObject({ id: 'observer' });
    const onTextBox = vi.fn();
    Events.on(TEXT_BOX_OPEN, observer, onTextBox);
    const pause = new PauseMenu();
    pause.ready();
    Events.emit(PAUSE_ON);
    Events.emit(PAUSE_SAVE_GAME);

    await vi.waitFor(() => {
      expect(onTextBox).toHaveBeenCalledOnce();
    });
    expect(save.mock.calls[0]?.[0].hero.position).toEqual({ x: -1, y: 2 });
    pause.destroy();
    observer.destroy();
  });

  it('emits cell arrivals only on reaching cells and releases reserved cells on destruction', () => {
    level = new Level({ id: 'hero-movement' });
    Game.setLevel(level);
    const hero = new Hero({ id: 'hero' });
    const observer = new GameObject({ id: 'observer' });
    const onCell = vi.fn<(cell: GridUnits2D) => void>();
    Events.on(HERO_ENTERS_CELL, observer, onCell);
    level.addChild(hero);
    hero.ready();
    hero.step(16.67);

    hero.setNewDestination(GRID_SIZE, 0);
    expect(level.isWalkable({ x: 1, y: 0 })).toBe(false);
    for (let step = 0; step < GRID_SIZE - 1; step += 1) {
      hero.step(16.67);
    }
    expect(onCell.mock.calls.map(([cell]) => cell)).toEqual([{ x: 0, y: 0 }]);
    hero.step(16.67);
    expect(onCell.mock.calls.map(([cell]) => cell)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);

    hero.setNewDestination(2 * GRID_SIZE, 0);
    hero.step(16.67);
    hero.destroy();
    expect(level.isWalkable({ x: 2, y: 0 })).toBe(true);
    observer.destroy();
  });

  it('resumes movement only after both dialogue and pause locks have cleared', () => {
    const hero = new Hero({ id: 'hero' });
    hero.ready();
    hero.setNewDestination(GRID_SIZE, 0);
    const first = new TextBox({ id: 'dialogue', text: ['A'] });
    const second = new TextBox({ id: 'dialogue', text: ['B'] });
    Events.emit(TEXT_BOX_OPEN, first);
    Events.emit(TEXT_BOX_OPEN, second);
    Events.emit(PAUSE_ON);

    Events.emit(TEXT_BOX_CLOSE, first);
    Events.emit(PAUSE_OFF);
    hero.step(16.67);
    expect(hero.position.x).toBe(0);

    Events.emit(TEXT_BOX_CLOSE, second);
    hero.step(16.67);
    expect(hero.position.x).toBeGreaterThan(0);
    hero.destroy();
  });

  it('keeps the hero locked until both overlapping transitions finish', async () => {
    const container = document.createElement('div');
    container.id = 'overlapping-transitions';
    document.body.appendChild(container);
    Game.configure({ containerId: container.id });
    const hero = new Hero({ id: 'hero' });
    hero.ready();
    hero.setNewDestination(GRID_SIZE, 0);

    try {
      const callback = vi.fn();
      new ScreenTransition(callback, { transition: 'fadeWhite' });
      new ScreenTransition(callback, { transition: 'fadeBlack' });
      const overlays = Array.from(container.children);
      expect(overlays).toHaveLength(2);
      for (const [index, overlay] of overlays.entries()) {
        overlay.dispatchEvent(new Event('animationend'));
        await vi.waitFor(() => {
          expect(overlay.classList.contains('fade-out')).toBe(true);
          expect(callback).toHaveBeenCalledTimes(index + 1);
        });
        hero.step(16.67);
        expect(hero.position.x).toBe(0);
        overlay.dispatchEvent(new Event('animationend'));
      }

      expect(container.children).toHaveLength(0);
      hero.step(16.67);
      expect(hero.position.x).toBeGreaterThan(0);
    } finally {
      hero.destroy();
      container.remove();
    }
  });

  it('uses grid coordinates for UI constructors while preserving their default pixel layout', () => {
    Game.configure({ containerId: 'game', canvasWidth: 320, canvasHeight: 180 });
    const pause = new PauseMenu();
    const settings = new SettingsMenu();
    const text = new TextBox({ id: 'text', text: ['Hello'] });
    const positionedText = new TextBox({ id: 'positioned-text', x: 4, y: 1, text: ['Hello'] });
    const selection = new SelectionBox({ id: 'selection', x: -1, y: 0.5, options: [{ key: 'ok', text: 'OK' }] });
    const automatic = new SelectionBox({ id: 'automatic', options: [{ key: 'ok', text: 'OK' }] });
    const partlyPositioned = new SelectionBox({ id: 'partial', x: 1, options: [{ key: 'ok', text: 'OK' }] });

    expect(pause.position).toMatchObject({ x: 8, y: 8 });
    expect(settings.position).toMatchObject({ x: 16, y: 16 });
    expect(text.position).toMatchObject({ x: 32, y: 128 });
    expect(positionedText.position).toMatchObject({ x: 64, y: 16 });
    expect(selection.position).toMatchObject({ x: -16, y: 8 });
    expect(partlyPositioned.position).toMatchObject({ x: 16, y: automatic.position.y });

    for (const object of [pause, settings, text, positionedText, selection, automatic, partlyPositioned]) {
      object.destroy();
    }
  });

  it('notifies the end of each dialogue only once, including after updating its lines', () => {
    const textBox = new TextBox({ id: 'dialogue', text: ['A'], speed: 10 });
    const onEnd = vi.fn();
    Events.on(TEXT_BOX_END, textBox, onEnd);

    textBox.step(10);
    textBox.step(10);
    expect(onEnd).toHaveBeenCalledTimes(1);

    textBox.updateLines({ text: ['B'], speed: 10 });
    textBox.step(0);
    expect(onEnd).toHaveBeenCalledTimes(1);
    textBox.step(10);
    textBox.step(10);
    expect(onEnd).toHaveBeenCalledTimes(2);
    textBox.destroy();
  });

  it('restores saved inventory once when Load Game is confirmed twice during the transition', async () => {
    const container = document.createElement('div');
    container.id = 'load-test';
    document.body.appendChild(container);
    Game.configure({ containerId: container.id });
    vi.spyOn(GameLoader, 'retainLevelNeighborhood').mockResolvedValue();
    const potion = GameRegistry.items.get('potion');
    const previousInventory = Inventory.getAll();
    const title = new TitleScreen({
      saveFile: {
        levelId: 'hero-movement',
        storyFlags: [],
        levelsState: {},
        hero: { position: { x: 0, y: 0 }, facingDirection: 'down', inventory: [{ ...potion, quantity: 3 }] },
      },
    });
    const observer = new GameObject({ id: 'load-test-observer' });
    Events.on<Level>(CHANGE_LEVEL, observer, (loaded) => {
      level = loaded;
    });

    try {
      Inventory.restore([{ itemKey: 'potion', quantity: 8 }]);
      for (let attempt = 0; attempt < 2; attempt += 1) {
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
        title.step(16.67);
        document.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' }));
        Game.input.update();
      }

      expect(Inventory.getAll()).toMatchObject([{ itemKey: 'potion', quantity: 8 }]);
      expect(container.children).toHaveLength(1);
      const overlay = container.firstElementChild;
      overlay?.dispatchEvent(new Event('animationend'));
      await vi.waitFor(() => {
        expect(level?.id).toBe('hero-movement');
      });
      expect(Inventory.getAll()).toMatchObject([{ itemKey: 'potion', quantity: 3 }]);
      overlay?.dispatchEvent(new Event('animationend'));
    } finally {
      title.destroy();
      observer.destroy();
      container.remove();
      Inventory.restore(previousInventory);
    }
  });

  it('selects the next text speed from the persisted value when opening settings', async () => {
    await Game.updateSetting('textSpeed', 80);
    const settings = new SettingsMenu();
    try {
      for (const code of ['ArrowDown', 'ArrowRight']) {
        document.dispatchEvent(new KeyboardEvent('keydown', { code }));
        settings.step(16.67);
        document.dispatchEvent(new KeyboardEvent('keyup', { code }));
        Game.input.update();
      }

      await vi.waitFor(() => {
        expect(Game.settings.textSpeed).toBe(120);
      });
    } finally {
      settings.destroy();
      await Game.updateSetting('textSpeed', 80);
    }
  });
});
