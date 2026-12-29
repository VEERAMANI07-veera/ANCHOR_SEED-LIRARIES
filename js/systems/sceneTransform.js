import { clamp, distance } from "../core/utils.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";

/**
 * Scene Transform System
 * Applies smooth shifting, gentle orbital rotation, and safe repositioning
 * to unpinned objects while keeping anchored (pinned) objects locked in place
 * and preventing unexpected movement or overlapping.
 */
export class SceneTransformSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.shiftX = 0;
    this.shiftY = 0;
    this.rotation = 0;
    this.centerX = width / 2;
    this.centerY = (height - 68) / 2;
  }

  /** Reset transform clock for a fresh level load. */
  reset() {
    this.time = 0;
    this.shiftX = 0;
    this.shiftY = 0;
    this.rotation = 0;
  }

  /**
   * Transform all unpinned objects and resolve overlaps.
   * @param {import("../entities/worldObject.js").WorldObject[]} objects
   * @param {number} dt
   */
  update(objects, dt) {
    this.time += dt;
    this.shiftX = Math.sin(this.time * 0.75) * 16;
    this.shiftY = Math.cos(this.time * 0.55) * 8;
    this.rotation = Math.sin(this.time * 0.35) * 0.06; // subtle radians

    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);
    const floorY = this.height - 76;

    // 1. Shift + rotate + reposition unpinned objects around base coordinates
    for (const obj of objects) {
      if (!obj.active || obj.type === OBJECT_TYPES.PORTAL) continue;

      if (obj.baseX === undefined) obj.baseX = obj.x;
      if (obj.baseY === undefined) obj.baseY = obj.y;

      // Anchored objects stay strictly fixed
      if (obj.pinned) continue;

      const relX = obj.baseX - this.centerX;
      const relY = obj.baseY - this.centerY;

      const rotX = relX * cos - relY * sin;
      const rotY = relX * sin + relY * cos;

      const targetX = this.centerX + rotX + this.shiftX;
      const targetY = this.centerY + rotY + this.shiftY;

      const maxW = obj.radius > 0 ? obj.radius : obj.width;
      const maxH = obj.radius > 0 ? obj.radius : obj.height;
      const minX = obj.radius > 0 ? obj.radius + 16 : 16;
      const minY = obj.radius > 0 ? obj.radius + 16 : 16;

      obj.x = clamp(targetX, minX, this.width - maxW - 16);
      obj.y = clamp(targetY, minY, floorY - maxH);
    }

    // 2. Overlap prevention pass between unpinned objects and others
    for (let i = 0; i < objects.length; i++) {
      const a = objects[i];
      if (!a.active || a.pinned || a.type === OBJECT_TYPES.PORTAL) continue;

      const ax = a.radius > 0 ? a.x : a.x + a.width / 2;
      const ay = a.radius > 0 ? a.y : a.y + a.height / 2;
      const ar = a.radius > 0 ? a.radius : Math.max(a.width, a.height) * 0.5;

      for (let j = 0; j < objects.length; j++) {
        if (i === j) continue;
        const b = objects[j];
        if (!b.active || b.type === OBJECT_TYPES.PORTAL) continue;

        const bx = b.radius > 0 ? b.x : b.x + b.width / 2;
        const by = b.radius > 0 ? b.y : b.y + b.height / 2;
        const br = b.radius > 0 ? b.radius : Math.max(b.width, b.height) * 0.5;

        const dist = distance(ax, ay, bx, by);
        const minDist = ar + br + 6;
        if (dist > 0.001 && dist < minDist) {
          const push = (minDist - dist) * (b.pinned ? 1.0 : 0.5);
          const nx = (ax - bx) / dist;
          const ny = (ay - by) / dist;
          a.x = clamp(a.x + nx * push, 24, this.width - 48);
          a.y = clamp(a.y + ny * push, 24, floorY - 48);
        }
      }
    }
  }
}
