/**
 * Global configuration and constants for the Anchor Seed project.
 */
export const CONFIG = Object.freeze({
  TITLE: "ANCHOR SEED",
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 540,
  DEFAULT_SEED: "ANCHOR-001",
  TARGET_FPS: 60,
  MAX_DELTA_TIME: 0.05, // Clamp dt (seconds) to avoid physics spikes on tab switch
  PLAYER: Object.freeze({
    SIZE: 28,
    SPEED: 260,
    COLOR: "#58a6ff",
  }),
  GAME_STATE: Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    VICTORY: "VICTORY",
    GAME_OVER: "GAME_OVER",
  }),
});
