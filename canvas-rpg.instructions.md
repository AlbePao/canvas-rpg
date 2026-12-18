---
applyTo: 'src/**/*.ts'
---

# Canvas RPG - TypeScript Instructions

You are an expert in TypeScript, game development, and 2D Canvas graphics. Write functional, maintainable, and performant game code following Canvas RPG conventions.

## TypeScript Fundamentals

- **Strict mode**: All code must pass `strict: true` TypeScript checking
- **Checked indexed access**: `noUncheckedIndexedAccess` is enabled; treat array and record lookups as potentially `undefined` and narrow them with explicit guards before use
- **No `any` type**: Use `unknown` for uncertain types, let inference work otherwise
- **Explicit returns**: All functions must have explicit return type annotations
- **No unused code**: Remove unused variables, parameters, and imports (enforced by linter)
- **Prefer `const`**: Use `const` by default; use `let` only when reassignment is necessary
- **Type imports**: Always use `import type { ... }` for types and interfaces

## Architecture & Entity System

See [AGENTS.md](AGENTS.md#core-game-loop) for complete architecture overview.

**Quick reference**: The game uses an **ECS-inspired GameObject hierarchy** with a fixed `1000 / 60` ms update timestep. Override `ready()` for one-time setup, `step(delta)` for each simulation update (no `root`/`Main` argument), and `drawImage()` for rendering as needed. Rendering runs separately from fixed updates.

Key principles:

- Composition over inheritance: nest GameObjects via `addChild()`
- Deterministic gameplay: same inputs = same outputs
- Grid-based movement: level JSON, `GameObject` constructor `x/y`, saved positions, walls and spatial lookups use grid units; runtime positions use logical pixels. `GameObject` converts constructor coordinates once. Use `pixelsToGridCellExact` or `pixelsToContainingCell` from `game.utils` as appropriate.
- Hero spawn: pass `heroStartPosition` in grid units to `LevelBuilder` when overriding `heroDefaultPosition`; do not store spawn coordinates on the base `Level`.
- Movable-object destinations: `Hero` and `Npc` must set movement targets through `MovableObject.setNewDestination()` so the level spatial grid reserves the target cell before pixel interpolation. Do not mutate `destinationPosition` directly.
- Independent movement locks: `MovableObject` tracks battle, cutscene, and pause with separate reasons, and tracks each text box and screen transition by instance; movement and body animation resume only after all active locks clear.
- Event-driven communication: use `Events.on(eventName, this, callback)` — requires `this` as caller for auto-cleanup
- Data-driven config: assets/animations/items/levels live in `public/json/config/` and `public/json/levels/`, validated by Zod schemas in `src/lib/GameSchemas/` and loaded into `GameRegistry`

## File Organization

### Naming Conventions

- **Classes**: PascalCase file names matching class name (`Hero.ts`)
- **Types/Interfaces**: Separate `.types.ts` file with lowercase prefix (`hero.types.ts`)
- **Constants**: UPPER_SNAKE_CASE in constants files (`GRID_SIZE`, `HERO_WALK_SPEED`)
- **Helpers/Utilities**: Put reusable feature helpers in a corresponding `.utils.ts` file (`levelBuilder.utils.ts`); keep class-specific behavior in the class
- **Private members**: `_underscorePrefix` (required — enforced by ESLint `@typescript-eslint/naming-convention`)

### Directory Structure

```
src/objects/MyObject/
  ├── index.ts                 # Re-exports MyObject and types
  ├── MyObject.ts              # Main class definition
  ├── myObject.types.ts        # MyObjectConfig, MyObjectState, etc.
  └── myObject.constants.ts    # Feature-scoped constants/events, when needed
```

### Import Organization

Follow the repository's existing relative-import conventions and use `import type` for type-only dependencies. Prettier's organize-imports plugin and ESLint are the authoritative automated formatting checks; do not hand-sort imports into a separate convention.

```typescript
import { Events } from '../../lib/Events';
import { GameObject } from '../../lib/GameObject';
import { HERO_POSITION } from '../Hero/hero.constants';
import type { HeroConfig } from './hero.types';
```

Animation patterns belong in `public/json/config/animations.json` and are accessed through `GameRegistry`; do not add per-object TypeScript animation files.

## GameObject Implementation

See [AGENTS.md - Adding Game Content](AGENTS.md#adding-game-content) for comprehensive examples and patterns.

**Quick checklist** for every GameObject:

1. ✅ Define config type in `.types.ts` extending `GameObjectConfig`
2. ✅ Override only the lifecycle hooks the object needs
3. ✅ Pass the owning object to event subscriptions and destroy it when removed; `destroy()` unsubscribes its listeners and clears its scheduled timeouts
4. ✅ Keep level and constructor coordinates in grid units; `GameObject` converts them to pixels. Asset frame sizes and offsets use image pixels.
5. ✅ Set `isSolid = true` only if object blocks movement

See [AGENTS.md - Grid System](AGENTS.md#grid-system) for position and movement patterns.
See [ARCHITECTURE.md](ARCHITECTURE.md) for draw-layer and decoration-rendering constraints.

## Performance & Optimization

See [AGENTS.md - Troubleshooting Guide](AGENTS.md#troubleshooting-guide) for detailed strategies.

**Key principles**:

- Keep per-frame work cheap; general viewport culling is not currently implemented
- Use `Level.isWalkable(cell)` for collision and `Level.getFirstInteractableAt(cell)` for hero interactions. Both take grid cells; tile sprites are not indexed as occupants.
- Reuse preloaded assets: read `GameRegistry.assets.get(id)` and create sprites with `Sprite.fromAsset()`. Only levels are fetched on demand; image assets are ready when registered.
- Profile rendering: monitor `Main.ts` draw performance
- Avoid allocations: reuse Vector2 instances when possible

## Code Quality Checklist

Before committing code:

- ✅ TypeScript checks and production build pass (`npm run build`)
- ✅ ESLint checks pass (`npm run lint`)
- ✅ No unused variables or imports
- ✅ All functions have explicit return types
- ✅ Guard array and record lookups to satisfy `noUncheckedIndexedAccess`
- ✅ Pass `this` as the `Events.on()` caller for automatic cleanup when the GameObject is destroyed
- ✅ Use explicit units: `gridUnitsToPixels(n)` for grid dimensions; UI and sprite offsets may use logical/image pixels
- ✅ All types extracted to `.types.ts` file
- ✅ Deterministic gameplay (no time-dependent logic)
- ✅ Memory leaks addressed (event cleanup, child disposal)

## Debugging & Troubleshooting

See [AGENTS.md - Troubleshooting Guide](AGENTS.md#troubleshooting-guide) for comprehensive issue diagnosis and solutions.

**Quick reference**:

- **Movement issues**: Check `Input.ts` (`HOLD_THRESHOLD`, hold vs tap logic), `Hero.ts` (`destinationPosition`)
- **Sprite problems**: Verify sprite ID exists in `GameRegistry.assets` / [public/json/config/assets.json](public/json/config/assets.json), check frame indices bounds
- **Event not firing**: Confirm event name in the feature's `*.constants.ts`, subscriber in `ready()` (not constructor), `this` passed as caller
- **Memory leaks**: Ensure `destroy()` called, event subscribers cleaned up
- **Collision issues**: Check `isSolid = true`, walls in level JSON, `Level.isWalkable()` ([src/objects/Level/Level.ts](src/objects/Level/Level.ts)) logic

## Where to Find Things

| Need                | Location                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Full architecture   | [AGENTS.md](AGENTS.md)                                                                                                 |
| GameObject examples | [AGENTS.md - Adding Game Content](AGENTS.md#adding-game-content)                                                       |
| Event constants     | Feature's `*.constants.ts` (e.g., [hero.constants.ts](src/objects/Hero/hero.constants.ts))                             |
| Level structure     | [public/json/levels/](public/json/levels/) (validated by [levelMap.schema.ts](src/lib/GameSchemas/levelMap.schema.ts)) |
| Story flags         | [src/lib/StoryFlags/StoryFlags.ts](src/lib/StoryFlags/StoryFlags.ts)                                                     |
| Animations          | [public/json/config/animations.json](public/json/config/animations.json) (data-driven, no per-object animation file)   |
