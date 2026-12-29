import { CONFIG } from "./config.js";

/**
 * Core Game Loop & Simulation Controller.
 * Keeps game logic completely decoupled from rendering and input hardware.
 */
export class Game {
  /**
   * @param {object} deps
   * @param {import("../rendering/renderer.js").Renderer} deps.renderer
   * @param {import("../input/input.js").InputManager} deps.input
   * @param {import("../level/levelManager.js").LevelManager} deps.levels
   * @param {import("../assets/assetManager.js").AssetManager} deps.assets
   * @param {(state: string, fps: number, levelIndex: number, seed: string) => void} [deps.onHudUpdate]
   */
  constructor({ renderer, input, levels, assets, onHudUpdate }) {
    this.renderer = renderer;
    this.input = input;
    this.levels = levels;
    this.assets = assets;
    this.onHudUpdate = onHudUpdate || (() => {});

    this.state = CONFIG.GAME_STATE.MENU;
    this.rafId = null;
    this.lastTime = 0;
    this.fps = CONFIG.TARGET_FPS;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this._pauseLatch = false;

    this.player = {
      x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.SIZE / 2,
      y: CONFIG.CANVAS_HEIGHT / 2 - CONFIG.PLAYER.SIZE / 2,
      size: CONFIG.PLAYER.SIZE,
      speed: CONFIG.PLAYER.SPEED,
      color: CONFIG.PLAYER.COLOR,
    };

    this._loop = this._loop.bind(this);
  }

  /** Load initial level and start the animation loop. */
  start() {
    this.levels.loadLevel(1);
    this._resetPlayer();
    this._emitHud();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  /** Stop the loop and detach listeners. */
  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.destroy();
  }

  /** Transition to PLAYING state. */
  play() {
    this.state = CONFIG.GAME_STATE.PLAYING;
    this._emitHud();
  }

  /** Toggle between PLAYING and PAUSED states. */
  togglePause() {
    if (this.state === CONFIG.GAME_STATE.PLAYING) {
      this.state = CONFIG.GAME_STATE.PAUSED;
    } else if (this.state === CONFIG.GAME_STATE.PAUSED) {
      this.state = CONFIG.GAME_STATE.PLAYING;
    }
    this._emitHud();
  }

  _resetPlayer() {
    const level = this.levels.currentLevel;
    this.player.x = level ? level.spawn.x : CONFIG.CANVAS_WIDTH / 2;
    this.player.y = level ? level.spawn.y : CONFIG.CANVAS_HEIGHT / 2;
  }

  _emitHud() {
    const level = this.levels.currentLevel;
    this.onHudUpdate(
      this.state,
      Math.round(this.fps),
      level ? level.index : 1,
      level ? level.seed : CONFIG.DEFAULT_SEED
    );
  }

  _loop(now) {
    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(rawDt, CONFIG.MAX_DELTA_TIME);
    this.lastTime = now;

    this._trackFps(rawDt);
    this._handleGlobalInput();

    if (this.state === CONFIG.GAME_STATE.PLAYING) {
      this._update(dt);
    }

    this.renderer.render({
      level: this.levels.currentLevel,
      player: this.player,
      state: this.state,
      fps: this.fps,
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
    }
  }

  _update(dt) {
    const { x: dx, y: dy } = this.input.getMoveVector();
    this.player.x += dx * this.player.speed * dt;
    this.player.y += dy * this.player.speed * dt;

    // Keep player inside canvas bounds
    const maxX = CONFIG.CANVAS_WIDTH - this.player.size;
    const maxY = CONFIG.CANVAS_HEIGHT - this.player.size;
    this.player.x = Math.max(0, Math.min(maxX, this.player.x));
    this.player.y = Math.max(0, Math.min(maxY, this.player.y));
  }
}
