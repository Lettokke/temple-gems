(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  function init() {
    const canvas = document.getElementById("game-canvas");
    const dpadEl = document.getElementById("dpad");
    const restartBtn = document.getElementById("restart-btn");
    const replayBtn = document.getElementById("replay-btn");
    const stageLabel = document.getElementById("stage-label");
    const gemCounter = document.getElementById("gem-counter");
    const stepCounter = document.getElementById("step-counter");
    const levelBanner = document.getElementById("level-banner");
    const completeOverlay = document.getElementById("complete-overlay");
    const completeStats = document.getElementById("complete-stats");

    const renderer = TG.createRenderer(canvas);
    let state = TG.logic.createState(0);
    let bannerTimer = null;

    function syncHud() {
      stageLabel.textContent = "Stage 3";
      gemCounter.textContent = state.gemsCollected + "/" + state.gemsNeeded;
      stepCounter.textContent = String(state.steps);
    }

    function showBanner(text) {
      levelBanner.textContent = text;
      levelBanner.classList.add("visible");
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(function () {
        levelBanner.classList.remove("visible");
      }, 2200);
    }

    function restartLevel() {
      state = TG.logic.createState(state.levelIndex);
      renderer.resetEffects();
      input.clearAll();
      completeOverlay.classList.add("hidden");
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
      prevGems = state.gemsCollected;
      prevSteps = state.steps;
      syncHud();
      showBanner(state.levelName);
    }

    const input = TG.createInput(canvas, dpadEl, restartLevel);
    restartBtn.addEventListener("click", restartLevel);
    replayBtn.addEventListener("click", restartLevel);

    function handleResize() {
      renderer.resize();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
    }

    global.addEventListener("resize", handleResize);
    let prevGems = state.gemsCollected;
    let prevSteps = state.steps;
    handleResize();
    syncHud();
    showBanner(state.levelName);

    let lastTime = performance.now();

    function frame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const view = renderer.getViewportTiles();
      const desiredDir = state.status === "playing" ? input.getDesiredDirection() : null;

      TG.logic.update(state, dt, desiredDir, view.w, view.h);
      const events = TG.logic.consumeEvents(state);
      if (events.length > 0) {
        renderer.processEvents(events);
        for (const evt of events) {
          if (evt.type === "exit_open") {
            showBanner("Exit Open!");
          } else if (evt.type === "exit_locked") {
            const need = state.gemsNeeded - state.gemsCollected;
            showBanner("Need " + need + " more gem" + (need === 1 ? "" : "s"));
          } else if (evt.type === "level_complete") {
            document.getElementById("complete-title").textContent = "Chamber Clear!";
            completeStats.textContent = state.gemsCollected + " gems · " + state.steps + " steps";
            completeOverlay.classList.remove("hidden");
            input.clearAll();
          } else if (evt.type === "death") {
            document.getElementById("complete-title").textContent = "Crushed!";
            completeStats.textContent = "Watch out for falling stones.";
            completeOverlay.classList.remove("hidden");
            input.clearAll();
          }
        }
      }

      renderer.updateEffects(dt);
      renderer.render(state);

      if (state.gemsCollected !== prevGems || state.steps !== prevSteps) {
        prevGems = state.gemsCollected;
        prevSteps = state.steps;
        syncHud();
      }

      global.requestAnimationFrame(frame);
    }

    global.__TEMPLE_GEMS_DEBUG__ = {
      getState: function () { return state; },
      restart: restartLevel
    };

    global.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
