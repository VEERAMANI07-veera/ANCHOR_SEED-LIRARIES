import { CONFIG } from "../core/config.js";

/**
 * Input Manager
 * Tracks keyboard state and mouse/pointer click-or-drag targets mapped
 * accurately into logical canvas coordinates.
 */
export class InputManager {
  /**
   * @param {HTMLCanvasElement | null} [canvas]
   */
  constructor(canvas = null) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false };
    /** @type {{ x: number, y: number } | null} */
    this.pointerTarget = null;

    this._onKeyDown = (e) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      // Keyboard movement takes priority over an active mouse target
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.code)
      ) {
        this.pointerTarget = null;
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._toLogical = (e) => {
      if (!this.canvas) return { x: e.clientX, y: e.clientY };
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
      return {
        x: ((e.clientX - rect.left) / rect.width) * CONFIG.CANVAS_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * CONFIG.CANVAS_HEIGHT,
      };
    };

    this._onPointerDown = (e) => {
      if (e.button !== 0) return;
      const pos = this._toLogical(e);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.down = true;
      this.pointerTarget = { x: pos.x, y: pos.y };
    };

    this._onPointerMove = (e) => {
      const pos = this._toLogical(e);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      if (this.pointer.down) {
        this.pointerTarget = { x: pos.x, y: pos.y };
      }
    };

    this._onPointerUp = () => {
      this.pointer.down = false;
    };

    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
      this.pointerTarget = null;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);

    if (this.canvas) {
      this.canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointermove", this._onPointerMove);
      window.addEventListener("pointerup", this._onPointerUp);
    }
  }

  /** Clear the active mouse move target. */
  clearPointerTarget() {
    this.pointerTarget = null;
  }

  /**
   * Check whether a key code is currently held down.
   * @param {string} code
   * @returns {boolean}
   */
  isDown(code) {
    return this.keys.has(code);
  }

  /**
   * Returns a normalized 2D movement vector from WASD / Arrow keys.
   * @returns {{ x: number, y: number }}
   */
  getMoveVector() {
    let x = 0;
    let y = 0;

    if (this.isDown("KeyA") || this.isDown("ArrowLeft")) x -= 1;
    if (this.isDown("KeyD") || this.isDown("ArrowRight")) x += 1;
    if (this.isDown("KeyW") || this.isDown("ArrowUp")) y -= 1;
    if (this.isDown("KeyS") || this.isDown("ArrowDown")) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  /** Detach all event listeners. */
  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    if (this.canvas) {
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointermove", this._onPointerMove);
      window.removeEventListener("pointerup", this._onPointerUp);
    }
    this.keys.clear();
  }
}
