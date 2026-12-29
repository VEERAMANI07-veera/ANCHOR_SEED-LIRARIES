import { CONFIG } from "../core/config.js";

/**
 * Structured definitions for all three levels.
 * Each level configures its own environment theme, speed modifier,
 * anchor count, obstacle count, and exit portal location.
 */
export const LEVEL_DEFINITIONS = Object.freeze([
  {
    index: 1,
    name: "Root Sanctuary",
    background: "#0a0e14",
    gridColor: "rgba(48, 54, 61, 0.35)",
    speedModifier: 1.0,
    anchorCount: 4,
    obstacleCount: 3,
    spawn: { x: 80, y: CONFIG.CANVAS_HEIGHT / 2 - CONFIG.PLAYER.SIZE / 2 },
    portal: { x: CONFIG.CANVAS_WIDTH - 96, y: CONFIG.CANVAS_HEIGHT / 2 - 24, width: 36, height: 48 },
  },
  {
    index: 2,
    name: "Signal Drift",
    background: "#0b1220",
    gridColor: "rgba(56, 139, 253, 0.18)",
    speedModifier: 1.15,
    anchorCount: 6,
    obstacleCount: 5,
    spawn: { x: 80, y: 80 },
    portal: { x: CONFIG.CANVAS_WIDTH - 96, y: CONFIG.CANVAS_HEIGHT - 96, width: 36, height: 48 },
  },
  {
    index: 3,
    name: "Core Convergence",
    background: "#120d1d",
    gridColor: "rgba(163, 113, 247, 0.18)",
    speedModifier: 1.25,
    anchorCount: 8,
    obstacleCount: 7,
    spawn: { x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.SIZE / 2, y: CONFIG.CANVAS_HEIGHT - 84 },
    portal: { x: CONFIG.CANVAS_WIDTH / 2 - 18, y: 40, width: 36, height: 48 },
  },
]);
