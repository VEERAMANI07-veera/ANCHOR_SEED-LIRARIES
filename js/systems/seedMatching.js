import { CONFIG } from "../core/config.js";
import { EVENTS } from "../core/eventBus.js";

/**
 * Soil plots placed along the bottom soil platform with unique conditions
 * and compatible seed type IDs.
 */
export const SOIL_PLOTS = Object.freeze([
  Object.freeze({
    id: "plot-sunlit",
    label: "SUNLIT",
    condition: "sunlit",
    compatibleSeedId: "sunbloom",
    color: "#d29922",
    x: 150,
    y: CONFIG.CANVAS_HEIGHT - 64,
    width: 110,
    height: 36,
  }),
  Object.freeze({
    id: "plot-mossy",
    label: "MOSSY",
    condition: "mossy",
    compatibleSeedId: "mossdew",
    color: "#2ea043",
    x: 330,
    y: CONFIG.CANVAS_HEIGHT - 64,
    width: 110,
    height: 36,
  }),
  Object.freeze({
    id: "plot-arcane",
    label: "ARCANE",
    condition: "arcane",
    compatibleSeedId: "aetherbell",
    color: "#388bfd",
    x: 520,
    y: CONFIG.CANVAS_HEIGHT - 64,
    width: 110,
    height: 36,
  }),
  Object.freeze({
    id: "plot-starlit",
    label: "STARLIT",
    condition: "starlit",
    compatibleSeedId: "starspore",
    color: "#a371f7",
    x: 700,
    y: CONFIG.CANVAS_HEIGHT - 64,
    width: 110,
    height: 36,
  }),
]);

/**
 * Pure compatibility rule: returns true if the seed matches the soil plot.
 * @param {string} seedTypeId
 * @param {object} plot
 * @returns {boolean}
 */
export function isSeedCompatible(seedTypeId, plot) {
  return Boolean(plot && plot.compatibleSeedId === seedTypeId);
}

/**
 * Seed Matching System
 * Checks compatibility between the player's selected seed and the nearest
 * soil plot, emits events, and drives floating success/error feedback.
 */
export class SeedMatchingSystem {
  /**
   * @param {import("../core/eventBus.js").EventBus} eventBus
   */
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.plots = SOIL_PLOTS;
    this.matches = 0;
    this.mismatches = 0;
    /** @type {Array<{ x: number, y: number, text: string, color: string, life: number, maxLife: number }>} */
    this.feedbacks = [];
    /** @type {Map<string, string>} plotId -> planted seed color */
    this.planted = new Map();
  }

  /** Reset level feedback and planted sprouts. */
  reset() {
    this.feedbacks = [];
    this.planted.clear();
  }

  /**
   * Attempt to match the selected seed with the soil plot directly below/near the player.
   * @param {import("../entities/player.js").Player} player
   * @param {{ id: string, name: string, color: string }} selectedSeed
   */
  tryMatch(player, selectedSeed, soilSystem = null) {
    if (!selectedSeed) return null;
    const center = player.getCenter();

    // Pick nearest plot horizontally when player is in the lower garden band
    let nearest = null;
    let bestDist = 110;
    for (const plot of this.plots) {
      const px = plot.x + plot.width / 2;
      const dist = Math.abs(center.x - px);
      if (dist <= bestDist) {
        bestDist = dist;
        nearest = plot;
      }
    }

    if (!nearest) return null;

    const compatible = isSeedCompatible(selectedSeed.id, nearest);
    const soilCheck = soilSystem
      ? soilSystem.evaluateSeed(selectedSeed.id, nearest.id)
      : { suitable: true, reasons: [] };
    const ok = compatible && soilCheck.suitable;
    const fx = nearest.x + nearest.width / 2;
    const fy = nearest.y - 12;

    if (ok) {
      this.matches += 1;
      this.planted.set(nearest.id, selectedSeed.color);
      if (soilSystem) soilSystem.consumeFertility(nearest.id, 10);
      this.feedbacks.push({
        x: fx,
        y: fy,
        text: `MATCHED! ${selectedSeed.name}`,
        color: "#3fb950",
        life: 0,
        maxLife: 1.4,
      });
      this.eventBus.emit(EVENTS.SEED_MATCHED, {
        seed: selectedSeed,
        plot: nearest,
        matches: this.matches,
      });
    } else {
      this.mismatches += 1;
      const reasonText = compatible && soilCheck.reasons.length
        ? `BAD ${soilCheck.reasons[0]}`
        : `WRONG SOIL`;
      this.feedbacks.push({
        x: fx,
        y: fy,
        text: reasonText,
        color: "#f85149",
        life: 0,
        maxLife: 1.4,
      });
      this.eventBus.emit(EVENTS.SEED_MISMATCHED, {
        seed: selectedSeed,
        plot: nearest,
        mismatches: this.mismatches,
      });
    }

    return { ok, plot: nearest, seed: selectedSeed };
  }

  /** Advance floating match/mismatch feedback animations. */
  update(dt) {
    for (let i = this.feedbacks.length - 1; i >= 0; i--) {
      const fb = this.feedbacks[i];
      fb.life += dt;
      fb.y -= 28 * dt;
      if (fb.life >= fb.maxLife) {
        this.feedbacks.splice(i, 1);
      }
    }
  }
}
