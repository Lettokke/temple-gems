(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const PROGRESS_KEY = "temple_gems_progress_v1";

  function loadProgress() {
    const fallback = { unlocked: 1, completed: {}, bestSteps: {} };
    try {
      const raw = global.localStorage && global.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Math.min(TG.LEVELS.length, Number(parsed.unlocked) || 1)),
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        bestSteps: parsed.bestSteps && typeof parsed.bestSteps === "object" ? parsed.bestSteps : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveProgress(progress) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      }
    } catch (_) {}
  }

  function isCapacitorNative() {
    return Boolean(
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === "function" &&
      global.Capacitor.isNativePlatform()
    );
  }

  function registerServiceWorkerIfWeb() {
    // Offline APK bundles all files locally; only register the service worker on web.
    if (isCapacitorNative()) return;
    if ("serviceWorker" in navigator) {
      global.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {});
      });
    }
  }

  function init() {
    const canvas = document.getElementById("game-canvas");
    const dpadEl = document.getElementById("dpad");
    const hudLevel = document.getElementById("hud-level");
    const gemCounter = document.getElementById("gem-counter");
    const livesCounter = document.getElementById("lives-counter");
    const heartEls = Array.from(livesCounter.querySelectorAll(".heart"));
    const keyGoldEl = document.getElementById("key-gold");
    const keyBlueEl = document.getElementById("key-blue");
    const keyRedEl = document.getElementById("key-red");

    const muteBtn = document.getElementById("mute-btn");
    const muteIconOn = document.getElementById("mute-icon-on");
    const muteIconOff = document.getElementById("mute-icon-off");
    const restartBtn = document.getElementById("restart-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const levelBanner = document.getElementById("level-banner");

    const startOverlay = document.getElementById("start-overlay");
    const levelsOverlay = document.getElementById("levels-overlay");
    const pauseOverlay = document.getElementById("pause-overlay");
    const completeOverlay = document.getElementById("complete-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");

    const levelGrid = document.getElementById("level-grid");
    const pauseSubtitle = document.getElementById("pause-subtitle");
    const completeTitle = document.getElementById("complete-title");
    const completeStats = document.getElementById("complete-stats");
    const completeNextBtn = document.getElementById("complete-next-btn");
    const gameoverStats = document.getElementById("gameover-stats");
    const startMuteBtn = document.getElementById("start-mute-btn");

    const renderer = TG.createRenderer(canvas);
    const audio = TG.createAudio();
    const progress = loadProgress();

    // screen: start | levels | playing | paused | complete | gameover
    let screen = "start";
    let levelsReturnTo = "start";
    let state = TG.logic.createState(0);
    let bannerTimer = null;

    function syncMuteUI() {
      const muted = audio.isMuted();
      muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      muteBtn.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
      muteIconOn.classList.toggle("hidden", muted);
      muteIconOff.classList.toggle("hidden", !muted);
      startMuteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    }

    function syncHud() {
      hudLevel.textContent = "L" + (state.levelIndex + 1);
      gemCounter.textContent = state.gemsCollected + "/" + state.gemsNeeded;
      livesCounter.setAttribute("aria-label", state.lives + " lives remaining");
      for (let i = 0; i < heartEls.length; i++) {
        heartEls[i].classList.toggle("lost", i >= state.lives);
      }

      keyGoldEl.textContent = String(state.keys.gold);
      keyGoldEl.classList.toggle("hidden", state.keys.gold <= 0);
      keyBlueEl.textContent = String(state.keys.blue);
      keyBlueEl.classList.toggle("hidden", state.keys.blue <= 0);
      keyRedEl.textContent = String(state.keys.red);
      keyRedEl.classList.toggle("hidden", state.keys.red <= 0);
    }

    function showBanner(text, ms) {
      levelBanner.textContent = text;
      levelBanner.classList.add("visible");
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(function () {
        levelBanner.classList.remove("visible");
      }, ms || 2000);
    }

    function hideAllOverlays() {
      startOverlay.classList.add("hidden");
      levelsOverlay.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      completeOverlay.classList.add("hidden");
      gameoverOverlay.classList.add("hidden");
    }

    function setScreen(next) {
      screen = next;
      hideAllOverlays();
      input.clearAll();
      if (next === "start") {
        startOverlay.classList.remove("hidden");
      } else if (next === "levels") {
        renderLevelGrid();
        levelsOverlay.classList.remove("hidden");
      } else if (next === "paused") {
        pauseSubtitle.textContent = "Level " + (state.levelIndex + 1) + " · " + state.levelName;
        pauseOverlay.classList.remove("hidden");
      } else if (next === "complete") {
        completeOverlay.classList.remove("hidden");
      } else if (next === "gameover") {
        gameoverOverlay.classList.remove("hidden");
      }
    }

    function renderLevelGrid() {
      levelGrid.innerHTML = "";
      for (let i = 0; i < TG.LEVELS.length; i++) {
        const lv = TG.LEVELS[i];
        const unlocked = i + 1 <= progress.unlocked;
        const done = Boolean(progress.completed[i]);
        const best = progress.bestSteps[i];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-tile";
        btn.disabled = !unlocked;
        btn.setAttribute("data-level", String(i));

        const main = document.createElement("div");
        main.className = "level-tile-main";

        const num = document.createElement("span");
        num.className = "level-num";
        num.textContent = unlocked ? String(i + 1) : "×";

        const meta = document.createElement("div");
        meta.className = "level-meta";
        const name = document.createElement("span");
        name.className = "level-name";
        name.textContent = lv.name;
        const sub = document.createElement("span");
        sub.className = "level-sub";
        sub.textContent = unlocked ? lv.subtitle : "Locked";
        meta.appendChild(name);
        meta.appendChild(sub);

        main.appendChild(num);
        main.appendChild(meta);

        const badge = document.createElement("span");
        badge.className = "level-badge";
        badge.textContent = done ? ("★ " + best + "s") : (unlocked ? "Open" : "");

        btn.appendChild(main);
        btn.appendChild(badge);

        if (unlocked) {
          btn.addEventListener("click", function () {
            audio.unlock();
            audio.play("ui");
            startLevel(i, TG.logic.MAX_LIVES);
          });
        }

        levelGrid.appendChild(btn);
      }
    }

    function startLevel(index, livesOverride) {
      state = TG.logic.createState(index, livesOverride != null ? livesOverride : TG.logic.MAX_LIVES);
      renderer.resetEffects();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
      prevKeySig = "";
      syncHud();
      setScreen("playing");
      showBanner("L" + (index + 1) + " · " + state.levelName, 2200);
    }

    function restartLevel() {
      audio.unlock();
      audio.play("ui");
      const keepLives = screen === "gameover" ? TG.logic.MAX_LIVES : Math.max(1, state.lives);
      startLevel(state.levelIndex, keepLives);
    }

    function togglePause() {
      if (screen === "playing") {
        audio.play("ui");
        setScreen("paused");
      } else if (screen === "paused") {
        audio.play("ui");
        setScreen("playing");
      }
    }

    function handleBackAction() {
      if (screen === "playing") {
        setScreen("paused");
        return true;
      }
      if (screen === "paused") {
        setScreen("playing");
        return true;
      }
      if (screen === "levels") {
        setScreen(levelsReturnTo);
        return true;
      }
      if (screen === "complete" || screen === "gameover") {
        setScreen("start");
        return true;
      }
      return false; // on start screen, let Android exit normally
    }

    const input = TG.createInput(canvas, dpadEl, function () {
      if (screen === "playing" || screen === "paused" || screen === "gameover" || screen === "complete") {
        restartLevel();
      }
    });

    // Unlock Web Audio on first user interaction
    global.addEventListener("pointerdown", function () { audio.unlock(); }, { once: true });
    global.addEventListener("keydown", function (e) {
      audio.unlock();
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (!e.repeat) {
          e.preventDefault();
          if (screen === "levels") {
            setScreen(levelsReturnTo);
          } else {
            togglePause();
          }
        }
      }
    });

    // Button wiring
    muteBtn.addEventListener("click", function () {
      audio.toggleMute();
      syncMuteUI();
    });
    startMuteBtn.addEventListener("click", function () {
      audio.toggleMute();
      syncMuteUI();
    });
    restartBtn.addEventListener("click", function () {
      if (screen !== "start" && screen !== "levels") {
        restartLevel();
      }
    });
    pauseBtn.addEventListener("click", function () {
      if (screen === "playing" || screen === "paused") {
        togglePause();
      }
    });

    document.getElementById("start-play-btn").addEventListener("click", function () {
      audio.unlock();
      audio.play("ui");
      const target = Math.min(progress.unlocked - 1, TG.LEVELS.length - 1);
      startLevel(Math.max(0, target), TG.logic.MAX_LIVES);
    });
    document.getElementById("start-levels-btn").addEventListener("click", function () {
      audio.unlock();
      audio.play("ui");
      levelsReturnTo = "start";
      setScreen("levels");
    });
    document.getElementById("levels-back-btn").addEventListener("click", function () {
      audio.play("ui");
      setScreen(levelsReturnTo);
    });
    document.getElementById("pause-resume-btn").addEventListener("click", function () {
      audio.play("ui");
      setScreen("playing");
    });
    document.getElementById("pause-restart-btn").addEventListener("click", restartLevel);
    document.getElementById("pause-levels-btn").addEventListener("click", function () {
      audio.play("ui");
      levelsReturnTo = "paused";
      setScreen("levels");
    });
    document.getElementById("pause-menu-btn").addEventListener("click", function () {
      audio.play("ui");
      setScreen("start");
    });
    completeNextBtn.addEventListener("click", function () {
      audio.play("ui");
      if (state.levelIndex + 1 < TG.LEVELS.length) {
        startLevel(state.levelIndex + 1, TG.logic.MAX_LIVES);
      } else {
        startLevel(0, TG.logic.MAX_LIVES);
      }
    });
    document.getElementById("complete-replay-btn").addEventListener("click", function () {
      audio.play("ui");
      startLevel(state.levelIndex, TG.logic.MAX_LIVES);
    });
    document.getElementById("complete-levels-btn").addEventListener("click", function () {
      audio.play("ui");
      levelsReturnTo = "start";
      setScreen("levels");
    });
    document.getElementById("gameover-retry-btn").addEventListener("click", function () {
      audio.play("ui");
      startLevel(state.levelIndex, TG.logic.MAX_LIVES);
    });
    document.getElementById("gameover-levels-btn").addEventListener("click", function () {
      audio.play("ui");
      levelsReturnTo = "start";
      setScreen("levels");
    });
    document.getElementById("gameover-menu-btn").addEventListener("click", function () {
      audio.play("ui");
      setScreen("start");
    });

    // Capacitor Android back button & fullscreen status bar hooks
    function setupCapacitorHooks() {
      if (!isCapacitorNative()) return;
      const plugins = global.Capacitor.Plugins || {};
      if (plugins.StatusBar && typeof plugins.StatusBar.hide === "function") {
        plugins.StatusBar.hide().catch(function () {});
      }
      if (plugins.App && typeof plugins.App.addListener === "function") {
        plugins.App.addListener("backButton", function () {
          const handled = handleBackAction();
          if (!handled && typeof plugins.App.exitApp === "function") {
            plugins.App.exitApp();
          }
        });
      }
    }

    function handleResize() {
      renderer.resize();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
    }

    global.addEventListener("resize", handleResize);
    syncMuteUI();
    handleResize();
    syncHud();
    setScreen("start");
    setupCapacitorHooks();
    registerServiceWorkerIfWeb();

    let prevKeySig = "";
    let lastTime = performance.now();

    function handleEvents(events) {
      renderer.processEvents(events);
      for (let i = 0; i < events.length; i++) {
        const evt = events[i];
        audio.play(evt.type);

        if (evt.type === "exit_open") {
          showBanner("Exit Open!", 2200);
        } else if (evt.type === "exit_locked") {
          const need = state.gemsNeeded - state.gemsCollected;
          showBanner("Need " + need + " more gem" + (need === 1 ? "" : "s"), 1600);
        } else if (evt.type === "door_locked") {
          const cap = evt.color.charAt(0).toUpperCase() + evt.color.slice(1);
          showBanner("Need " + cap + " Key", 1600);
        } else if (evt.type === "door_open") {
          showBanner("Door Unlocked", 1200);
        } else if (evt.type === "checkpoint") {
          showBanner("Checkpoint Lit!", 1700);
        } else if (evt.type === "snake_crush") {
          showBanner("Snake Crushed!", 1400);
        } else if (evt.type === "death") {
          if (evt.livesLeft > 0) {
            const label = evt.reason === "crushed" ? "Crushed!" : evt.reason === "snake" ? "Bitten!" : "Spiked!";
            showBanner(label + " " + evt.livesLeft + " left", 1200);
          }
        } else if (evt.type === "respawn") {
          showBanner(state.activeCheckpoint ? "Back at Checkpoint" : "Try Again", 1400);
        } else if (evt.type === "level_complete") {
          progress.completed[state.levelIndex] = true;
          if (progress.unlocked < state.levelIndex + 2) {
            progress.unlocked = Math.min(TG.LEVELS.length, state.levelIndex + 2);
          }
          const prevBest = progress.bestSteps[state.levelIndex];
          if (!prevBest || state.steps < prevBest) {
            progress.bestSteps[state.levelIndex] = state.steps;
          }
          saveProgress(progress);

          const isLast = state.levelIndex >= TG.LEVELS.length - 1;
          completeTitle.textContent = isLast ? "All Chambers Clear!" : "Chamber Clear!";
          completeStats.textContent =
            state.levelName + " · " + state.gemsCollected + "/" + state.gemTotal + " gems · " + state.steps + " steps";
          completeNextBtn.textContent = isLast ? "Play Again" : "Next Level";
          setScreen("complete");
        } else if (evt.type === "game_over") {
          gameoverStats.textContent = "Fell in " + state.levelName + ". Out of lives!";
          setScreen("gameover");
        }
      }
    }

    function frame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const view = renderer.getViewportTiles();
      if (screen === "playing") {
        const desiredDir = state.status === "playing" ? input.getDesiredDirection() : null;
        TG.logic.update(state, dt, desiredDir, view.w, view.h);
        const events = TG.logic.consumeEvents(state);
        if (events.length > 0) {
          handleEvents(events);
        }
      } else {
        // Keep ambient gem shimmer, flames, and motes alive on menus!
        state.time += dt;
      }

      renderer.updateEffects(dt);
      renderer.render(state);

      const sig = state.gemsCollected + "," + state.lives + "," + state.keys.gold + "," + state.keys.blue + "," + state.keys.red + "," + state.levelIndex;
      if (sig !== prevKeySig) {
        prevKeySig = sig;
        syncHud();
      }

      global.requestAnimationFrame(frame);
    }

    global.__TEMPLE_GEMS_DEBUG__ = {
      getState: function () { return state; },
      getScreen: function () { return screen; },
      startLevel: startLevel,
      handleBack: handleBackAction
    };

    global.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
