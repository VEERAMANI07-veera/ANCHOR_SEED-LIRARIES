import { CONFIG } from "../core/config.js";
import { OBJECT_TYPES } from "../entities/worldObject.js";
import { BackgroundRenderer } from "./backgroundRenderer.js";

/**
 * Canvas 2D Rendering Pipeline.
 * Responsive single-screen scaling with devicePixelRatio (HiDPI) resolution.
 * Logical coordinates always remain CONFIG.CANVAS_WIDTH x CONFIG.CANVAS_HEIGHT.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.logicalWidth = CONFIG.CANVAS_WIDTH;
    this.logicalHeight = CONFIG.CANVAS_HEIGHT;
    this.background = new BackgroundRenderer(
      this.logicalWidth,
      this.logicalHeight
    );
    this.dpr = 1;
    this.scale = 1;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);

    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._resizeObserver = new ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.canvas.parentElement);
    } else {
      this._resizeObserver = null;
    }

    this.resize();
  }

  /**
   * Recompute responsive CSS display size and HiDPI backing-store resolution
   * while preserving the 16:9 logical aspect ratio inside the viewport.
   */
  resize() {
    const parent = this.canvas.parentElement;
    const availW = parent ? parent.clientWidth - 24 : window.innerWidth - 24;
    const availH = parent ? parent.clientHeight - 24 : window.innerHeight - 72;

    const aspect = this.logicalWidth / this.logicalHeight;
    let displayW = Math.max(1, availW);
    let displayH = displayW / aspect;

    if (displayH > availH) {
      displayH = Math.max(1, availH);
      displayW = displayH * aspect;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.scale = displayW / this.logicalWidth;

    this.canvas.style.width = `${Math.floor(displayW)}px`;
    this.canvas.style.height = `${Math.floor(displayH)}px`;
    this.canvas.width = Math.max(1, Math.floor(displayW * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(displayH * this.dpr));

    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  /** Detach resize listeners and observers. */
  destroy() {
    window.removeEventListener("resize", this._onResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }

  /**
   * Render one frame in logical coordinates.
   * @param {object} snapshot
   * @param {object | null} snapshot.level
   * @param {import("../world/environment.js").Environment | null} snapshot.environment
   * @param {import("../entities/player.js").Player} snapshot.player
   */
  render({
    level,
    environment,
    player,
    anchorSystem = null,
    seedMatching = null,
    soilSystem = null,
    hazardSystem = null,
    particles = null,
    time = 0,
  }) {
    const ctx = this.ctx;
    const width = this.logicalWidth;
    const height = this.logicalHeight;

    // 1. Layered magical seed library background
    this.background.draw(ctx, level, time);

    // 2. Subtle reference grid overlay
    const gridColor = environment
      ? environment.gridColor
      : "rgba(48, 54, 61, 0.22)";
    this._drawGrid(ctx, width, height, 48, gridColor);

    // 2.5 Soil compatibility plots + live moisture/temp/fertility gauges
    if (seedMatching) {
      this._drawSoilPlots(ctx, seedMatching, soilSystem);
    }

    // 3. World objects (obstacles, anchors, portal)
    if (environment) {
      const portalUnlocked = environment.getRemainingAnchors() === 0;
      for (const obj of environment.objects) {
        if (!obj.active) continue;
        if (obj.type === OBJECT_TYPES.ANCHOR) {
          this._drawAnchor(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.OBSTACLE) {
          this._drawObstacle(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.BLOCK) {
          this._drawBlock(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.CONTAINER) {
          this._drawContainer(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.SWITCH) {
          this._drawSwitch(ctx, obj);
        } else if (obj.type === OBJECT_TYPES.PORTAL) {
          this._drawPortal(ctx, obj, portalUnlocked);
        }
      }
    }

    // 3.5 Moving blockers & environmental hazards (Phase 14)
    if (hazardSystem) {
      this._drawHazards(ctx, hazardSystem);
    }

    // 4. Anchor activation ripple effects
    if (anchorSystem) {
      this._drawAnchorEffects(ctx, anchorSystem, environment);
    }

    // 5. Player entity
    if (player) {
      this._drawPlayer(ctx, player);
    }

    // 6. Floating seed match/mismatch feedback
    if (seedMatching) {
      this._drawMatchFeedback(ctx, seedMatching);
    }

    // 6.5 Particles & screen fade transition (Phase 21)
    if (particles) {
      this._drawParticles(ctx, particles);
    }

    // 7. Compact level objective banner
    if (level && level.objective) {
      this._drawObjectiveBanner(ctx, level);
    }
  }

  _drawObjectiveBanner(ctx, level) {
    ctx.save();
    ctx.font = '12px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    const text = `LVL ${level.index}: ${level.name} — ${level.objective}`;
    const w = Math.min(this.logicalWidth - 40, ctx.measureText(text).width + 28);
    const x = (this.logicalWidth - w) / 2;
    ctx.fillStyle = "rgba(13, 17, 23, 0.72)";
    ctx.strokeStyle = "rgba(88, 166, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, 10, w, 24, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e6edf3";
    ctx.fillText(text, this.logicalWidth / 2, 26);
    ctx.restore();
  }

  _drawParticles(ctx, particleSystem) {
    ctx.save();
    for (const p of particleSystem.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (particleSystem.transitionAlpha > 0) {
      ctx.globalAlpha = particleSystem.transitionAlpha;
      ctx.fillStyle = "#0a0e14";
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }
    ctx.restore();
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

  _drawSoilPlots(ctx, seedMatching, soilSystem = null) {
    ctx.save();
    ctx.font = 'bold 11px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";

    for (const plot of seedMatching.plots) {
      const plantedColor = seedMatching.planted.get(plot.id);

      ctx.fillStyle = "rgba(13, 17, 23, 0.55)";
      ctx.strokeStyle = plot.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(plot.x, plot.y, plot.width, plot.height, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = plot.color;
      ctx.fillText(plot.label, plot.x + plot.width / 2, plot.y + 18);

      // Mini moisture / temperature / fertility bars
      const soil = soilSystem ? soilSystem.getState(plot.id) : null;
      if (soil) {
        const bx = plot.x + 8;
        const bw = plot.width - 16;
        const bars = [
          { y: plot.y + 23, pct: soil.moisture / 100, color: "#58a6ff" },
          { y: plot.y + 27, pct: soil.temperature / 45, color: "#d29922" },
          { y: plot.y + 31, pct: soil.fertility / 100, color: "#3fb950" },
        ];
        for (const bar of bars) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          ctx.fillRect(bx, bar.y, bw, 2.5);
          ctx.fillStyle = bar.color;
          ctx.fillRect(bx, bar.y, bw * Math.max(0, Math.min(1, bar.pct)), 2.5);
        }
      }

      // Show a small glowing sprout when successfully matched
      if (plantedColor) {
        ctx.fillStyle = plantedColor;
        ctx.beginPath();
        ctx.arc(plot.x + plot.width / 2, plot.y - 6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawMatchFeedback(ctx, seedMatching) {
    ctx.save();
    ctx.font = 'bold 13px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";

    for (const fb of seedMatching.feedbacks) {
      const alpha = Math.max(0, 1 - fb.life / fb.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#0d1117";
      ctx.fillText(fb.text, fb.x + 1, fb.y + 1);
      ctx.fillStyle = fb.color;
      ctx.fillText(fb.text, fb.x, fb.y);
    }

    ctx.restore();
  }

  _drawAnchor(ctx, node) {
    ctx.save();
    ctx.shadowColor = node.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.strokeStyle = node.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner glowing seed core
    ctx.fillStyle = node.color;
    ctx.beginPath();
    ctx.ellipse(node.x, node.y, node.radius * 0.36, node.radius * 0.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawHazards(ctx, hazardSystem) {
    ctx.save();

    // Pulsing spore hazard zones
    for (const h of hazardSystem.hazards) {
      const pulse = 1 + Math.sin(hazardSystem.time * 3 + h.phase) * 0.08;
      ctx.fillStyle = "rgba(248, 81, 73, 0.2)";
      ctx.strokeStyle = "#f85149";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(248, 81, 73, 0.55)";
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moving patrolling blockers
    for (const b of hazardSystem.blockers) {
      ctx.fillStyle = "#21262d";
      ctx.strokeStyle = b.pinned ? "#ffd33d" : "#d29922";
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeRect(b.x, b.y, b.width, b.height);

      // Warning stripe
      ctx.fillStyle = b.pinned ? "#ffd33d" : "rgba(248, 81, 73, 0.7)";
      ctx.fillRect(b.x + 4, b.y + 4, b.width - 8, 5);
    }

    ctx.restore();
  }

  _drawAnchorEffects(ctx, anchorSystem, environment) {
    ctx.save();

    // Pinned indicator halos on fixed objects
    if (environment) {
      for (const obj of environment.objects) {
        if (!obj.active || !obj.pinned) continue;
        const cx = obj.radius > 0 ? obj.x : obj.x + obj.width / 2;
        const cy = obj.radius > 0 ? obj.y : obj.y + obj.height / 2;
        const r = obj.radius > 0 ? obj.radius + 8 : Math.max(obj.width, obj.height) * 0.62;

        ctx.strokeStyle = "#ffd33d";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Small golden pin dot at top
        ctx.fillStyle = "#ffd33d";
        ctx.beginPath();
        ctx.arc(cx, cy - r, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Expanding activation ripples
    for (const fx of anchorSystem.effects) {
      ctx.globalAlpha = fx.alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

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

  _drawBlock(ctx, block) {
    ctx.save();
    ctx.fillStyle = block.color;
    ctx.strokeStyle = block.pinned ? "#ffd33d" : "#c69c6d";
    ctx.lineWidth = 2;
    ctx.fillRect(block.x, block.y, block.width, block.height);
    ctx.strokeRect(block.x, block.y, block.width, block.height);
    // Cross-brace lines indicating moveable crate
    ctx.beginPath();
    ctx.moveTo(block.x + 4, block.y + 4);
    ctx.lineTo(block.x + block.width - 4, block.y + block.height - 4);
    ctx.moveTo(block.x + block.width - 4, block.y + 4);
    ctx.lineTo(block.x + 4, block.y + block.height - 4);
    ctx.stroke();
    ctx.restore();
  }

  _drawContainer(ctx, container) {
    ctx.save();
    ctx.fillStyle = container.opened ? "#3a2a1d" : container.color;
    ctx.strokeStyle = container.opened ? "#6e7681" : "#d29922";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(container.x, container.y, container.width, container.height, 4);
    ctx.fill();
    ctx.stroke();
    // Lid seam and golden latch
    ctx.beginPath();
    ctx.moveTo(container.x, container.y + 10);
    ctx.lineTo(container.x + container.width, container.y + 10);
    ctx.stroke();
    if (!container.opened) {
      ctx.fillStyle = "#ffd33d";
      ctx.fillRect(container.x + container.width / 2 - 4, container.y + 7, 8, 6);
    }
    ctx.restore();
  }

  _drawSwitch(ctx, sw) {
    ctx.save();
    ctx.fillStyle = "#21262d";
    ctx.strokeStyle = sw.pressed ? "#3fb950" : "#6e7681";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sw.x, sw.y, sw.width, sw.height, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sw.pressed ? "#3fb950" : "#f85149";
    ctx.beginPath();
    ctx.arc(sw.x + sw.width / 2, sw.y + sw.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();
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

    // Subtle mouse move-target reticle
    if (player.moveTarget) {
      ctx.strokeStyle = "rgba(121, 192, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.moveTarget.x, player.moveTarget.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    const cx = player.x + player.size / 2;
    const cy = player.y + player.size / 2;
    const dir = player.facing === "left" ? -1 : 1;
    const isWalking = player.animState === "walk";
    const bob = isWalking
      ? Math.abs(Math.sin(player.animPhase)) * -3.5
      : Math.sin(player.animTime * 2.5) * 1.2;
    const stride = isWalking ? Math.sin(player.animPhase) * 4 : 0;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, player.y + player.size + 1, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy + bob);

    // Animated feet
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(-7 + stride, 9, 5, 5);
    ctx.fillRect(2 - stride, 9, 5, 5);

    // Seed-keeper cloak / body
    ctx.fillStyle = player.color;
    ctx.shadowColor = "rgba(88, 166, 255, 0.45)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(-11, -6, 22, 18, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hood / head
    ctx.fillStyle = "#1f6feb";
    ctx.beginPath();
    ctx.arc(0, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing eyes facing movement direction
    ctx.fillStyle = "#fff8dc";
    ctx.beginPath();
    ctx.arc(dir * 3.5 - 2, -6, 1.8, 0, Math.PI * 2);
    ctx.arc(dir * 3.5 + 3, -6, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Bobbing magical leaf sprout on hood
    const sway = Math.sin(player.animTime * 4) * 2;
    ctx.strokeStyle = "#3fb950";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(sway, -22, dir * 5 + sway, -24);
    ctx.stroke();

    ctx.fillStyle = "#7ee787";
    ctx.beginPath();
    ctx.ellipse(dir * 6 + sway, -24, 4, 2.5, dir * -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Compact health bar above player when damaged
    if (player.health < player.maxHealth) {
      const ratio = Math.max(0, player.health / player.maxHealth);
      ctx.fillStyle = "rgba(13, 17, 23, 0.75)";
      ctx.fillRect(-14, -34, 28, 4);
      ctx.fillStyle = ratio > 0.4 ? "#3fb950" : "#f85149";
      ctx.fillRect(-14, -34, 28 * ratio, 4);
    }

    ctx.restore();
  }
}
