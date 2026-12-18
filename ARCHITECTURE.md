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
- `override ready()`: subscribes to battle, cutscene, pause, text-box, and screen-transition start/end events, sets the initial facing animation, and starts the optional behavior loop. `Level.addChild()` registers the initial spatial position before the first frame; `setNewDestination()` updates the spatial grid as movement starts. Battle, cutscene, and pause use separate lock reasons, while each text box and transition is tracked by instance. Movement and `body.animations` resume only after every active lock has cleared. Subclasses MUST call `super.ready()` first.
- `protected changeFacingDirection(direction)`: updates `facingDirection` + plays the matching standing-direction animation
- `protected createShadowSprite(id)`: shared shadow Sprite factory using the frame size and pixel offset of the `shadow` asset in `assets.json` (currently 32x32 at `(-8,-19)`)

`Hero` and `Npc` share this spatial reservation and lock behavior, but keep their movement drivers distinct: the Hero responds to player input, while the NPC advances its configured `walk`/`stand` behavior sequence. NPC walk speed is a multiplier of `DEFAULT_WALKING_SPEED`.

The movement locks and `Main` listen for cutscene events, but no current gameplay flow emits them.

**Inheritance direction decision**: `MovableObject extends InteractiveObject` (not the reverse) so that `Chest` (which extends `InteractiveObject` directly, and is stationary) is NOT polluted with movement fields. Tradeoff: `Hero` inherits dialogue capability (`getContent()`) it doesn't use, but doesn't need to pass a dummy `interactionConfig` anymore — `interactionConfig` is optional on `InteractiveObjectConfig` and defaults to empty content.

Npc keeps its own `_isWalking` field and `step()`/`startBehavior()` methods. NPC patrols still differ from the hero's input-driven `tryMove()` even though they share cell and animation lookup. Each dialogue now captures its own pending reward and matches close events by instance.

## Data Flow Examples

### On-demand Map Loading

1. Startup loads global configuration, then preloads the saved level (when available) and the first registered level ID for New Game, together with each map referenced by their `Exit` objects. `GameRegistry.getFirstLevelId()` supplies the latter; `hasLevelId(id)` checks whether a saved level ID is registered.
2. Before building the selected map, `GameLoader.retainLevelNeighborhood(destinationLevelId, previousLevelId?)` ensures the destination and its direct exits are loaded. The cache drops unrelated maps only after loading succeeds. An exit also passes the map just left; entering from the title screen does not.
3. `LevelLoader` validates every fetched map using the configured level schema and coalesces concurrent requests for the same map.

Configuration schemas require the base assets, positive integer frame counts when provided, and integer frame indices. Before images are loaded, item, tile, and character frame indices are checked against the `items`, `tileset`, and `font` assets respectively. An asset without `vFrames` has no declared upper frame bound, matching `Sprite`.

Global images load before registration. `Sprite.fromAsset()` inherits sheet dimensions and the pixel offset; constructors override only the geometry they need. For example, `LevelTile` uses the sheet dimensions but clears the offset to align with the map grid, and `Decoration` specifies the crop, sheet-cell stride, and bottom anchor separately.

### Player Input → Movement

1. `Input` exposes held directions after the hold threshold; a short directional press emits `DIRECTION_TAP` on release.
2. The hero handles a tap through the event and reads the held direction during its fixed update.
3. Before moving, the hero checks `Level.isWalkable(cell)`. The level checks walls and registered solid occupants for that cell; callers do not supply objects to ignore.
4. `moveTowards()` smoothly interpolates position
5. Emits `HERO_POSITION` in world pixels on movement and `HERO_ENTERS_CELL` in grid cells on arrival

The spatial index reserves the destination cell while the visible position
interpolates in pixels. Saving mid-step records the last reached cell, including
when travelling toward negative coordinates. On reload, movement restarts from
that cell. `LevelBuilderConfig.heroStartPosition` overrides the map's
`heroDefaultPosition` for saved games, exits, and battle return. The builder
uses the chosen cell to construct the hero and resolve NPC spawn overlaps;
the base `Level` does not store a separate spawn position. `GameObject`
constructor `x/y` are grid units and are converted
to pixel positions once in the base constructor. Level JSON uses grid
coordinates; sprite asset frame sizes and offsets remain in pixels.

