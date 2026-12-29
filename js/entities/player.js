import { CONFIG } from "../core/config.js";
import { EVENTS } from "../core/eventBus.js";

/**
 * Player entity — owns position, velocity, health, and bounds queries.
 * Communicates state changes through the EventBus.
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
  }

  /** Reset position and transient state for a new level spawn. */
  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.health = this.maxHealth;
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

  /**
   * Move the player using a normalized input vector and resolve against the environment.
   * @param {{ x: number, y: number }} moveVector
   * @param {number} dt
   * @param {import("../world/environment.js").Environment} environment
   */
  update(moveVector, dt, environment) {
    if (moveVector.x === 0 && moveVector.y === 0) return;

    const prevX = this.x;
    const prevY = this.y;
    const speedFactor = environment ? environment.speedModifier : 1;

    this.x += moveVector.x * this.speed * speedFactor * dt;
    this.y += moveVector.y * this.speed * speedFactor * dt;

    if (environment) {
      environment.resolveEntityPosition(this, prevX, prevY);
    }

    if (this.x !== prevX || this.y !== prevY) {
      this.eventBus.emit(EVENTS.PLAYER_MOVED, { x: this.x, y: this.y });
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
