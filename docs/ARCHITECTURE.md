# Anchor Seed — Phase 2: Game Architecture

## Module Overview

```text
js/
├── main.js                   # Bootstrap: creates EventBus & wires modules
├── core/
│   ├── config.js             # Global constants & game states
│   ├── eventBus.js           # Pub/sub EventBus + canonical EVENTS catalog
│   ├── seed.js               # Anchor Seed PRNG (FNV-1a + Mulberry32)
│   ├── utils.js              # Reusable math, collision & ID helpers
│   └── game.js               # Game Engine loop, state machine & coordination
├── entities/
│   ├── player.js             # Player entity (movement, bounds, health, events)
│   └── worldObject.js        # Reusable base class for anchor/collectible/obstacle/portal
├── world/
│   └── environment.js        # World bounds, obstacles, modifiers & collision queries
├── level/
│   ├── levels.js             # Definitions for Levels 1, 2, and 3
│   └── levelManager.js       # Builds Environment & WorldObjects from level definitions
├── rendering/
│   └── renderer.js           # Pure Canvas 2D snapshot renderer
├── input/
│   └── input.js              # Keyboard / pointer state manager
└── assets/
    └── assetManager.js       # Async image, audio & JSON loader/cache
```

## Communication Architecture

All runtime communication flows through the shared `EventBus` (no direct circular imports between entities, levels, and UI):

- **Game Engine (`Game`)** → updates `Player` and `Environment` each frame, checks interactions, listens for `LEVEL_COMPLETED`, emits `GAME_STATE_CHANGED`.
- **Player (`Player`)** → reads normalized move vector from `InputManager` (passed by `Game`), resolves against `Environment`, emits `PLAYER_MOVED` / `PLAYER_DAMAGED`.
- **Objects (`WorldObject`)** → expose `getBounds()`, `update(dt)`, and `onInteract(player, eventBus)`. Emit `OBJECT_COLLECTED` or `OBJECT_INTERACTED`.
- **Environment (`Environment`)** → enforces world bounds, holds static/dynamic obstacles, exposes `resolveEntityPosition(entity)` and emits `ENVIRONMENT_COLLISION`.
- **Renderer (`Renderer`)** → stateless consumer that draws the current `{ level, environment, player, state, fps }` snapshot.

## Canonical Event Names

| Event | Payload | Emitter |
|---|---|---|
| `game:state-changed` | `{ state }` | `Game` |
| `level:loaded` | `{ index, name, seed }` | `LevelManager` |
| `level:completed` | `{ index }` | `Game` |
| `player:moved` | `{ x, y }` | `Player` |
| `player:damaged` | `{ amount, health }` | `Player` |
| `object:collected` | `{ object }` | `WorldObject` |
| `object:interacted` | `{ object, player }` | `WorldObject` |
| `environment:collision` | `{ entity, obstacle }` | `Environment` |

## Three-Level Progression

1. **Level 1 — Root Sanctuary**: Calm calibration zone with open space, low obstacle count, and 4 anchor nodes to collect.
2. **Level 2 — Signal Drift**: Tighter corridors, moving drift obstacles, higher speed modifier, and 6 anchor nodes.
3. **Level 3 — Core Convergence**: Dense obstacle matrix, reduced friction drift feel, and 8 anchor nodes unlocking the final portal.

## Naming Conventions

- **Files**: `camelCase.js` (e.g., `levelManager.js`, `worldObject.js`, `eventBus.js`).
- **Classes**: `PascalCase` (e.g., `Game`, `Player`, `WorldObject`, `Environment`).
- **Functions & methods**: `camelCase` verbs (e.g., `loadLevel`, `intersectsAABB`, `getMoveVector`).
- **Constants & enums**: `UPPER_SNAKE_CASE` (e.g., `CONFIG`, `EVENTS`, `OBJECT_TYPES`).
- **Private fields/methods**: leading underscore (e.g., `_listeners`, `_resetPlayer`).
- **Events**: lowercase `domain:action` kebab-case (e.g., `player:moved`).