### Hero Action → Dialogue

1. Hero presses Space or Enter; `step()` checks the adjacent position and emits `HERO_REQUESTS_ACTION` for the object there.
2. The NPC or chest listener resolves its content using `InteractiveObject.getContent()` and `StoryFlags.getRelevantScenario()`.
3. An NPC applies the content's flag when the dialogue starts and gives a configured item when its text box closes. `Main` displays the text box on `TEXT_BOX_OPEN`.
4. For an NPC's options, `TEXT_BOX_END` opens the selection box after the text is displayed. The chosen option applies its flag and response; its item is collected when the response closes, or immediately if there is no response.
5. For a battle, confirming the text box starts a screen transition and then the battle.

### Level Transition

1. The hero reaches an `Exit` cell. The exit listens to `HERO_ENTERS_CELL` and emits `HERO_EXITS` with `newLevelId` and `newHeroPosition`.
2. The current level starts a screen transition. Once the overlay is opaque, it awaits the destination neighborhood, builds the new level at `newHeroPosition`, and emits `CHANGE_LEVEL`.
3. `Main` destroys the old level and attaches the new one; `Camera` centers on the new hero. If loading fails, the current scene stays active, the error is logged, and the transition still fades out.

Variants share CSS keyframes in [style.css](src/style.css); the duration per phase is 0 ms for `none`, 200 ms for `fadeWhite`, and 300 ms for `fadeBlack`. Successful or failed callbacks are followed by overlay removal when fade-out ends.

### Battle Start and Return

1. An interaction with a configured `battle` starts a screen transition and dynamically imports the `Battle` module before creating the battle.
2. `Main` saves the current level ID and the hero's grid position and facing direction, then destroys the current level instance.
3. `Battle.ready()` opens the initial action selection box. `Flee` emits `BATTLE_END` directly; `Q` starts a transition and sets the configured story flag, if present, before emitting the same event. `Main` then rebuilds the level at the previously captured hero position and direction.
4. Attack and item-use actions are placeholders. Combatants are not rendered, and configured rewards are not granted. The player team stays empty because no gameplay flow populates `TeamMembers`.

### Pause Menu

`Main` dynamically imports `PauseMenu` when `PAUSE_ON` is emitted, keeping the pause menu and its sub-screens out of the initial JavaScript chunk until the player opens the menu.

Menu text uses [text layout helpers](src/lib/Text/text.utils.ts) to measure rows
before drawing. `drawTextLine()` only renders; read the layout's `width` when
sizing a menu. `drawTextWord()` still returns the cursor advance for text that
is revealed one character at a time.

## Decorations bigger than 16x16 (GRID_SIZE)

- Decoration frame-map `baseFrame` identifies the bottom-left cell in the tileset, and `size` is measured in cells extending up and right. When `size` is omitted, the decoration occupies one cell. `frameOriginSize` keeps the crop aligned to the tileset's base cells; the artwork is anchored to its bottom row.
- Tall/wide decorations may also be composed from individually positioned `Upper`/`Middle`/`Lower` and `Left`/`Right` pieces when they need separate layers or collision.
- Collision only checks direct children of `Level` (top-level siblings) for `isSolid` at their registered cell — nested children inside a `Decoration` are invisible to collision. A multi-cell image does not automatically make every covered cell solid; add the necessary top-level colliders explicitly.
- `GameObject` draws children in two passes: `floor` in insertion order, then the remaining children sorted by layer precedence (`worldTop` last) and Y. `worldTop` guarantees precedence over the hero only when the item is a direct sibling of the hero at level scope. An upper piece inside a `Decoration` subtree cannot change its order relative to the hero.
- Within the same Y-sorted draw layer, children at the same Y are drawn in reverse insertion order. `floor` children are drawn first in insertion order, while `worldTop` children are drawn after Y-sorted children.
- `Main` reuses `GameObject`'s two draw lists, but splits its direct children into world and HUD passes. Both use insertion order. The camera transform only applies to the world pass.
- The shipped `treeSmGreen` is one 1×2 decoration anchored at its base. To draw a canopy independently, first define separate base and canopy keys in [decorationsFrameMap.json](public/json/config/decorationsFrameMap.json), then place the solid base at `(x, y)` and the non-solid `worldTop` canopy at `(x, y - 1)`.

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
