import { EVENTS } from "../core/eventBus.js";

/**
 * Catalog of distinct magical seed types available in the Anchor Seed Library.
 */
export const SEED_TYPES = Object.freeze({
  SUNBLOOM: Object.freeze({
    id: "sunbloom",
    name: "Sunbloom",
    rarity: "common",
    color: "#ffd33d",
    value: 10,
    containerId: "jar-common",
  }),
  MOSSDEW: Object.freeze({
    id: "mossdew",
    name: "Mossdew",
    rarity: "common",
    color: "#3fb950",
    value: 10,
    containerId: "jar-common",
  }),
  AETHERBELL: Object.freeze({
    id: "aetherbell",
    name: "Aetherbell",
    rarity: "uncommon",
    color: "#58a6ff",
    value: 20,
    containerId: "jar-arcane",
  }),
  STARSPORE: Object.freeze({
    id: "starspore",
    name: "Starspore",
    rarity: "rare",
    color: "#d2a8ff",
    value: 40,
    containerId: "vault-rare",
  }),
});

export const SEED_TYPE_LIST = Object.freeze(Object.values(SEED_TYPES));

/**
 * Storage container for collected seeds (e.g., glass jar, arcane vial, rare vault).
 */
export class SeedContainer {
  /**
   * @param {object} options
   * @param {string} options.id
   * @param {string} options.label
   * @param {number} [options.capacity=50]
   */
  constructor({ id, label, capacity = 50 }) {
    this.id = id;
    this.label = label;
    this.capacity = capacity;
    /** @type {Map<string, number>} */
    this.items = new Map();
  }

  /** Total seeds currently stored in this container. */
  get count() {
    let total = 0;
    for (const qty of this.items.values()) total += qty;
    return total;
  }

  /** Whether the container has reached capacity. */
  get isFull() {
    return this.count >= this.capacity;
  }

  /** Store one or more seeds of a given type ID. */
  add(seedTypeId, amount = 1) {
    if (this.count + amount > this.capacity) return false;
    this.items.set(seedTypeId, (this.items.get(seedTypeId) || 0) + amount);
    return true;
  }

  /** Get stored count for a specific seed type ID. */
  getCount(seedTypeId) {
    return this.items.get(seedTypeId) || 0;
  }
}

/**
 * Seed Library System — manages storage containers, active seed selection,
 * and collection tracking across all three levels.
 */
export class SeedLibrary {
  /**
   * @param {import("../core/eventBus.js").EventBus} eventBus
   */
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.containers = new Map([
      ["jar-common", new SeedContainer({ id: "jar-common", label: "Common Jar", capacity: 60 })],
      ["jar-arcane", new SeedContainer({ id: "jar-arcane", label: "Arcane Vial", capacity: 40 })],
      ["vault-rare", new SeedContainer({ id: "vault-rare", label: "Star Vault", capacity: 25 })],
    ]);

    /** @type {Map<string, number>} */
    this.collected = new Map();
    for (const type of SEED_TYPE_LIST) {
      this.collected.set(type.id, 0);
    }

    this.selectedSeedId = SEED_TYPE_LIST[0].id;
    this.totalPoints = 0;
  }

  /** Currently selected seed definition. */
  get selectedSeed() {
    return SEED_TYPE_LIST.find((s) => s.id === this.selectedSeedId) || SEED_TYPE_LIST[0];
  }

  /** Select a seed type by ID. */
  selectSeed(seedTypeId) {
    const found = SEED_TYPE_LIST.find((s) => s.id === seedTypeId);
    if (!found) return false;
    this.selectedSeedId = found.id;
    this.eventBus.emit(EVENTS.SEED_SELECTED, { seed: found });
    return true;
  }

  /** Cycle selection forward (+1) or backward (-1). */
  cycleSeed(direction = 1) {
    const idx = SEED_TYPE_LIST.findIndex((s) => s.id === this.selectedSeedId);
    const nextIdx =
      (idx + direction + SEED_TYPE_LIST.length) % SEED_TYPE_LIST.length;
    return this.selectSeed(SEED_TYPE_LIST[nextIdx].id);
  }

  /**
   * Store a collected seed inside its designated container and update totals.
   * @param {string} seedTypeId
   */
  collect(seedTypeId) {
    const type =
      SEED_TYPE_LIST.find((s) => s.id === seedTypeId) || SEED_TYPES.SUNBLOOM;
    const container = this.containers.get(type.containerId);
    const stored = container ? container.add(type.id, 1) : false;

    this.collected.set(type.id, (this.collected.get(type.id) || 0) + 1);
    this.totalPoints += type.value;

    this.eventBus.emit(EVENTS.SEED_STORED, {
      seed: type,
      containerId: container ? container.id : null,
      stored,
      count: this.collected.get(type.id),
      totalPoints: this.totalPoints,
    });

    return { type, stored, count: this.collected.get(type.id) };
  }

  /** Return a UI-friendly snapshot of all seed types, counts, and selection. */
  getSummary() {
    return {
      selectedSeedId: this.selectedSeedId,
      totalPoints: this.totalPoints,
      entries: SEED_TYPE_LIST.map((seed) => ({
        ...seed,
        count: this.collected.get(seed.id) || 0,
      })),
    };
  }
}
