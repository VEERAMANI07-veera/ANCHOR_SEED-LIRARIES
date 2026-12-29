/**
 * EventBus — Decoupled pub/sub communication layer between the
 * Game Engine, Player, WorldObjects, Environment, and LevelManager.
 */
export class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
  }

  /**
   * Subscribe to an event.
   * @param {string} eventName
   * @param {(payload?: any) => void} handler
   * @returns {() => void} Unsubscribe function
   */
  on(eventName, handler) {
    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, new Set());
    }
    this._listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  /**
   * Unsubscribe a handler from an event.
   * @param {string} eventName
   * @param {(payload?: any) => void} handler
   */
  off(eventName, handler) {
    const handlers = this._listeners.get(eventName);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this._listeners.delete(eventName);
      }
    }
  }

  /**
   * Emit an event to all registered listeners.
   * @param {string} eventName
   * @param {any} [payload]
   */
  emit(eventName, payload) {
    const handlers = this._listeners.get(eventName);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  /** Remove all listeners. */
  clear() {
    this._listeners.clear();
  }
}

/**
 * Standard Event Names used across the architecture.
 * Naming convention: `<domain>:<action>` in lowercase kebab-case.
 */
export const EVENTS = Object.freeze({
  GAME_STATE_CHANGED: "game:state-changed",
  LEVEL_LOADED: "level:loaded",
  LEVEL_COMPLETED: "level:completed",
  PLAYER_MOVED: "player:moved",
  PLAYER_DAMAGED: "player:damaged",
  OBJECT_INTERACTED: "object:interacted",
  OBJECT_COLLECTED: "object:collected",
  ENVIRONMENT_COLLISION: "environment:collision",
  SEED_SELECTED: "seed:selected",
  SEED_STORED: "seed:stored",
  ANCHOR_TOGGLED: "anchor:toggled",
  SEED_MATCHED: "seed:matched",
  SEED_MISMATCHED: "seed:mismatched",
  RESOURCE_UPDATED: "resource:updated",
});
