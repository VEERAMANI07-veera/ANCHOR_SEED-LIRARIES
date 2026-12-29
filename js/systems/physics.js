import { clamp, intersectsAABB, intersectsCircleRect } from "../core/utils.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";

/**
 * Basic 2D Physics & Collision System
 * - Enforces playing boundaries for player and all world objects
 * - Resolves Player <-> Obstacle collisions with smooth axis slide (MTV)
 * - Prevents Seed anchors from clipping into solid obstacles
 */
export class PhysicsSystem {
  /**
   * @param {number} width
   * @param {number} height
   * @param {number} [floorOffset=68]
   */
  constructor(width, height, floorOffset = 68) {
    this.width = width;
    this.height = height;
    this.floorOffset = floorOffset;
  }

  /** Playable floor Y coordinate (just above the soil platform). */
  get floorY() {
    return this.height - this.floorOffset;
  }

  /** Keep a rectangular entity strictly inside the playable arena. */
  clampRectToBounds(entity, w, h) {
    entity.x = clamp(entity.x, 0, this.width - w);
    entity.y = clamp(entity.y, 0, this.floorY - h);
  }

  /** Keep a circular object strictly inside the playable arena. */
  clampCircleToBounds(entity, r) {
    entity.x = clamp(entity.x, r + 8, this.width - r - 8);
    entity.y = clamp(entity.y, r + 8, this.floorY - r - 8);
  }

  /**
   * Resolve Player <-> Obstacle collisions using minimum-overlap push-out
   * so the player slides cleanly along obstacle edges.
   * @param {import("../entities/player.js").Player} player
   * @param {import("../entities/worldObject.js").WorldObject[]} objects
   * @returns {import("../entities/worldObject.js").WorldObject | null} First collided obstacle
   */
  resolvePlayerCollisions(player, objects) {
    this.clampRectToBounds(player, player.size, player.size);
    let collided = null;

    for (const obj of objects) {
      if (!obj.active || !obj.solid) continue;
      const a = player.getBounds();
      const b = obj.getBounds();

      if (!intersectsAABB(a, b)) continue;
      if (!collided) collided = obj;

      const overlapLeft = a.x + a.width - b.x;
      const overlapRight = b.x + b.width - a.x;
      const overlapTop = a.y + a.height - b.y;
      const overlapBottom = b.y + b.height - a.y;

      const minX = Math.min(overlapLeft, overlapRight);
      const minY = Math.min(overlapTop, overlapBottom);

      if (minX < minY) {
        const pushX = overlapLeft < overlapRight ? -overlapLeft : overlapRight;
        if (obj.type === OBJECT_TYPES.BLOCK && !obj.pinned) {
          obj.x -= pushX;
          obj.baseX = obj.x;
          this.clampRectToBounds(obj, obj.width, obj.height);
        } else {
          player.x += pushX;
        }
      } else {
        const pushY = overlapTop < overlapBottom ? -overlapTop : overlapBottom;
        if (obj.type === OBJECT_TYPES.BLOCK && !obj.pinned) {
          obj.y -= pushY;
          obj.baseY = obj.y;
          this.clampRectToBounds(obj, obj.width, obj.height);
        } else {
          player.y += pushY;
        }
      }
    }

    this.clampRectToBounds(player, player.size, player.size);
    return collided;
  }

  /**
   * Keep all active world objects inside playing boundaries and prevent
   * unpinned seed anchors from overlapping solid obstacles.
   * @param {import("../entities/worldObject.js").WorldObject[]} objects
   */
  resolveWorldObjects(objects) {
    for (const obj of objects) {
      if (!obj.active || obj.type === OBJECT_TYPES.PORTAL) continue;

      if (obj.radius > 0) {
        this.clampCircleToBounds(obj, obj.radius);
      } else {
        this.clampRectToBounds(obj, obj.width, obj.height);
      }

      if (obj.type !== OBJECT_TYPES.ANCHOR || obj.pinned) continue;

      for (const other of objects) {
        if (!other.active || !other.solid || other === obj) continue;
        const rect = other.getBounds();
        if (intersectsCircleRect(obj, rect)) {
          const cx = rect.x + rect.width / 2;
          const cy = rect.y + rect.height / 2;
          const dx = obj.x - cx;
          const dy = obj.y - cy;
          const len = Math.hypot(dx, dy) || 1;
          obj.x += (dx / len) * 6;
          obj.y += (dy / len) * 6;
          this.clampCircleToBounds(obj, obj.radius);
        }
      }
    }
  }
}
