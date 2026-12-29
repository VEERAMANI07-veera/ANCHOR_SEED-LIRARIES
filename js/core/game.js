import { CONFIG } from "./config.js";
import { EVENTS } from "./eventBus.js";
import { Player } from "../entities/player.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";
import { SEED_TYPE_LIST, SeedLibrary } from "../systems/seedLibrary.js";
import { AnchorSystem } from "../systems/anchorSystem.js";
import { SeedMatchingSystem } from "../systems/seedMatching.js";
import { SoilSystem } from "../systems/soilSystem.js";
import { ResourceSystem } from "../systems/resourceSystem.js";
import { HazardSystem } from "../systems/hazards.js";
import { AudioSystem } from "../systems/audioSystem.js";
import { ParticleSystem } from "../systems/particleSystem.js";

const FIXED_STEP = 1 / CONFIG.TARGET_FPS;

/**
 * Core Game Loop & Simulation Controller.
 * Uses a fixed-timestep accumulator inside requestAnimationFrame for
 * smooth, deterministic simulation across varying refresh rates.
 */
export class Game {
  /**
   * @param {object} deps
   * @param {import("../rendering/renderer.js").Renderer} deps.renderer
   * @param {import("../input/input.js").InputManager} deps.input
   * @param {import("../level/levelManager.js").LevelManager} deps.levels
   * @param {import("../assets/assetManager.js").AssetManager} deps.assets
   * @param {import("./eventBus.js").EventBus} deps.eventBus
   * @param {(state: string, fps: number, levelIndex: number, seed: string) => void} [deps.onHudUpdate]
   */
  constructor({ renderer, input, levels, assets, eventBus, onHudUpdate }) {
    this.renderer = renderer;
    this.input = input;
    this.levels = levels;
    this.assets = assets;
    this.eventBus = eventBus;
    this.onHudUpdate = onHudUpdate || (() => {});

    this.state = CONFIG.GAME_STATE.MENU;
    this.rafId = null;
    this.lastTime = 0;
    this._accumulator = 0;
    this.fps = CONFIG.TARGET_FPS;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.elapsedTime = 0;
    this._pauseLatch = false;
    this._anchorLatch = false;
    this._matchLatch = false;
    this._seedKeyLatch = new Set();

    this.seedLibrary = new SeedLibrary(this.eventBus);
    this.anchorSystem = new AnchorSystem(this.eventBus);
    this.seedMatching = new SeedMatchingSystem(this.eventBus);
    this.soilSystem = new SoilSystem();
    this.resources = new ResourceSystem(this.eventBus);
    this.hazardSystem = new HazardSystem();
    this.audio = new AudioSystem();
    this.particles = new ParticleSystem();

    this.player = new Player({
      x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.SIZE / 2,
      y: CONFIG.CANVAS_HEIGHT / 2 - CONFIG.PLAYER.SIZE / 2,
      eventBus: this.eventBus,
    });

    this._onVisibilityChange = () => {
      if (!document.hidden) {
        this.lastTime = performance.now();
        this._accumulator = 0;
      }
    };

    this._bindEvents();
    this._loop = this._loop.bind(this);
  }

  _bindEvents() {
    document.addEventListener("visibilitychange", this._onVisibilityChange);

    this.eventBus.on(EVENTS.OBJECT_COLLECTED, ({ object }) => {
      if (object.type === OBJECT_TYPES.ANCHOR) {
        this.audio.playSeedCollect();
        this.particles.burst(object.x, object.y, object.color || "#79c0ff", 16, 110);
        this.resources.addSeed(1);
        this.seedLibrary.collect(object.seedTypeId || SEED_TYPE_LIST[0].id);
        this._emitHud();
      }
    });

    this.eventBus.on(EVENTS.ANCHOR_TOGGLED, ({ object, pinned }) => {
      this.audio.playAnchor(pinned);
      const ox = object.radius > 0 ? object.x : object.x + object.width / 2;
      const oy = object.radius > 0 ? object.y : object.y + object.height / 2;
      this.particles.burst(ox, oy, pinned ? "#ffd33d" : "#79c0ff", 12, 85);
    });

    this.eventBus.on(EVENTS.SEED_MATCHED, ({ plot, seed }) => {
      this.audio.playMatch(true);
      if (plot) {
        this.particles.soilTransform(plot.x + plot.width / 2, plot.y, seed ? seed.color : "#3fb950", 18);
      }
    });

    this.eventBus.on(EVENTS.SEED_MISMATCHED, ({ plot }) => {
      this.audio.playMatch(false);
      if (plot) {
        this.particles.burst(plot.x + plot.width / 2, plot.y, "#f85149", 10, 70);
      }
      this.resources.applyPenalty(this.resources.mismatchPenalty);
      this.player.score = Math.max(0, this.player.score - 5);
      this._emitHud();
    });

    this.eventBus.on(EVENTS.PLAYER_DAMAGED, ({ health }) => {
      this.audio.playDamage();
      if (health <= 0 && this.state === CONFIG.GAME_STATE.PLAYING) {
        this.state = CONFIG.GAME_STATE.GAME_OVER;
        this.eventBus.emit(EVENTS.GAME_STATE_CHANGED, { state: this.state });
        this._emitHud();
      }
    });

    this.eventBus.on(EVENTS.OBJECT_INTERACTED, ({ object }) => {
      if (
        object.type === OBJECT_TYPES.PORTAL &&
        this.levels.environment.getRemainingAnchors() === 0
      ) {
        const completedIndex = this.levels.currentLevel.index;
        this.levels.unlockNextLevel(completedIndex);
        this.eventBus.emit(EVENTS.LEVEL_COMPLETED, { index: completedIndex });
        if (completedIndex >= this.levels.totalLevels) {
          this.audio.playVictory();
          this.state = CONFIG.GAME_STATE.VICTORY;
          this.eventBus.emit(EVENTS.GAME_STATE_CHANGED, { state: this.state });
          this._emitHud();
          return;
        }
        this.levels.nextLevel();
        this._resetPlayer();
        this._emitHud();
      }
    });
  }

