/**
 * Lightweight 2D Particle & Transition VFX System.
 * Handles seed collection bursts, anchor sparks, soil transformation particles,
 * and smooth level transition fades.
 */
export class ParticleSystem {
  constructor() {
    /** @type {Array<{ x: number, y: number, vx: number, vy: number, r: number, color: string, life: number, maxLife: number }>} */
    this.particles = [];
    this.transitionAlpha = 0;
  }

  /** Clear particles and trigger a brief fade-in transition. */
  triggerTransition() {
    this.particles = [];
    this.transitionAlpha = 0.75;
  }

  /**
   * Spawn a radial burst of glowing particles.
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} [count=14]
   * @param {number} [speed=95]
   */
  burst(x, y, color, count = 14, speed = 95) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 12,
        r: 2 + Math.random() * 2.5,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  /** Rising sparkle column for soil transformation feedback. */
  soilTransform(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 70,
        y: y + Math.random() * 10,
        vx: (Math.random() - 0.5) * 26,
        vy: -40 - Math.random() * 65,
        r: 2 + Math.random() * 3,
        color,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
      });
    }
  }

  /** Advance particle physics and fade transition. */
  update(dt) {
    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.4);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 65 * dt; // subtle gravity
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }
}
