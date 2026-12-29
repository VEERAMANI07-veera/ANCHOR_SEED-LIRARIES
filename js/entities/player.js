import { CONFIG } from "../core/config.js";
import { EVENTS } from "../core/eventBus.js";
import { clamp, distance } from "../core/utils.js";

/**
 * Player entity — playable 2D character with keyboard & mouse movement,
 * idle/walk animation state, facing direction, and boundary enforcement.
 */
export class Player {
  /**
   * @param {object} options
   * @param {number} options.x
   * @param {number} options.y
   * @param {import("../core/eventBus.js").EventBus} options.eventBus
   */
  constructor({ x, y, eventBus }) {
    this.x = x;
    this.y = y;
    this.size = CONFIG.PLAYER.SIZE;
    this.speed = CONFIG.PLAYER.SPEED;
    this.color = CONFIG.PLAYER.COLOR;
    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.score = 0;
    this.eventBus = eventBus;

    // Animation & facing state
    this.facing = "right"; // "left" | "right"
    this.animState = "idle"; // "idle" | "walk"
    this.animTime = 0;
    this.animPhase = 0;
    this.moveTarget = null;
  }

  /** Reset position and transient state for a new level spawn. */
  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.health = this.maxHealth;
    this.animState = "idle";
    this.moveTarget = null;
  }

  /** Axis-aligned bounding box for collision checks. */
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.size,
      height: this.size,
    };
  }

  /** Center point of the player. */
  getCenter() {
    return {
      x: this.x + this.size / 2,
      y: this.y + this.size / 2,
    };
  }

  /**
   * Update movement (keyboard takes priority, otherwise follow mouse target),
   * animate character state, and resolve against environment boundaries.
   * @param {{ x: number, y: number }} moveVector
   * @param {number} dt
   * @param {import("../world/environment.js").Environment} environment
   * @param {{ x: number, y: number } | null} [pointerTarget]
   * @param {() => void} [onArrive]
   */
  update(moveVector, dt, environment, pointerTarget = null, onArrive = null) {
    this.animTime += dt;
    let vx = moveVector.x;
    let vy = moveVector.y;

    // Use mouse/pointer click-to-move when no keyboard direction is pressed
    if (vx === 0 && vy === 0 && pointerTarget) {
      this.moveTarget = pointerTarget;
      const center = this.getCenter();
      const dist = distance(center.x, center.y, pointerTarget.x, pointerTarget.y);
      if (dist > 6) {
        vx = (pointerTarget.x - center.x) / dist;
        vy = (pointerTarget.y - center.y) / dist;
      } else {
        this.moveTarget = null;
        if (onArrive) onArrive();
      }
    } else if (vx !== 0 || vy !== 0) {
      this.moveTarget = null;
    } else {
      this.moveTarget = null;
    }

    const isMoving = vx !== 0 || vy !== 0;
    this.animState = isMoving ? "walk" : "idle";

    if (isMoving) {
      if (vx < -0.05) this.facing = "left";
      else if (vx > 0.05) this.facing = "right";
      this.animPhase += dt * 11;

      const prevX = this.x;
      const prevY = this.y;
      const speedFactor = environment ? environment.speedModifier : 1;

      this.x += vx * this.speed * speedFactor * dt;
      this.y += vy * this.speed * speedFactor * dt;

      if (environment) {
        environment.resolveEntityPosition(this, prevX, prevY);
        // Keep character above the bottom soil platform lip for clean grounding
        const floorY = environment.height - 68 - this.size;
        this.y = clamp(this.y, 12, floorY);
      }

      if (this.x !== prevX || this.y !== prevY) {
        this.eventBus.emit(EVENTS.PLAYER_MOVED, { x: this.x, y: this.y });
      }
    }
  }

  /** Apply damage to the player and emit event. */
  damage(amount) {
    this.health = Math.max(0, this.health - amount);
    this.eventBus.emit(EVENTS.PLAYER_DAMAGED, {
      amount,
      health: this.health,
    });
  }
}
