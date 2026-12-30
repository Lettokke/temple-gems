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

  const STEP_DURATION = 0.145;
  const BUMP_DURATION = 0.095;
  const CAMERA_LERP = 10.5;

  function createState(levelIndex) {
    const parsed = TG.parseLevel(levelIndex || 0);
    return {
      levelIndex: parsed.index,
      levelName: parsed.name,
      width: parsed.width,
      height: parsed.height,
      grid: parsed.grid,
      exit: parsed.exit,
      exitOpen: parsed.gemsNeeded === 0,
      sandTotal: parsed.sandTotal,
      sandRemaining: parsed.sandTotal,
      sandDug: 0,
      gemTotal: parsed.gemTotal,
      gemsNeeded: parsed.gemsNeeded,
      gemsCollected: 0,
      steps: 0,
      time: 0,
      status: "playing", // playing | level_complete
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

  function emit(state, evt) {
    state.events.push(evt);
  }

  function consumeEvents(state) {
    if (state.events.length === 0) return [];
    const list = state.events;
    state.events = [];
    return list;
  }

  function collectGem(state, tx, ty) {
    state.grid[ty][tx] = TILE.EMPTY;
    state.gemsCollected++;
    emit(state, { type: "gem", x: tx, y: ty });
    if (!state.exitOpen && state.gemsCollected >= state.gemsNeeded) {
      state.exitOpen = true;
      emit(state, {
        type: "exit_open",
        x: state.exit ? state.exit.x : tx,
        y: state.exit ? state.exit.y : ty
      });
    }
  }

  function tryMove(state, dirName) {
    if (state.status !== "playing") return false;
    const dir = DIRS[dirName];
    if (!dir) return false;

    const p = state.player;
    if (p.moving) return false;

    p.facing = dirName;
    const tx = p.x + dir.dx;
    const ty = p.y + dir.dy;
    const targetTile = getTile(state, tx, ty);

    if (targetTile === TILE.WALL) {
      p.bumpTimer = BUMP_DURATION;
      p.bumpDir = dirName;
      emit(state, { type: "bump", x: tx, y: ty, dir: dirName });
      return false;
    }

    if (targetTile === TILE.EXIT && !state.exitOpen) {
      p.bumpTimer = BUMP_DURATION;
      p.bumpDir = dirName;
      emit(state, { type: "exit_locked", x: tx, y: ty, dir: dirName });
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
    } else if (targetTile === TILE.GEM) {
      collectGem(state, tx, ty);
    } else {
      emit(state, { type: "step", x: tx, y: ty, dir: dirName });
    }

    return true;
  }

  function finishStep(state, desiredDir) {
    const p = state.player;
    p.moveTimer = p.moveDuration;
    p.moving = false;
    p.digging = false;
    p.prevX = p.x;
    p.prevY = p.y;
    p.renderX = p.x;
    p.renderY = p.y;

    if (state.exitOpen && getTile(state, p.x, p.y) === TILE.EXIT) {
      state.status = "level_complete";
      emit(state, { type: "level_complete", x: p.x, y: p.y });
      return;
    }

    if (desiredDir) {
      tryMove(state, desiredDir);
    }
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

    if (state.status === "playing") {
      if (p.moving) {
        p.moveTimer += dt;
        if (p.moveTimer >= p.moveDuration) {
          finishStep(state, desiredDir);
        } else {
          const t = p.moveTimer / p.moveDuration;
          const eased = 1 - (1 - t) * (1 - t) * 0.45 - (1 - t) * 0.55;
          p.renderX = p.prevX + (p.x - p.prevX) * eased;
          p.renderY = p.prevY + (p.y - p.prevY) * eased;
        }
      } else if (desiredDir) {
        tryMove(state, desiredDir);
      }
    }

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
