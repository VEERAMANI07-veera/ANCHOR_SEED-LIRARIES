/**
 * Asset Manager
 * Centralized loader and cache for images, audio, and JSON data assets.
 */
export class AssetManager {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
    this.data = new Map();
    this.loadedCount = 0;
    this.totalCount = 0;
  }

  /**
   * Preload a manifest of assets.
   * @param {object} manifest
   * @param {Record<string, string>} [manifest.images]
   * @param {Record<string, string>} [manifest.audio]
   * @param {Record<string, string>} [manifest.data]
   * @param {(progress: number) => void} [onProgress]
   */
  async loadManifest(manifest = {}, onProgress = () => {}) {
    const imageEntries = Object.entries(manifest.images || {});
    const audioEntries = Object.entries(manifest.audio || {});
    const dataEntries = Object.entries(manifest.data || {});

    this.loadedCount = 0;
    this.totalCount =
      imageEntries.length + audioEntries.length + dataEntries.length;

    if (this.totalCount === 0) {
      onProgress(1);
      return;
    }

    const tick = () => {
      this.loadedCount += 1;
      onProgress(this.loadedCount / this.totalCount);
    };

    const tasks = [
      ...imageEntries.map(([key, src]) =>
        this.loadImage(key, src).finally(tick)
      ),
      ...audioEntries.map(([key, src]) =>
        this.loadAudio(key, src).finally(tick)
      ),
      ...dataEntries.map(([key, src]) => this.loadJSON(key, src).finally(tick)),
    ];

    await Promise.all(tasks);
  }

  loadImage(key, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  loadAudio(key, src) {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.oncanplaythrough = () => {
        this.audio.set(key, audio);
        resolve(audio);
      };
      audio.onerror = () => reject(new Error(`Failed to load audio: ${src}`));
      audio.src = src;
    });
  }

  async loadJSON(key, src) {
    const res = await fetch(src);
    if (!res.ok) {
      throw new Error(`Failed to load JSON (${res.status}): ${src}`);
    }
    const json = await res.json();
    this.data.set(key, json);
    return json;
  }

  getImage(key) {
    return this.images.get(key);
  }

  getAudio(key) {
    return this.audio.get(key);
  }

  getData(key) {
    return this.data.get(key);
  }
}
