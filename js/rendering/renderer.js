import { CONFIG } from "../core/config.js";

/**
 * Canvas 2D Rendering Pipeline.
 * Responsible strictly for drawing the current game snapshot.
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
   * @param {object} snapshot.player
   * @param {string} snapshot.state
   * @param {number} snapshot.fps
   */
  render({ level, player }) {
    const ctx = this.ctx;
    const { width, height } = this.canvas;

    // 1. Background clear
    ctx.fillStyle = "#0a0e14";
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle reference grid
    this._drawGrid(ctx, width, height, 48);

    // 3. Seeded level anchor nodes (Phase 1 placeholder geometry)
    if (level && Array.isArray(level.nodes)) {
      this._drawLevelNodes(ctx, level.nodes);
    }

    // 4. Player entity
    if (player) {
      this._drawPlayer(ctx, player);
    }
  }

  _drawGrid(ctx, width, height, step) {
    ctx.save();
    ctx.strokeStyle = "rgba(48, 54, 61, 0.35)";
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

  _drawLevelNodes(ctx, nodes) {
    ctx.save();
    for (const node of nodes) {
      ctx.fillStyle = "rgba(88, 166, 255, 0.16)";
      ctx.strokeStyle = "rgba(88, 166, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
