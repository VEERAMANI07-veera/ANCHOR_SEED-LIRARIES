import { createId } from "../core/utils.js";
import { EVENTS } from "../core/eventBus.js";

/**
 * Canonical object types used across all three levels.
 */
export const OBJECT_TYPES = Object.freeze({
  ANCHOR: "anchor",
  OBSTACLE: "obstacle",
  PORTAL: "portal",
  BLOCK: "block",
  CONTAINER: "container",
  SWITCH: "switch",
});

/**
 * Reusable WorldObject base entity for collectibles, anchors, obstacles, and portals.
 */
export class WorldObject {
  /**
   * @param {object} config
   * @param {string} [config.id]
   * @param {string} config.type
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} [config.width]
   * @param {number} [config.height]
   * @param {number} [config.radius]
   * @param {string} [config.color]
   * @param {boolean} [config.solid]
   * @param {boolean} [config.active]
   */
  constructor({
    id,
    type,
    x,
    y,
    width = 24,
    height = 24,
    radius = 0,
    color = "#58a6ff",
    solid = false,
    active = true,
  }) {
    this.id = id || createId(type);
    this.type = type;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.radius = radius;
    this.color = color;
    this.solid = solid;
    this.active = active;
  }

  /** Bounding box for rectangular objects (obstacles, portals). */
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  /** Optional per-frame update hook for animated/moving objects. */
  update(_dt) {}

  /**
   * Handle interaction with the player and notify the EventBus.
   * @param {import("./player.js").Player} player
   * @param {import("../core/eventBus.js").EventBus} eventBus
   */
  onInteract(player, eventBus) {
    if (!this.active) return;

    if (this.type === OBJECT_TYPES.ANCHOR) {
      this.active = false;
      player.score += 1;
      eventBus.emit(EVENTS.OBJECT_COLLECTED, { object: this });
    } else {
      eventBus.emit(EVENTS.OBJECT_INTERACTED, { object: this, player });
    }
  }
}
