import { CONFIG } from "../core/config.js";
import { EVENTS } from "../core/eventBus.js";
import { createSeededRNG } from "../core/seed.js";
import { OBJECT_TYPES, WorldObject } from "../entities/worldObject.js";
import { SEED_TYPE_LIST } from "../systems/seedLibrary.js";
import { Environment } from "../world/environment.js";
import { LEVEL_DEFINITIONS } from "./levels.js";

/**
 * Level Manager
 * Builds Environment + WorldObject graphs for all three levels using the anchor seed.
 */
export class LevelManager {
  /**
   * @param {string} [baseSeed]
   * @param {import("../core/eventBus.js").EventBus} [eventBus]
   */
  constructor(baseSeed = CONFIG.DEFAULT_SEED, eventBus = null) {
    this.baseSeed = baseSeed;
    this.eventBus = eventBus;
    this.currentLevel = null;
    this.environment = null;
    this.unlockedMax = this._loadUnlockedMax();
  }

  _loadUnlockedMax() {
    try {
      const raw = localStorage.getItem("anchor_seed_unlocked_level");
      const parsed = raw ? parseInt(raw, 10) : 1;
      return Math.max(1, Math.min(this.totalLevels, Number.isNaN(parsed) ? 1 : parsed));
    } catch {
      return 1;
    }
  }

  _saveUnlockedMax() {
    try {
      localStorage.setItem("anchor_seed_unlocked_level", String(this.unlockedMax));
    } catch {
      // Ignore storage quota/privacy errors
    }
  }

  /** Whether a 1-based level index is currently unlocked. */
  isLevelUnlocked(index) {
    return index >= 1 && index <= this.unlockedMax;
  }

  /** Unlock the next level after completing completedIndex. */
  unlockNextLevel(completedIndex) {
    if (completedIndex + 1 > this.unlockedMax && completedIndex + 1 <= this.totalLevels) {
      this.unlockedMax = completedIndex + 1;
      this._saveUnlockedMax();
    }
  }

  /** Load a specific level only if unlocked. */
  selectLevel(index) {
    if (!this.isLevelUnlocked(index)) return null;
    return this.loadLevel(index);
  }

  /** UI-friendly progress summary across all three levels. */
  getProgress() {
    return {
      currentIndex: this.currentLevel ? this.currentLevel.index : 1,
      unlockedMax: this.unlockedMax,
      totalLevels: this.totalLevels,
    };
  }

  /** Total number of configured levels. */
  get totalLevels() {
    return LEVEL_DEFINITIONS.length;
  }

  /**
   * Load or generate a level by 1-based index using the anchor seed.
   * @param {number} index
   */
  loadLevel(index = 1) {
    const def =
      LEVEL_DEFINITIONS.find((lvl) => lvl.index === index) ||
      LEVEL_DEFINITIONS[0];

    const seed = `${this.baseSeed}-L${def.index}`;
    const rng = createSeededRNG(seed);
    const objects = [];
    const margin = 96;

    // Seeded anchor collectibles (each assigned a botanical seed type)
    for (let i = 0; i < def.anchorCount; i++) {
      const seedType = rng.pick(SEED_TYPE_LIST);
      const anchor = new WorldObject({
        id: `L${def.index}-anchor-${i}`,
        type: OBJECT_TYPES.ANCHOR,
        x: rng.int(margin, CONFIG.CANVAS_WIDTH - margin),
        y: rng.int(margin, CONFIG.CANVAS_HEIGHT - margin),
        radius: rng.int(12, 18),
        color: seedType.color,
        solid: false,
      });
      anchor.seedTypeId = seedType.id;
      objects.push(anchor);
    }

    // Seeded solid obstacles
    for (let i = 0; i < def.obstacleCount; i++) {
      objects.push(
        new WorldObject({
          id: `L${def.index}-obstacle-${i}`,
          type: OBJECT_TYPES.OBSTACLE,
          x: rng.int(150, CONFIG.CANVAS_WIDTH - 220),
          y: rng.int(80, CONFIG.CANVAS_HEIGHT - 140),
          width: rng.int(44, 96),
          height: rng.int(28, 64),
          color: "#30363d",
          solid: true,
        })
      );
    }

    // Interactive objects: moveable block, seed container, and toggle switch
    // (all pinnable with the Anchor mechanic!)
    const block = new WorldObject({
      id: `L${def.index}-block-0`,
      type: OBJECT_TYPES.BLOCK,
      x: rng.int(220, CONFIG.CANVAS_WIDTH - 280),
      y: rng.int(160, CONFIG.CANVAS_HEIGHT - 200),
      width: 40,
      height: 40,
      color: "#8b5a2b",
      solid: true,
    });
    block.moveable = true;
    objects.push(block);

    const container = new WorldObject({
      id: `L${def.index}-container-0`,
      type: OBJECT_TYPES.CONTAINER,
      x: rng.int(180, CONFIG.CANVAS_WIDTH - 240),
      y: rng.int(140, CONFIG.CANVAS_HEIGHT - 200),
      width: 38,
      height: 30,
      color: "#6e4b2a",
      solid: false,
    });
    container.opened = false;
    objects.push(container);

    const floorSwitch = new WorldObject({
      id: `L${def.index}-switch-0`,
      type: OBJECT_TYPES.SWITCH,
      x: rng.int(240, CONFIG.CANVAS_WIDTH - 300),
      y: rng.int(180, CONFIG.CANVAS_HEIGHT - 190),
      width: 34,
      height: 20,
      color: "#484f58",
      solid: false,
    });
    floorSwitch.pressed = false;
    objects.push(floorSwitch);

    // Level exit portal (unlocks once all anchors are collected)
    objects.push(
      new WorldObject({
        id: `L${def.index}-portal`,
        type: OBJECT_TYPES.PORTAL,
        x: def.portal.x,
        y: def.portal.y,
        width: def.portal.width,
        height: def.portal.height,
        color: "#3fb950",
        solid: false,
      })
    );

    this.environment = new Environment({
      background: def.background,
      gridColor: def.gridColor,
      speedModifier: def.speedModifier,
      objects,
      eventBus: this.eventBus,
    });

    this.currentLevel = {
      index: def.index,
      name: def.name,
      objective: def.objective || "",
      soilVolatility: def.soilVolatility ?? 1,
      anchorCost: def.anchorCost ?? 20,
      seed,
      spawn: { ...def.spawn },
      anchorCount: def.anchorCount,
    };

    if (this.eventBus) {
      this.eventBus.emit(EVENTS.LEVEL_LOADED, {
        index: def.index,
        name: def.name,
        seed,
      });
    }

    return this.currentLevel;
  }

  /** Advance to the next level, wrapping back to Level 1 after Level 3. */
  nextLevel() {
    const nextIdx =
      this.currentLevel && this.currentLevel.index < this.totalLevels
        ? this.currentLevel.index + 1
        : 1;
    return this.loadLevel(nextIdx);
  }

  /** Reload the current level from its anchor seed. */
  resetLevel() {
    const index = this.currentLevel ? this.currentLevel.index : 1;
    return this.loadLevel(index);
  }
}
