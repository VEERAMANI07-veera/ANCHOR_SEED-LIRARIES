# Anchor Seed — Phase 1: Project Initialization

Modular HTML5 / CSS3 / JavaScript (ES Modules) game foundation with a deterministic **Anchor Seed** PRNG library and clean separation of concerns.

## Directory Structure

```text
c:\Game
├── index.html                 # Entry HTML with canvas & HUD overlay
├── css/
│   └── style.css              # Responsive dark UI, HUD & overlay styles
├── js/
│   ├── main.js                # App bootstrap wiring all modules together
│   ├── core/
│   │   ├── config.js          # Centralized constants & game states
│   │   ├── seed.js            # Anchor Seed library (FNV-1a hash + Mulberry32 PRNG)
│   │   └── game.js            # Game loop, simulation state & FPS tracking
│   ├── rendering/
│   │   └── renderer.js        # Canvas 2D rendering pipeline
│   ├── input/
│   │   └── input.js           # Keyboard & pointer input manager
│   ├── level/
│   │   └── levelManager.js    # Level loading, resets & seeded layout generation
│   └── assets/
│       └── assetManager.js    # Async image, audio & JSON asset loader/cache
└── assets/
    ├── images/                # Sprites & textures
    ├── audio/                 # Sound effects & music
    └── data/                  # Level definitions & JSON configs
```

## Running Locally

Because ES modules require HTTP rather than `file://`, serve the project folder with any local static server:

```powershell
# Using Python
python -m http.server 8000

# Or using Node (npx)
npx serve .
```

Then open `http://localhost:8000` in your browser.

## Controls

- **Enter / Space** (or click **Start Game**): Start
- **WASD / Arrow Keys**: Move
- **P**: Pause / Resume
