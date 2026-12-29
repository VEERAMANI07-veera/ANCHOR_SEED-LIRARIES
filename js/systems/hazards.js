import { CONFIG } from "../core/config.js";
import { createSeededRNG } from "../core/seed.js";
import { intersectsAABB, intersectsCircleRect } from "../core/utils.js";

/**
 * Progressive difficulty table across all 3 levels.
 */
export const LEVEL_DIFFICULTY = Object.freeze({
  1: { blockers: 1, blockerSpeed: 90, hazards: 1, hazardRadius: 24, restoreTarget: 2 },
  2: { blockers: 2, blockerSpeed: 135, hazards: 2, hazardRadius: 28, restoreTarget: 3 },
  3: { blockers: 3, blockerSpeed: 180, hazards: 3, hazardRadius: 32, restoreTarget: 4 },
});

/**
 * Moving Blockers & Environmental Hazard System
 * - Spawns deterministic patrolling blockers and pulsing spore hazards
 * - Scales difficulty progressively from Level 1 to Level 3
 * - Applies damage cooldown when player collides with a hazard or blocker
 */
export class HazardSystem {
  constructor() {
    this.blockers = [];
    this.hazards = [];
    this.damageCooldown = 0;
    this.time = 0;
  }

  /** Build blockers and hazards for a level index and anchor seed. */
  loadForLevel(levelIndex = 1, seed = CONFIG.DEFAULT_SEED) {
    const diff = LEVEL_DIFFICULTY[levelIndex] || LEVEL_DIFFICULTY[1];
    const rng = createSeededRNG(`${seed}-hazards`);
    const floorY = CONFIG.CANVAS_HEIGHT - 88;

    this.blockers = [];
    for (let i = 0; i < diff.blockers; i++) {
      const vertical = i % 2 === 1;
      const startX = rng.int(180, CONFIG.CANVAS_WIDTH - 240);
      const startY = rng.int(90, floorY - 70);
      this.blockers.push({
        id: `blocker-${levelIndex}-${i}`,
        x: startX,
        y: startY,
        width: vertical ? 26 : 74,
        height: vertical ? 72 : 24,
        vx: vertical ? 0 : diff.blockerSpeed * (i % 2 === 0 ? 1 : -1),
        vy: vertical ? diff.blockerSpeed : 0,
        minX: 120,
        maxX: CONFIG.CANVAS_WIDTH - 190,
        minY: 50,
        maxY: floorY - 74,
        pinned: false,
      });
    }

    this.hazards = [];
    for (let i = 0; i < diff.hazards; i++) {
      this.hazards.push({
        id: `hazard-${levelIndex}-${i}`,
        x: rng.int(160, CONFIG.CANVAS_WIDTH - 160),
        y: rng.int(110, floorY - 50),
        radius: diff.hazardRadius,
        phase: rng.range(0, Math.PI * 2),
      });
    }

    this.damageCooldown = 0.6;
    this.time = 0;
  }

  /** Reset hazard state cleanly. */
  reset() {
    this.damageCooldown = 0;
    this.time = 0;
  }

  /** Move patrolling blockers and check player collisions. */
  update(dt, player) {
    this.time += dt;
    if (this.damageCooldown > 0) {
      this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    }

    for (const b of this.blockers) {
      if (b.pinned) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x <= b.minX || b.x >= b.maxX) b.vx *= -1;
      if (b.y <= b.minY || b.y >= b.maxY) b.vy *= -1;
    }

    if (!player || this.damageCooldown > 0) return false;
    const pRect = player.getBounds();

    // Check blocker collision
    for (const b of this.blockers) {
      if (intersectsAABB(pRect, b)) {
        player.damage(15);
        this.damageCooldown = 1.0;
        return true;
      }
    }

    // Check hazard zone collision
    for (const h of this.hazards) {
      if (intersectsCircleRect(h, pRect)) {
        player.damage(20);
        this.damageCooldown = 1.0;
        return true;
      }
    }

    return false;
  }
}
