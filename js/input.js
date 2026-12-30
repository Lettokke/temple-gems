(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  const KEY_TO_DIR = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    W: "up",
    s: "down",
    S: "down",
    a: "left",
    A: "left",
    d: "right",
    D: "right"
  };

  function createInput(canvas, dpadEl, onRestart) {
    const keyStack = [];
    let dpadDir = null;
    let dpadPointerId = null;

    let swipeDir = null;
    let swipePointerId = null;
    let swipeStartX = 0;
    let swipeStartY = 0;
    const SWIPE_THRESHOLD = 20;

    // One-shot queued direction so very brief taps always take 1 full tile step
    let bufferedDir = null;

    const buttons = Array.from(dpadEl.querySelectorAll("[data-dir]"));

    function pulseHaptic() {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(8);
        } catch (_) {
          // Ignore devices/browsers that restrict vibration
        }
      }
    }

    function updateButtonVisuals() {
      const active = dpadDir || swipeDir || (keyStack.length ? keyStack[keyStack.length - 1] : null);
      for (const btn of buttons) {
        btn.classList.toggle("active", btn.dataset.dir === active);
      }
    }

    function dirFromPoint(clientX, clientY) {
      const el = document.elementFromPoint(clientX, clientY);
      if (el && dpadEl.contains(el)) {
        const btn = el.closest("[data-dir]");
        if (btn && btn.dataset.dir) {
          return btn.dataset.dir;
        }
      }
      // Fallback: pick quadrant relative to D-pad center when thumb slides slightly outside
      const rect = dpadEl.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      if (Math.hypot(dx, dy) < 12) return null;
      return Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? "right" : "left")
        : (dy > 0 ? "down" : "up");
    }

    function setDpadDir(dir, triggerFeedback) {
      if (dir !== dpadDir) {
        dpadDir = dir;
        if (dir) {
          bufferedDir = dir;
          if (triggerFeedback) pulseHaptic();
        }
        updateButtonVisuals();
      }
    }

    // D-pad pointer handling: supports tap, hold, and sliding thumb across directions
    function onDpadPointerDown(e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      if (dpadPointerId !== null) return;
      dpadPointerId = e.pointerId;
      try {
        dpadEl.setPointerCapture(e.pointerId);
      } catch (_) {}
      setDpadDir(dirFromPoint(e.clientX, e.clientY), true);
    }

    function onDpadPointerMove(e) {
      if (e.pointerId !== dpadPointerId) return;
      e.preventDefault();
      setDpadDir(dirFromPoint(e.clientX, e.clientY), true);
    }

    function onDpadPointerUp(e) {
      if (e.pointerId !== dpadPointerId) return;
      e.preventDefault();
      dpadPointerId = null;
      setDpadDir(null, false);
    }

    // Canvas swipe + hold-to-continue handling
    function onCanvasPointerDown(e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      if (swipePointerId !== null) return;
      swipePointerId = e.pointerId;
      swipeStartX = e.clientX;
      swipeStartY = e.clientY;
      swipeDir = null;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    function onCanvasPointerMove(e) {
      if (e.pointerId !== swipePointerId) return;
      e.preventDefault();
      const dx = e.clientX - swipeStartX;
      const dy = e.clientY - swipeStartY;
      const dist = Math.hypot(dx, dy);
      if (dist >= SWIPE_THRESHOLD) {
        const nextDir = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? "right" : "left")
          : (dy > 0 ? "down" : "up");
        if (nextDir !== swipeDir) {
          swipeDir = nextDir;
          bufferedDir = nextDir;
          pulseHaptic();
          updateButtonVisuals();
          // Re-anchor slightly so changing direction mid-drag feels responsive
          swipeStartX = e.clientX - dx * 0.2;
          swipeStartY = e.clientY - dy * 0.2;
        }
      }
    }

    function onCanvasPointerUp(e) {
      if (e.pointerId !== swipePointerId) return;
      e.preventDefault();
      swipePointerId = null;
      swipeDir = null;
      updateButtonVisuals();
    }

    // Keyboard handling with direction stack
    function onKeyDown(e) {
      if (e.key === "r" || e.key === "R") {
        if (!e.repeat && typeof onRestart === "function") {
          onRestart();
        }
        return;
      }

      const dir = KEY_TO_DIR[e.key];
      if (!dir) return;
      e.preventDefault();

      if (!e.repeat) {
        bufferedDir = dir;
      }
      const existing = keyStack.indexOf(dir);
      if (existing === -1) {
        keyStack.push(dir);
      }
      updateButtonVisuals();
    }

    function onKeyUp(e) {
      const dir = KEY_TO_DIR[e.key];
      if (!dir) return;
      const idx = keyStack.indexOf(dir);
      if (idx !== -1) {
        keyStack.splice(idx, 1);
      }
      updateButtonVisuals();
    }

    function clearAll() {
      keyStack.length = 0;
      dpadDir = null;
      swipeDir = null;
      dpadPointerId = null;
      swipePointerId = null;
      bufferedDir = null;
      updateButtonVisuals();
    }

    function onContextMenu(e) {
      e.preventDefault();
    }

    function onGestureStart(e) {
      e.preventDefault();
    }

    dpadEl.addEventListener("pointerdown", onDpadPointerDown, { passive: false });
    dpadEl.addEventListener("pointermove", onDpadPointerMove, { passive: false });
    dpadEl.addEventListener("pointerup", onDpadPointerUp, { passive: false });
    dpadEl.addEventListener("pointercancel", onDpadPointerUp, { passive: false });
    dpadEl.addEventListener("contextmenu", onContextMenu);

    canvas.addEventListener("pointerdown", onCanvasPointerDown, { passive: false });
    canvas.addEventListener("pointermove", onCanvasPointerMove, { passive: false });
    canvas.addEventListener("pointerup", onCanvasPointerUp, { passive: false });
    canvas.addEventListener("pointercancel", onCanvasPointerUp, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);

    global.addEventListener("keydown", onKeyDown, { passive: false });
    global.addEventListener("keyup", onKeyUp);
    global.addEventListener("blur", clearAll);
    document.addEventListener("gesturestart", onGestureStart, { passive: false });

    function getDesiredDirection() {
      if (dpadDir) {
        bufferedDir = null;
        return dpadDir;
      }
      if (swipeDir) {
        bufferedDir = null;
        return swipeDir;
      }
      if (keyStack.length > 0) {
        bufferedDir = null;
        return keyStack[keyStack.length - 1];
      }
      if (bufferedDir) {
        const next = bufferedDir;
        bufferedDir = null;
        return next;
      }
      return null;
    }

    return {
      getDesiredDirection,
      clearAll
    };
  }

  TG.createInput = createInput;
})(window);
