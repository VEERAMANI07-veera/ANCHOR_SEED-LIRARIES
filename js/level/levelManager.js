import { CONFIG } from "../core/config.js";
import { createSeededRNG } from "../core/seed.js";

/**
 * Level Manager
 * Manages level loading, resets, and deterministic anchor-seed layout generation.
 */
export class LevelManager {
  /**
   * @param {string} [baseSeed]
   */
  constructor(baseSeed = CONFIG.DEFAULT_SEED) {
    this.baseSeed = baseSeed;
    this.currentLevel = null;
  }

  /**
   * Load or generate a level by 1-based index using the anchor seed.
   * @param {number} index
   */
  loadLevel(index = 1) {
    const seed = `${this.baseSeed}-L${index}`;
    const rng = createSeededRNG(seed);

    const nodeCount = 6 + index * 2;
    const margin = 64;
    const nodes = [];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        id: `node-${i}`,
        x: rng.int(margin, CONFIG.CANVAS_WIDTH - margin),
        y: rng.int(margin, CONFIG.CANVAS_HEIGHT - margin),
        radius: rng.int(10, 22),
      });
    }

    this.currentLevel = {
      index,
      seed,
      spawn: {
        x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.SIZE / 2,
        y: CONFIG.CANVAS_HEIGHT / 2 - CONFIG.PLAYER.SIZE / 2,
      },
      nodes,
    };

    return this.currentLevel;
  }

  /** Reload the current level from its anchor seed. */
  resetLevel() {
    const index = this.currentLevel ? this.currentLevel.index : 1;
    return this.loadLevel(index);
  }
}
