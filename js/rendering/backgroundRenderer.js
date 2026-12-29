import { createSeededRNG } from "../core/seed.js";

/**
 * Layered Magical 2D Seed Library Background Renderer.
 * Renders 5 distinct depth layers:
 *   1. Atmospheric canopy gradient + drifting magical spores
 *   2. Far greenhouse arches & silhouette library bays
 *   3. Midground bookshelves with seed jars, tomes & glowing lanterns
 *   4. Lush garden areas with foliage, vines & blossoms
 *   5. Layered soil platform with grass strip, roots & pebbles
 */
export class BackgroundRenderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this._cachedSeed = null;
    this._spores = [];
    this._books = [];
    this._flowers = [];
    this._pebbles = [];
  }

  /**
   * Pre-generate deterministic decorative elements for a given level seed.
   * @param {string} seed
   */
  _ensureScene(seed) {
    if (this._cachedSeed === seed) return;
    this._cachedSeed = seed;

    const rng = createSeededRNG(`${seed}-bg`);

    // Magical drifting spores
    this._spores = Array.from({ length: 28 }, () => ({
      x: rng.range(0, this.width),
      y: rng.range(20, this.height - 90),
      r: rng.range(1.2, 3),
      speed: rng.range(6, 16),
      phase: rng.range(0, Math.PI * 2),
      color: rng.pick(["#ffe58f", "#95de64", "#79c0ff", "#d2a8ff"]),
    }));

    // Library books & glowing seed jars across midground shelves
    const bookColors = ["#8b5cf6", "#3fb950", "#d29922", "#58a6ff", "#f78166", "#a371f7"];
    this._books = [];
    const shelfYs = [138, 198, 258, 318];
    const shelfBays = [
      { startX: 48, endX: 224 },
      { startX: this.width - 224, endX: this.width - 48 },
    ];
    for (const bay of shelfBays) {
      for (const y of shelfYs) {
        let x = bay.startX + 6;
        while (x < bay.endX - 18) {
          const w = rng.int(8, 16);
          const h = rng.int(26, 40);
          const isJar = rng.next() < 0.28;
          this._books.push({
            x,
            y: y - h,
            w,
            h,
            isJar,
            color: rng.pick(bookColors),
          });
          x += w + rng.int(2, 5);
        }
      }
    }

    // Garden blossoms along side garden beds
    this._flowers = [];
    const gardenZones = [
      { startX: 20, endX: 235 },
      { startX: this.width - 235, endX: this.width - 20 },
    ];
    for (const zone of gardenZones) {
      for (let i = 0; i < 10; i++) {
        this._flowers.push({
          x: rng.range(zone.startX, zone.endX),
          y: rng.range(this.height - 96, this.height - 72),
          r: rng.range(3.5, 6),
          color: rng.pick(["#ff7b72", "#ffd33d", "#79c0ff", "#d2a8ff", "#7ee787"]),
        });
      }
    }

    // Soil platform pebbles
    this._pebbles = Array.from({ length: 24 }, () => ({
      x: rng.range(16, this.width - 16),
      y: rng.range(this.height - 54, this.height - 12),
      rx: rng.range(3, 8),
      ry: rng.range(2, 4.5),
    }));
  }

  /**
   * Draw all 5 background layers.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object | null} level
   * @param {number} time Elapsed seconds for ambient animation
   */
  draw(ctx, level, time = 0) {
    this.time = time;
    const levelIndex = level ? level.index : 1;
    const seed = level ? level.seed : "ANCHOR-001-L1";
    this._ensureScene(seed);

    this._drawCanopy(ctx, levelIndex);
    this._drawFarArches(ctx);
    this._drawBookshelvesAndLanterns(ctx);
    this._drawGardenAreas(ctx);
    this._drawSoilPlatform(ctx);
    this._drawSpores(ctx);
  }

  /** Layer 1: Magical sky/canopy atmospheric gradient. */
  _drawCanopy(ctx, levelIndex) {
    const palettes = {
      1: ["#0a1622", "#12262e", "#19382e"],
      2: ["#0b1426", "#13233d", "#163042"],
      3: ["#150e24", "#211638", "#222042"],
    };
    const [top, mid, bottom] = palettes[levelIndex] || palettes[1];
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, top);
    grad.addColorStop(0.58, mid);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /** Layer 2: Tall arched greenhouse windows & distant library pillars. */
  _drawFarArches(ctx) {
    ctx.save();
    const archCount = 3;
    const archW = 140;
    const gap = 36;
    const totalW = archCount * archW + (archCount - 1) * gap;
    const startX = (this.width - totalW) / 2;

    for (let i = 0; i < archCount; i++) {
      const x = startX + i * (archW + gap);
      const y = 42;
      const h = this.height - 110;

      // Soft skylight glow inside arch
      const glow = ctx.createLinearGradient(x, y, x, y + h);
      glow.addColorStop(0, "rgba(121, 192, 255, 0.14)");
      glow.addColorStop(1, "rgba(63, 185, 80, 0.05)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + archW / 2, y + archW / 2, archW / 2, Math.PI, 0);
      ctx.lineTo(x + archW, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();

      // Arch frame
      ctx.strokeStyle = "rgba(139, 148, 158, 0.28)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Mullion lines
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + archW / 2, y);
      ctx.lineTo(x + archW / 2, y + h);
      ctx.moveTo(x, y + 140);
      ctx.lineTo(x + archW, y + 140);
      ctx.moveTo(x, y + 250);
      ctx.lineTo(x + archW, y + 250);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Layer 3: Wooden library bookshelves, books, seed jars & hanging lanterns. */
  _drawBookshelvesAndLanterns(ctx) {
    ctx.save();
    const bays = [
      { x: 40, w: 192 },
      { x: this.width - 232, w: 192 },
    ];

    for (const bay of bays) {
      // Back panel
      ctx.fillStyle = "rgba(38, 25, 18, 0.88)";
      ctx.fillRect(bay.x, 82, bay.w, 260);
      ctx.strokeStyle = "#5c3d28";
      ctx.lineWidth = 4;
      ctx.strokeRect(bay.x, 82, bay.w, 260);

      // Horizontal shelf planks
      for (const y of [138, 198, 258, 318]) {
        ctx.fillStyle = "#4d311f";
        ctx.fillRect(bay.x + 2, y, bay.w - 4, 8);
      }
    }

    // Books and glowing seed jars
    for (const item of this._books) {
      if (item.isJar) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.fillRect(item.x, item.y + 8, item.w, item.h - 8);
        ctx.fillStyle = item.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(item.x + item.w / 2, item.y + item.h - 8, item.w * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(item.x + 1, item.y + 4, item.w - 2, 5);
      } else {
        ctx.fillStyle = item.color;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(item.x, item.y, item.w, item.h);
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(item.x + 2, item.y + 6, item.w - 4, 2);
        ctx.globalAlpha = 1;
      }
    }

    // Hanging warm lanterns
    const pulse = 0.88 + Math.sin(this.time * 2.2) * 0.12;
    for (const lx of [280, this.width / 2, this.width - 280]) {
      ctx.strokeStyle = "#6e7681";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 56);
      ctx.stroke();

      const halo = ctx.createRadialGradient(lx, 66, 2, lx, 66, 54 * pulse);
      halo.addColorStop(0, "rgba(255, 211, 61, 0.38)");
      halo.addColorStop(1, "rgba(255, 211, 61, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, 66, 54 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd33d";
      ctx.fillRect(lx - 6, 56, 12, 16);
      ctx.strokeStyle = "#8b5a2b";
      ctx.strokeRect(lx - 6, 56, 12, 16);
    }
    ctx.restore();
  }

  /** Layer 4: Side garden beds with lush foliage mounds and glowing flowers. */
  _drawGardenAreas(ctx) {
    ctx.save();
    const groundY = this.height - 68;

    // Foliage bushes left & right
    const bushes = [
      { x: 56, y: groundY - 6, r: 42, color: "#1d4d32" },
      { x: 112, y: groundY - 12, r: 36, color: "#24613c" },
      { x: 172, y: groundY - 4, r: 30, color: "#2d7347" },
      { x: this.width - 56, y: groundY - 6, r: 42, color: "#1d4d32" },
      { x: this.width - 112, y: groundY - 12, r: 36, color: "#24613c" },
      { x: this.width - 172, y: groundY - 4, r: 30, color: "#2d7347" },
    ];
    for (const b of bushes) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, Math.PI, 0);
      ctx.fill();
    }

    // Glowing blossoms
    for (const f of this._flowers) {
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Layer 5: Foreground soil platform with grass trim, roots & pebbles. */
  _drawSoilPlatform(ctx) {
    ctx.save();
    const topY = this.height - 68;

    // Deep earth body
    const soilGrad = ctx.createLinearGradient(0, topY, 0, this.height);
    soilGrad.addColorStop(0, "#4a2f1d");
    soilGrad.addColorStop(0.45, "#362013");
    soilGrad.addColorStop(1, "#21130b");
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, topY, this.width, 68);

    // Rich moss/grass top strip
    ctx.fillStyle = "#2ea043";
    ctx.fillRect(0, topY - 4, this.width, 10);
    ctx.fillStyle = "#3fb950";
    ctx.fillRect(0, topY - 4, this.width, 4);

    // Pebbles inside soil
    ctx.fillStyle = "rgba(139, 115, 95, 0.35)";
    for (const p of this._pebbles) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Ambient magical spores drifting upward softly. */
  _drawSpores(ctx) {
    ctx.save();
    for (const s of this._spores) {
      const y =
        this.height -
        78 -
        ((s.y + this.time * s.speed) % (this.height - 100));
      const x = s.x + Math.sin(this.time * 1.1 + s.phase) * 14;
      const alpha = 0.35 + Math.sin(this.time * 2 + s.phase) * 0.25;

      ctx.globalAlpha = Math.max(0.1, alpha);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
