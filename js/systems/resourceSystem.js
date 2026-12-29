import { EVENTS } from "../core/eventBus.js";
import { clamp } from "../core/utils.js";

/**
 * Resource Management System
 * Tracks limited Anchor Energy and Seed Capacity, monitors usage,
 * and applies penalties for incorrect actions (e.g. wrong soil matches).
 */
export class ResourceSystem {
  /**
   * @param {import("../core/eventBus.js").EventBus} eventBus
   */
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.maxEnergy = 100;
    this.energy = this.maxEnergy;
    this.energyRechargeRate = 8; // per second
    this.anchorCost = 20;
    this.mismatchPenalty = 15;

    this.seedCapacity = 12;
    this.seedsHeld = 0;

    // Usage statistics
    this.energyUsed = 0;
    this.penaltiesApplied = 0;
  }

  /** Reset resources for a new level. */
  reset() {
    this.energy = this.maxEnergy;
    this.seedsHeld = 0;
    this.energyUsed = 0;
    this.penaltiesApplied = 0;
    this._emit();
  }

  /** Passively recharge anchor energy over time. */
  update(dt) {
    if (this.energy < this.maxEnergy) {
      this.energy = clamp(
        this.energy + this.energyRechargeRate * dt,
        0,
        this.maxEnergy
      );
    }
  }

  /** Attempt to spend anchor energy. Returns true if allowed. */
  spendAnchorEnergy(amount = this.anchorCost) {
    if (this.energy < amount) return false;
    this.energy = clamp(this.energy - amount, 0, this.maxEnergy);
    this.energyUsed += amount;
    this._emit();
    return true;
  }

  /** Track a collected seed against the player's seed capacity. */
  addSeed(amount = 1) {
    if (this.seedsHeld + amount > this.seedCapacity) return false;
    this.seedsHeld += amount;
    this._emit();
    return true;
  }

  /** Apply an energy penalty for an incorrect action (e.g., wrong soil match). */
  applyPenalty(amount = this.mismatchPenalty) {
    this.energy = clamp(this.energy - amount, 0, this.maxEnergy);
    this.energyUsed += amount;
    this.penaltiesApplied += 1;
    this._emit();
  }

  getSummary() {
    return {
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      seedsHeld: this.seedsHeld,
      seedCapacity: this.seedCapacity,
      energyUsed: Math.round(this.energyUsed),
      penaltiesApplied: this.penaltiesApplied,
    };
  }

  _emit() {
    if (this.eventBus) {
      this.eventBus.emit(EVENTS.RESOURCE_UPDATED, this.getSummary());
    }
  }
}
