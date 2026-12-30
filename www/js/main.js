(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  function init() {
    const canvas = document.getElementById("game-canvas");
    const dpadEl = document.getElementById("dpad");
    const restartBtn = document.getElementById("restart-btn");
    const stageLabel = document.getElementById("stage-label");
    const sandCounter = document.getElementById("sand-counter");
    const stepCounter = document.getElementById("step-counter");
    const levelBanner = document.getElementById("level-banner");

    const renderer = TG.createRenderer(canvas);
    let state = TG.logic.createState(0);
    let bannerTimer = null;

    function syncHud() {
      stageLabel.textContent = state.stageTag;
      sandCounter.textContent = state.sandDug + "/" + state.sandTotal;
      stepCounter.textContent = String(state.steps);
    }

    function showBanner(text) {
      levelBanner.textContent = text;
      levelBanner.classList.add("visible");
      if (bannerTimer) {
        clearTimeout(bannerTimer);
      }
      bannerTimer = setTimeout(function () {
        levelBanner.classList.remove("visible");
      }, 2200);
    }

    function restartLevel() {
      state = TG.logic.createState(state.levelIndex);
      renderer.resetEffects();
      input.clearAll();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
      syncHud();
      showBanner(state.levelName);
    }

    const input = TG.createInput(canvas, dpadEl, restartLevel);
    restartBtn.addEventListener("click", function () {
      restartLevel();
    });

    function handleResize() {
      renderer.resize();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
    }

    global.addEventListener("resize", handleResize);
    handleResize();
    syncHud();
    showBanner(state.levelName);

    let lastTime = performance.now();
    let prevSandDug = state.sandDug;
    let prevSteps = state.steps;

    function frame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const view = renderer.getViewportTiles();
      const desiredDir = input.getDesiredDirection();

      TG.logic.update(state, dt, desiredDir, view.w, view.h);
      const events = TG.logic.consumeEvents(state);
      if (events.length > 0) {
        renderer.processEvents(events);
      }
      renderer.updateEffects(dt);
      renderer.render(state);

      if (state.sandDug !== prevSandDug || state.steps !== prevSteps) {
        prevSandDug = state.sandDug;
        prevSteps = state.steps;
        syncHud();
      }

      global.requestAnimationFrame(frame);
    }

    // Expose read-only inspection hook for debugging & verification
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
