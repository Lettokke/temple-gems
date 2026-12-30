(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const TILE = TG.TILE;

  const DIRS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
  };

  const STEP_DURATION = 0.145; // seconds per tile step
  const BUMP_DURATION = 0.095; // seconds for wall-bump feedback
  const CAMERA_LERP = 10.5;    // exponential smoothing rate

  function createState(levelIndex) {
    const parsed = TG.parseLevel(levelIndex || 0);
    const state = {
      levelIndex: parsed.index,
      levelName: parsed.name,
      stageTag: parsed.stageTag,
      width: parsed.width,
      height: parsed.height,
      grid: parsed.grid,
      sandTotal: parsed.sandTotal,
      sandRemaining: parsed.sandTotal,
      sandDug: 0,
      steps: 0,
      time: 0,
      player: {
        x: parsed.spawn.x,
        y: parsed.spawn.y,
        prevX: parsed.spawn.x,
        prevY: parsed.spawn.y,
        renderX: parsed.spawn.x,
        renderY: parsed.spawn.y,
        facing: "down",
        moving: false,
        moveTimer: 0,
        moveDuration: STEP_DURATION,
        bumpTimer: 0,
        bumpDir: null,
        stepToggle: 0,
        digging: false
      },
      camera: {
        x: parsed.spawn.x + 0.5,
        y: parsed.spawn.y + 0.5,
        initialized: false
      },
      events: []
    };

    return state;
  }

  function inBounds(state, x, y) {
    return x >= 0 && y >= 0 && x < state.width && y < state.height;
  }

  function getTile(state, x, y) {
    if (!inBounds(state, x, y)) {
      return TILE.WALL;
    }
    return state.grid[y][x];
  }

  function isSolid(tile) {
    return tile === TILE.WALL;
  }

  function emit(state, evt) {
    state.events.push(evt);
  }

  function consumeEvents(state) {
    if (state.events.length === 0) return [];
    const list = state.events;
    state.events = [];
    return list;
  }

  function tryMove(state, dirName) {
    const dir = DIRS[dirName];
    if (!dir) return false;

    const p = state.player;
    if (p.moving) return false;

    p.facing = dirName;
    const tx = p.x + dir.dx;
    const ty = p.y + dir.dy;
    const targetTile = getTile(state, tx, ty);

    if (isSolid(targetTile)) {
      p.bumpTimer = BUMP_DURATION;
      p.bumpDir = dirName;
      emit(state, { type: "bump", x: tx, y: ty, dir: dirName });
      return false;
    }

    p.prevX = p.x;
    p.prevY = p.y;
    p.x = tx;
    p.y = ty;
    p.moving = true;
    p.moveTimer = 0;
    p.moveDuration = STEP_DURATION;
    p.stepToggle = p.stepToggle === 0 ? 1 : 0;
    p.digging = targetTile === TILE.SAND;
    state.steps++;

    if (targetTile === TILE.SAND) {
      state.grid[ty][tx] = TILE.EMPTY;
      state.sandDug++;
      state.sandRemaining = Math.max(0, state.sandRemaining - 1);
      emit(state, { type: "dig", x: tx, y: ty, dir: dirName });
    } else {
      emit(state, { type: "step", x: tx, y: ty, dir: dirName });
    }

    return true;
  }

  function updateCamera(state, dt, viewTilesW, viewTilesH, snap) {
    const p = state.player;
    let targetX = p.renderX + 0.5;
    let targetY = p.renderY + 0.5;

    if (viewTilesW >= state.width) {
      targetX = state.width / 2;
    } else {
      const halfW = viewTilesW / 2;
      targetX = Math.max(halfW, Math.min(state.width - halfW, targetX));
    }

    if (viewTilesH >= state.height) {
      targetY = state.height / 2;
    } else {
      const halfH = viewTilesH / 2;
      targetY = Math.max(halfH, Math.min(state.height - halfH, targetY));
    }

    if (snap || !state.camera.initialized) {
      state.camera.x = targetX;
      state.camera.y = targetY;
      state.camera.initialized = true;
      return;
    }

    const alpha = 1 - Math.exp(-CAMERA_LERP * dt);
    state.camera.x += (targetX - state.camera.x) * alpha;
    state.camera.y += (targetY - state.camera.y) * alpha;
  }

  function update(state, dt, desiredDir, viewTilesW, viewTilesH) {
    state.time += dt;
    const p = state.player;

    if (p.bumpTimer > 0) {
      p.bumpTimer = Math.max(0, p.bumpTimer - dt);
      if (p.bumpTimer === 0) {
        p.bumpDir = null;
      }
    }

    if (p.moving) {
      p.moveTimer += dt;
      if (p.moveTimer >= p.moveDuration) {
        p.moveTimer = p.moveDuration;
        p.moving = false;
        p.digging = false;
        p.prevX = p.x;
        p.prevY = p.y;
        p.renderX = p.x;
        p.renderY = p.y;
        // Chain immediately into next tile when holding a direction so movement stays seamless
        if (desiredDir) {
          tryMove(state, desiredDir);
        }
      } else {
        const t = p.moveTimer / p.moveDuration;
        // Slight ease-out curve for crisp keypad-game feel
        const eased = 1 - (1 - t) * (1 - t) * 0.45 - (1 - t) * 0.55;
        p.renderX = p.prevX + (p.x - p.prevX) * eased;
        p.renderY = p.prevY + (p.y - p.prevY) * eased;
      }
    } else if (desiredDir) {
      tryMove(state, desiredDir);
    }

    // Apply tiny nudge during wall bump
    if (!p.moving && p.bumpTimer > 0 && p.bumpDir) {
      const b = DIRS[p.bumpDir];
      const frac = Math.sin((p.bumpTimer / BUMP_DURATION) * Math.PI);
      p.renderX = p.x + b.dx * frac * 0.14;
      p.renderY = p.y + b.dy * frac * 0.14;
    } else if (!p.moving) {
      p.renderX = p.x;
      p.renderY = p.y;
    }

    if (viewTilesW && viewTilesH) {
      updateCamera(state, dt, viewTilesW, viewTilesH, false);
    }
  }

  TG.DIRS = DIRS;
  TG.logic = {
    STEP_DURATION,
    createState,
    inBounds,
    getTile,
    tryMove,
    update,
    updateCamera,
    consumeEvents
  };
})(window);
