/**
 * Input Manager
 * Tracks keyboard and pointer state with clean attach/detach lifecycle.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false };

    this._onKeyDown = (e) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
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
    this.keys.clear();
  }
}
