# Canvas RPG - AI Agent Guidelines

A TypeScript-based 2D RPG game built with HTML5 Canvas and Vite. This document helps AI agents quickly understand the project structure, conventions, and how to make productive contributions.

## Quick Start for Agents

**Tech Stack**: TypeScript 6 + Vite + Canvas 2D API (no game engine)

**Key Commands**:

- `npm run dev` - Start dev server (http://localhost:5173)
- `npm run build` - TypeScript check + Vite build
- `npm run lint` - Run ESLint checks on `src/` (TypeScript checking is part of `npm run build`)
- `npm run lint:fix` - Auto-fix linting issues
- `npm test` - Run the Vitest suite

**Essential Directories**:

- `src/objects/` - All game objects (Hero, NPCs, Items, Battle, menus, etc.)
- `src/lib/` - Core game systems (Game, GameLoop, Events, Input, GameRegistry, Loaders, GameSchemas, etc.)
- `src/types/` - Shared cross-cutting types (`directions.ts`, `baseOption.ts`, `readonlyRecord.ts`)
- `public/json/config/` - Data-driven config JSON (assets, animations, items, frame maps) validated by [GameSchemas](src/lib/GameSchemas/) and loaded into [GameRegistry](src/lib/GameRegistry/GameRegistry.ts)
- `public/json/levels/` - One JSON file per level, validated by [levelMap.schema.ts](src/lib/GameSchemas/levelMap.schema.ts)
- `public/sprites/` - Sprite sheet assets

Item definitions and frame maps are data-driven through `GameRegistry` (see [Data-Driven Architecture](#data-driven-architecture-configlevels)). Direction-to-animation mappings remain feature constants in [movableObject.constants.ts](src/objects/MovableObject/movableObject.constants.ts).

**For New Agents**:

1. **Understanding patterns?** → See [Adding Game Content](#adding-game-content) for full examples
2. **Creating a GameObject?** → Check [Full Example: Creating a New GameObject](#1-full-example-creating-a-new-gameobject)
3. **Need debugging help?** → Go to [Troubleshooting Guide](#troubleshooting-guide)
4. **TypeScript rules?** → See [canvas-rpg.instructions.md](canvas-rpg.instructions.md)
5. **Known issues blocking work?** → See [Known TODOs & Blockers](#known-todos--blockers)

## Project Architecture

### Core Game Loop

The game uses a **fixed timestep (1000/60 ms)** for updates. Rendering runs once per browser animation frame, after zero or more updates:

1. **[main.ts](src/main.ts)**: Entry point — imports the global stylesheet and calls `startGame({ containerId })`
2. **[GameBootstrap.ts](src/lib/Game/GameBootstrap.ts)**: `startGame()` configures the [Game](src/lib/Game/Game.ts) runtime singleton, awaits [GameLoader](src/lib/Loaders/GameLoader.ts) to load and validate configuration and preload the starting maps, then creates the canvas and [Main](src/objects/Main/Main.ts) scene
3. **[GameLoop.ts](src/lib/GameLoop/GameLoop.ts)**: Low-level frame scheduler — drives fixed-timestep updates and rendering
4. **[Main.ts](src/objects/Main/Main.ts)**: Root scene — manages levels, camera, HUD, pause, dialogue, and title screen

**Startup**: `main.ts → startGame() → GameLoader`, then `startGame()` starts `GameLoop`. Its update callback calls `Main.stepEntry()` and then updates input; its render callback calls `drawGameFrame()`.

**Pattern**: Each simulation update calls `step(delta)` on the scene's attached GameObjects. GameObjects do not receive a `root`/`Main` argument — reach shared state through singletons (`Events`, `GameRegistry`, `Game`, `StoryFlags`, etc.) instead.

### Entity System (ECS-inspired)

All game objects extend [GameObject](src/lib/GameObject/GameObject.ts):

```typescript
declare class GameObject {
  readonly id: string;
  position: Vector2; // Logical pixels; constructor x/y are grid units
  isSolid: boolean; // Defaults to false
  drawLayer: GameObjectDrawLayer | null; // Defaults to null

  addChild(gameObject: GameObject): void;
  destroy(): void;
  ready(): void; // Called once before the first step
  step(delta: number): void; // Called once per fixed update
  drawImage(ctx: CanvasRenderingContext2D, x: number, y: number): void;
  protected scheduleTimeout(callback: () => void, delay: number): number; // auto-cleared on destroy()
}
```

**Key principle**: Composition over inheritance. Nest GameObjects to build complex behaviors.
Children and parent references are kept internal; subclasses can use the protected `parent` getter and `removeChild()` helper. A child's `drawLayer` must be set before it is attached to a parent.

**Base class hierarchy for interactive/movable objects**: `GameObject` → [InteractiveObject](src/objects/InteractiveObject/InteractiveObject.ts) (dialogue/content via `interactionConfig`, used by `Npc`/`Chest`) → [MovableObject](src/objects/MovableObject/MovableObject.ts) (adds `facingDirection`, `destinationPosition`, optional `behaviorConfig` patrol loop, used by `Hero`/`Npc`).

`MovableObject` owns shared movement locking for battle, cutscene, pause, dialogue, and screen transitions. Battle, cutscene, and pause use separate lock reasons; each text box and transition is tracked by instance, so ending one does not resume movement or animation while another lock is still active. Its `setNewDestination()` method updates the level's spatial grid before visual interpolation begins; subclasses must use it instead of mutating `destinationPosition` directly.

### Event System (Singleton)

Global event bus at [Events.ts](src/lib/Events/Events.ts). Subscribe with:

```typescript
// Requires caller (GameObject) for automatic cleanup on destroy()
Events.on(HERO_EXITS, this, (data: { newLevelId: string }) => { ... });

// Emit globally
Events.emit(HERO_POSITION, { x, y });
```

**Important**: `Events.on()` requires `this` (the calling GameObject) as the second argument. This enables automatic cleanup when the object is destroyed. `Events.on()` returns a listener `id` you can pass to `Events.off(id)` to unsubscribe a single listener manually (rarely needed — `destroy()` handles the common case).

Use `Events.once(event, this, matches, callback)` for a one-time response to a particular window. Match the instance carried by the event, not its string ID. Selection-box close events carry `{ box, option }` (`option` is absent on dismissal); text-box and menu-screen close events carry the window itself.

Events live in [src/lib/Events/Events.ts](src/lib/Events/Events.ts).

Common events (each defined in the relevant feature's `*.constants.ts` file):

- `HERO_POSITION` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Hero moved (world pixels)
- `HERO_ENTERS_CELL` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Hero reached a grid cell
- `HERO_REQUESTS_ACTION` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Hero pressed Space or Enter
- `HERO_COLLECTS_ITEM` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Item collected from a level (`source: 'level'`, with object ID) or granted as a reward (`source: 'reward'`, no object ID)
- `HERO_EXITS` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Level transition trigger
- `HERO_OPENS_CHEST` ([hero.constants.ts](src/objects/Hero/hero.constants.ts)) - Chest opened
- `CHANGE_LEVEL` ([level.constants.ts](src/objects/Level/level.constants.ts)) - New level loaded
- `TEXT_BOX_OPEN` / `TEXT_BOX_CLOSE` / `TEXT_BOX_END` ([textBox.constants.ts](src/objects/TextBox/textBox.constants.ts)) - Dialogue lifecycle
- `PAUSE_ON` / `PAUSE_OFF` ([pauseMenu.constants.ts](src/objects/PauseMenu/pauseMenu.constants.ts)) - Pause toggle
- `BATTLE_START` / `BATTLE_END` ([battle.constants.ts](src/objects/Battle/battle.constants.ts)) - Battle lifecycle and movement locks
- `CUTSCENE_START` / `CUTSCENE_END` ([movableObject.constants.ts](src/objects/MovableObject/movableObject.constants.ts)) - Cutscene state and movement locks

Events auto-cleanup when `GameObject.destroy()` is called.

### Grid System

**Grid size**: 16px cells (`GRID_SIZE` in [game.constants.ts](src/lib/Game/game.constants.ts))

Grid/movement utilities are **plain exported functions**, not methods on a `Game` instance — import them from where they're defined:

- `gridUnitsToPixels(n)` / `pixelsToGridUnits(n)` - [src/lib/Game/game.utils.ts](src/lib/Game/game.utils.ts) — convert scalar grid units ⇄ pixels
- `pixelsToGridCellExact`, `pixelsToContainingCell`, `neighborCell` — pixel-to-cell conversions and cell neighbors
- `Level.isWalkable(cell)` - [src/objects/Level/Level.ts](src/objects/Level/Level.ts) — checks walls and solid objects using grid cell coordinates.
- `moveTowards(gameObject, destinationPosition, speed)` - [src/objects/MovableObject/movableObject.utils.ts](src/objects/MovableObject/movableObject.utils.ts) — smooth lerp toward destination, returns remaining distance
- [Vector2.ts](src/lib/Vector2/Vector2.ts) - Runtime pixel positions

Movement uses **destination-based interpolation** (not frame-by-frame):

```typescript
import { moveTowards } from '../MovableObject/movableObject.utils';

const distance = moveTowards(this, this.destinationPosition, this.walkingSpeed); // Remaining distance in pixels
```

For `Hero` and `Npc`, always set a movement target with `setNewDestination(x, y)`. It reserves the destination cell in `Level` immediately while the object's rendered position interpolates toward it; changing `destinationPosition` directly leaves collision and interaction lookups out of sync.

## File Organization Conventions

### Naming & File Structure

1. **One class per file**: `MyClass.ts`
2. **Types separate**: `myClass.types.ts` (TypeScript interfaces/types)
3. **Helpers separate**: `myClass.utils.ts` for feature-level helper functions
4. **Index exports**: `index.ts` re-exports for cleaner imports

**Example**:

```
Npc/
  ├── index.ts              # Exports Npc and types
  ├── Npc.ts                # Main class
  ├── npc.types.ts          # NpcConfig, NpcScenario, etc.
  ├── npc.utils.ts          # Reusable NPC-related helper functions, when needed
```

Animation frame data is configured in `public/json/config/animations.json`, not in per-object TypeScript animation files.

## GameObject Lifecycle

Updating and rendering are separate:

```
Fixed update: stepEntry(delta) → child updates → ready() [once] → step(delta)
Render pass:  draw(ctx, x, y) → drawImage(ctx, x, y) → child draws
```

- `stepEntry()` processes child objects before the current object. Each object calls its own `ready()` once, immediately before its first `step()`.
- **`ready()`**: Called once before the first update of an object. Subscribe to events, initialize animations, set initial state.
- **`step(delta)`**: Called once per fixed update, with `delta` in milliseconds. Use existing singletons for shared state.
- **`drawImage(ctx, x, y)`**: For an object drawn through `draw()`, the coordinates already include its position.
- **`destroy()`**: Called on cleanup. Auto-unsubscribes from all events, removes from parent.

## Adding Game Content

### 1. Full Example: Creating a New GameObject

Complete walkthrough of adding a `Trap` object that damages the hero:

**Step 1: Create type definitions** (`src/objects/Trap/trap.types.ts`):

```typescript
import type { GameObjectConfig } from '../../lib/GameObject';

export interface TrapConfig extends GameObjectConfig {
  spriteId: string; // Key in GameRegistry.assets (see public/json/config/assets.json)
  damageAmount: number;
}
```

**Step 2: Create the class** (`src/objects/Trap/Trap.ts`):

```typescript
import { Events } from '../../lib/Events';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { HERO_POSITION } from '../Hero/hero.constants';
import { HERO_DAMAGED } from './trap.constants';
import type { TrapConfig } from './trap.types';

export class Trap extends GameObject {
  private readonly _spriteId: string;
  private readonly _damageAmount: number;
  private _isTriggered = false;

  constructor(config: TrapConfig) {
    super(config);
    this._spriteId = config.spriteId;
    this._damageAmount = config.damageAmount;
  }

  override ready(): void {
    // Subscribe to hero position to detect overlap (auto-cleaned on destroy)
    Events.on(HERO_POSITION, this, ({ x, y }: { x: number; y: number }) => {
      this._checkHeroCollision(x, y);
    });
  }

  override drawImage(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const { resource } = GameRegistry.assets.get(this._spriteId);
    ctx.drawImage(resource.image, x, y, 16, 16);
  }

  private _checkHeroCollision(heroX: number, heroY: number): void {
    if (this.position.x === heroX && this.position.y === heroY && !this._isTriggered) {
      this._isTriggered = true;
      Events.emit(HERO_DAMAGED, { damage: this._damageAmount });
    }
  }
}
```

**Step 3: Create exports** (`src/objects/Trap/index.ts`):

```typescript
export { Trap } from './Trap';
export type { TrapConfig } from './trap.types';
```

**Step 4: Register the event** (in `src/objects/Trap/trap.constants.ts`):

```typescript
export const HERO_DAMAGED = 'HERO_DAMAGED';
```

**Step 5: Use it in a level** (in [src/objects/LevelBuilder/LevelBuilder.ts](src/objects/LevelBuilder/LevelBuilder.ts), or as a `gameObjects` entry in a level JSON file once registered there):

```typescript
const trap = new Trap({ id: 'trap1', x: 5, y: 8, spriteId: 'spike-trap', damageAmount: 10 });
this.addChild(trap);
```

### 2. Adding a New GameObject Type (Generic)

1. Create directory in [src/objects/](src/objects/)
2. Extend [GameObject](src/lib/GameObject/GameObject.ts)
3. Implement `ready()` and/or `step()` lifecycle methods
4. Implement `drawImage()` for rendering
5. Define types in a `.types.ts` file
6. Create `index.ts` with exports

**Example** (simplified):

```typescript
// src/objects/MyThing/MyThing.ts
export class MyThing extends GameObject {
  override ready(): void {
    // One-time setup
  }

  override step(delta: number): void {
    // Update logic — reach shared state via singletons (Events, GameRegistry, Game), no root param
  }

  override drawImage(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Render logic
  }
}
```

### 3. Adding NPCs with Dialogue

[Npc.ts](src/objects/Npc/Npc.ts) extends [MovableObject](src/objects/MovableObject/MovableObject.ts) and handles:

- Solid collision (blocks hero movement)
- Dialogue triggered by Hero pressing Space (via inherited `InteractiveObject.getContent()`)
- Story flag conditions (`requires`, `bypass`, `addsFlag`) matched by `StoryFlags.getRelevantScenario()`
- Optional patrol/walk `behaviorConfig` loop and NPC animations via frame patterns

**Usage**:

```typescript
new Npc({
  id: 'npc-name',
  x: 5,
  y: 10,
  npc: 'ow1',
  interactionConfig: {
    content: [
      {
        text: ['Hello there!'],
        requires: ['flag_prerequisite'], // Only show after this flag is set
        bypass: ['flag_talked_npc'], // Skip if this flag is set
        addsFlag: 'flag_talked_npc', // Set this flag when the dialogue starts
      },
    ],
  },
});
```

**Important**: Story flags are string values stored by `StoryFlags` and referenced by interaction data; there is no central flag-constants file, so keep names consistent between content and code. NPC content can combine `addsFlag` and `itemKey`, provide `options` (opens a `SelectionBox` when the text finishes), or provide `battle` (starts a `Battle`). These three variants are mutually exclusive. Individual options may combine `response`, `addsFlag`, and `itemKey`. Chest content only accepts the text/flag/item variant; only NPCs accept a `behaviorConfig` in level JSON.

In level JSON, an option stores `key`, `text`, `response`, `addsFlag`, and `itemKey` as flat fields. Validation moves the outcome fields into `payload`; when constructing a `SelectionOption` in TypeScript, provide those fields inside `payload` instead. Optional `include` and `exclude` remain on the option: at least one `include` flag must be set if supplied, and any set `exclude` flag hides the option.

### 4. Adding Collectible Items

Use [CollectibleItem.ts](src/objects/Item/CollectibleItem.ts) or [Item.ts](src/objects/Item/Item.ts):

```typescript
const slingshot = new CollectibleItem({ id: 'slingshot1', x: 3, y: 3, itemKey: 'slingshot2' });
level.addChild(slingshot);
```

In a `LevelBuilder` scene, the existing `HERO_COLLECTS_ITEM` handler updates inventory and level state. Do not add a second inventory listener for the same pickup.

Item definitions (name, type, frame) live in [public/json/config/items.json](public/json/config/items.json) and are loaded into `GameRegistry.items`. The loader derives the runtime `itemKey` from the JSON entry's key; do not repeat it in the definition.

### 5. Adding Animations

Animations are **data-driven**, not defined per-object in TypeScript files:

1. Add/edit keyframes in [public/json/config/animations.json](public/json/config/animations.json) (validated by `parseAnimations()` in [config.schema.ts](src/lib/GameSchemas/config.schema.ts))
2. `ConfigLoader` loads this into `GameRegistry`'s animation registry at startup
3. GameObjects with a body `Sprite` create an [Animations](src/lib/Animations/Animations.ts) object from `GameRegistry`-provided [FrameIndexPattern](src/lib/FrameIndexPattern/FrameIndexPattern.ts) data
4. Call `this.body.animations?.play('name')` to switch

Hero and tile animation frames are checked against their assets during configuration loading. NPC animation frames are checked against the selected asset when the NPC is created. If `vFrames` is omitted, no upper frame bound is assumed.

**Tips**:

- Frame indices refer to positions in the sprite sheet (top-left = 0)
- `duration` and keyframe `time` are in milliseconds. Put keyframes in chronological order starting at `time: 0`.
- Create separate animations for each direction to support 4-directional movement
- There is no more `heroAnimations.ts`-style per-object animation file — edit the JSON config instead

### 6. Adding JSON-based Levels

Levels are loaded on demand — there is no `LevelsMapper` class anymore:

1. Create one JSON file per level: `public/json/levels/{levelId}.json`
2. Add `"{levelId}"` to [public/json/config/levelsIds.json](public/json/config/levelsIds.json)
3. On boot, `startGame()` reads the saved-game level (if available) and the New Game level ID. It passes both to `GameLoader`, which fetches and validates those maps and their direct exits against `createLevelMapSchema()` ([levelMap.schema.ts](src/lib/GameSchemas/levelMap.schema.ts)).
4. Create `new LevelBuilder({ id: 'levelId' })` only after that map is loaded into `GameRegistry.levels`. Pass `heroStartPosition` in grid units to override the map's `heroDefaultPosition`. The position is a builder input, not a property of the base `Level`. When entering through an exit, retain the destination neighborhood before constructing it.

**JSON structure** (register the example's `levelName` ID before loading it; see [tilesetLevel.json](public/json/levels/tilesetLevel.json) for a complete registered map):

```json
{
  "id": "levelName",
  "heroDefaultPosition": { "x": 1, "y": 5 },
  "background": { "resource": "bgWoods" },
  "tiles": {
    "0,0": "grassCliffBorderUpperLeft",
    "1,0": "grass"
  },
  "walls": ["0,1", "1,1"],
  "gameObjects": [
    { "type": "Decoration", "id": "tree1", "x": 5, "y": 5, "key": "treeSmGreen" },
    {
      "type": "Chest",
      "id": "chest1",
      "x": 2,
      "y": 0,
      "interactionConfig": { "content": [{ "text": [], "itemKey": "slingshot2" }] }
    },
    { "type": "Exit", "id": "exit1", "x": 1, "y": 4, "newLevelId": "tilesetLevel2", "newHeroPosition": { "x": 0, "y": 0 } }
  ]
}
```

Note: `tiles` values are tile-registry keys or `null` for empty cells, not `{ spriteId, collider }` objects. Object IDs must be unique within the level. Decorations use `key` from [decorationsFrameMap.json](public/json/config/decorationsFrameMap.json); exits are `"type": "Exit"` entries in `gameObjects`. Spatial values in level JSON are grid cells; sprite frame sizes and offsets use image pixels.

## Data-Driven Architecture (Config/Levels)

Asset/level/animation data is no longer hardcoded in TypeScript — it flows through a load → validate → register pipeline:

1. **[Loaders](src/lib/Loaders/)**: `startGame()` in [GameBootstrap.ts](src/lib/Game/GameBootstrap.ts) uses `GameLoader` to orchestrate loading:
   - `ConfigLoader.loadAll()` fetches and validates all `public/json/config/*.json` files in parallel (animations, assets, items, frame maps, `levelsIds.json`)
   - `AssetLoader` publishes assets only after their images load. `Sprite.fromAsset(asset, config)` inherits the asset's sheet geometry and pixel offset unless explicitly overridden; drawing does not need a readiness check.
   - `LevelLoader` fetches + validates maps on demand from `public/json/levels/{id}.json`; it preloads title-screen choices and their exits, then maintains only the current map, the previous map, and current exits in memory
   - `GameLoader.retainLevelNeighborhood(destinationLevelId, previousLevelId?)` updates that cache when entering a level; title-screen preload is separate.
   - `ResourceFetcher` is the underlying `fetchJson(url)` HTTP abstraction
2. **[GameSchemas](src/lib/GameSchemas/)**: Zod schemas validate config files at startup and each level map when it is loaded (errors are logged, not silently ignored). Level validation checks NPC and level/battle background references against the configured asset keys — see `config.schema.ts` (one `parseX()` per config file) and `levelMap.schema.ts`/`levelObjects.schema.ts`/`interactions.schema.ts` for level data
3. **[GameRegistry](src/lib/GameRegistry/GameRegistry.ts)**: Singleton holding a single-load `Registry<T>` ([Registry.ts](src/lib/Registry/Registry.ts)) for each configuration type and an [IncrementalRegistry](src/lib/IncrementalRegistry/IncrementalRegistry.ts) for levels loaded on demand. The read-only registry interface exposes `get()`/`getOptional()`/`has()` without mutation methods. All game objects read data through `GameRegistry`, e.g. `GameRegistry.assets.get('hero')`, `GameRegistry.items.get(itemKey)`.

**There is no `Resources` singleton and no `LevelsMapper` class anymore** — both were replaced by the Loaders + GameRegistry pipeline above.

## Game Systems

### Camera System

**File**: [src/objects/Camera/Camera.ts](src/objects/Camera/Camera.ts)

The camera follows the hero and manages the viewport. [Main](src/objects/Main/Main.ts) holds it as a separate `camera` reference, not as an attached draw child.

- **Triggered by**: `HERO_POSITION` and `CHANGE_LEVEL` events
- **Updates**: Its own position, centering the hero's 16px cell in the canvas
- **Rendering**: [gameCanvas.ts](src/lib/Game/gameCanvas.ts) translates the canvas by the camera position, rounded down with `Math.floor()` to prevent jitter

**Usage** (automatic):

```typescript
Events.emit(HERO_POSITION, { x: 5, y: 10 });
// Camera auto-follows
```

### Inventory System

**File**: [src/lib/Inventory/Inventory.ts](src/lib/Inventory/Inventory.ts)

Singleton that tracks collected items by `ItemKey`. Not a rendered GameObject.

- **Methods**: `Inventory.add(itemKey, quantity?)` adds or aggregates items; `Inventory.remove(itemKey)` removes one unit. `Inventory.getAll()` returns items sorted by name, and `Inventory.restore(entries)` replaces the collection from item keys and quantities.
- **Item definitions**: loaded from [public/json/config/items.json](public/json/config/items.json) into `GameRegistry.items` (no more `itemsRegistry.ts` file)
- **UI rendering**: [InventoryScreen](src/objects/InventoryScreen/InventoryScreen.ts) lists item names. **Throw** removes one unit and refreshes the list; **Use** is not implemented. Counts and icons are not rendered in the list yet.

**Usage**:

```typescript
Inventory.add('hammer1'); // Add item by key
const all = Inventory.getAll(); // Sorted array of InventoryItem
```

### Screen Transition

**File**: [src/lib/ScreenTransition/ScreenTransition.ts](src/lib/ScreenTransition/ScreenTransition.ts)

Manages fade-out/fade-in CSS animations between scenes.

- **Triggered by**: `HERO_EXITS` event or title screen navigation
- **Mechanism**: Creates an HTML overlay styled by [style.css](src/style.css) and emits `SCREEN_TRANSITION_START` / `SCREEN_TRANSITION_END` with the transition instance, so overlapping transitions release their movement locks independently.
- **Important**: This is a CSS-based animation, **not** Canvas-based

### Progress & Save System

**File**: [src/lib/Progress/Progress.ts](src/lib/Progress/Progress.ts)

Singleton for game persistence through the asynchronous `Storage` API.

- **Backend**: `STORAGE_BACKEND` in [storage.constants.ts](src/lib/Storage/storage.constants.ts) selects `localStorage` (default), `sessionStorage`, or `indexedDB`; switching does not migrate existing saves.
- **Storage API**: `await Storage.length`, `await Storage.key(index)`, and `await Storage.getItem/setItem/removeItem/clear(...)` provide the same operations across backends. `clear()` removes every key in the selected storage area.
- **Game settings**: [GameSettingsStore](src/lib/Game/GameSettingsStore.ts) loads `gameSettings` from the same backend at startup; `await Game.updateSetting(key, value)` persists changes before applying them.
- **Save**: `await Progress.save(data: ProgressData)` — serializes to the `saveData` key
- **Load**: `await Progress.getSaveFile()` — returns parsed save or `null`
- **Data**: `{ levelId, storyFlags, levelsState, hero: { position, facingDirection, inventory } }`; `hero.position` is a grid cell. Inventory entries must contain only `{ itemKey, quantity }`. Saves containing legacy item metadata (name, type, frame) are not loaded or migrated. The runtime inventory gets metadata from the current registry.
- **Triggered by**: `PAUSE_SAVE_GAME` event from PauseMenu

### LevelStateManager

**File**: [src/lib/LevelStateManager/LevelStateManager.ts](src/lib/LevelStateManager/LevelStateManager.ts)

Tracks per-level object state across level transitions (e.g. opened chests remain open).
When no chest status is saved, the status configured in the level is used.

- **Set**: `LevelStateManager.setObjectState(levelId, objectId, state)`
- **Get**: `LevelStateManager.getObjectState(levelId, objectId): LevelObjectState | null`
- **Shape**: `LevelsState = Record<levelId, Record<objectId, LevelObjectState>>`
- **Object state**: `type` discriminates `Chest` (optional `status`), `CollectibleItem`, and `Npc`; all support `removed`. NPC visibility changes take effect when the level is rebuilt. Saves without `type` are incompatible.

### TitleScreen

**File**: [src/objects/TitleScreen/TitleScreen.ts](src/objects/TitleScreen/TitleScreen.ts)

Start-up menu shown before gameplay begins. Extends `SelectionBox`.

- **Options**: Load Game (only when a saved game exists) and New Game. Settings are available from the in-game pause menu.
- **Started by**: `Main.startTitleScreen()`
- **Transition**: Emits a `ScreenTransition` then switches to gameplay

### PauseMenu

**File**: [src/objects/PauseMenu/PauseMenu.ts](src/objects/PauseMenu/PauseMenu.ts)

In-game pause overlay. Extends `SelectionBox`.

- **Toggle**: `PAUSE_ON` / `PAUSE_OFF` events (Escape key)
- **Options**: Inventory, Team, Save, Settings, Exit
- **Input lock**: Selecting Inventory, Team, Save, or Settings locks pause-menu input. Exit emits `PAUSE_OFF` without locking input.
- **Save flow**: `PAUSE_SAVE_GAME` → `Progress.save()` → confirmation or error TextBox
- **Sub-menu**: `PAUSE_SUB_MENU_OPEN` / `PAUSE_SUB_MENU_CLOSE` prevents closing while sub-menu is open

### Behavior System

`scheduleTimeout()` (protected method on `GameObject`, tracked and auto-cleared on `destroy()`) underlies delayed actions. On top of it, [MovableObject](src/objects/MovableObject/MovableObject.ts) (not every `GameObject`) supports a sequenced patrol loop via `behaviorConfig: MovableObjectBehavior[]` in its constructor config.

- **Define**: Pass `behaviorConfig` array to `Npc`'s constructor (Hero explicitly omits it via `Omit<MovableObjectConfig, 'behaviorConfig'>`)
- **Completion**: An NPC emits `BEHAVIOR_END` with its ID after an individual walk or timed stand ends. `MovableObject` advances to the next behavior and wraps the sequence.
- **Usage**: NPCs use this for walk/stand/patrol behavior loops (see [Npc.ts](src/objects/Npc/Npc.ts))

### Battle, Combatant & TeamMembers (work in progress)

- **[Battle](src/objects/Battle/Battle.ts)**: Battle prototype — background sprite, opponent/player `Combatant[]` teams, `ArrowIndicator`, and an initial action selection box. Started via a `battle` entry in NPC dialogue; the chest JSON schema does not accept battles. Attack and item-use actions are placeholders, and validated rewards are not granted yet.
- **[Combatant](src/objects/Combatant/Combatant.ts)**: A single battle participant (hp/maxHp/xp/maxXp, `side: 'player' | 'opponent'`). Does **not** yet render on the battlefield — see [Known TODOs](#known-todos--blockers).
- **[TeamMembers](src/lib/TeamMembers/TeamMembers.ts)** (lib singleton): Placeholder API for party ordering. No gameplay flow populates the player team, and `add()` does not yet create complete member data.
- **[TeamScreen](src/objects/TeamScreen/TeamScreen.ts)**: Pause sub-menu that extends `MenuScreen`; currently shows only **Go back**.

### Menu System

- **[MenuScreen](src/objects/MenuScreen/MenuScreen.ts)** (abstract base): Shares keyboard navigation, scrolling, row rendering, and the Go back action between `InventoryScreen` and `TeamScreen`. Subclasses can override `drawRow()` or `onItemSelect()` for item-specific behavior.
- **[SelectionBox](src/objects/SelectionBox/SelectionBox.ts)**: Arrow-driven menu for preselected options, also extended by `TitleScreen` and `PauseMenu`. NPCs evaluate story flags once, when opening their choices.
- **[SettingsMenu](src/objects/SettingsMenu/SettingsMenu.ts)**: Pause-menu sub-screen that persists battle-animation and text-speed settings through `Game.updateSetting()`. Text speed is used by dialogue; the battle-animation setting is not consumed by battle logic yet. The menu extends `GameObject` directly, not `MenuScreen`.
- **[BoxBackdrop](src/objects/BoxBackdrop/BoxBackdrop.ts)**: Procedural 3×3 sprite compositor for UI box borders + tiled center, used by menus/dialogue boxes.
- **[ArrowIndicator](src/objects/ArrowIndicator/ArrowIndicator.ts)**: Directional pointer sprite used for menu selection. The battle prototype draws a pointer but does not implement team targeting.

### Interaction Base Classes

- **[InteractiveObject](src/objects/InteractiveObject/InteractiveObject.ts)**: Base for anything with dialogue (`interactionConfig`), used by `Npc` and `Chest`. `getContent()` resolves the active scenario via `StoryFlags.getRelevantScenario()`.
- **[MovableObject](src/objects/MovableObject/MovableObject.ts)**: Extends `InteractiveObject`; adds `facingDirection`, `destinationPosition`, `walkingSpeed`, and the optional patrol `behaviorConfig`. Shared base for `Hero` and `Npc` — see [Grid System](#grid-system) for `moveTowards`.
- **[Chest](src/objects/Chest/Chest.ts)**: Extends `InteractiveObject`; opens on interaction (frame swap via `GameRegistry.chestStatuses`), emits `HERO_OPENS_CHEST`, optionally removed after loot.
- **[LevelTile](src/objects/LevelTile/LevelTile.ts)**: Renders a single map tile (optionally animated) from `GameRegistry.tiles`; instantiated per-cell by `LevelBuilder`.

## Events vs Direct References

When should you use events vs direct function calls?

| Scenario                        | Use                                       | Reason                                                     |
| ------------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| Hero position changes           | Events: `HERO_POSITION`                   | Multiple objects need to know (Camera, NPC triggers, etc.) |
| Item pickup                     | Events: `HERO_COLLECTS_ITEM`               | LevelBuilder updates inventory/state; Hero handles the collection animation |
| Button click in local component | Direct call                               | Only affects that component                                |
| Level transition                | Events: `HERO_EXITS`                      | Multiple systems coordinate cleanup                        |
| Sprite animation frame change   | Direct call to `sprite.animations.play()` | Local to that GameObject                                   |
| Global flag update              | Direct call to `StoryFlags.add(flag)`     | Not event-driven by design                                 |

**Pattern**:

- **Broadcast events** for things that affect game state or multiple objects
- **Direct calls** for local object behavior
- **Avoid** circular event subscriptions (A triggers B which triggers A)

## Troubleshooting Guide

### Issue: Hero moves slowly or feels unresponsive

**Check**:

1. [Input.ts](src/lib/Input/Input.ts) - Check `HOLD_THRESHOLD` (120ms) and direction hold vs tap logic
2. [Hero.ts](src/objects/Hero/Hero.ts) - `destinationPosition` may be set to same as current position

**Solution**:

```typescript
// In Hero.step(), add logging
console.log(`Current: ${this.position.x}, Destination: ${this.destinationPosition.x}`);
```

### Issue: Sprite sheet shows wrong image

**Check**:

1. [GameRegistry.ts](src/lib/GameRegistry/GameRegistry.ts) - Is the sprite ID registered in `assets`?
2. [public/json/config/assets.json](public/json/config/assets.json) - Is the sprite defined there?
3. Frame indices in animation - Are they within sprite sheet bounds?

**Solution**:

```typescript
console.log(GameRegistry.assets.get('your-sprite-id'));
// The registered asset includes a resource whose image has already loaded.
```

### Issue: Animation stutters or loops wrong

**Check**:

1. Frame indices might repeat incorrectly
2. Duration too short or too long
3. Animation not transitioning properly

**Solution**:

```typescript
// Log the current animation frame and the frame rendered by the sprite
console.log(this.body.animations?.frame);
console.log(this.body.frame);
```

### Issue: Collision doesn't work

**Check**:

1. Set `isSolid = true` on blocking objects
2. Walls registered in level (`walls` array in the level JSON)
3. `Level.isWalkable()` ([Level.ts](src/objects/Level/Level.ts)) called with the correct cell coordinates

**Solution**:

```typescript
// In Level.ts, verify walls are set
console.log('Walls:', this.walls); // Set<GridCoords> of "x,y" grid cells
```

### Issue: Event subscribers not firing

**Check**:

1. Event name matches exactly (check the relevant feature's `*.constants.ts` file)
2. Subscriber created in `ready()`, not constructor
3. `caller` (second arg to `Events.on`) is `this` — required for auto-cleanup
4. Data format matches what emitter sends

**Solution**:

```typescript
// Events has no wildcard listener: subscribe to the exact event name
Events.on<CollectibleItemData>(HERO_COLLECTS_ITEM, this, (data) => {
  console.log('HERO_COLLECTS_ITEM', data);
});
```

### Issue: Memory leak or object doesn't cleanup

**Check**:

1. GameObject not calling `destroy()` or not removed from parent
2. Event subscribers not auto-cleaned

**Solution**:

```typescript
// GameObject.destroy() auto-unsubscribes all events
// Destroy the child to detach it and clean up its subscriptions
gameObject.destroy();
```

## Known TODOs & Blockers

These are documented TODOs in the codebase that may affect development:

| File                                                                 | Issue                                                             | Impact                                        | Status         |
| -------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------- | -------------- |
| [TeamMembers.ts](src/lib/TeamMembers/TeamMembers.ts)                 | Needs a registry of complete team member data                     | Party members are effectively hardcoded/empty | 📋 Enhancement |
| [Battle.ts](src/objects/Battle/Battle.ts)                            | Combatant movement, attack/item actions, and turn progression remain incomplete | Combat can't be driven through to completion  | 🚧 WIP         |
| [Combatant.ts](src/objects/Combatant/Combatant.ts)                   | Should carry full combat state and render on the battlefield      | Combatants are invisible during battle        | 🚧 WIP         |
| [InventoryScreen.ts](src/objects/InventoryScreen/InventoryScreen.ts) | Should draw item icon/quantity next to text                       | Inventory list is text-only                   | 📋 Enhancement |

## Testing Strategy

Tests run with **Vitest** (`happy-dom` environment, configured in [vite.config.ts](vite.config.ts)). Test files live next to the code as `*.test.ts` and are type-checked and linted with the rest of `src/`.

```bash
npm test          # single run (also used by CI)
npm run test:watch
```

**Imports**: The scene graph is assembled by `GameBootstrap`, not by the `Game` runtime singleton. Leaf modules that only need grid math or constants should import from `Game/game.utils` or `Game/game.constants` directly to avoid pulling in the runtime.

**Assertions**: Prefer observable behavior: `Input.getActionJustPressed()` and `direction` for keyboard input, `Inventory.getAll()` for inventory state, and Canvas draw coordinates for text rendering.

**Example test**:

```typescript
import { describe, it, expect } from 'vitest';
import { StoryFlags } from './StoryFlags';

describe('StoryFlags', () => {
  it('should add and detect a flag', () => {
    StoryFlags.add('talked_to_npc');
    expect(StoryFlags.has('talked_to_npc')).toBe(true);
  });
});
```

### Covered so far

Tests cover core lifecycle and rendering (`GameLoop`, `GameObject`, `Sprite`, `Camera`), events and input, grid and movement, level loading/building and schemas, registries and persistence, and feature behavior including `Hero`, `Npc`, `Battle`, selection boxes, inventory, and text rendering. Tests live alongside their implementations as `*.test.ts`.

Shared test fixtures live in [src/test/assetFixtures.ts](src/test/assetFixtures.ts). It provides a successfully loaded one-pixel image for asset-dependent tests and the common ASCII font map used by `Hero` and `Npc` tests; keep feature-specific registry and scene setup in the owning test files.

## TypeScript & Code Quality

### Strict Settings Enforced

- `strict: true` / `strictNullChecks` - All null/undefined safety
- `noUncheckedIndexedAccess` - Array and record lookups may be `undefined`; guard the value before using it instead of assuming the index exists
- `noUnusedLocals` / `noUnusedParameters` - Dead code detection
- `noImplicitReturns` - All code paths must return
- `noImplicitOverride` - Methods must explicitly use `override`
- `noPropertyAccessFromIndexSignature` / `noFallthroughCasesInSwitch` - stricter object/switch handling
- ESLint (`eslint.config.mjs`) additionally enforces: `@typescript-eslint/naming-convention` (private members require `_` prefix), `explicit-function-return-type`, `no-explicit-any`, `consistent-type-imports`, `prefer-readonly`, `curly`, `eqeqeq`

**When modifying code**: Clean up unused variables, add explicit return types, handle all cases.

### Naming Conventions

- **Classes**: PascalCase (`Hero`, `Npc`, `GameLoop`)
- **Functions/variables**: camelCase (`moveTowards`, `isWalkable`)
- **Constants**: UPPER_SNAKE_CASE (`GRID_SIZE`, `HERO_POSITION`)
- **Private members**: `_underscorePrefix` (required by ESLint — `@typescript-eslint/naming-convention`)

### File Naming

- **Classes**: `MyClass.ts`
- **Types**: `myClass.types.ts` (lowercase with `.types`)
- **Modules**: `myModule.ts` or `index.ts`
- **Constants**: `myConstants.ts` or `CONSTANT_NAME.ts`

### Imports Organization

Use type-only imports with `import type`. Follow the relative-import patterns used by neighboring modules, and let the configured Prettier organize-imports plugin and ESLint formatting rules apply consistently; do not add a separate manual ordering convention.

```typescript
import type { SomeType } from 'zod';
import { Events } from '../../lib/Events';
import { HERO_POSITION } from '../Hero';
import { GameObject } from './GameObject';
import type { MyThingConfig } from './myThing.types';
```

## Common Patterns to Follow

### 1. GameObject Lifecycle Pattern

```typescript
export class MyThing extends GameObject {
  private _state = 'idle';

  override ready(): void {
    // Setup events, animations, initial state
    Events.on(SOME_EVENT, this, () => this._onEvent());
  }

  override step(delta: number): void {
    // Update state, move, animate — reach shared state via singletons, no root param
    if (this._state === 'moving') {
      // ...
    }
  }

  override drawImage(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Draw at (x, y); GameObject.draw() already applied this.position.
  }

  private _onEvent(): void {
    this._state = 'idle';
  }
}
```

### 2. Type Safety Pattern

```typescript
// Always define types in .types.ts
export interface MyThingConfig extends GameObjectConfig {
  spriteId: string;
  data: Record<string, unknown>;
}

// Import types with `type` keyword
import type { MyThingConfig } from './myThing.types';
```

### 3. Event Communication Pattern

```typescript
// Emit event
Events.emit(MY_EVENT, { value: 42 });

// Listen in another object (requires 'this' for auto-cleanup on destroy)
Events.on(MY_EVENT, this, (data: { value: number }) => {
  console.log(data.value);
});
```

### 4. Child Component Pattern

```typescript
export class Container extends GameObject {
  ready() {
    const child = new SomeGameObject({/* config */});
    this.addChild(child);
  }
}
```

## Data Sources & Resources

### Constants

Events and constants are **scoped to their feature directory** — not centralized:

- [src/objects/Hero/hero.constants.ts](src/objects/Hero/hero.constants.ts) - Hero events
- [src/objects/Level/level.constants.ts](src/objects/Level/level.constants.ts) - Level events
- [src/objects/TextBox/textBox.constants.ts](src/objects/TextBox/textBox.constants.ts) - Dialogue events
- [src/objects/PauseMenu/pauseMenu.constants.ts](src/objects/PauseMenu/pauseMenu.constants.ts) - Pause events
- [src/objects/MovableObject/movableObject.constants.ts](src/objects/MovableObject/movableObject.constants.ts) - Behavior end / lock-source events
- [src/lib/StoryFlags/StoryFlags.ts](src/lib/StoryFlags/StoryFlags.ts) - Global story-flag state and scenario selection
- [public/json/config/items.json](public/json/config/items.json) - Item definitions (loaded into `GameRegistry.items`, no more `itemsRegistry.ts`)
- [src/types/directions.ts](src/types/directions.ts) - Direction constants (`DIRECTIONS`, `Directions`)

### Helpers

- [src/lib/Game/game.utils.ts](src/lib/Game/game.utils.ts) - Grid/pixel conversions
- [src/lib/Text/text.utils.ts](src/lib/Text/text.utils.ts) - Sprite-text width calculation and line/word wrapping
- [src/objects/LevelBuilder/levelBuilder.utils.ts](src/objects/LevelBuilder/levelBuilder.utils.ts) - `gridKeyToCell()` converts schema-validated grid keys; `createLevelObject()` builds objects from validated level data
- [src/objects/BoxBackdrop/boxBackdrop.utils.ts](src/objects/BoxBackdrop/boxBackdrop.utils.ts) - `createBackdropFrames()` constructs the typed 3×3 backdrop sprite tuple

### Singletons

- `Events` ([src/lib/Events/Events.ts](src/lib/Events/Events.ts)) - Global event bus
- `Game` ([src/lib/Game/Game.ts](src/lib/Game/Game.ts)) - Shared input, active level, canvas dimensions, and settings; startup is handled by `GameBootstrap`
- `GameRegistry` ([src/lib/GameRegistry/GameRegistry.ts](src/lib/GameRegistry/GameRegistry.ts)) - Central data registry (assets, levels, items, tiles, animations, etc.)
- `GameLoader` ([src/lib/Loaders/GameLoader.ts](src/lib/Loaders/GameLoader.ts)) - Orchestrates config/level loading + validation into `GameRegistry`
- `StoryFlags` ([src/lib/StoryFlags/StoryFlags.ts](src/lib/StoryFlags/StoryFlags.ts)) - Game state flags
- `Inventory` ([src/lib/Inventory/Inventory.ts](src/lib/Inventory/Inventory.ts)) - Item collection
- `Progress` ([src/lib/Progress/Progress.ts](src/lib/Progress/Progress.ts)) - Save/load through `Storage`
- `LevelStateManager` ([src/lib/LevelStateManager/LevelStateManager.ts](src/lib/LevelStateManager/LevelStateManager.ts)) - Per-level object state
- `TeamMembers` ([src/lib/TeamMembers/TeamMembers.ts](src/lib/TeamMembers/TeamMembers.ts)) - Party member tracking for Battle (WIP)

### Debugging Tips

### Logging Position/State

```typescript
override step(delta: number): void {
  console.log(`Hero at (${this.position.x}, ${this.position.y})`);
}
```

### Visual Debug (Collision Boxes)

Add to `drawImage()`:

```typescript
if (this.isSolid) {
  ctx.strokeStyle = 'red';
  ctx.strokeRect(x, y, 16, 16);
}
```

### Event Debugging

`Events` has no wildcard listener. Subscribe to a specific event, or temporarily log `eventName` and `value` in `Events.emit()` to trace every emitted event:

```typescript
Events.on<Vector2>(HERO_POSITION, this, (position) => {
  console.log('HERO_POSITION', position.x, position.y);
});
```

## Common Mistakes to Avoid

1. **Forgot `type` keyword**: Always use `import type { ... }` for types
2. **Wrong Events API**: Use `Events.on(event, this, cb)` with `this` as caller — not `Events.instance.on(event, cb)`
3. **Wrong events import**: Import event constants from the feature's `*.constants.ts`, not a central `events.ts`
4. **Hardcoded pixel positions**: Pass grid units as `GameObject` constructor `x/y`; use pixels for sprite offsets and frame sizes.
5. **Mixing coordinate units**: Level JSON, constructor `x/y`, save positions, walls, and spatial lookups use grid units; runtime positions use pixels. Use exact or containing-cell conversion as appropriate.
6. **Forgetting `.types.ts`**: Always extract types to separate file
7. **Non-deterministic logic**: Fixed timestep expects reproducible behavior; use fixed deltas
8. **Memory leaks**: Event auto-cleanup requires `caller` (pass `this`), but also ensure `destroy()` is called on removed children
9. **Private field naming**: Private members MUST use `_` prefix (enforced by ESLint `@typescript-eslint/naming-convention`)
10. **Drawing outside bounds**: Check camera viewport before rendering expensive objects

## Where to Make Changes

### For Bug Fixes

- Check [Hero.ts](src/objects/Hero/Hero.ts) for movement issues
- Check [Npc.ts](src/objects/Npc/Npc.ts) for dialogue problems
- Check [Level.ts](src/objects/Level/Level.ts) for level/collision issues

### For New Features

- **New game object**: Add in [src/objects/](src/objects/)
- **New animation**: Add keyframes to [public/json/config/animations.json](public/json/config/animations.json) (no per-object animation file anymore)
- **New event**: Define in the feature's `*.constants.ts` and emit/listen as needed
- **New level**: Create JSON in `public/json/levels/{levelId}.json`, add the ID to [public/json/config/levelsIds.json](public/json/config/levelsIds.json)

### For Optimization

- Profile rendering in [Main.ts](src/objects/Main/Main.ts) draw method
- Check collision detection via `Level.isWalkable()` ([Level.ts](src/objects/Level/Level.ts))
- Optimize sprite batching in [Sprite.ts](src/objects/Sprite/Sprite.ts)

## Architecture Documentation

For deeper architectural details (MovableObject inheritance decisions, data flow examples, decoration tiling constraints), see [ARCHITECTURE.md](ARCHITECTURE.md).
