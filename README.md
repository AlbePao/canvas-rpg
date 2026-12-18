# Canvas RPG

A 2D role-playing game built with TypeScript, the HTML5 Canvas API, and Vite.
The project does not use a game engine. Gameplay is grid-based, uses 16-pixel
cells, and is driven by JSON configuration and level data.

## Features

- Fixed-timestep game loop with Canvas 2D rendering
- Grid-based exploration, collision detection, and camera follow
- Hero and NPC movement with interactions, dialogue, and story flags
- Collectible items, inventory, chests, menus, settings, and save data
- Data-driven assets, animations, items, tiles, and levels
- Zod validation for configuration and level JSON files
- On-demand level loading and screen transitions
- A turn-based battle prototype (combat actions and combatant rendering are
  still in progress)

## Requirements

- Node.js 22 LTS (22.13 or newer, as required by the lint tooling)
- npm

## Getting started

Install dependencies and start the Vite development server:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite in a browser.

## Available scripts

| Command              | Description                              |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Start the Vite development server        |
| `npm run build`      | Type-check and create a production build |
| `npm run preview`    | Preview the production build locally     |
| `npm run lint`       | Run ESLint on the source code            |
| `npm run lint:fix`   | Automatically fix supported lint issues  |
| `npm test`           | Run the Vitest suite                     |
| `npm run test:watch` | Run Vitest in watch mode                 |

## Controls

| Action                           | Keys                 |
| -------------------------------- | -------------------- |
| Move the hero and navigate menus | Arrow keys or `WASD` |
| Interact or confirm              | `Enter` or `Space`   |
| Open or close the pause menu     | `Escape`             |
| Go back in supported menus or leave a battle | `Q`     |

## Architecture

The application starts in [`src/main.ts`](src/main.ts), which calls
`startGame()` from [`GameBootstrap.ts`](src/lib/Game/GameBootstrap.ts). The
bootstrap configures the `Game` singleton, loads and validates configuration,
preloads the initial levels, creates the canvas and `Main` scene, then starts
the game loop.

```text
main.ts
  -> startGame() / GameBootstrap
    -> GameLoader -> ConfigLoader / LevelLoader -> GameRegistry
    -> GameLoop -> Main
      -> TitleScreen -> LevelBuilder
        -> Level, Hero, NPCs, items, tiles, and UI
```

Key systems include:

- **Game loop:** `GameLoop` schedules updates and rendering using
  `requestAnimationFrame`. Updates use fixed 60 Hz simulation steps;
  rendering runs once per browser animation frame.
- **Game objects:** Objects follow the `ready()` → `step()` → `drawImage()`
  lifecycle and are composed through parent/child relationships.
- **Events:** The shared event bus coordinates movement, interactions, level
  changes, dialogue, menus, and transitions.
- **Movement:** Hero and NPCs move on the grid and interpolate pixel
  positions between destination cells.
  `Level.isWalkable(cell)` checks both walls and registered solid occupants.
  `MovableObject` reserves each destination in the level spatial grid through
  `setNewDestination()` before interpolation; do not modify that target
  directly. Level JSON and spatial lookups use grid cells. `GameObject`
  constructor `x/y` use grid units; runtime positions and sprite asset sizes
  and offsets use logical pixels.
- **Persistence:** `Progress` uses the asynchronous `Storage` API. It defaults
  to browser `localStorage` and also supports `sessionStorage` and `indexedDB`;
  choose the backend in `src/lib/Storage/storage.constants.ts`. Switching
  backends does not migrate existing data. Saving during a step records the
  last cell reached, not a fractional position or the reserved destination.
- **Shared state:** Inventory, story flags, and per-level object state are
  managed by dedicated library singletons.

TypeScript's strict checks include `noUncheckedIndexedAccess`, so array and
record lookups are treated as potentially missing and must be guarded.

For deeper architectural details, see
[`ARCHITECTURE.md`](ARCHITECTURE.md) and [`AGENTS.md`](AGENTS.md).

## Data and game content

The project keeps game content separate from TypeScript code:

- [`public/json/config/`](public/json/config/) contains global configuration
  for assets, animations, items, frame maps, tiles, and level IDs.
- [`public/json/levels/`](public/json/levels/) contains one JSON file per level,
  including tiles, walls, the default hero position, and game objects.
- [`public/sprites/`](public/sprites/) contains sprite sheets and image assets.

`ConfigLoader` and `LevelLoader` fetch and validate JSON data with the schemas
in [`src/lib/GameSchemas/`](src/lib/GameSchemas/). Validated data is exposed
through `GameRegistry`. Global image assets are loaded at startup, before
sprites are created. Level JSON is loaded separately: startup preloads the
levels offered by the title screen and their direct exits; during play, the
cache retains the active map, its direct exits, and the previous map when
entering through an exit. Level positions, tile and wall keys, and exit destinations are
integer grid cells, including negative cells. Tile and wall keys use canonical
integer strings such as `"1,-2"`: leading zeros and `-0` are not allowed.
NPC walk `speed` is a multiplier of the default speed. Animation `duration`
and keyframe `time` values are in milliseconds. Pixel-based sprite frame sizes and offsets belong to
asset configuration, not level JSON. Asset frame sizes and decoration sizes
must be positive; decoration sizes are whole grid units. Sprite offsets may
be negative or zero.

New Game uses the first ID in `levelsIds.json` and that map's default hero
position. When restoring a save, entering through an exit, or returning from
a battle, `LevelBuilder` takes the relevant grid cell as a spawn override.

### Adding a level

1. Create a JSON file in [`public/json/levels/`](public/json/levels/).
2. Add its ID to [`public/json/config/levelsIds.json`](public/json/config/levelsIds.json).
3. Ensure referenced asset, tile, decoration, item, and destination-level IDs
   exist in the corresponding configuration files.

## Project structure

```text
src/
  lib/       Shared systems: game loop, input, events, loaders, registries, and state
  objects/   Game scenes and objects: hero, levels, NPCs, menus, dialogue, and more
  types/     Shared TypeScript types
public/
  json/      Configuration and level data
  sprites/   Graphics and sprite sheets
```

## Project status

Exploration, levels, interactive objects, menus, dialogue, inventory, and
local save data are implemented. In the inventory, **Throw** removes one
unit; **Use** is a placeholder.

Battles can be entered and exited, but attacks, item use, combatant rendering,
turn progression, and reward delivery are not implemented. The Team menu
currently shows only **Go back**. The **Battle animations** setting is saved
but does not yet affect gameplay.
