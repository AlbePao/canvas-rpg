# Canvas RPG - Deep Architecture Notes

This file covers implementation details and design decisions that are too deep for [AGENTS.md](AGENTS.md) but useful when working on the systems below. Start with AGENTS.md for the general architecture, data-driven config/level pipeline, and lifecycle basics — this file assumes that context.

## Hero & MovableObject Inheritance Decision

`src/objects/MovableObject/MovableObject.ts`: `abstract class MovableObject extends InteractiveObject`

Introduced to deduplicate identical logic between `Hero.ts` and `Npc.ts`. Houses:

- `facingDirection: Directions` (mutable, default `'down'`)
- `destinationPosition: Vector2` (exposed through a getter; call `setNewDestination()` to update the target and keep the level spatial grid synchronized)
- `protected abstract readonly body: Sprite` — subclasses must supply their own body sprite
- `protected isLocked` / `protected walkingSpeed` (mutable — Npc changes `walkingSpeed` per behavior)
- `setNewDestination(x, y)`: updates the active level's spatial grid immediately for its direct children; the object's rendered position then interpolates toward the reserved cell. The level handles initial registration and releasing the reserved cell on removal. Never mutate `destinationPosition` directly.
- `override ready()`: registers the initial spatial position and subscribes to battle, cutscene, pause, text-box, and screen-transition start/end events. Each lock source is tracked independently, so movement and `body.animations` resume only after every active lock has cleared. Subclasses MUST call `super.ready()` first.
- `protected changeFacingDirection(direction)`: updates `facingDirection` + plays the matching standing-direction animation
- `protected createShadowSprite(id)`: shared shadow Sprite factory using the frame size and pixel offset of the `shadow` asset in `assets.json` (currently 32x32 at `(-8,-19)`)

`Hero` and `Npc` share this spatial reservation and lock behavior, but keep their movement drivers distinct: the Hero responds to player input, while the NPC advances its configured `walk`/`stand` behavior sequence. NPC walk speed is a multiplier of `DEFAULT_WALKING_SPEED`.

**Inheritance direction decision**: `MovableObject extends InteractiveObject` (not the reverse) so that `Chest` (which extends `InteractiveObject` directly, and is stationary) is NOT polluted with movement fields. Tradeoff: `Hero` inherits dialogue capability (`getContent()`) it doesn't use, but doesn't need to pass a dummy `interactionConfig` anymore — `interactionConfig` is optional on `InteractiveObjectConfig` and defaults to empty content.

Npc keeps its own `_isWalking` field and `step()`/`startBehavior()` methods. NPC patrols still differ from the hero's input-driven `tryMove()` even though they share cell and animation lookup. Each dialogue now captures its own pending reward and matches close events by instance.

## Data Flow Examples

### On-demand Map Loading

1. Startup loads global configuration, then preloads the saved level (when available) and the New Game starting level, together with each map referenced by their `Exit` objects.
2. Entering a map loads its direct exits before creating the next level. The registry then retains the current map, the map just left, and the current map's exits; unrelated maps are removed.
3. `LevelLoader` validates every fetched map using the configured level schema and coalesces concurrent requests for the same map.

Configuration schemas require the base assets, positive integer frame counts when provided, and integer frame indices. Before images are loaded, item, tile, and character frame indices are checked against the `items`, `tileset`, and `font` assets respectively. An asset without `vFrames` has no declared upper frame bound, matching `Sprite`.

### Player Input → Movement

1. `Input.keydown` → direction queue updated
2. `Hero.step()` calls `tryMove()`
3. Next grid position calculated, checked against `Level.isWalkable()` (walls + solid objects)
4. `moveTowards()` smoothly interpolates position
5. Emits `HERO_POSITION` in world pixels on movement and `HERO_ENTERS_CELL` in grid cells on arrival

The spatial index reserves the destination cell while the visible position
interpolates in pixels. Saving mid-step records the last reached cell, including
when travelling toward negative coordinates. On reload, movement restarts from
that cell. `GameObject` constructor `x/y` are grid units and are converted
to pixel positions once in the base constructor. Level JSON uses grid
coordinates; sprite asset frame sizes and offsets remain in pixels.

### Hero Action → Dialogue

1. Hero presses Space or Enter; `step()` checks the adjacent position and emits `HERO_REQUESTS_ACTION` for the object there.
2. The NPC or chest listener resolves its content using `InteractiveObject.getContent()` and `StoryFlags.getRelevantScenario()`.
3. An NPC applies the content's flag when the dialogue starts and gives a configured item when its text box closes. `Main` displays the text box on `TEXT_BOX_OPEN`.
4. For an NPC's options, `TEXT_BOX_END` opens the selection box after the text is displayed. The chosen option applies its flag and response; its item is collected when the response closes, or immediately if there is no response.
5. For a battle, confirming the text box starts a screen transition and then the battle.

### Level Transition