  /** Load initial level and start the animation loop. */
  start() {
    this.levels.loadLevel(1);
    this._resetPlayer();
    this._emitHud();
    this.lastTime = performance.now();
    this._accumulator = 0;
    this.rafId = requestAnimationFrame(this._loop);
  }

  /** Stop the loop and detach all listeners. */
  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    this.renderer.destroy();
    this.input.destroy();
    this.eventBus.clear();
  }

  /** Transition to PLAYING state (restarts cleanly after Victory / Game Over). */
  play() {
    if (
      this.state === CONFIG.GAME_STATE.VICTORY ||
      this.state === CONFIG.GAME_STATE.GAME_OVER
    ) {
      this.elapsedTime = 0;
      this.player.score = 0;
      this.levels.loadLevel(1);
      this._resetPlayer();
    }
    this.state = CONFIG.GAME_STATE.PLAYING;
    this.audio.ensureContext();
    this.audio.startMusic();
    this.lastTime = performance.now();
    this._accumulator = 0;
    this.eventBus.emit(EVENTS.GAME_STATE_CHANGED, { state: this.state });
    this._emitHud();
  }

  /** Toggle between PLAYING and PAUSED states. */
  togglePause() {
    if (this.state === CONFIG.GAME_STATE.PLAYING) {
      this.state = CONFIG.GAME_STATE.PAUSED;
    } else if (this.state === CONFIG.GAME_STATE.PAUSED) {
      this.state = CONFIG.GAME_STATE.PLAYING;
      this.lastTime = performance.now();
      this._accumulator = 0;
    }
    this.eventBus.emit(EVENTS.GAME_STATE_CHANGED, { state: this.state });
    this._emitHud();
  }

  _resetPlayer() {
    const level = this.levels.currentLevel;
    if (level) {
      this.player.reset(level.spawn);
      this.hazardSystem.loadForLevel(level.index, level.seed);
      this.soilSystem.setVolatility(level.soilVolatility ?? 1.0);
      this.resources.anchorCost = level.anchorCost ?? 20;
    }
    this.anchorSystem.reset();
    this.seedMatching.reset();
    this.soilSystem.reset();
    this.resources.reset();
    this.particles.triggerTransition();
  }

  /** Select and load an unlocked level directly. */
  selectLevel(index) {
    const loaded = this.levels.selectLevel(index);
    if (!loaded) return false;
    this._resetPlayer();
    this._emitHud();
    return true;
  }

  _emitHud() {
    const level = this.levels.currentLevel;
    this.onHudUpdate(
      this.state,
      Math.round(this.fps),
      level ? level.index : 1,
      level ? level.seed : CONFIG.DEFAULT_SEED,
      this.seedLibrary.getSummary(),
      this.resources.getSummary(),
      this.levels.getProgress(),
      {
        score: this.player.score,
        elapsedTime: this.elapsedTime,
        matches: this.seedMatching.matches,
        mismatches: this.seedMatching.mismatches,
      }
    );
  }

  _loop(now) {
    const rawDt = Math.max(0, (now - this.lastTime) / 1000);
    const frameDt = Math.min(rawDt, CONFIG.MAX_DELTA_TIME);
    this.lastTime = now;

    this._trackFps(rawDt);
    this._handleGlobalInput();

    if (this.state === CONFIG.GAME_STATE.PLAYING) {
      this.elapsedTime += frameDt;
      this._accumulator += frameDt;
      while (this._accumulator >= FIXED_STEP) {
        this._update(FIXED_STEP);
        this._accumulator -= FIXED_STEP;
      }
    }

    this.renderer.render({
      level: this.levels.currentLevel,
      environment: this.levels.environment,
      player: this.player,
      anchorSystem: this.anchorSystem,
      seedMatching: this.seedMatching,
      soilSystem: this.soilSystem,
      hazardSystem: this.hazardSystem,
      particles: this.particles,
      state: this.state,
      fps: this.fps,
      time: now / 1000,
    });

    this.rafId = requestAnimationFrame(this._loop);
  }

  _trackFps(rawDt) {
    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = this._fpsFrames / this._fpsTimer;
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      this._emitHud();
    }
  }

  _handleGlobalInput() {
    const pausePressed = this.input.isDown("KeyP");
    if (pausePressed && !this._pauseLatch) {
      this.togglePause();
    }
    this._pauseLatch = pausePressed;

    if (this.state === CONFIG.GAME_STATE.MENU) {
      if (this.input.isDown("Enter") || this.input.isDown("Space")) {
        this.play();
      }
    } else if (this.state === CONFIG.GAME_STATE.PLAYING) {
      // Anchor pin toggle: Space or E
      const anchorPressed =
        this.input.isDown("Space") || this.input.isDown("KeyE");
      if (anchorPressed && !this._anchorLatch) {
        if (this.resources.energy >= this.resources.anchorCost) {
          const result = this.anchorSystem.toggleNearest(
            this.player,
            this.levels.environment
          );
          if (result) {
            this.resources.spendAnchorEnergy();
            this._emitHud();
          }
        }
      }
      this._anchorLatch = anchorPressed;

      // Interact with nearest container/switch OR match seed in nearest soil plot: F
      const matchPressed = this.input.isDown("KeyF");
      if (matchPressed && !this._matchLatch) {
        const interacted = this._tryInteractWorldObject();
        if (!interacted) {
          this.seedMatching.tryMatch(
            this.player,
            this.seedLibrary.selectedSeed,
            this.soilSystem
          );
        }
      }
      this._matchLatch = matchPressed;
    }

    // Seed selection hotkeys: 1-4 select seed type directly
    SEED_TYPE_LIST.forEach((seed, idx) => {
      const code = `Digit${idx + 1}`;
      const down = this.input.isDown(code);
      if (down && !this._seedKeyLatch.has(code)) {
        this._seedKeyLatch.add(code);
        this.seedLibrary.selectSeed(seed.id);
        this._emitHud();
      } else if (!down) {
        this._seedKeyLatch.delete(code);
      }
    });
  }

  _tryInteractWorldObject() {
    const environment = this.levels.environment;
    if (!environment) return false;
    const pc = this.player.getCenter();

    for (const obj of environment.objects) {
      if (!obj.active) continue;
      if (
        obj.type !== OBJECT_TYPES.CONTAINER &&
        obj.type !== OBJECT_TYPES.SWITCH
      ) {
        continue;
      }
      const ox = obj.x + obj.width / 2;
      const oy = obj.y + obj.height / 2;
      if (Math.hypot(pc.x - ox, pc.y - oy) > 64) continue;

      if (obj.type === OBJECT_TYPES.CONTAINER && !obj.opened) {
        obj.opened = true;
        this.seedLibrary.collect(this.seedLibrary.selectedSeedId);
        this.eventBus.emit(EVENTS.OBJECT_INTERACTED, {
          object: obj,
          player: this.player,
        });
        this._emitHud();
        return true;
      }

      if (obj.type === OBJECT_TYPES.SWITCH) {
        obj.pressed = !obj.pressed;
        this.eventBus.emit(EVENTS.OBJECT_INTERACTED, {
          object: obj,
          player: this.player,
        });
        return true;
      }
    }
    return false;
  }

  _update(dt) {
    const environment = this.levels.environment;
    if (!environment) return;

    environment.update(dt);
    this.anchorSystem.update(dt);
    this.seedMatching.update(dt);
    this.soilSystem.update(dt);
    this.resources.update(dt);
    this.hazardSystem.update(dt, this.player);
    this.particles.update(dt);
    this.player.update(
      this.input.getMoveVector(),
      dt,
      environment,
      this.input.pointerTarget,
      () => this.input.clearPointerTarget()
    );
    environment.checkInteractions(this.player);
  }
}
