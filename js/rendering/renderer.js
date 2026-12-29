import { CONFIG } from "../core/config.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";

/**
 * Canvas 2D Rendering Pipeline.
 * Stateless consumer that draws the current game snapshot.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.canvas.width = CONFIG.CANVAS_WIDTH;
    this.canvas.height = CONFIG.CANVAS_HEIGHT;
  }

  /**
   * Render one frame.
   * @param {object} snapshot
   * @param {object | null} snapshot.level
   * @param {import("../world/environment.js").Environment | null} snapshot.environment
   * @param {import("../entities/player.js").Player} snapshot.player
   */
  render({ environment, player }) {
    const ctx = this.ctx;
    const { width, height } = this.canvas;

    // 1. Background clear
    ctx.fillStyle = environment ? environment.background : "#0a0e14";
    ctx.fillRect(0, 0, width, height);

    // 2. Reference grid
    const gridColor = environment
      ? environment.gridColor
      : "rgba(48, 54, 61, 0.35)";
    this._drawGrid(ctx, width, height, 48, gridColor);

    // 3. World objects (obstacles, anchors, portal)
    if (environment) {
      const portalUnlocked = environment.getRemainingAnchors() === 0;
      for (const obj of environment.objects) {
        if (!obj.active) continue;
        if (obj.type === OBJECT_TYPES.ANCHOR) {
          this._drawAnchor(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.OBSTACLE) {
          this._drawObstacle(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.PORTAL) {
          this._drawPortal(ctx, obj, portalUnlocked);
        }
      }
    }

    // 4. Player entity
    if (player) {
      this._drawPlayer(ctx, player);
    }
  }

  _drawGrid(ctx, width, height, step, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawAnchor(ctx, node) {
    ctx.save();
    ctx.fillStyle = "rgba(88, 166, 255, 0.22)";
    ctx.strokeStyle = node.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawObstacle(ctx, obstacle) {
    ctx.save();
    ctx.fillStyle = obstacle.color;
    ctx.strokeStyle = "#484f58";
    ctx.lineWidth = 1.5;
    ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    ctx.restore();
  }

  _drawPortal(ctx, portal, unlocked) {
    ctx.save();
    ctx.fillStyle = unlocked
      ? "rgba(63, 185, 80, 0.35)"
      : "rgba(139, 148, 158, 0.15)";
    ctx.strokeStyle = unlocked ? portal.color : "#6e7681";
    ctx.lineWidth = 2;
    ctx.fillRect(portal.x, portal.y, portal.width, portal.height);
    ctx.strokeRect(portal.x, portal.y, portal.width, portal.height);
    ctx.restore();
  }

  _drawPlayer(ctx, player) {
    ctx.save();
    ctx.fillStyle = player.color;
    ctx.shadowColor = "rgba(88, 166, 255, 0.45)";
    ctx.shadowBlur = 12;
    ctx.fillRect(player.x, player.y, player.size, player.size);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x, player.y, player.size, player.size);
    ctx.restore();
  }
}
