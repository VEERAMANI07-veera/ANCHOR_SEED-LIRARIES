import { EVENTS } from "../core/eventBus.js";
import { distance } from "../core/utils.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";

/**
 * Anchor Mechanic System
 * Allows the player to pin nearby objects in place so they remain fixed
 * while the rest of the scene shifts. Spawns expanding activation ripples.
 */
export class AnchorSystem {
  /**
   * @param {import("../core/eventBus.js").EventBus} eventBus
   */
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.range = 120;
    this.maxPins = 3;
    /** @type {Set<string>} */
    this.pinnedIds = new Set();
    /** @type {Array<{ x: number, y: number, radius: number, maxRadius: number, alpha: number, color: string }>} */
    this.effects = [];
  }

  /** Clear pins and effects when loading a new level. */
  reset() {
    this.pinnedIds.clear();
    this.effects = [];
  }

  /** Check whether an object is currently pinned. */
  isPinned(obj) {
    return this.pinnedIds.has(obj.id);
  }

  /**
   * Toggle anchor pin on the nearest pinnable object within range of the player.
   * @param {import("../entities/player.js").Player} player
   * @param {import("../world/environment.js").Environment} environment
   */
  toggleNearest(player, environment) {
    if (!environment) return null;
    const center = player.getCenter();
    let best = null;
    let bestDist = this.range;

    for (const obj of environment.objects) {
      if (!obj.active || obj.type === OBJECT_TYPES.PORTAL) continue;
      const ox = obj.radius > 0 ? obj.x : obj.x + obj.width / 2;
      const oy = obj.radius > 0 ? obj.y : obj.y + obj.height / 2;
      const d = distance(center.x, center.y, ox, oy);
      if (d <= bestDist) {
        bestDist = d;
        best = { obj, ox, oy };
      }
    }

    if (!best) return null;

    const { obj, ox, oy } = best;
    const pinned = !this.pinnedIds.has(obj.id);

    if (pinned) {
      if (this.pinnedIds.size >= this.maxPins) {
        const oldest = this.pinnedIds.values().next().value;
        this.pinnedIds.delete(oldest);
      }
      this.pinnedIds.add(obj.id);
      obj.pinned = true;
      this._spawnRipple(ox, oy, "#ffd33d");
    } else {
      this.pinnedIds.delete(obj.id);
      obj.pinned = false;
      this._spawnRipple(ox, oy, "#79c0ff");
    }

    this.eventBus.emit(EVENTS.ANCHOR_TOGGLED, {
      object: obj,
      pinned,
      activeCount: this.pinnedIds.size,
    });

    return { object: obj, pinned };
  }

  _spawnRipple(x, y, color) {
    this.effects.push({
      x,
      y,
      radius: 10,
      maxRadius: 56,
      alpha: 0.95,
      color,
    });
  }

  /** Advance activation ripple animations. */
  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.radius += 140 * dt;
      fx.alpha = Math.max(0, 1 - fx.radius / fx.maxRadius);
      if (fx.radius >= fx.maxRadius) {
        this.effects.splice(i, 1);
      }
    }
  }
}
