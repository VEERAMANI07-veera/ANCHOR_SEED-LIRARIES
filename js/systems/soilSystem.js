import { clamp } from "../core/utils.js";

/**
 * Environmental requirements for each seed type.
 */
export const SEED_REQUIREMENTS = Object.freeze({
  sunbloom: Object.freeze({
    moisture: [25, 65],
    temperature: [20, 38],
    fertility: [40, 100],
  }),
  mossdew: Object.freeze({
    moisture: [60, 100],
    temperature: [10, 26],
    fertility: [45, 100],
  }),
  aetherbell: Object.freeze({
    moisture: [35, 80],
    temperature: [14, 30],
    fertility: [55, 100],
  }),
  starspore: Object.freeze({
    moisture: [15, 55],
    temperature: [8, 24],
    fertility: [60, 100],
  }),
});

/**
 * Base soil type profiles for each soil plot.
 */
const INITIAL_SOIL_PROFILES = Object.freeze({
  "plot-sunlit": { type: "Loam", moisture: 45, temperature: 29, fertility: 72 },
  "plot-mossy": { type: "Mossbed", moisture: 78, temperature: 18, fertility: 76 },
  "plot-arcane": { type: "Arcane Silt", moisture: 58, temperature: 21, fertility: 82 },
  "plot-starlit": { type: "Starlit Ash", moisture: 35, temperature: 15, fertility: 88 },
});

/**
 * Soil System
 * Tracks dynamic moisture, temperature, and fertility across all soil plots
 * and evaluates whether a plot currently satisfies a seed's requirements.
 */
export class SoilSystem {
  constructor() {
    this.time = 0;
    this.volatility = 1.0;
    /** @type {Map<string, { id: string, type: string, moisture: number, temperature: number, fertility: number, base: object }>} */
    this.states = new Map();
    this.reset();
  }

  /** Set soil drift speed multiplier for the current level. */
  setVolatility(volatility = 1.0) {
    this.volatility = volatility;
  }

  /** Reset all soil plots to their baseline conditions. */
  reset() {
    this.time = 0;
    this.states.clear();
    for (const [plotId, profile] of Object.entries(INITIAL_SOIL_PROFILES)) {
      this.states.set(plotId, {
        id: plotId,
        type: profile.type,
        moisture: profile.moisture,
        temperature: profile.temperature,
        fertility: profile.fertility,
        base: { ...profile },
      });
    }
  }

  /**
   * Gently evolve moisture, temperature, and fertility over time.
   * @param {number} dt
   */
  update(dt) {
    this.time += dt * this.volatility;
    let idx = 0;
    for (const state of this.states.values()) {
      const phase = idx * 1.4;
      state.moisture = clamp(
        state.base.moisture + Math.sin(this.time * 0.25 + phase) * 8,
        5,
        100
      );
      state.temperature = clamp(
        state.base.temperature + Math.cos(this.time * 0.18 + phase) * 3.5,
        4,
        42
      );
      // Fertility slowly regenerates toward its baseline
      state.fertility = clamp(
        state.fertility + (state.base.fertility - state.fertility) * 0.08 * dt,
        10,
        100
      );
      idx += 1;
    }
  }

  /** Consume a small amount of fertility when a seed is successfully planted. */
  consumeFertility(plotId, amount = 10) {
    const state = this.states.get(plotId);
    if (!state) return;
    state.fertility = clamp(state.fertility - amount, 10, 100);
  }

  /** Get the live state for a specific soil plot. */
  getState(plotId) {
    return this.states.get(plotId) || null;
  }

  /**
   * Evaluate whether the live soil conditions meet a seed's requirements.
   * @param {string} seedTypeId
   * @param {string} plotId
   */
  evaluateSeed(seedTypeId, plotId) {
    const req = SEED_REQUIREMENTS[seedTypeId];
    const state = this.states.get(plotId);
    if (!req || !state) return { suitable: true, reasons: [] };

    const reasons = [];
    if (
      state.moisture < req.moisture[0] ||
      state.moisture > req.moisture[1]
    ) {
      reasons.push("MOISTURE");
    }
    if (
      state.temperature < req.temperature[0] ||
      state.temperature > req.temperature[1]
    ) {
      reasons.push("TEMP");
    }
    if (state.fertility < req.fertility[0]) {
      reasons.push("FERTILITY");
    }

    return { suitable: reasons.length === 0, reasons };
  }
}
