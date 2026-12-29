import { CONFIG } from "./core/config.js";
import { EventBus } from "./core/eventBus.js";
import { Game } from "./core/game.js";
import { Renderer } from "./rendering/renderer.js";
import { InputManager } from "./input/input.js";
import { LevelManager } from "./level/levelManager.js";
import { AssetManager } from "./assets/assetManager.js";

/**
 * Application Bootstrap — wires all separated modules together via EventBus.
 */
async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const btnStart = document.getElementById("btn-start");
  const btnLevels = document.getElementById("btn-levels");
  const btnSettings = document.getElementById("btn-settings");
  const btnMainMenu = document.getElementById("btn-main-menu");
  const btnLevelsBack = document.getElementById("btn-levels-back");
  const btnSettingsBack = document.getElementById("btn-settings-back");
  const btnResetProgress = document.getElementById("btn-reset-progress");
  const menuActions = document.getElementById("menu-actions");
  const menuLevels = document.getElementById("menu-levels");
  const menuLevelButtons = document.getElementById("menu-level-buttons");
  const menuSettings = document.getElementById("menu-settings");
  const toggleGrid = document.getElementById("toggle-grid");
  const toggleSound = document.getElementById("toggle-sound");
  const sliderVolume = document.getElementById("slider-volume");

  const hudLevel = document.getElementById("hud-level");
  const hudSeed = document.getElementById("hud-seed");
  const hudFps = document.getElementById("hud-fps");
  const hudState = document.getElementById("hud-state");
  const hudScore = document.getElementById("hud-score");
  const hudTimer = document.getElementById("hud-timer");
  const hudEnergy = document.getElementById("hud-energy");
  const hudCap = document.getElementById("hud-cap");
  const overlayStats = document.getElementById("overlay-stats");
  const levelBar = document.getElementById("level-bar");
  const seedBar = document.getElementById("seed-bar");

  const eventBus = new EventBus();
  const assets = new AssetManager();
  await assets.loadManifest({});

  const renderer = new Renderer(canvas);
  const input = new InputManager(canvas);
  const levels = new LevelManager(CONFIG.DEFAULT_SEED, eventBus);

  const game = new Game({
    renderer,
    input,
    levels,
    assets,
    eventBus,
    onHudUpdate: (
      state,
      fps,
      levelIndex,
      seed,
      seedSummary,
      resourceSummary,
      levelProgress,
      metrics
    ) => {
      hudState.textContent = state;
      hudFps.textContent = String(fps);
      hudLevel.textContent = String(levelIndex);
      hudSeed.textContent = seed;

      if (metrics) {
        if (hudScore) hudScore.textContent = String(metrics.score);
        if (hudTimer) {
          const secs = Math.floor(metrics.elapsedTime);
          const mm = String(Math.floor(secs / 60)).padStart(2, "0");
          const ss = String(secs % 60).padStart(2, "0");
          hudTimer.textContent = `${mm}:${ss}`;
        }
      }

      if (levelBar && levelProgress) {
        levelBar.innerHTML = "";
        for (let i = 1; i <= levelProgress.totalLevels; i++) {
          const unlocked = i <= levelProgress.unlockedMax;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `level-chip${i === levelProgress.currentIndex ? " active" : ""}`;
          btn.disabled = !unlocked;
          btn.textContent = unlocked ? `L${i}` : `🔒`;
          btn.title = unlocked ? `Play Level ${i}` : `Complete Level ${i - 1} to unlock`;
          btn.addEventListener("click", () => {
            game.selectLevel(i);
          });
          levelBar.appendChild(btn);
        }
      }

      if (resourceSummary) {
        if (hudEnergy) hudEnergy.textContent = `${resourceSummary.energy}`;
        if (hudCap) {
          hudCap.textContent = `${resourceSummary.seedsHeld}/${resourceSummary.seedCapacity}`;
        }
      }

      if (seedBar && seedSummary) {
        seedBar.innerHTML = "";
        seedSummary.entries.forEach((entry, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `seed-chip${entry.id === seedSummary.selectedSeedId ? " active" : ""}`;
          btn.title = `${entry.name} (${entry.rarity}) — Press ${idx + 1}`;
          btn.innerHTML = `<span class="seed-dot" style="background:${entry.color}"></span><span>${idx + 1}:${entry.count}</span>`;
          btn.addEventListener("click", () => {
            game.seedLibrary.selectSeed(entry.id);
            game._emitHud();
          });
          seedBar.appendChild(btn);
        });
      }

      const isResults =
        state === CONFIG.GAME_STATE.VICTORY ||
        state === CONFIG.GAME_STATE.GAME_OVER;

      if (overlayStats) {
        if (isResults && metrics && resourceSummary) {
          const secs = Math.floor(metrics.elapsedTime);
          const mm = String(Math.floor(secs / 60)).padStart(2, "0");
          const ss = String(secs % 60).padStart(2, "0");
          overlayStats.innerHTML = `
            <div class="stat-box"><span class="stat-label">SCORE</span><span class="stat-value">${metrics.score}</span></div>
            <div class="stat-box"><span class="stat-label">TIME</span><span class="stat-value">${mm}:${ss}</span></div>
            <div class="stat-box"><span class="stat-label">SEEDS</span><span class="stat-value">${resourceSummary.seedsHeld}/${resourceSummary.seedCapacity}</span></div>
            <div class="stat-box"><span class="stat-label">ENERGY USED</span><span class="stat-value">${resourceSummary.energyUsed}</span></div>
            <div class="stat-box"><span class="stat-label">MATCHES</span><span class="stat-value">${metrics.matches}</span></div>
            <div class="stat-box"><span class="stat-label">PROGRESS</span><span class="stat-value">${levelProgress ? levelProgress.unlockedMax : 1}/3</span></div>
          `;
          overlayStats.classList.remove("hidden");
        } else {
          overlayStats.classList.add("hidden");
        }
      }

      if (state === CONFIG.GAME_STATE.PLAYING) {
        overlay.classList.remove("visible");
      } else if (state === CONFIG.GAME_STATE.PAUSED) {
        overlayTitle.textContent = "PAUSED";
        overlaySubtitle.textContent = "Press P or click Resume to continue";
        btnStart.textContent = "Resume";
        if (btnMainMenu) btnMainMenu.classList.remove("hidden");
        if (btnLevels) btnLevels.classList.add("hidden");
        if (btnSettings) btnSettings.classList.remove("hidden");
        overlay.classList.add("visible");
      } else if (state === CONFIG.GAME_STATE.VICTORY) {
        overlayTitle.textContent = "VICTORY!";
        overlaySubtitle.textContent = "All 3 Seed Library levels restored!";
        btnStart.textContent = "Play Again";
        if (btnMainMenu) btnMainMenu.classList.remove("hidden");
        if (btnLevels) btnLevels.classList.add("hidden");
        overlay.classList.add("visible");
      } else if (state === CONFIG.GAME_STATE.GAME_OVER) {
        overlayTitle.textContent = "GAME OVER";
        overlaySubtitle.textContent = "The Anchor Seed faded — try again!";
        btnStart.textContent = "Restart";
        if (btnMainMenu) btnMainMenu.classList.remove("hidden");
        if (btnLevels) btnLevels.classList.add("hidden");
        overlay.classList.add("visible");
      } else {
        overlayTitle.textContent = CONFIG.TITLE;
        overlaySubtitle.textContent = "Collect all seeds & restore the 3 levels";
        btnStart.textContent = "Play";
        if (btnMainMenu) btnMainMenu.classList.add("hidden");
        if (btnLevels) btnLevels.classList.remove("hidden");
        if (btnSettings) btnSettings.classList.remove("hidden");
        overlay.classList.add("visible");
      }

      // Refresh menu level selection buttons
      if (menuLevelButtons && levelProgress) {
        menuLevelButtons.innerHTML = "";
        for (let i = 1; i <= levelProgress.totalLevels; i++) {
          const unlocked = i <= levelProgress.unlockedMax;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn-secondary";
          b.disabled = !unlocked;
          b.textContent = unlocked ? `Level ${i}` : `Locked`;
          b.addEventListener("click", () => {
            game.selectLevel(i);
            showMainActions();
            game.play();
          });
          menuLevelButtons.appendChild(b);
        }
      }
    },
  });

  const showMainActions = () => {
    if (menuLevels) menuLevels.classList.add("hidden");
    if (menuSettings) menuSettings.classList.add("hidden");
    if (menuActions) menuActions.classList.remove("hidden");
  };

  if (btnLevels) {
    btnLevels.addEventListener("click", () => {
      if (menuActions) menuActions.classList.add("hidden");
      if (menuSettings) menuSettings.classList.add("hidden");
      if (menuLevels) menuLevels.classList.remove("hidden");
    });
  }
  if (btnSettings) {
    btnSettings.addEventListener("click", () => {
      if (menuActions) menuActions.classList.add("hidden");
      if (menuLevels) menuLevels.classList.add("hidden");
      if (menuSettings) menuSettings.classList.remove("hidden");
    });
  }
  if (btnLevelsBack) btnLevelsBack.addEventListener("click", showMainActions);
  if (btnSettingsBack) btnSettingsBack.addEventListener("click", showMainActions);

  if (btnMainMenu) {
    btnMainMenu.addEventListener("click", () => {
      showMainActions();
      game.state = CONFIG.GAME_STATE.MENU;
      game._emitHud();
    });
  }
  if (btnResetProgress) {
    btnResetProgress.addEventListener("click", () => {
      try {
        localStorage.removeItem("anchor_seed_unlocked_level");
      } catch {}
      levels.unlockedMax = 1;
      game.selectLevel(1);
    });
  }
  if (toggleGrid) {
    toggleGrid.addEventListener("change", () => {
      renderer.showGrid = toggleGrid.checked;
    });
  }
  if (toggleSound) {
    toggleSound.addEventListener("change", () => {
      game.audio.setMuted(!toggleSound.checked);
    });
  }
  if (sliderVolume) {
    sliderVolume.addEventListener("input", () => {
      game.audio.setVolume(Number(sliderVolume.value) / 100);
    });
  }

  btnStart.addEventListener("click", () => {
    showMainActions();
    game.play();
  });
  game.start();
}

bootstrap().catch((err) => {
  console.error("Failed to initialize game:", err);
});
