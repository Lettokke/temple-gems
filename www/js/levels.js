(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  const TILE = {
    EMPTY: 0,
    SAND: 1,
    WALL: 2,
    GEM: 3,
    BOULDER: 4,
    EXIT: 5,
    SPIKES: 6,
    SNAKE_H: 7,
    SNAKE_V: 8,
    KEY_GOLD: 9,
    DOOR_GOLD: 10,
    KEY_BLUE: 11,
    DOOR_BLUE: 12,
    KEY_RED: 13,
    DOOR_RED: 14,
    CHECKPOINT: 15,
    AIR_BUBBLE: 16
  };

  const CHAR_TO_TILE = {
    ".": TILE.EMPTY,
    "#": TILE.SAND,
    "W": TILE.WALL,
    "*": TILE.GEM,
    "O": TILE.BOULDER,
    "E": TILE.EXIT,
    "^": TILE.SPIKES,
    "S": TILE.SNAKE_H,
    "V": TILE.SNAKE_V,
    "k": TILE.KEY_GOLD,
    "d": TILE.DOOR_GOLD,
    "b": TILE.KEY_BLUE,
    "B": TILE.DOOR_BLUE,
    "r": TILE.KEY_RED,
    "R": TILE.DOOR_RED,
    "C": TILE.CHECKPOINT,
    "A": TILE.AIR_BUBBLE,
    "P": TILE.EMPTY
  };

  const KEY_COLORS = {
    [TILE.KEY_GOLD]: "gold",
    [TILE.KEY_BLUE]: "blue",
    [TILE.KEY_RED]: "red"
  };

  const DOOR_COLORS = {
    [TILE.DOOR_GOLD]: "gold",
    [TILE.DOOR_BLUE]: "blue",
    [TILE.DOOR_RED]: "red"
  };

  const KEY_TILE_BY_COLOR = {
    gold: TILE.KEY_GOLD,
    blue: TILE.KEY_BLUE,
    red: TILE.KEY_RED
  };

  const DOOR_TILE_BY_COLOR = {
    gold: TILE.DOOR_GOLD,
    blue: TILE.DOOR_BLUE,
    red: TILE.DOOR_RED
  };

  // Deterministic PRNG (Mulberry32) so level N is identical for every player worldwide
  function createRng(seed) {
    let a = seed >>> 0;
    return function next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function shuffle(rng, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function makeGrid(w, h, fill) {
    const g = [];
    for (let y = 0; y < h; y++) {
      const row = new Array(w);
      row.fill(fill);
      g.push(row);
    }
    return g;
  }

  function manhattan(ax, ay, bx, by) {
    return Math.abs(ax - bx) + Math.abs(ay - by);
  }

  // Strict BFS reachability check treating WALL, SPIKES, and BOULDER as impassable.
  // Guarantees a zero-push solvable path exists with keys strictly preceding doors.
  function verifySolvable(grid, w, h, spawn, exit, gemsNeeded, airCheck) {
    const visited = new Set();
    const openedDoors = new Set();
    const pickedKeys = new Set();
    const gems = new Set();
    const keys = { gold: 0, blue: 0, red: 0 };
    let exitReached = false;
    const airSet = new Set();
    let changed = true;

    while (changed) {
      changed = false;
      const queue = [spawn];
      visited.clear();
      visited.add(spawn.x + "," + spawn.y);

      while (queue.length > 0) {
        const cur = queue.shift();
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let i = 0; i < 4; i++) {
          const nx = cur.x + dirs[i][0];
          const ny = cur.y + dirs[i][1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const k = nx + "," + ny;
          if (visited.has(k)) continue;
          const t = grid[ny][nx];
          if (t === TILE.WALL || t === TILE.SPIKES || t === TILE.BOULDER) continue;
          if (DOOR_COLORS[t] && !openedDoors.has(k)) {
            const c = DOOR_COLORS[t];
            if (keys[c] > 0) {
              keys[c]--;
              openedDoors.add(k);
              changed = true;
            } else {
              continue;
            }
          }
          visited.add(k);
          if (KEY_COLORS[t] && !pickedKeys.has(k)) {
            pickedKeys.add(k);
            keys[KEY_COLORS[t]]++;
            changed = true;
          }
          if (t === TILE.GEM) gems.add(k);
          if (t === TILE.AIR_BUBBLE) airSet.add(k);
          if (t === TILE.EXIT || (exit && nx === exit.x && ny === exit.y)) exitReached = true;
          queue.push({ x: nx, y: ny });
        }
      }
    }

    let totalKeys = 0;
    let totalDoors = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (KEY_COLORS[grid[y][x]]) totalKeys++;
        if (DOOR_COLORS[grid[y][x]]) totalDoors++;
      }
    }

    const okAir = !airCheck || airSet.size >= 2;
    const allKeysOk = pickedKeys.size === totalKeys;
    const allDoorsOk = openedDoors.size === totalDoors;
    return {
      ok: exitReached && gems.size >= gemsNeeded && okAir,
      strictOk: exitReached && gems.size >= gemsNeeded && okAir && allKeysOk && allDoorsOk,
      allKeysOk,
      allDoorsOk,
      reachable: visited,
      exitReached,
      gemCount: gems.size,
      airCount: airSet.size,
      pickedKeys: pickedKeys.size,
      totalKeys,
      openedDoors: openedDoors.size,
      totalDoors
    };
  }

  function settleGridCopy(grid, w, h) {
    const g = grid.map(function (row) { return row.slice(); });
    const falling = makeGrid(w, h, false);
    for (let step = 0; step < h * 2 + 8; step++) {
      let anyChanged = false;
      const moved = new Set();
      for (let y = h - 2; y >= 0; y--) {
        for (let x = 0; x < w; x++) {
          const k = x + "," + y;
          if (moved.has(k)) continue;
          const t = g[y][x];
          if (t !== TILE.BOULDER && t !== TILE.GEM) continue;
          const wasFalling = falling[y][x];
          const below = g[y + 1][x];
          if (below === TILE.EMPTY) {
            g[y + 1][x] = t;
            falling[y + 1][x] = true;
            g[y][x] = TILE.EMPTY;
            falling[y][x] = false;
            moved.add(x + "," + (y + 1));
            anyChanged = true;
            continue;
          }
          if (wasFalling) {
            falling[y][x] = false;
            anyChanged = true;
          }
          if ((below === TILE.BOULDER || below === TILE.GEM) && !falling[y + 1][x]) {
            if (x > 0 && g[y][x - 1] === TILE.EMPTY && g[y + 1][x - 1] === TILE.EMPTY) {
              g[y][x - 1] = t;
              falling[y][x - 1] = false;
              g[y][x] = TILE.EMPTY;
              falling[y][x] = false;
              moved.add((x - 1) + "," + y);
              anyChanged = true;
            } else if (x < w - 1 && g[y][x + 1] === TILE.EMPTY && g[y + 1][x + 1] === TILE.EMPTY) {
              g[y][x + 1] = t;
              falling[y][x + 1] = false;
              g[y][x] = TILE.EMPTY;
              falling[y][x] = false;
              moved.add((x + 1) + "," + y);
              anyChanged = true;
            }
          }
        }
      }
      if (!anyChanged) break;
    }
    return g;
  }

  function buildBossLevel(levelNum, world, rng) {
    const tier = Math.max(1, Math.floor(levelNum / 10));
    const w = tier >= 3 ? 17 : 15;
    const h = 13;
    const grid = makeGrid(w, h, TILE.EMPTY);
    const ice = makeGrid(w, h, false);

    // Outer temple perimeter
    for (let x = 0; x < w; x++) {
      grid[0][x] = TILE.WALL;
      grid[h - 1][x] = TILE.WALL;
    }
    for (let y = 0; y < h; y++) {
      grid[y][0] = TILE.WALL;
      grid[y][w - 1] = TILE.WALL;
    }

    const midX = Math.floor(w / 2);
    const spawn = { x: midX, y: h - 2 };
    const exit = { x: midX, y: 1 };
    grid[exit.y][exit.x] = TILE.EXIT;

    // Symmetrical raised sandstone shelves holding drop-ready boulders above boss lane
    const shelfY = 3;
    for (let x = 2; x < w - 2; x++) {
      if (x === midX || x === midX - 1 || x === midX + 1) continue;
      if (x % 2 === 0) grid[shelfY][x] = TILE.SAND;
    }
    const boulderXs = [3, midX - 2, midX, midX + 2, w - 4];
    for (let i = 0; i < boulderXs.length; i++) {
      const bx = boulderXs[i];
      if (bx > 1 && bx < w - 2) {
        grid[2][bx] = TILE.BOULDER;
        if (grid[3][bx] === TILE.EMPTY && bx !== midX) grid[3][bx] = TILE.SAND;
      }
    }
    // Guarantee open shoulder lane directly below center shelf boulder? Keep sand under all so they wait to be dropped!
    grid[3][midX] = TILE.SAND;
    grid[3][midX - 2] = TILE.SAND;
    grid[3][midX + 2] = TILE.SAND;

    // Defensive corner stone pillars
    const pillars = [
      [3, 7], [w - 4, 7],
      [3, 9], [w - 4, 9],
      [midX - 3, 5], [midX + 3, 5]
    ];
    for (let i = 0; i < pillars.length; i++) {
      const [px, py] = pillars[i];
      grid[py][px] = TILE.WALL;
    }

    // Checkpoints on side alcoves
    grid[h - 3][2] = TILE.CHECKPOINT;
    grid[h - 3][w - 3] = TILE.CHECKPOINT;

    // Arena gems (player can collect gems to break seal OR drop boulders to defeat boss!)
    const gemSpots = [
      [1, 2], [w - 2, 2],
      [1, 6], [w - 2, 6],
      [1, h - 2], [w - 2, h - 2],
      [midX - 4, 4], [midX + 4, 4]
    ];
    let gemTotal = 0;
    for (let i = 0; i < gemSpots.length; i++) {
      const [gx, gy] = gemSpots[i];
      if (grid[gy][gx] === TILE.EMPTY) {
        grid[gy][gx] = TILE.GEM;
        gemTotal++;
      }
    }
    const gemsNeeded = Math.max(4, gemTotal - 1);

    // Side spike traps away from spawn/exit lanes
    grid[h - 2][midX - 3] = TILE.SPIKES;
    grid[h - 2][midX + 3] = TILE.SPIKES;

    // Boss entity patrolling central hall (always takes 3 stone hits to defeat)
    const bossHp = 3;
    const boss = {
      name: world.baseName + " Guardian",
      x: midX,
      y: 6,
      prevX: midX,
      prevY: 6,
      dx: 1,
      dy: 0,
      hp: bossHp,
      maxHp: bossHp,
      alive: true,
      hitFlash: 0,
      animT: 1,
      attackTimer: 0,
      minX: 2,
      maxX: w - 3
    };

    // Minion enemies scale with tier
    const enemies = [];
    if (tier >= 1) {
      enemies.push({ type: "bat", x: 2, y: 4, prevX: 2, prevY: 4, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
    }
    if (tier >= 2) {
      enemies.push({ type: "bat", x: w - 3, y: 4, prevX: w - 3, prevY: 4, dx: -1, dy: 0, alive: true, animT: 1, facing: "left" });
    }
    if (tier >= 3) {
      enemies.push({ type: "spider", x: 2, y: 8, prevX: 2, prevY: 8, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
    }

    // Air bubbles for oxygen worlds (safely clear of side spikes)
    if (world.hazards.indexOf("air") !== -1) {
      grid[h - 2][2] = TILE.AIR_BUBBLE;
      grid[h - 2][w - 3] = TILE.AIR_BUBBLE;
      grid[5][2] = TILE.AIR_BUBBLE;
      grid[5][w - 3] = TILE.AIR_BUBBLE;
    }

    // Slippery ice floor strips for ice worlds (never adjacent to spikes or spawn)
    if (world.hazards.indexOf("ice") !== -1) {
      for (let x = 2; x < w - 2; x++) {
        if (grid[8][x] === TILE.EMPTY) ice[8][x] = true;
        if (grid[10][x] === TILE.EMPTY && x !== midX && x !== midX - 3 && x !== midX + 3) ice[10][x] = true;
      }
    }

    const timeLimit = Math.max(95, 160 - Math.min(35, Math.floor(tier / 2) * 5));

    return {
      levelNum,
      index: levelNum - 1,
      name: world.name + " · Boss",
      subtitle: boss.name,
      world,
      isBoss: true,
      boss,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded,
      timeLimit,
      seed: levelNum
    };
  }

  function countTile(grid, target) {
    let n = 0;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        if (grid[y][x] === target) n++;
      }
    }
    return n;
  }

  function buildLevel3Tutorial(world) {
    // Deterministic Ice Cavern tutorial teaching stone-vs-snake crushing:
    // Dig sand under O(6,4) to drop it straight onto the patrolling snake S(6,6),
    // OR push O(3,3) off the left ledge.
    const w = 13;
    const h = 11;
    const grid = makeGrid(w, h, TILE.EMPTY);
    const ice = makeGrid(w, h, false);

    const layout = [
      "WWWWWWWWWWWWW",
      "W*...k...W.EW",
      "W.WW.WW..W.dW",
      "W..O..#.W..WW",
      "W..#..O.#...W",
      "W..#..#.#..*W",
      "W..#..S.#...W",
      "W..WW#W#W#..W",
      "W*..C...P..*W",
      "W.*..#..#..*W",
      "WWWWWWWWWWWWW"
    ];

    let spawn = { x: 7, y: 8 };
    let exit = { x: 11, y: 1 };
    const enemies = [];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = layout[y][x];
        if (ch === "P") { spawn = { x, y }; grid[y][x] = TILE.EMPTY; }
        else if (ch === "S") {
          enemies.push({ type: "snake", x, y, prevX: x, prevY: y, dx: -1, dy: 0, alive: true, animT: 1, facing: "left" });
          grid[y][x] = TILE.EMPTY;
        } else {
          grid[y][x] = CHAR_TO_TILE[ch] != null ? CHAR_TO_TILE[ch] : TILE.EMPTY;
        }
      }
    }

    // Make door d(11,2) strictly guard exit E(11,1)
    grid[1][10] = TILE.EMPTY;
    grid[1][9] = TILE.WALL;
    grid[2][10] = TILE.WALL;
    grid[2][11] = TILE.DOOR_GOLD;
    grid[3][11] = TILE.EMPTY;
    grid[3][10] = TILE.EMPTY;

    // Make snake lane wide horizontal patrol (cols 4..7 on row 6) right below boulder O(6,4)
    grid[6][3] = TILE.WALL;
    grid[6][4] = TILE.EMPTY;
    grid[6][5] = TILE.EMPTY;
    grid[6][6] = TILE.EMPTY;
    grid[6][7] = TILE.EMPTY;
    grid[6][8] = TILE.WALL;

    // Open upper safe sand ledge directly under O(6,4) and open entry from left/right
    grid[5][4] = TILE.EMPTY;
    grid[5][5] = TILE.EMPTY;
    grid[5][6] = TILE.SAND;
    grid[5][7] = TILE.EMPTY;
    grid[5][8] = TILE.EMPTY;
    grid[5][9] = TILE.EMPTY;

    // Safe bypass pillars / ice patches preserving Ice Cavern theme
    for (let x = 8; x <= 10; x++) ice[8][x] = true;
    for (let x = 4; x <= 6; x++) ice[9][x] = true;

    const gemTotal = countTile(grid, TILE.GEM);
    return {
      levelNum: 3,
      index: 2,
      name: world.name + " · 3",
      subtitle: "Stone Trap Tutorial",
      tutorialHint: "Drop a stone on the snake! (+100)",
      tutorialTarget: { x: 6, y: 4 },
      hasStoneGate: true,
      world,
      isBoss: false,
      boss: null,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded: Math.max(4, gemTotal - 1),
      timeLimit: 135,
      seed: 3
    };
  }

  function buildLevel5Underwater(world) {
    // Balanced Underwater Ruins chamber with generous air bubbles in every quadrant,
    // a strict gold key/door protecting the exit, checkpoint before the gate, and a clear
    // Stone-Kill Gate: enter via d(6,3), grab A(8,1) if low on air, dig #(9,2) under O(9,1)
    // to crush gate snake S(9,3); boulder settles in pit (9,4) leaving row 3 open to E(11,3).
    const w = 13;
    const h = 9;
    const grid = makeGrid(w, h, TILE.EMPTY);
    const ice = makeGrid(w, h, false);

    const layout = [
      "WWWWWWWWWWWWW",
      "W*....W.AO.WW",
      "W..A#.W..#.WW",
      "W..#..d..S.EW",
      "W.W.W.WWW.WWW",
      "W*...CWW.W.*W",
      "W.##A#..#..*W",
      "Wk.P...*..*AW",
      "WWWWWWWWWWWWW"
    ];

    let spawn = { x: 3, y: 7 };
    let exit = { x: 11, y: 3 };
    const enemies = [
      { type: "bat", x: 4, y: 1, prevX: 4, prevY: 1, dx: -1, dy: 0, alive: true, animT: 1, facing: "left" }
    ];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = layout[y][x];
        if (ch === "P") { spawn = { x, y }; grid[y][x] = TILE.EMPTY; }
        else if (ch === "S") {
          enemies.push({
            type: "snake",
            x,
            y,
            prevX: x,
            prevY: y,
            dx: -1,
            dy: 0,
            alive: true,
            animT: 1,
            facing: "left",
            isGateGuard: true
          });
          grid[y][x] = TILE.EMPTY;
        } else {
          grid[y][x] = CHAR_TO_TILE[ch] != null ? CHAR_TO_TILE[ch] : TILE.EMPTY;
        }
      }
    }

    const gemTotal = countTile(grid, TILE.GEM);
    return {
      levelNum: 5,
      index: 4,
      name: world.name + " · 5",
      subtitle: world.hazardLabel + " · Stone Gate",
      tutorialHint: "Grab bubbles · Drop stone on snake!",
      tutorialTarget: { x: 9, y: 1 },
      hasStoneGate: true,
      world,
      isBoss: false,
      boss: null,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded: 4,
      timeLimit: 135,
      seed: 5
    };
  }

  function buildLevel9JungleII(world) {
    // Balanced Jungle Temple II introduction to slippery ice + stone-immune Fire Spirits.
    // Open upper gallery gives plenty of room to dodge the Fire Spirit, a clear gold key/door
    // guards the exit, an optional boulder drops on the patrolling snake (+100), and ice patches
    // stay safely away from traps with generous gems (5/8) and time (135s).
    const w = 13;
    const h = 11;
    const grid = makeGrid(w, h, TILE.EMPTY);
    const ice = makeGrid(w, h, false);

    const layout = [
      "WWWWWWWWWWWWW",
      "W*...F...*WEW",
      "W..O.....#WdW",
      "W..#...#...#W",
      "W..S...T...*W",
      "W.W.W.C.W.W.W",
      "W*..#..*..#.W",
      "W..WW...WW..W",
      "W*..#...#..*W",
      "Wk....P....*W",
      "WWWWWWWWWWWWW"
    ];

    let spawn = { x: 6, y: 9 };
    let exit = { x: 11, y: 1 };
    const enemies = [];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = layout[y][x];
        if (ch === "P") { spawn = { x, y }; grid[y][x] = TILE.EMPTY; }
        else if (ch === "F") {
          enemies.push({ type: "fire", x, y, prevX: x, prevY: y, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
          grid[y][x] = TILE.EMPTY;
        } else if (ch === "T") {
          enemies.push({ type: "bat", x, y, prevX: x, prevY: y, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
          grid[y][x] = TILE.EMPTY;
        } else if (ch === "S") {
          enemies.push({ type: "snake", x, y, prevX: x, prevY: y, dx: -1, dy: 0, alive: true, animT: 1, facing: "left" });
          grid[y][x] = TILE.EMPTY;
        } else {
          grid[y][x] = CHAR_TO_TILE[ch] != null ? CHAR_TO_TILE[ch] : TILE.EMPTY;
        }
      }
    }

    // Small, readable ice slide patches far from traps and locked doors
    ice[8][5] = true; ice[8][6] = true; ice[8][7] = true;
    ice[6][5] = true; ice[6][6] = true;
    ice[3][4] = true; ice[3][5] = true; ice[3][6] = true;

    const gemTotal = countTile(grid, TILE.GEM);
    return {
      levelNum: 9,
      index: 8,
      name: world.name + " · 9",
      subtitle: world.hazardLabel,
      tutorialHint: "Fire Spirits resist stones · Dodge them!",
      tutorialTarget: null,
      hasStoneGate: false,
      world,
      isBoss: false,
      boss: null,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded: 5,
      timeLimit: 135,
      seed: 9
    };
  }

  function buildLevel11IceII(world) {
    // Balanced Ice Cavern II combining slippery ice, limited air, a strict gold door, and a
    // Stone-Kill Gate without any chasing spider or 1-tile bottleneck trap.
    const w = 15;
    const h = 11;
    const grid = makeGrid(w, h, TILE.EMPTY);
    const ice = makeGrid(w, h, false);

    const layout = [
      "WWWWWWWWWWWWWWW",
      "W*...A...WAO.WW",
      "W..#...#.W..#WW",
      "W..T...*.d.S.EW",
      "W.W.W.W.WWW.WWW",
      "W*...C..*.WW.*W",
      "W.##.A...#...*W",
      "W..W.W..W.W...W",
      "W*..#...#.#..*W",
      "Wk.....P...*.AW",
      "WWWWWWWWWWWWWWW"
    ];

    let spawn = { x: 7, y: 9 };
    let exit = { x: 13, y: 3 };
    const enemies = [
      { type: "snake", x: 11, y: 6, prevX: 11, prevY: 6, dx: -1, dy: 0, alive: true, animT: 1, facing: "left" }
    ];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = layout[y][x];
        if (ch === "P") { spawn = { x, y }; grid[y][x] = TILE.EMPTY; }
        else if (ch === "T") {
          enemies.push({ type: "bat", x, y, prevX: x, prevY: y, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
          grid[y][x] = TILE.EMPTY;
        } else if (ch === "S") {
          enemies.push({
            type: "snake",
            x,
            y,
            prevX: x,
            prevY: y,
            dx: -1,
            dy: 0,
            alive: true,
            animT: 1,
            facing: "left",
            isGateGuard: true
          });
          grid[y][x] = TILE.EMPTY;
        } else {
          grid[y][x] = CHAR_TO_TILE[ch] != null ? CHAR_TO_TILE[ch] : TILE.EMPTY;
        }
      }
    }

    // Safe, readable ice slide strips away from enemies and doors
    ice[9][3] = true; ice[9][4] = true; ice[9][5] = true;
    ice[6][6] = true; ice[6][7] = true; ice[6][8] = true;
    ice[2][4] = true; ice[2][5] = true; ice[2][6] = true;

    const gemTotal = countTile(grid, TILE.GEM);
    return {
      levelNum: 11,
      index: 10,
      name: world.name + " · 11",
      subtitle: world.hazardLabel + " · Stone Gate",
      tutorialHint: "Ice + Air! Clear the gate snake!",
      tutorialTarget: { x: 11, y: 1 },
      hasStoneGate: true,
      world,
      isBoss: false,
      boss: null,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded: 5,
      timeLimit: 145,
      seed: 11
    };
  }

  // Embeds a guaranteed Stone-Kill Gate protecting the Exit Portal on selected later levels:
  // Player enters from left (gx-1, 2), digs sand (gx, 2) under stone O(gx, 1),
  // crushing patrolling snake S(gx, 3). Stone drops into recessed pit (gx, 4), clearing row 3 to E!
  // Also leaves (gx+1, 2) open as an upper bypass so dropping the stone early never soft-locks.
  function carveStoneKillGate(grid, ice, w, h, enemies, reserved) {
    const gx = w - 4;
    const exit = { x: w - 2, y: 3 };
    if (gx < 3 || h < 7) return null;

    // Clear chamber box [gx-2..w-2] x [1..5]
    for (let y = 1; y <= 5; y++) {
      for (let x = gx - 2; x <= w - 2; x++) {
        grid[y][x] = TILE.WALL;
        if (ice && ice[y]) ice[y][x] = false;
        reserved.add(x + "," + y);
      }
    }

    // Upper stone-drop alcove (dig sand at (gx,2) to drop O(gx,1)) + open upper bypass (gx+1,2)
    grid[1][gx] = TILE.BOULDER;
    grid[2][gx - 2] = TILE.EMPTY;
    grid[2][gx - 1] = TILE.EMPTY;
    grid[2][gx] = TILE.SAND;
    grid[2][gx + 1] = TILE.EMPTY;

    // Bridge row 3 guarded by snake S; exit at (w-2, 3)
    grid[3][gx - 2] = TILE.EMPTY;
    grid[3][gx - 1] = TILE.EMPTY;
    grid[3][gx] = TILE.EMPTY;
    grid[3][gx + 1] = TILE.EMPTY;
    grid[3][w - 2] = TILE.EXIT;

    // Recessed floor pit under (gx,3) so after crushing snake, stone settles out of walkway
    grid[4][gx] = TILE.EMPTY;
    grid[5][gx] = TILE.WALL;

    // Clear approach corridor on left of gate so main chamber always connects cleanly
    if (gx - 3 >= 1) {
      grid[2][gx - 3] = TILE.EMPTY;
      grid[3][gx - 3] = TILE.EMPTY;
    }

    // Remove any pre-existing enemies overlapping the gate chamber
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].x >= gx - 2 && enemies[i].x <= w - 2 && enemies[i].y >= 1 && enemies[i].y <= 5) {
        enemies.splice(i, 1);
      }
    }

    enemies.push({
      type: "snake",
      x: gx,
      y: 3,
      prevX: gx,
      prevY: 3,
      dx: 1,
      dy: 0,
      alive: true,
      animT: 1,
      facing: "right",
      isGateGuard: true
    });

    return exit;
  }

  function generateLevel(levelNum) {
    const n = Math.max(1, Math.floor(levelNum || 1));
    const world = TG.getWorldForLevel(n);
    const seed = (Math.imul(n, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
    const rng = createRng(seed);

    if (n === 3) {
      return buildLevel3Tutorial(world);
    }
    if (n === 5) {
      return buildLevel5Underwater(world);
    }
    if (n === 9) {
      return buildLevel9JungleII(world);
    }
    if (n === 11) {
      return buildLevel11IceII(world);
    }
    if (n % 10 === 0) {
      return buildBossLevel(n, world, rng);
    }

    // Smoothly scale map size with fair upper caps for mobile portrait playability
    const w = Math.min(19, 11 + Math.floor((n - 1) / 4) * 2);
    const h = Math.min(15, 9 + Math.floor((n - 1) / 6) * 2);
    const needsAir = world.hazards.indexOf("air") !== -1;
    const needsLava = world.hazards.indexOf("lava") !== -1;
    const grid = makeGrid(w, h, TILE.WALL);
    const ice = makeGrid(w, h, false);

    // Step 1: Carve a guaranteed-connected labyrinth of odd cells with extra loops
    const startCell = { x: 1, y: h - 2 };
    const stack = [startCell];
    const carved = new Set([startCell.x + "," + startCell.y]);
    grid[startCell.y][startCell.x] = TILE.EMPTY;

    while (stack.length > 0) {
      const cur = stack[stack.length - 1];
      const dirs = shuffle(rng, [[2, 0], [-2, 0], [0, 2], [0, -2]]);
      let stepped = false;
      for (let i = 0; i < dirs.length; i++) {
        const nx = cur.x + dirs[i][0];
        const ny = cur.y + dirs[i][1];
        if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
        const k = nx + "," + ny;
        if (carved.has(k)) continue;
        carved.add(k);
        const mx = cur.x + dirs[i][0] / 2;
        const my = cur.y + dirs[i][1] / 2;
        grid[my][mx] = rng() < 0.58 ? TILE.SAND : TILE.EMPTY;
        grid[ny][nx] = rng() < 0.35 ? TILE.SAND : TILE.EMPTY;
        stack.push({ x: nx, y: ny });
        stepped = true;
        break;
      }
      if (!stepped) stack.pop();
    }

    // Step 2: Open extra loops by turning ~52% of interior stone dividers into sand/floor
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (grid[y][x] === TILE.WALL && rng() < 0.52) {
          grid[y][x] = rng() < 0.62 ? TILE.SAND : TILE.EMPTY;
        }
      }
    }

    // Step 3: Place Spawn in lower half & Exit Portal in upper half (ideal for rising lava!)
    const midX = Math.floor(w / 2);
    const spawn = { x: randInt(rng, Math.max(1, midX - 2), Math.min(w - 2, midX + 2)), y: h - 2 };
    grid[spawn.y][spawn.x] = TILE.EMPTY;
    // Clear immediate breathing room beside spawn
    if (spawn.x > 1 && grid[spawn.y][spawn.x - 1] === TILE.WALL) grid[spawn.y][spawn.x - 1] = TILE.EMPTY;
    if (spawn.x < w - 2 && grid[spawn.y][spawn.x + 1] === TILE.WALL) grid[spawn.y][spawn.x + 1] = TILE.EMPTY;
    if (spawn.y > 1 && grid[spawn.y - 1][spawn.x] === TILE.WALL) grid[spawn.y - 1][spawn.x] = TILE.SAND;

    const reserved = new Set([spawn.x + "," + spawn.y]);
    const gateEnemies = [];
    const wantStoneGate = (n === 5 || n === 7 || (n >= 11 && n % 4 === 3));
    let exit;
    let hasStoneGate = false;
    let gateTarget = null;

    if (wantStoneGate) {
      const gateExit = carveStoneKillGate(grid, ice, w, h, gateEnemies, reserved);
      if (gateExit) {
        exit = gateExit;
        hasStoneGate = true;
        gateTarget = { x: w - 4, y: 1 };
      }
    }

    if (!exit) {
      const exitCandidates = [];
      for (let x = 1; x < w - 1; x++) {
        if (grid[1][x] !== TILE.WALL) exitCandidates.push({ x, y: 1 });
      }
      exit = exitCandidates.length > 0
        ? exitCandidates[Math.floor(rng() * exitCandidates.length)]
        : { x: w - 2, y: 1 };
      grid[exit.y][exit.x] = TILE.EXIT;
      if (exit.y + 1 < h - 1 && grid[exit.y + 1][exit.x] === TILE.WALL) {
        grid[exit.y + 1][exit.x] = TILE.EMPTY;
      }
    }
    reserved.add(exit.x + "," + exit.y);

    // Ensure full map connectedness (carve to gate entrance if stone gate is active)
    const connectTarget = hasStoneGate ? { x: Math.max(1, w - 7), y: 3 } : exit;
    const baseCheck = verifySolvable(grid, w, h, spawn, exit, 0, false);
    if (!baseCheck.exitReached) {
      let cx = spawn.x;
      let cy = spawn.y;
      while (cx !== connectTarget.x) {
        cx += cx > connectTarget.x ? -1 : 1;
        if (!reserved.has(cx + "," + cy) && grid[cy][cx] === TILE.WALL) grid[cy][cx] = TILE.SAND;
      }
      while (cy !== connectTarget.y) {
        cy += cy > connectTarget.y ? -1 : 1;
        if (!reserved.has(cx + "," + cy) && grid[cy][cx] === TILE.WALL) grid[cy][cx] = TILE.SAND;
      }
      if (hasStoneGate && grid[3][w - 7] === TILE.WALL) grid[3][w - 7] = TILE.EMPTY;
    }

    // Step 4: Collect all reachable non-special cells (excluding reserved gate cells)
    const reach0 = verifySolvable(grid, w, h, spawn, exit, 0, false).reachable;
    const freeCells = [];
    reach0.forEach(function (k) {
      if (reserved.has(k)) return;
      const parts = k.split(",");
      freeCells.push({ x: Number(parts[0]), y: Number(parts[1]) });
    });
    shuffle(rng, freeCells);

    // Step 5: Place Keys & Locked Doors (levels 3+, up to 3 colors, strict all-keys & all-doors check!)
    const desiredKeys = n < 3 ? 0 : n < 6 ? 1 : n < 13 ? 2 : 3;
    const keyColors = ["gold", "blue", "red"];
    let placedDoors = 0;

    for (let kc = 0; kc < desiredKeys; kc++) {
      const color = keyColors[kc];
      let doorSpot = null;
      const doorCandidates = [
        { x: exit.x, y: exit.y + 1 },
        { x: exit.x - 1, y: exit.y },
        { x: exit.x + 1, y: exit.y }
      ].concat(freeCells.slice(0, 12));

      for (let d = 0; d < doorCandidates.length; d++) {
        const dc = doorCandidates[d];
        const dk = dc.x + "," + dc.y;
        if (dc.x <= 0 || dc.y <= 0 || dc.x >= w - 1 || dc.y >= h - 1) continue;
        if (reserved.has(dk) || grid[dc.y][dc.x] === TILE.WALL || grid[dc.y][dc.x] === TILE.EXIT) continue;
        if (manhattan(dc.x, dc.y, spawn.x, spawn.y) < 3) continue;

        const prev = grid[dc.y][dc.x];
        grid[dc.y][dc.x] = DOOR_TILE_BY_COLOR[color];
        // Pick a key position reachable WITHOUT opening this door, and away from bottom row on lava worlds
        const withoutDoor = verifySolvable(grid, w, h, spawn, exit, 0, false).reachable;
        let keySpot = null;
        for (let pass = 0; pass < (needsLava ? 2 : 1) && !keySpot; pass++) {
          for (let f = 0; f < freeCells.length; f++) {
            const fc = freeCells[f];
            const fk = fc.x + "," + fc.y;
            if (reserved.has(fk) || fk === dk) continue;
            if (needsLava && pass === 0 && fc.y >= h - 2) continue;
            if (withoutDoor.has(fk) && grid[fc.y][fc.x] !== TILE.WALL) {
              keySpot = fc;
              break;
            }
          }
        }
        if (keySpot) {
          const prevKey = grid[keySpot.y][keySpot.x];
          grid[keySpot.y][keySpot.x] = KEY_TILE_BY_COLOR[color];
          if (verifySolvable(grid, w, h, spawn, exit, 0, false).strictOk) {
            reserved.add(dk);
            reserved.add(keySpot.x + "," + keySpot.y);
            doorSpot = dc;
            placedDoors++;
            break;
          }
          grid[keySpot.y][keySpot.x] = prevKey;
        }
        grid[dc.y][dc.x] = prev;
      }
      if (!doorSpot && placedDoors === 0 && kc === 0) break;
    }

    // Step 6: Place Checkpoints (1 on small maps, 2 on large maps)
    const numCheckpoints = w * h >= 170 ? 2 : 1;
    const checkpoints = [];
    for (let i = 0; i < freeCells.length && checkpoints.length < numCheckpoints; i++) {
      const c = freeCells[i];
      const ck = c.x + "," + c.y;
      if (reserved.has(ck)) continue;
      if (manhattan(c.x, c.y, spawn.x, spawn.y) >= 3 && Math.abs(c.y - Math.floor(h / 2)) <= 2) {
        grid[c.y][c.x] = TILE.CHECKPOINT;
        reserved.add(ck);
        checkpoints.push(c);
      }
    }

    // Step 7: Place Gems (avoid bottom row first on rising-lava levels!)
    const targetGems = Math.min(15, 5 + Math.floor((n - 1) / 2));
    let gemTotal = 0;
    const afterDoors = verifySolvable(grid, w, h, spawn, exit, 0, false).reachable;
    for (let pass = 0; pass < (needsLava ? 2 : 1) && gemTotal < targetGems; pass++) {
      for (let i = 0; i < freeCells.length && gemTotal < targetGems; i++) {
        const gc = freeCells[i];
        const gk = gc.x + "," + gc.y;
        if (reserved.has(gk) || !afterDoors.has(gk)) continue;
        if (needsLava && pass === 0 && gc.y >= h - 2) continue;
        grid[gc.y][gc.x] = TILE.GEM;
        reserved.add(gk);
        gemTotal++;
      }
    }
    const gemsNeeded = Math.max(3, gemTotal <= 5 ? gemTotal - 1 : gemTotal - (n >= 8 ? 2 : 1));

    // Step 8: Place Air Bubbles for underwater/space/oxygen-combined worlds
    if (needsAir) {
      let airPlaced = 0;
      let upperPlaced = false;
      const targetAir = Math.min(7, Math.max(4, Math.floor((w * h) / 36)));
      for (let i = 0; i < freeCells.length && airPlaced < targetAir; i++) {
        const ac = freeCells[i];
        const ak = ac.x + "," + ac.y;
        if (reserved.has(ak) || !afterDoors.has(ak)) continue;
        if (airPlaced === 0 && Math.abs(ac.y - spawn.y) > 3) continue;
        if (airPlaced === 1 && ac.y > Math.floor(h / 2)) continue;
        grid[ac.y][ac.x] = TILE.AIR_BUBBLE;
        reserved.add(ak);
        airPlaced++;
        if (ac.y <= Math.floor(h / 2)) upperPlaced = true;
      }
      if (!upperPlaced) {
        for (let i = 0; i < freeCells.length; i++) {
          const ac = freeCells[i];
          const ak = ac.x + "," + ac.y;
          if (reserved.has(ak) || !afterDoors.has(ak) || ac.y > Math.floor(h / 2)) continue;
          grid[ac.y][ac.x] = TILE.AIR_BUBBLE;
          reserved.add(ak);
          airPlaced++;
          break;
        }
      }
      for (let i = 0; i < freeCells.length && airPlaced < 3; i++) {
        const ac = freeCells[i];
        const ak = ac.x + "," + ac.y;
        if (reserved.has(ak)) continue;
        grid[ac.y][ac.x] = TILE.AIR_BUBBLE;
        reserved.add(ak);
        airPlaced++;
      }
    }

    function isSpecialTile(t) {
      return (
        t === TILE.EXIT ||
        t === TILE.GEM ||
        t === TILE.CHECKPOINT ||
        t === TILE.AIR_BUBBLE ||
        Boolean(KEY_COLORS[t]) ||
        Boolean(DOOR_COLORS[t])
      );
    }

    function isAdjToSpecial(x, y) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < 4; i++) {
        const nx = x + dirs[i][0];
        const ny = y + dirs[i][1];
        if (nx === spawn.x && ny === spawn.y) return true;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
          const t = grid[ny][nx];
          if (t === TILE.EXIT || t === TILE.CHECKPOINT || t === TILE.AIR_BUBBLE || KEY_COLORS[t] || DOOR_COLORS[t]) {
            return true;
          }
        }
      }
      return false;
    }

    // Step 9: Place Boulders safely (strict solvability BEFORE and AFTER natural gravity settling!)
    const targetBoulders = Math.min(14, 1 + Math.floor(n / 1.8));
    let bouldersPlaced = 0;
    for (let i = 0; i < freeCells.length && bouldersPlaced < targetBoulders; i++) {
      const bc = freeCells[i];
      const bk = bc.x + "," + bc.y;
      if (reserved.has(bk) || bc.y >= h - 2) continue;
      if (manhattan(bc.x, bc.y, spawn.x, spawn.y) < 2) continue;
      if (bc.x === spawn.x && bc.y < spawn.y) continue;
      if (hasStoneGate && bc.x === w - 7 && bc.y <= 3) continue;
      const below = grid[bc.y + 1][bc.x];
      if (below !== TILE.SAND && below !== TILE.WALL) continue;
      if (isSpecialTile(below)) continue;

      const prev = grid[bc.y][bc.x];
      grid[bc.y][bc.x] = TILE.BOULDER;
      const checkNow = verifySolvable(grid, w, h, spawn, exit, gemsNeeded, needsAir);
      if (checkNow.strictOk) {
        const settled = settleGridCopy(grid, w, h);
        const checkSettled = verifySolvable(settled, w, h, spawn, exit, gemsNeeded, needsAir);
        if (checkSettled.strictOk) {
          reserved.add(bk);
          bouldersPlaced++;
          continue;
        }
      }
      grid[bc.y][bc.x] = prev;
    }

    // Step 10: Place Spikes safely (never adjacent to spawn/exit/doors/keys/checkpoints/air!)
    const targetSpikes = n < 2 ? 0 : Math.min(8, 1 + Math.floor(n / 4));
    let spikesPlaced = 0;
    for (let i = 0; i < freeCells.length && spikesPlaced < targetSpikes; i++) {
      const sc = freeCells[i];
      const sk = sc.x + "," + sc.y;
      if (reserved.has(sk) || manhattan(sc.x, sc.y, spawn.x, spawn.y) < 3) continue;
      if (isAdjToSpecial(sc.x, sc.y)) continue;
      const prev = grid[sc.y][sc.x];
      grid[sc.y][sc.x] = TILE.SPIKES;
      if (
        verifySolvable(grid, w, h, spawn, exit, gemsNeeded, needsAir).strictOk &&
        verifySolvable(settleGridCopy(grid, w, h), w, h, spawn, exit, gemsNeeded, needsAir).strictOk
      ) {
        reserved.add(sk);
        spikesPlaced++;
      } else {
        grid[sc.y][sc.x] = prev;
      }
    }

    // Step 11: Place Enemies (area-scaled fair density, open space required — no boxed traps!)
    const enemyPool = [];
    if (n >= 2) enemyPool.push("snake");
    if (n >= 3) enemyPool.push("bat");
    if (n >= 6) enemyPool.push("spider");
    if (n >= 9) enemyPool.push("fire");

    const interiorArea = (w - 2) * (h - 2);
    const maxNonGate = Math.max(1, Math.min(7, 1 + Math.floor(n / 3), Math.floor(interiorArea / 26)) - gateEnemies.length);
    const targetEnemies = n === 1 ? 0 : maxNonGate;
    const enemies = [];

    function countOpenNeighbors(x, y, allowFly) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let c = 0;
      for (let i = 0; i < 4; i++) {
        const nx = x + dirs[i][0];
        const ny = y + dirs[i][1];
        if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
        const t = grid[ny][nx];
        if (t === TILE.EMPTY || (allowFly && (t === TILE.SPIKES || t === TILE.AIR_BUBBLE))) c++;
      }
      return c;
    }

    for (let i = 0; i < freeCells.length && enemies.length < targetEnemies && enemyPool.length > 0; i++) {
      const ec = freeCells[i];
      const ek = ec.x + "," + ec.y;
      if (reserved.has(ek) || grid[ec.y][ec.x] !== TILE.EMPTY) continue;
      if (manhattan(ec.x, ec.y, spawn.x, spawn.y) < 4) continue;
      if (isAdjToSpecial(ec.x, ec.y)) continue;
      let tooCloseCp = false;
      for (let c = 0; c < checkpoints.length; c++) {
        if (manhattan(ec.x, ec.y, checkpoints[c].x, checkpoints[c].y) < 2) tooCloseCp = true;
      }
      if (tooCloseCp) continue;

      // Never place a non-gate enemy in a critical 1-tile wall-boxed chokepoint
      const hWall = grid[ec.y][ec.x - 1] === TILE.WALL && grid[ec.y][ec.x + 1] === TILE.WALL;
      const vWall = grid[ec.y - 1][ec.x] === TILE.WALL && grid[ec.y + 1][ec.x] === TILE.WALL;
      if (hWall || vWall) {
        const prevEn = grid[ec.y][ec.x];
        grid[ec.y][ec.x] = TILE.WALL;
        const stillStrict = verifySolvable(grid, w, h, spawn, exit, gemsNeeded, needsAir).strictOk;
        grid[ec.y][ec.x] = prevEn;
        if (!stillStrict) continue;
      }

      let type = enemyPool[Math.floor(rng() * enemyPool.length)];
      const openFly = countOpenNeighbors(ec.x, ec.y, true);
      const openGround = countOpenNeighbors(ec.x, ec.y, false);
      // Fire spirits are stone-immune, so only place them in open rooms (3+ exits)
      if (type === "fire" && openFly < 3) {
        type = openFly >= 2 ? "bat" : "snake";
      }
      const needOpen = type === "fire" ? 3 : 2;
      const actualOpen = (type === "bat" || type === "fire") ? openFly : openGround;
      if (actualOpen < needOpen) continue;

      const vertical = rng() < 0.45;
      enemies.push({
        type,
        x: ec.x,
        y: ec.y,
        prevX: ec.x,
        prevY: ec.y,
        dx: vertical ? 0 : (rng() < 0.5 ? 1 : -1),
        dy: vertical ? (rng() < 0.5 ? 1 : -1) : 0,
        alive: true,
        animT: 1,
        facing: vertical ? "down" : "right"
      });
      reserved.add(ek);
    }

    for (let g = 0; g < gateEnemies.length; g++) {
      enemies.push(gateEnemies[g]);
    }

    // Step 12: Slippery Ice patches for ice-hazard worlds (never adjacent to spikes!)
    if (world.hazards.indexOf("ice") !== -1) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          if (grid[y][x] !== TILE.EMPTY || (x === spawn.x && y === spawn.y) || reserved.has(x + "," + y)) continue;
          const adjSpike =
            grid[y - 1][x] === TILE.SPIKES ||
            grid[y + 1][x] === TILE.SPIKES ||
            grid[y][x - 1] === TILE.SPIKES ||
            grid[y][x + 1] === TILE.SPIKES;
          if (adjSpike) continue;
          if (rng() < 0.28) ice[y][x] = true;
        }
      }
    }

    // Fair tightening time limit across levels & cycles with safe 70s floor
    const baseTime = 66 + Math.round(w * h * 0.28) + gemsNeeded * 4 - Math.min(60, world.cycle * 5);
    const timeLimit = Math.max(70, Math.min(165, baseTime));

    return {
      levelNum: n,
      index: n - 1,
      name: world.name + " · " + n,
      subtitle: hasStoneGate ? (world.hazardLabel + " · Stone Gate") : world.hazardLabel,
      tutorialHint: hasStoneGate && n === 5 ? "Clear the gate snake with the stone!" : "",
      tutorialTarget: gateTarget,
      hasStoneGate,
      world,
      isBoss: false,
      boss: null,
      width: w,
      height: h,
      grid,
      ice,
      snakes: enemies,
      spawn,
      exit,
      sandTotal: countTile(grid, TILE.SAND),
      gemTotal,
      gemsNeeded,
      timeLimit,
      seed
    };
  }

  // Backwards-compatible wrapper for callers expecting LEVELS / parseLevel
  const LEVELS = [];
  function parseLevel(index) {
    return generateLevel((index || 0) + 1);
  }

  TG.TILE = TILE;
  TG.KEY_COLORS = KEY_COLORS;
  TG.DOOR_COLORS = DOOR_COLORS;
  TG.LEVELS = LEVELS;
  TG.generateLevel = generateLevel;
  TG.parseLevel = parseLevel;
  TG.verifySolvable = verifySolvable;
})(window);