1. Hero walks onto an `Exit` gameObject
2. `Exit` detects arrival via `HERO_ENTERS_CELL`, emits `HERO_EXITS` with `newLevelId`/`newHeroPosition`
3. Listener destroys the current `LevelBuilder` instance and creates `new LevelBuilder({ id: newLevelId })`
4. `Camera` resets position on `CHANGE_LEVEL`

### Battle Start and Return

1. An interaction with a configured `battle` starts a screen transition and dynamically imports the `Battle` module before creating the battle.
2. `Main` saves the current level ID and the hero's grid position and facing direction, then destroys the current level instance.
3. `Battle.ready()` opens the initial action selection box. Selecting `Flee` or pressing `Q` ends the battle; `Main` rebuilds the saved level state after `BATTLE_END`.
4. Attack and item-use actions are placeholders, and `Combatant` objects are not yet rendered. The current battle flow is a prototype, not a complete combat loop.

### Pause Menu

`Main` dynamically imports `PauseMenu` when `PAUSE_ON` is emitted, keeping the pause menu and its sub-screens out of the initial JavaScript chunk until the player opens the menu.

## Decorations bigger than 16x16 (GRID_SIZE)

- Decoration frame-map `baseFrame` identifies the bottom-left cell in the tileset, and `size` is measured in cells extending up and right. When `size` is omitted, the decoration occupies one cell. `frameOriginSize` keeps the crop aligned to the tileset's base cells; the artwork is anchored to its bottom row.
- Tall/wide decorations may also be composed from individually positioned `Upper`/`Middle`/`Lower` and `Left`/`Right` pieces when they need separate layers or collision.
- Collision only checks direct children of `Level` (top-level siblings) for `isSolid` at their registered cell — nested children inside a `Decoration` are invisible to collision. A multi-cell image does not automatically make every covered cell solid; add the necessary top-level colliders explicitly.
- The `worldTop` draw layer bucket only guarantees "always drawn above Hero" when the item is a top-level sibling of Hero in `Level`'s children (Level buckets `floor` → Y-sorted default → `worldTop`, drawn in that order). Nesting a `worldTop` child inside a `Decoration` only affects draw order within that Decoration's own subtree, NOT relative to Hero — so canopy/upper pieces must ALSO be separate top-level `Decoration` entries with `drawLayer: 'worldTop'` (non-solid, purely visual), not nested Sprite children.
- Within the same Y-sorted draw layer, children at the same Y are drawn in reverse insertion order. `floor` children are drawn first in insertion order, while `worldTop` children are drawn after Y-sorted children.
- Example (small tree = 2 tiles tall): base piece at (x,y) `key: treeSmGreenLower`, `isSolid: true`; canopy piece at (x, y-1) `key: treeSmGreenUpper`, `drawLayer: 'worldTop'`, no `isSolid`.

## Indexed Data and Validation

`tsconfig.json` enables `noUncheckedIndexedAccess`, so array indexes and
record-key lookups must account for a missing value. Guard accesses explicitly
and report violated invariants rather than assuming an index is valid.

The level schema validates serialized `"x,y"` grid keys. `LevelBuilder` keeps
validated wall keys unchanged and converts tile keys to cells with
`gridKeyToCell()` in `src/objects/LevelBuilder/levelBuilder.utils.ts`. Walls and spatial lookups
remain in cells; rendered positions are converted to pixels. `BoxBackdrop`
accepts logical-pixel dimensions and clips partial tiles. It keeps its fixed 3×3 frame collection
typed as the `BackdropFrames` tuple in `boxBackdrop.types.ts`, while
`createBackdropFrames()` in `boxBackdrop.utils.ts` constructs that tuple.

## Key Design Principles

- **Composition over inheritance**: Use GameObject nesting (`addChild()`)
- **Events over direct references**: Decouple systems via `Events`
- **Singletons for globals**: `GameRegistry`, `Events`, `StoryFlags`, `GameLoader`, `Inventory`, `Progress`, `Storage`
- **Save storage**: `Progress` and game settings use the asynchronous `Storage` API, configured via `STORAGE_BACKEND` in `src/lib/Storage/storage.constants.ts` as `localStorage` (default), `sessionStorage`, or `indexedDB`. The existing `saveData` and `gameSettings` keys are retained; changing backends does not migrate data. `clear()` clears the selected storage area, including game settings; IndexedDB uses a dedicated database. Browser storage errors propagate to the caller. Saves store only each inventory item's ID and quantity. Saves with full inventory records are rejected on load without deleting the stored data.
- **Fixed timestep**: Deterministic gameplay (16.67ms/frame)
- **Declarative animations**: `FrameIndexPattern` + `public/json/config/animations.json` define timing, not per-object TypeScript files
- **Grid-based spatial structure**: Simple collision detection via `Level.isWalkable()` (using `Set<GridCoords>` wall cells and solid objects in the spatial grid)
- **Data-driven over hardcoded**: assets/items/levels/animations are JSON validated by Zod (`GameSchemas`) and loaded into `GameRegistry` — see [AGENTS.md - Data-Driven Architecture](AGENTS.md#data-driven-architecture-configlevels)
