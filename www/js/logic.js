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

  const STEP_DURATION = 0.14;
  const ICE_SLIDE_DURATION = 0.10;
  const PUSH_DURATION = 0.20;
  const BUMP_DURATION = 0.095;
  const PHYSICS_TICK = 0.16;
  const LOW_G_PHYSICS_TICK = 0.24;
  const ENEMY_TICK = 0.27;
  const SPIDER_TICK = 0.36;
  const RESPAWN_DELAY = 0.85;
  const MAX_LIVES = 3;
  const CAMERA_LERP = 10.5;
  const AIR_DRAIN_PER_SEC = 2.6;
  const BUBBLE_RESPAWN_SEC = 5.0;

  function cloneGrid(grid) {
    return grid.map(function (row) { return row.slice(); });
  }

  function cloneEnemies(list) {
    return (list || []).map(function (e) {
      return {
        type: e.type || "snake",
        x: e.x, y: e.y, prevX: e.x, prevY: e.y,
        dx: e.dx, dy: e.dy, alive: e.alive, animT: 1, facing: e.facing || "right",
        isGateGuard: Boolean(e.isGateGuard)
      };
    });
  }

  function cloneBoss(b) {
    if (!b) return null;
    return Object.assign({}, b);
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

  function createState(levelIndexOrNum, options) {
    const opts = options || {};
    const levelNum = opts.levelNum != null ? opts.levelNum : ((levelIndexOrNum || 0) + 1);
    const parsed = TG.generateLevel(levelNum);
    const world = parsed.world;
    const hazards = world ? world.hazards : [];

    const hasLava = hazards.indexOf("lava") !== -1;
    const hasAir = hazards.indexOf("air") !== -1;
    const hasWind = hazards.indexOf("wind") !== -1;
    const hasIce = hazards.indexOf("ice") !== -1;
    const hasLowG = hazards.indexOf("low_gravity") !== -1;
    const hasDark = hazards.indexOf("darkness") !== -1;

    const physicsDur = hasLowG ? LOW_G_PHYSICS_TICK : PHYSICS_TICK;

    return {
      levelNum: parsed.levelNum,
      levelIndex: parsed.levelNum - 1,
      levelName: parsed.name,
      world,
      hazards,
      hasLava,
      hasAir,
      hasWind,
      hasIce,
      hasLowG,
      hasDark,
      isBoss: parsed.isBoss,
      tutorialHint: parsed.tutorialHint || "",
      tutorialTarget: parsed.tutorialTarget || null,
      tutorialDone: false,
      hasStoneGate: Boolean(parsed.hasStoneGate),
      boss: cloneBoss(parsed.boss),
      width: parsed.width,
      height: parsed.height,
      grid: parsed.grid,
      ice: parsed.ice || makeFallingGrid(parsed.width, parsed.height),
      falling: makeFallingGrid(parsed.width, parsed.height),
      tileAnims: {},
      snakes: cloneEnemies(parsed.snakes), // holds snakes, bats, spiders, fire spirits
      bubbleRespawns: [], // [{ x, y, timer }]
      exit: parsed.exit,
      exitOpen: parsed.gemsNeeded === 0,
      sandTotal: parsed.sandTotal,
      sandRemaining: parsed.sandTotal,
      sandDug: 0,
      gemTotal: parsed.gemTotal,
      gemsNeeded: parsed.gemsNeeded,
      gemsCollected: 0,
      keys: { gold: 0, blue: 0, red: 0 },
      lives: opts.lives != null ? opts.lives : MAX_LIVES,
      score: opts.baseScore || 0, // run-wide score accumulated so far
      levelScore: 0,
      gemsScore: 0,
      timeBonus: 0,
      levelBonus: 0,
      timeLimit: parsed.timeLimit,
      timeLeft: parsed.timeLimit,
      air: 100,
      lavaRow: hasLava ? parsed.height + 1.8 : parsed.height + 99,
      lavaSpeed: hasLava ? Math.min(0.10, 0.06 + world.cycle * 0.005) : 0,
      windTimer: 3.0,
      windState: "calm", // calm | warn | gust
      windDir: 1, // 1 = right, -1 = left
      windPushTimer: 0,
      spawn: { x: parsed.spawn.x, y: parsed.spawn.y },
      activeCheckpoint: null,
      checkpointSnapshot: null,
      steps: 0,
      time: 0,
      physicsTimer: 0,
      physicsInterval: physicsDur,
      enemyTimer: 0,
      spiderTimer: 0,
      bossTimer: 0,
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
        sliding: false,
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

  function saveCheckpointSnapshot(state, cx, cy) {
    state.activeCheckpoint = { x: cx, y: cy };
    state.checkpointSnapshot = {
      grid: cloneGrid(state.grid),
      falling: cloneGrid(state.falling),
      snakes: cloneEnemies(state.snakes),
      boss: cloneBoss(state.boss),
      exitOpen: state.exitOpen,
      sandRemaining: state.sandRemaining,
      sandDug: state.sandDug,
      gemsCollected: state.gemsCollected,
      keys: { gold: state.keys.gold, blue: state.keys.blue, red: state.keys.red },
      lavaRow: Math.max(state.lavaRow, cy + 3.6),
      timeLeft: Math.max(30, state.timeLeft),
      x: cx,
      y: cy
    };
  }

  function restoreFromCheckpoint(state) {
    if (state.checkpointSnapshot) {
      const snap = state.checkpointSnapshot;
      state.grid = cloneGrid(snap.grid);
      state.falling = cloneGrid(snap.falling);
      state.snakes = cloneEnemies(snap.snakes);
      state.boss = cloneBoss(snap.boss);
      state.exitOpen = snap.exitOpen;
      state.sandRemaining = snap.sandRemaining;
      state.sandDug = snap.sandDug;
      state.gemsCollected = snap.gemsCollected;
      state.keys = { gold: snap.keys.gold, blue: snap.keys.blue, red: snap.keys.red };
      state.lavaRow = snap.lavaRow;
      state.timeLeft = snap.timeLeft;
      state.player.x = snap.x;
      state.player.y = snap.y;
      state.player.prevX = snap.x;
      state.player.prevY = snap.y;
      state.player.renderX = snap.x;
      state.player.renderY = snap.y;
    } else {
      const fresh = createState(state.levelIndex, { levelNum: state.levelNum, lives: state.lives, baseScore: state.score });
      state.grid = fresh.grid;
      state.ice = fresh.ice;
      state.falling = fresh.falling;
      state.snakes = fresh.snakes;
      state.boss = fresh.boss;
      state.exitOpen = fresh.exitOpen;
      state.sandRemaining = fresh.sandRemaining;
      state.sandDug = fresh.sandDug;
      state.gemsCollected = fresh.gemsCollected;
      state.keys = fresh.keys;
      state.lavaRow = fresh.lavaRow;
      state.timeLeft = fresh.timeLimit;
      state.player.x = fresh.player.x;
      state.player.y = fresh.player.y;
      state.player.prevX = fresh.player.x;
      state.player.prevY = fresh.player.y;
      state.player.renderX = fresh.player.x;
      state.player.renderY = fresh.player.y;
    }

    state.air = 100;
    state.windState = "calm";
    state.windTimer = 2.8;
    state.tileAnims = {};
    state.bubbleRespawns = [];
    state.player.moving = false;
    state.player.sliding = false;
    state.player.moveTimer = 0;
    state.player.digging = false;
    state.player.bumpTimer = 0;
    state.player.bumpDir = null;
    state.physicsTimer = 0;
    state.enemyTimer = 0;
    state.spiderTimer = 0;
    state.bossTimer = 0;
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
    if (!inBounds(state, x, y)) return TILE.WALL;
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

  function findEnemyAt(state, x, y) {
    for (let i = 0; i < state.snakes.length; i++) {
      const e = state.snakes[i];
      if (e.alive && e.x === x && e.y === y) return e;
    }
    return null;
  }

  function isBossAt(state, x, y) {
    return state.boss && state.boss.alive && state.boss.x === x && state.boss.y === y;
  }

  function addScore(state, pts) {
    state.levelScore += pts;
    state.score += pts;
  }

  function killPlayer(state, reason) {
    if (state.status !== "playing") return;
    state.lives = Math.max(0, state.lives - 1);
    state.deathReason = reason;
    state.player.moving = false;
    state.player.sliding = false;
    state.player.digging = false;
    emit(state, { type: "death", reason, x: state.player.x, y: state.player.y, livesLeft: state.lives });

    if (state.lives <= 0) {
      state.status = "game_over";
      emit(state, { type: "game_over", score: state.score, levelNum: state.levelNum });
    } else {
      state.status = "respawning";
      state.deathTimer = RESPAWN_DELAY;
    }
  }

  function openExit(state, x, y) {
    if (state.exitOpen) return;
    state.exitOpen = true;
    emit(state, {
      type: "exit_open",
      x: state.exit ? state.exit.x : x,
      y: state.exit ? state.exit.y : y
    });
  }

  function collectGem(state, tx, ty) {
    state.grid[ty][tx] = TILE.EMPTY;
    state.falling[ty][tx] = false;
    delete state.tileAnims[animKey(tx, ty)];
    state.gemsCollected++;
    state.gemsScore += 100;
    addScore(state, 100);
    emit(state, { type: "gem", x: tx, y: ty, pts: 100 });
    if (!state.exitOpen && state.gemsCollected >= state.gemsNeeded) {
      openExit(state, tx, ty);
    }
  }

  function damageBoss(state, hitX, hitY) {
    const b = state.boss;
    if (!b || !b.alive) return;
    b.hp--;
    b.hitFlash = 0.35;
    addScore(state, 250);
    emit(state, { type: "boss_hit", x: hitX, y: hitY, hp: b.hp, maxHp: b.maxHp, pts: 250 });
    if (b.hp <= 0) {
      b.alive = false;
      const tierBonus = 500 * Math.max(1, Math.floor(state.levelNum / 10));
      addScore(state, tierBonus);
      emit(state, { type: "boss_defeated", x: hitX, y: hitY, pts: tierBonus, name: b.name });
      openExit(state, hitX, hitY);
    }
  }

  function tryMove(state, dirName, isSlide) {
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
      p.sliding = false;
      if (!isSlide) {
        p.bumpTimer = BUMP_DURATION;
        p.bumpDir = dirName;
        emit(state, { type: "bump", x: tx, y: ty, dir: dirName });
      }
      return false;
    }

    if (targetTile === TILE.EXIT && !state.exitOpen) {
      p.sliding = false;
      if (!isSlide) {
        p.bumpTimer = BUMP_DURATION;
        p.bumpDir = dirName;
        emit(state, { type: "exit_locked", x: tx, y: ty, dir: dirName });
      }
      return false;
    }

    if (Object.prototype.hasOwnProperty.call(DOOR_COLORS, targetTile)) {
      const color = DOOR_COLORS[targetTile];
      if (state.keys[color] > 0) {
        state.keys[color]--;
        state.grid[ty][tx] = TILE.EMPTY;
        emit(state, { type: "door_open", color, x: tx, y: ty, dir: dirName });
      } else {
        p.sliding = false;
        if (!isSlide) {
          p.bumpTimer = BUMP_DURATION;
          p.bumpDir = dirName;
          emit(state, { type: "door_locked", color, x: tx, y: ty, dir: dirName });
        }
        return false;
      }
    }

    if (targetTile === TILE.BOULDER) {
      const canPushSideways = !isSlide && dir.dy === 0 && !state.falling[ty][tx];
      const beyondX = tx + dir.dx;
      const beyondY = ty;
      const beyondTile = getTile(state, beyondX, beyondY);
      if (
        canPushSideways &&
        beyondTile === TILE.EMPTY &&
        !findEnemyAt(state, beyondX, beyondY) &&
        !isBossAt(state, beyondX, beyondY)
      ) {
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
        p.sliding = false;
        p.moveTimer = 0;
        p.moveDuration = PUSH_DURATION;
        p.stepToggle = p.stepToggle === 0 ? 1 : 0;
        p.digging = false;
        state.steps++;
        emit(state, { type: "push", x: beyondX, y: beyondY, dir: dirName });
        return true;
      }

      p.sliding = false;
      if (!isSlide) {
        p.bumpTimer = BUMP_DURATION;
        p.bumpDir = dirName;
        emit(state, { type: "bump", x: tx, y: ty, dir: dirName });
      }
      return false;
    }

    // Do not auto-slide directly into lethal spikes on ice
    if (isSlide && targetTile === TILE.SPIKES) {
      p.sliding = false;
      return false;
    }

    p.prevX = p.x;
    p.prevY = p.y;
    p.x = tx;
    p.y = ty;
    p.moving = true;
    p.sliding = Boolean(isSlide);
    p.moveTimer = 0;
    p.moveDuration = isSlide ? ICE_SLIDE_DURATION : STEP_DURATION;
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
    } else if (targetTile === TILE.AIR_BUBBLE) {
      state.grid[ty][tx] = TILE.EMPTY;
      state.air = 100;
      state.bubbleRespawns.push({ x: tx, y: ty, timer: BUBBLE_RESPAWN_SEC });
      emit(state, { type: "air", x: tx, y: ty });
    } else if (Object.prototype.hasOwnProperty.call(KEY_COLORS, targetTile)) {
      const color = KEY_COLORS[targetTile];
      state.keys[color]++;
      state.grid[ty][tx] = TILE.EMPTY;
      emit(state, { type: "key", color, x: tx, y: ty });
    } else if (!isSlide) {
      emit(state, { type: "step", x: tx, y: ty, dir: dirName });
    }

    if (findEnemyAt(state, tx, ty)) {
      killPlayer(state, "enemy");
      return true;
    }
    if (isBossAt(state, tx, ty)) {
      killPlayer(state, "boss");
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
    if (findEnemyAt(state, p.x, p.y)) {
      killPlayer(state, "enemy");
      return;
    }
    if (isBossAt(state, p.x, p.y)) {
      killPlayer(state, "boss");
      return;
    }
    if (standingTile === TILE.CHECKPOINT) {
      if (!state.activeCheckpoint || state.activeCheckpoint.x !== p.x || state.activeCheckpoint.y !== p.y) {
        addScore(state, 50);
        saveCheckpointSnapshot(state, p.x, p.y);
        emit(state, { type: "checkpoint", x: p.x, y: p.y, pts: 50 });
      }
    }

    if (state.exitOpen && standingTile === TILE.EXIT) {
      state.timeBonus = Math.round(Math.max(0, state.timeLeft) * 5);
      state.levelBonus = state.levelNum * 150;
      addScore(state, state.timeBonus + state.levelBonus);
      state.status = "level_complete";
      emit(state, {
        type: "level_complete",
        x: p.x,
        y: p.y,
        levelNum: state.levelNum,
        nextLevelNum: state.levelNum + 1,
        timeBonus: state.timeBonus,
        levelBonus: state.levelBonus,
        totalScore: state.score
      });
      return;
    }

    // Slippery ice continues sliding automatically across connected ice floor tiles
    const onIce = state.hasIce && state.ice[p.y] && state.ice[p.y][p.x];
    if (onIce) {
      const nextTile = getTile(state, p.x + DIRS[p.facing].dx, p.y + DIRS[p.facing].dy);
      if (nextTile === TILE.EMPTY || nextTile === TILE.GEM || nextTile === TILE.AIR_BUBBLE) {
        if (tryMove(state, p.facing, true)) {
          return;
        }
      }
    }
    p.sliding = false;

    if (desiredDir && state.status === "playing") {
      tryMove(state, desiredDir, false);
    }
  }

  function moveFallable(state, fx, fy, tx, ty, isFallingNow) {
    const tile = state.grid[fy][fx];
    state.grid[ty][tx] = tile;
    state.falling[ty][tx] = isFallingNow;
    state.grid[fy][fx] = TILE.EMPTY;
    state.falling[fy][fx] = false;
    delete state.tileAnims[animKey(fx, fy)];
    setTileAnim(state, tx, ty, fx, fy, state.physicsInterval);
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
        const enemyBelow = findEnemyAt(state, x, y + 1);
        const bossBelow = isBossAt(state, x, y + 1);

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

          if (bossBelow) {
            // Unsupported stone directly above the boss drops and damages it (3 hits to defeat)
            state.grid[y][x] = TILE.EMPTY;
            state.falling[y][x] = false;
            delete state.tileAnims[animKey(x, y)];
            damageBoss(state, x, y + 1);
            continue;
          }

          if (enemyBelow) {
            if (enemyBelow.type === "fire") {
              // Fire spirits are immune to falling stones
              if (wasFalling) {
                state.falling[y][x] = false;
                emit(state, { type: "fire_immune", x, y: y + 1 });
              }
              continue;
            }

            // Crush snakes, spiders, and bats even if the unsupported stone was not already moving
            const crushedType = enemyBelow.type;
            const groundBelowEnemy = (y + 2 >= h) || state.grid[y + 2][x] !== TILE.EMPTY;
            enemyBelow.alive = false;
            addScore(state, 100);
            moveFallable(state, x, y, x, y + 1, !groundBelowEnemy);
            moved.add(animKey(x, y + 1));
            emit(state, {
              type: "enemy_crush",
              enemyType: crushedType,
              x,
              y: y + 1,
              fromX: x,
              fromY: y,
              tile,
              pts: 100
            });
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
            !findEnemyAt(state, x - 1, y) &&
            !isBossAt(state, x - 1, y) &&
            state.grid[y + 1][x - 1] === TILE.EMPTY &&
            !findEnemyAt(state, x - 1, y + 1);

          const canRollRight =
            x < w - 1 &&
            state.grid[y][x + 1] === TILE.EMPTY &&
            !isPlayerAt(state, x + 1, y) &&
            !findEnemyAt(state, x + 1, y) &&
            !isBossAt(state, x + 1, y) &&
            state.grid[y + 1][x + 1] === TILE.EMPTY &&
            !findEnemyAt(state, x + 1, y + 1);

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

  function canEnemyEnter(state, e, x, y) {
    if (!inBounds(state, x, y)) return false;
    const t = state.grid[y][x];
    // Flying bats and fire spirits can pass over spikes and air bubbles
    if (e.type === "bat" || e.type === "fire") {
      if (t !== TILE.EMPTY && t !== TILE.SPIKES && t !== TILE.AIR_BUBBLE) return false;
    } else {
      if (t !== TILE.EMPTY) return false;
    }
    for (let i = 0; i < state.snakes.length; i++) {
      const other = state.snakes[i];
      if (other !== e && other.alive && other.x === x && other.y === y) return false;
    }
    if (isBossAt(state, x, y)) return false;
    return true;
  }

  function stepEnemies(state, filterType) {
    if (state.status !== "playing") return;

    for (let i = 0; i < state.snakes.length; i++) {
      const e = state.snakes[i];
      if (!e.alive) continue;
      if (filterType === "spider" && e.type !== "spider") continue;
      if (filterType === "other" && e.type === "spider") continue;

      let nx = e.x + e.dx;
      let ny = e.y + e.dy;

      if (e.type === "spider") {
        // Smart chasing spider picks the open tile closest to the player when nearby
        const dist = Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y);
        const candidates = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let best = null;
        if (dist <= 6) {
          let bestDist = dist + 1;
          for (let c = 0; c < candidates.length; c++) {
            const cx = e.x + candidates[c][0];
            const cy = e.y + candidates[c][1];
            if (!canEnemyEnter(state, e, cx, cy)) continue;
            const d = Math.abs(cx - state.player.x) + Math.abs(cy - state.player.y);
            if (d < bestDist) {
              bestDist = d;
              best = candidates[c];
            }
          }
        }
        if (best) {
          e.dx = best[0];
          e.dy = best[1];
          nx = e.x + e.dx;
          ny = e.y + e.dy;
        } else if (!canEnemyEnter(state, e, nx, ny)) {
          e.dx = -e.dx;
          e.dy = -e.dy;
          nx = e.x + e.dx;
          ny = e.y + e.dy;
        }
      } else {
        if (!canEnemyEnter(state, e, nx, ny)) {
          e.dx = -e.dx;
          e.dy = -e.dy;
          nx = e.x + e.dx;
          ny = e.y + e.dy;
        }
      }

      if (!canEnemyEnter(state, e, nx, ny)) {
        e.facing = dirNameFromVec(e.dx, e.dy);
        continue;
      }

      e.prevX = e.x;
      e.prevY = e.y;
      e.x = nx;
      e.y = ny;
      e.animT = 0;
      e.facing = dirNameFromVec(e.dx, e.dy);

      if (isPlayerAt(state, e.x, e.y)) {
        killPlayer(state, e.type === "fire" ? "fire" : e.type === "spider" ? "spider" : "enemy");
        return;
      }
    }
  }

  function stepBoss(state) {
    const b = state.boss;
    if (!b || !b.alive || state.status !== "playing") return;

    let nx = b.x + b.dx;
    if (nx < b.minX || nx > b.maxX || state.grid[b.y][nx] === TILE.WALL) {
      b.dx = -b.dx;
      nx = b.x + b.dx;
    }
    if (nx >= b.minX && nx <= b.maxX && state.grid[b.y][nx] !== TILE.WALL) {
      b.prevX = b.x;
      b.prevY = b.y;
      b.x = nx;
      b.animT = 0;
      if (isPlayerAt(state, b.x, b.y)) {
        killPlayer(state, "boss");
      }
    }
  }

  function updateHazards(state, dt) {
    if (state.status !== "playing") return;

    // Timer countdown
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      killPlayer(state, "timeout");
      return;
    }

    // Air bubble respawn timers
    for (let i = state.bubbleRespawns.length - 1; i >= 0; i--) {
      const br = state.bubbleRespawns[i];
      br.timer -= dt;
      if (br.timer <= 0) {
        if (state.grid[br.y][br.x] === TILE.EMPTY && !isPlayerAt(state, br.x, br.y)) {
          state.grid[br.y][br.x] = TILE.AIR_BUBBLE;
          state.bubbleRespawns.splice(i, 1);
        }
      }
    }

    // Underwater / Space limited air
    if (state.hasAir) {
      state.air = Math.max(0, state.air - AIR_DRAIN_PER_SEC * dt);
      if (state.air <= 0) {
        killPlayer(state, "air");
        return;
      }
    }

    // Volcano rising lava (stops safely below top exit portal row so it stays beatable)
    if (state.hasLava) {
      const minLavaRow = state.exit ? state.exit.y + 2.4 : 3.4;
      state.lavaRow = Math.max(minLavaRow, state.lavaRow - state.lavaSpeed * dt);
      if (state.player.renderY + 0.55 >= state.lavaRow) {
        killPlayer(state, "lava");
        return;
      }
      for (let i = 0; i < state.snakes.length; i++) {
        const e = state.snakes[i];
        if (e.alive && e.type !== "fire" && e.y + 0.55 >= state.lavaRow) {
          e.alive = false;
        }
      }
    }

    // Desert sand wind gusts
    if (state.hasWind) {
      state.windTimer -= dt;
      if (state.windTimer <= 0) {
        if (state.windState === "calm") {
          state.windState = "warn";
          state.windTimer = 1.25;
          state.windDir = state.windDir === 1 ? -1 : 1;
          emit(state, { type: "wind_warn", dir: state.windDir });
        } else if (state.windState === "warn") {
          state.windState = "gust";
          state.windTimer = 1.5;
          state.windPushTimer = 0.28;
        } else {
          state.windState = "calm";
          state.windTimer = 4.2;
        }
      }
      if (state.windState === "gust" && !state.player.moving) {
        state.windPushTimer -= dt;
        if (state.windPushTimer <= 0) {
          state.windPushTimer = 0.52;
          const pushX = state.player.x + state.windDir;
          const pushTile = getTile(state, pushX, state.player.y);
          if (pushTile === TILE.EMPTY && !findEnemyAt(state, pushX, state.player.y)) {
            tryMove(state, state.windDir === 1 ? "right" : "left", true);
          }
        }
      }
    }
  }

  function updateTileAnims(state, dt) {
    const keys = Object.keys(state.tileAnims);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const a = state.tileAnims[k];
      a.timer += dt;
      if (a.timer >= a.dur) delete state.tileAnims[k];
    }

    for (let i = 0; i < state.snakes.length; i++) {
      const e = state.snakes[i];
      if (e.alive && e.animT < 1) {
        const dur = e.type === "spider" ? SPIDER_TICK : ENEMY_TICK;
        e.animT = Math.min(1, e.animT + dt / dur);
      }
    }

    if (state.boss) {
      if (state.boss.animT < 1) state.boss.animT = Math.min(1, state.boss.animT + dt / 0.38);
      if (state.boss.hitFlash > 0) state.boss.hitFlash = Math.max(0, state.boss.hitFlash - dt);
    }
  }

  function updateCamera(state, dt, viewTilesW, viewTilesH, snap) {
    const p = state.player;
    let targetX = p.renderX + 0.5;
    let targetY = p.renderY + 0.5;

    if (viewTilesW >= state.width) targetX = state.width / 2;
    else targetX = Math.max(viewTilesW / 2, Math.min(state.width - viewTilesW / 2, targetX));

    if (viewTilesH >= state.height) targetY = state.height / 2;
    else targetY = Math.max(viewTilesH / 2, Math.min(state.height - viewTilesH / 2, targetY));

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
        if (viewTilesW && viewTilesH) updateCamera(state, 0, viewTilesW, viewTilesH, true);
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
          const eased = p.sliding ? t : (1 - (1 - t) * (1 - t) * 0.45 - (1 - t) * 0.55);
          p.renderX = p.prevX + (p.x - p.prevX) * eased;
          p.renderY = p.prevY + (p.y - p.prevY) * eased;
        }
      } else if (desiredDir) {
        tryMove(state, desiredDir, false);
      }

      state.physicsTimer += dt;
      while (state.physicsTimer >= state.physicsInterval && state.status === "playing") {
        state.physicsTimer -= state.physicsInterval;
        stepPhysics(state);
      }

      state.enemyTimer += dt;
      while (state.enemyTimer >= ENEMY_TICK && state.status === "playing") {
        state.enemyTimer -= ENEMY_TICK;
        stepEnemies(state, "other");
      }

      state.spiderTimer += dt;
      while (state.spiderTimer >= SPIDER_TICK && state.status === "playing") {
        state.spiderTimer -= SPIDER_TICK;
        stepEnemies(state, "spider");
      }

      if (state.boss && state.boss.alive) {
        const bInterval = Math.max(0.24, 0.44 - Math.floor(state.levelNum / 20) * 0.04);
        state.bossTimer += dt;
        while (state.bossTimer >= bInterval && state.status === "playing") {
          state.bossTimer -= bInterval;
          stepBoss(state);
        }
      }

      updateHazards(state, dt);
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
    ENEMY_TICK,
    MAX_LIVES,
    createState,
    inBounds,
    getTile,
    tryMove,
    stepPhysics,
    stepSnakes: function (s) { stepEnemies(s, "other"); stepEnemies(s, "spider"); },
    stepEnemies,
    stepBoss,
    damageBoss,
    updateHazards,
    restoreFromCheckpoint,
    update,
    updateCamera,
    consumeEvents
  };
})(window);
