import { CONFIG } from "../core/config.js";

/**
 * Structured definitions for all three levels (Phase 15).
 *   Level 1 — Calm tutorial sanctuary (movement, anchoring, basic matching)
 *   Level 2 — Advanced signal drift (moving blockers, tighter resources)
 *   Level 3 — Final core convergence (changing soil, complex obstacles, all mechanics)
 */
export const LEVEL_DEFINITIONS = Object.freeze([
  {
    index: 1,
    name: "Root Sanctuary",
    objective: "WASD/Click: Move · Space/E: Pin · F: Match Seed & Soil",
    background: "#0a0e14",
    gridColor: "rgba(48, 54, 61, 0.3)",
    speedModifier: 1.0,
    anchorCount: 4,
    obstacleCount: 2,
    soilVolatility: 0.25,
    anchorCost: 10,
    spawn: { x: 80, y: CONFIG.CANVAS_HEIGHT / 2 - CONFIG.PLAYER.SIZE / 2 },
    portal: { x: CONFIG.CANVAS_WIDTH - 96, y: CONFIG.CANVAS_HEIGHT / 2 - 24, width: 36, height: 48 },
  },
  {
    index: 2,
    name: "Signal Drift",
    objective: "Avoid Moving Blockers · Manage Anchor Energy · Collect 6 Seeds",
    background: "#0b1220",
    gridColor: "rgba(56, 139, 253, 0.18)",
    speedModifier: 1.15,
    anchorCount: 6,
    obstacleCount: 5,
    soilVolatility: 0.9,
    anchorCost: 20,
    spawn: { x: 80, y: 80 },
    portal: { x: CONFIG.CANVAS_WIDTH - 96, y: CONFIG.CANVAS_HEIGHT - 120, width: 36, height: 48 },
  },
  {
    index: 3,
    name: "Core Convergence",
    objective: "Shifting Soil & All Hazards · Pin Blockers & Restore the Library",
    background: "#120d1d",
    gridColor: "rgba(163, 113, 247, 0.18)",
    speedModifier: 1.25,
    anchorCount: 8,
    obstacleCount: 7,
    soilVolatility: 1.75,
    anchorCost: 25,
    spawn: { x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.SIZE / 2, y: CONFIG.CANVAS_HEIGHT - 110 },
    portal: { x: CONFIG.CANVAS_WIDTH / 2 - 18, y: 40, width: 36, height: 48 },
  },
]);
