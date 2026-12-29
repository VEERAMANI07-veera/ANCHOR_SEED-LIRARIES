/**
 * Web Audio API Audio System
 * Generates soft magical ambient background music and crisp sound effects
 * for anchoring, seed collection, matching, damage, and victory with
 * master volume and mute controls (zero external audio file dependencies).
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.5;
    this.muted = false;
    this._musicTimer = null;
    this._musicStep = 0;
  }

  /** Lazily create/resume AudioContext on first user gesture. */
  ensureContext() {
    if (typeof window === "undefined") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  /** Set master volume (0.0 to 1.0). */
  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  /** Mute or unmute all audio. */
  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  /** Toggle mute state. */
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Play a short synthesized tone. */
  _tone(freq, duration = 0.16, type = "sine", gainVal = 0.18, endFreq = null) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Sound effect: anchor pin / unpin. */
  playAnchor(pinned = true) {
    if (pinned) {
      this._tone(440, 0.18, "triangle", 0.22, 660);
    } else {
      this._tone(520, 0.16, "triangle", 0.16, 330);
    }
  }

  /** Sound effect: seed collected. */
  playSeedCollect() {
    this._tone(523.25, 0.12, "sine", 0.2, 659.25);
    setTimeout(() => this._tone(783.99, 0.18, "sine", 0.18), 70);
  }

  /** Sound effect: soil match result. */
  playMatch(ok) {
    if (ok) {
      this._tone(587.33, 0.14, "sine", 0.2);
      setTimeout(() => this._tone(880, 0.22, "sine", 0.18), 80);
    } else {
      this._tone(180, 0.24, "sawtooth", 0.12, 110);
    }
  }

  /** Sound effect: player damaged by hazard/blocker. */
  playDamage() {
    this._tone(140, 0.2, "square", 0.14, 70);
  }

  /** Sound effect: victory fanfare. */
  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.3, "triangle", 0.18), i * 110);
    });
  }

  /** Start gentle looping ambient library music. */
  startMusic() {
    if (this._musicTimer) return;
    const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23];
    this._musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const freq = notes[this._musicStep % notes.length];
      this._tone(freq, 0.85, "sine", 0.04);
      this._musicStep += 1;
    }, 900);
  }

  /** Stop looping background music. */
  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
