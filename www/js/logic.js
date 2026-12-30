(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const TILE = TG.TILE;
  const KEY_COLORS = TG.KEY_COLORS;
  const DOOR_COLORS = TG.DOOR_COLORS;

  const DIRS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
  };

  const STEP_DURATION = 0.145;
  const PUSH_DURATION = 0.205;
  const BUMP_DURATION = 0.095;
  const PHYSICS_TICK = 0.16;
  const SNAKE_TICK = 0.28;
  const RESPAWN_DELAY = 0.85;
  const MAX_LIVES = 3;
  const CAMERA_LERP = 10.5;

  function cloneGrid(grid) {
    return grid.map(function (row) { return row.slice(); });
  }

  function cloneSnakes(snakes) {
    return snakes.map(function (s) {
      return {
        x: s.x, y: s.y, prevX: s.x, prevY: s.y,
        dx: s.dx, dy: s.dy, alive: s.alive, animT: 1, facing: s.facing || "right"
      };
    });
  }

  function makeFallingGrid(w, h) {
    const fg = [];
    for (let y = 0; y < h; y++) {
      const row = new Array(w);
      row.fill(false);
      fg.push(row);
    }
    return fg;
  }

  function isFallable(tile) {
    return tile === TILE.BOULDER || tile === TILE.GEM;
  }

  function dirNameFromVec(dx, dy) {
    if (dx > 0) return "right";
    if (dx < 0) return "left";
    if (dy > 0) return "down";
    return "up";
  }

  function createState(levelIndex, livesOverride) {
    const parsed = TG.parseLevel(levelIndex || 0);
    const state = {
      levelIndex: parsed.index,
      levelName: parsed.name,
      width: parsed.width,
      height: parsed.height,
      grid: parsed.grid,
      falling: makeFallingGrid(parsed.width, parsed.height),
      tileAnims: {},
      snakes: parsed.snakes || [],
      exit: parsed.exit,
      exitOpen: parsed.gemsNeeded === 0,
      sandTotal: parsed.sandTotal,
      sandRemaining: parsed.sandTotal,
      sandDug: 0,
      gemTotal: parsed.gemTotal,
      gemsNeeded: parsed.gemsNeeded,
      gemsCollected: 0,
      keys: { gold: 0, blue: 0, red: 0 },
      lives: livesOverride != null ? livesOverride : MAX_LIVES,
      spawn: { x: parsed.spawn.x, y: parsed.spawn.y },
      activeCheckpoint: null, // { x, y }
      checkpointSnapshot: null,
      steps: 0,
      time: 0,
      physicsTimer: 0,
      snakeTimer: 0,
      deathTimer: 0,
      status: "playing", // playing | respawning | game_over | level_complete
      deathReason: null,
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

  function saveCheckpointSnapshot(state, cx, cy) {
    state.activeCheckpoint = { x: cx, y: cy };
    state.checkpointSnapshot = {
      grid: cloneGrid(state.grid),
      falling: cloneGrid(state.falling),
      snakes: cloneSnakes(state.snakes),
      exitOpen: state.exitOpen,
      sandRemaining: state.sandRemaining,
      sandDug: state.sandDug,
      gemsCollected: state.gemsCollected,
      keys: { gold: state.keys.gold, blue: state.keys.blue, red: state.keys.red },
      x: cx,
      y: cy
    };
  }

  function restoreFromCheckpoint(state) {
    if (state.checkpointSnapshot) {
      const snap = state.checkpointSnapshot;
      state.grid = cloneGrid(snap.grid);
      state.falling = cloneGrid(snap.falling);
      state.snakes = cloneSnakes(snap.snakes);
      state.exitOpen = snap.exitOpen;
      state.sandRemaining = snap.sandRemaining;
      state.sandDug = snap.sandDug;
      state.gemsCollected = snap.gemsCollected;
      state.keys = { gold: snap.keys.gold, blue: snap.keys.blue, red: snap.keys.red };
      state.player.x = snap.x;
      state.player.y = snap.y;
      state.player.prevX = snap.x;
      state.player.prevY = snap.y;
      state.player.renderX = snap.x;
      state.player.renderY = snap.y;
    } else {
      const fresh = createState(state.levelIndex, state.lives);
      state.grid = fresh.grid;
      state.falling = fresh.falling;
      state.snakes = fresh.snakes;
      state.exitOpen = fresh.exitOpen;
      state.sandRemaining = fresh.sandRemaining;
      state.sandDug = fresh.sandDug;
      state.gemsCollected = fresh.gemsCollected;
      state.keys = fresh.keys;
      state.player.x = fresh.player.x;
      state.player.y = fresh.player.y;
      state.player.prevX = fresh.player.x;
      state.player.prevY = fresh.player.y;
      state.player.renderX = fresh.player.x;
      state.player.renderY = fresh.player.y;
    }

    state.tileAnims = {};
    state.player.moving = false;
    state.player.moveTimer = 0;
    state.player.digging = false;
    state.player.bumpTimer = 0;
    state.player.bumpDir = null;
    state.physicsTimer = 0;
    state.snakeTimer = 0;
    state.deathTimer = 0;
    state.deathReason = null;
    state.status = "playing";
    state.camera.initialized = false;
    emit(state, { type: "respawn", x: state.player.x, y: state.player.y });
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

  function animKey(x, y) {
    return x + "," + y;
  }

  function setTileAnim(state, x, y, fromX, fromY, dur) {
    state.tileAnims[animKey(x, y)] = { fromX, fromY, timer: 0, dur };
  }

  function isPlayerAt(state, x, y) {
    return state.player.x === x && state.player.y === y;
  }

  function findSnakeAt(state, x, y) {
    for (let i = 0; i < state.snakes.length; i++) {
      const s = state.snakes[i];
      if (s.alive && s.x === x && s.y === y) return s;
    }
    return null;
  }

  function killPlayer(state, reason) {
    if (state.status !== "playing") return;
    state.lives = Math.max(0, state.lives - 1);
    state.deathReason = reason;
    state.player.moving = false;
    state.player.digging = false;
    emit(state, { type: "death", reason, x: state.player.x, y: state.player.y, livesLeft: state.lives });

    if (state.lives <= 0) {
      state.status = "game_over";
      emit(state, { type: "game_over" });
    } else {
      state.status = "respawning";
      state.deathTimer = RESPAWN_DELAY;
    }
  }

  function collectGem(state, tx, ty) {
    state.grid[ty][tx] = TILE.EMPTY;
    state.falling[ty][tx] = false;
    delete state.tileAnims[animKey(tx, ty)];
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

    // Locked door handling: each key opens one door of the matching color
    if (Object.prototype.hasOwnProperty.call(DOOR_COLORS, targetTile)) {
      const color = DOOR_COLORS[targetTile];
      if (state.keys[color] > 0) {
        state.keys[color]--;
        state.grid[ty][tx] = TILE.EMPTY;
        emit(state, { type: "door_open", color, x: tx, y: ty, dir: dirName });
      } else {
        p.bumpTimer = BUMP_DURATION;
        p.bumpDir = dirName;
        emit(state, { type: "door_locked", color, x: tx, y: ty, dir: dirName });
        return false;
      }
    }

    // Boulder pushing (sideways into an empty tile, only when resting)
    if (targetTile === TILE.BOULDER) {
      const canPushSideways = dir.dy === 0 && !state.falling[ty][tx];
      const beyondX = tx + dir.dx;
      const beyondY = ty;
      const beyondTile = getTile(state, beyondX, beyondY);
      if (canPushSideways && beyondTile === TILE.EMPTY && !findSnakeAt(state, beyondX, beyondY)) {
        state.grid[beyondY][beyondX] = TILE.BOULDER;
        state.falling[beyondY][beyondX] = false;
        state.grid[ty][tx] = TILE.EMPTY;
        state.falling[ty][tx] = false;
        setTileAnim(state, beyondX, beyondY, tx, ty, PUSH_DURATION);

        p.prevX = p.x;
        p.prevY = p.y;
        p.x = tx;
        p.y = ty;
        p.moving = true;
        p.moveTimer = 0;
        p.moveDuration = PUSH_DURATION;
        p.stepToggle = p.stepToggle === 0 ? 1 : 0;
        p.digging = false;
        state.steps++;
        emit(state, { type: "push", x: beyondX, y: beyondY, dir: dirName });
        return true;
      }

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
    } else if (targetTile === TILE.GEM) {
      collectGem(state, tx, ty);
    } else if (Object.prototype.hasOwnProperty.call(KEY_COLORS, targetTile)) {
      const color = KEY_COLORS[targetTile];
      state.keys[color]++;
      state.grid[ty][tx] = TILE.EMPTY;
      emit(state, { type: "key", color, x: tx, y: ty });
    } else {
      emit(state, { type: "step", x: tx, y: ty, dir: dirName });
    }

    // Immediate touch check if stepping directly into a snake
    if (findSnakeAt(state, tx, ty)) {
      killPlayer(state, "snake");
      return true;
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

    const standingTile = getTile(state, p.x, p.y);

    if (standingTile === TILE.SPIKES) {
      killPlayer(state, "spikes");
      return;
    }

    if (findSnakeAt(state, p.x, p.y)) {
      killPlayer(state, "snake");
      return;
    }

    if (standingTile === TILE.CHECKPOINT) {
      if (!state.activeCheckpoint || state.activeCheckpoint.x !== p.x || state.activeCheckpoint.y !== p.y) {
        saveCheckpointSnapshot(state, p.x, p.y);
        emit(state, { type: "checkpoint", x: p.x, y: p.y });
      }
    }

    if (state.exitOpen && standingTile === TILE.EXIT) {
      state.status = "level_complete";
      emit(state, { type: "level_complete", x: p.x, y: p.y });
      return;
    }

    if (desiredDir && state.status === "playing") {
      tryMove(state, desiredDir);
    }
  }

  function moveFallable(state, fx, fy, tx, ty, isFallingNow) {
    const tile = state.grid[fy][fx];
    state.grid[ty][tx] = tile;
    state.falling[ty][tx] = isFallingNow;
    state.grid[fy][fx] = TILE.EMPTY;
    state.falling[fy][fx] = false;
    delete state.tileAnims[animKey(fx, fy)];
    setTileAnim(state, tx, ty, fx, fy, PHYSICS_TICK);
  }

  function stepPhysics(state) {
    if (state.status !== "playing") return;

    const w = state.width;
    const h = state.height;
    const moved = new Set();

    for (let y = h - 2; y >= 0; y--) {
      for (let x = 0; x < w; x++) {
        const key = animKey(x, y);
        if (moved.has(key)) continue;

        const tile = state.grid[y][x];
        if (!isFallable(tile)) continue;

        const wasFalling = state.falling[y][x];
        const below = state.grid[y + 1][x];
        const playerBelow = isPlayerAt(state, x, y + 1);
        const snakeBelow = findSnakeAt(state, x, y + 1);

        if (below === TILE.EMPTY) {
          if (playerBelow) {
            if (wasFalling) {
              moveFallable(state, x, y, x, y + 1, false);
              moved.add(animKey(x, y + 1));
              emit(state, { type: "thud", x, y: y + 1, tile });
              killPlayer(state, "crushed");
              return;
            }
            continue;
          }

          if (snakeBelow) {
            if (wasFalling) {
              snakeBelow.alive = false;
              emit(state, { type: "snake_crush", x, y: y + 1 });
              moveFallable(state, x, y, x, y + 1, true);
              moved.add(animKey(x, y + 1));
            }
            continue;
          }

          moveFallable(state, x, y, x, y + 1, true);
          moved.add(animKey(x, y + 1));
          continue;
        }

        if (wasFalling) {
          state.falling[y][x] = false;
          emit(state, { type: "thud", x, y, tile });
        }

        if (isFallable(below) && !state.falling[y + 1][x]) {
          const canRollLeft =
            x > 0 &&
            state.grid[y][x - 1] === TILE.EMPTY &&
            !isPlayerAt(state, x - 1, y) &&
            !findSnakeAt(state, x - 1, y) &&
            state.grid[y + 1][x - 1] === TILE.EMPTY &&
            !findSnakeAt(state, x - 1, y + 1);

          const canRollRight =
            x < w - 1 &&
            state.grid[y][x + 1] === TILE.EMPTY &&
            !isPlayerAt(state, x + 1, y) &&
            !findSnakeAt(state, x + 1, y) &&
            state.grid[y + 1][x + 1] === TILE.EMPTY &&
            !findSnakeAt(state, x + 1, y + 1);

          if (canRollLeft) {
            moveFallable(state, x, y, x - 1, y, false);
            moved.add(animKey(x - 1, y));
            emit(state, { type: "roll", x: x - 1, y, tile });
          } else if (canRollRight) {
            moveFallable(state, x, y, x + 1, y, false);
            moved.add(animKey(x + 1, y));
            emit(state, { type: "roll", x: x + 1, y, tile });
          }
        }
      }
    }
  }

  function canSnakeEnter(state, x, y, self) {
    if (!inBounds(state, x, y)) return false;
    if (state.grid[y][x] !== TILE.EMPTY) return false;
    for (let i = 0; i < state.snakes.length; i++) {
      const other = state.snakes[i];
      if (other !== self && other.alive && other.x === x && other.y === y) return false;
    }
    return true;
  }

  function stepSnakes(state) {
    if (state.status !== "playing") return;

    for (let i = 0; i < state.snakes.length; i++) {
      const s = state.snakes[i];
      if (!s.alive) continue;

      let nx = s.x + s.dx;
      let ny = s.y + s.dy;

      if (!canSnakeEnter(state, nx, ny, s)) {
        // Reverse patrol direction
        s.dx = -s.dx;
        s.dy = -s.dy;
        nx = s.x + s.dx;
        ny = s.y + s.dy;
        if (!canSnakeEnter(state, nx, ny, s)) {
          s.facing = dirNameFromVec(s.dx, s.dy);
          continue;
        }
      }

      s.prevX = s.x;
      s.prevY = s.y;
      s.x = nx;
      s.y = ny;
      s.animT = 0;
      s.facing = dirNameFromVec(s.dx, s.dy);

      if (isPlayerAt(state, s.x, s.y)) {
        killPlayer(state, "snake");
        return;
      }
    }
  }

  function updateTileAnims(state, dt) {
    const keys = Object.keys(state.tileAnims);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const a = state.tileAnims[k];
      a.timer += dt;
      if (a.timer >= a.dur) {
        delete state.tileAnims[k];
      }
    }

    for (let i = 0; i < state.snakes.length; i++) {
      const s = state.snakes[i];
      if (s.alive && s.animT < 1) {
        s.animT = Math.min(1, s.animT + dt / SNAKE_TICK);
      }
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

    updateTileAnims(state, dt);

    if (p.bumpTimer > 0) {
      p.bumpTimer = Math.max(0, p.bumpTimer - dt);
      if (p.bumpTimer === 0) p.bumpDir = null;
    }

    if (state.status === "respawning") {
      state.deathTimer -= dt;
      if (state.deathTimer <= 0) {
        restoreFromCheckpoint(state);
        if (viewTilesW && viewTilesH) {
          updateCamera(state, 0, viewTilesW, viewTilesH, true);
        }
      }
      return;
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

      state.physicsTimer += dt;
      while (state.physicsTimer >= PHYSICS_TICK && state.status === "playing") {
        state.physicsTimer -= PHYSICS_TICK;
        stepPhysics(state);
      }

      state.snakeTimer += dt;
      while (state.snakeTimer >= SNAKE_TICK && state.status === "playing") {
        state.snakeTimer -= SNAKE_TICK;
        stepSnakes(state);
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
    PUSH_DURATION,
    PHYSICS_TICK,
    SNAKE_TICK,
    MAX_LIVES,
    createState,
    inBounds,
    getTile,
    tryMove,
    stepPhysics,
    stepSnakes,
    restoreFromCheckpoint,
    update,
    updateCamera,
    consumeEvents
  };
})(window);
