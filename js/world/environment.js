import { CONFIG } from "../core/config.js";
import { EVENTS } from "../core/eventBus.js";
import { clamp, intersectsAABB, intersectsCircleRect } from "../core/utils.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";

/**
 * Environment — manages world boundaries, background theme, obstacles,
 * speed modifiers, and collision queries for the active level.
 */
export class Environment {
  /**
   * @param {object} options
   * @param {number} [options.width]
   * @param {number} [options.height]
   * @param {string} [options.background]
   * @param {string} [options.gridColor]
   * @param {number} [options.speedModifier]
   * @param {import("../entities/worldObject.js").WorldObject[]} [options.objects]
   * @param {import("../core/eventBus.js").EventBus} options.eventBus
   */
  constructor({
    width = CONFIG.CANVAS_WIDTH,
    height = CONFIG.CANVAS_HEIGHT,
    background = "#0a0e14",
    gridColor = "rgba(48, 54, 61, 0.35)",
    speedModifier = 1,
    objects = [],
    eventBus,
  }) {
    this.width = width;
    this.height = height;
    this.background = background;
    this.gridColor = gridColor;
    this.speedModifier = speedModifier;
    this.objects = objects;
    this.eventBus = eventBus;
    this.shiftTime = 0;
    this.shiftOffset = 0;

    for (const obj of this.objects) {
      if (obj.baseX === undefined) obj.baseX = obj.x;
      if (obj.pinned === undefined) obj.pinned = false;
    }
  }

  /** Advance ambient scene shift and all active unpinned world objects. */
  update(dt) {
    this.shiftTime += dt;
    this.shiftOffset = Math.sin(this.shiftTime * 0.9) * 18;

    for (const obj of this.objects) {
      if (!obj.active) continue;
      if (!obj.pinned && obj.type !== OBJECT_TYPES.PORTAL) {
        obj.x = obj.baseX + this.shiftOffset;
      }
      obj.update(dt);
    }
  }

  /**
   * Clamp entity inside world bounds and prevent passing through solid obstacles.
   * @param {import("../entities/player.js").Player} entity
   * @param {number} prevX
   * @param {number} prevY
   */
  resolveEntityPosition(entity, prevX, prevY) {
    entity.x = clamp(entity.x, 0, this.width - entity.size);
    entity.y = clamp(entity.y, 0, this.height - entity.size);

    const bounds = entity.getBounds();
    for (const obj of this.objects) {
      if (!obj.active || !obj.solid) continue;
      if (intersectsAABB(bounds, obj.getBounds())) {
        entity.x = prevX;
        entity.y = prevY;
        this.eventBus.emit(EVENTS.ENVIRONMENT_COLLISION, {
          entity,
          obstacle: obj,
        });
        break;
      }
    }
  }

  /**
   * Check player overlap against non-solid interactive objects (anchors, portals).
   * @param {import("../entities/player.js").Player} player
   */
  checkInteractions(player) {
    const playerRect = player.getBounds();

    for (const obj of this.objects) {
      if (!obj.active || obj.solid) continue;

      const hit =
        obj.type === OBJECT_TYPES.ANCHOR && obj.radius > 0
          ? intersectsCircleRect(obj, playerRect)
          : intersectsAABB(playerRect, obj.getBounds());

      if (hit) {
        obj.onInteract(player, this.eventBus);
      }
    }
  }

  /** Count remaining uncollected anchor objects. */
  getRemainingAnchors() {
    return this.objects.filter(
      (obj) => obj.active && obj.type === OBJECT_TYPES.ANCHOR
    ).length;
  }
}
