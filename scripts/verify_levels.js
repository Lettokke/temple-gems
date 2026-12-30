#!/usr/bin/env node
"use strict";

const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = path.resolve(__dirname, "..");
const sb = { console, Math, Set };
sb.window = sb;
vm.runInNewContext(fs.readFileSync(path.join(root, "www/js/worlds.js"), "utf8"), sb);
vm.runInNewContext(fs.readFileSync(path.join(root, "www/js/levels.js"), "utf8"), sb);

const { generateLevel, verifySolvable, TILE } = sb.TempleGems;

const TOTAL = 500;
let bossCount = 0;
let maxW = 0, maxH = 0, maxEnemies = 0, minTime = Infinity, maxTime = 0;
const enemyTypesSeen = new Set();
const worldIdsSeen = new Set();
const cycleSeen = new Set();

for (let n = 1; n <= TOTAL; n++) {
  const lv = generateLevel(n);
  const lv2 = generateLevel(n);

  // Determinism check
  if (JSON.stringify(lv.grid) !== JSON.stringify(lv2.grid)) {
    throw new Error(`Level ${n} is NOT deterministic!`);
  }
  if (lv.spawn.x !== lv2.spawn.x || lv.spawn.y !== lv2.spawn.y) {
    throw new Error(`Level ${n} spawn is NOT deterministic!`);
  }

  // Border wall check
  for (let x = 0; x < lv.width; x++) {
    if (lv.grid[0][x] !== TILE.WALL || lv.grid[lv.height - 1][x] !== TILE.WALL) {
      throw new Error(`Level ${n} has open top/bottom border!`);
    }
  }
  for (let y = 0; y < lv.height; y++) {
    if (lv.grid[y][0] !== TILE.WALL || lv.grid[y][lv.width - 1] !== TILE.WALL) {
      throw new Error(`Level ${n} has open left/right border!`);
    }
  }

  // Solvability check (strict: WALL, SPIKES, and BOULDER all treated as solid!)
  const needsAir = lv.world.hazards.includes("air");
  const res = verifySolvable(lv.grid, lv.width, lv.height, lv.spawn, lv.exit, lv.gemsNeeded, needsAir);
  if (!res.ok) {
    throw new Error(
      `Level ${n} (${lv.world.name}) FAILED solvability! exit=${res.exitReached}, gems=${res.gemCount}/${lv.gemsNeeded}, air=${res.airCount} (needAir=${needsAir})`
    );
  }

  // Enemy safety check
  for (const e of lv.snakes) {
    enemyTypesSeen.add(e.type);
    const dist = Math.abs(e.x - lv.spawn.x) + Math.abs(e.y - lv.spawn.y);
    if (dist < 4) {
      throw new Error(`Level ${n} enemy ${e.type} spawned too close to player (dist=${dist})`);
    }
  }

  // Boss check
  if (n % 10 === 0) {
    if (!lv.isBoss || !lv.boss || lv.boss.hp < 3) {
      throw new Error(`Level ${n} missing valid boss!`);
    }
    bossCount++;
  }

  if (lv.snakes.length > maxEnemies) maxEnemies = lv.snakes.length;
  if (lv.width > maxW) maxW = lv.width;
  if (lv.height > maxH) maxH = lv.height;
  if (lv.timeLimit < minTime) minTime = lv.timeLimit;
  if (lv.timeLimit > maxTime) maxTime = lv.timeLimit;
  worldIdsSeen.add(lv.world.id);
  cycleSeen.add(lv.world.cycle);
}

console.log(`VERIFIED ${TOTAL}/${TOTAL} LEVELS SOLVABLE & DETERMINISTIC!`);
console.log(`Worlds seen (${worldIdsSeen.size}):`, [...worldIdsSeen].join(", "));
console.log(`Cycles spanned: 0..${Math.max(...cycleSeen)} | Boss arenas verified: ${bossCount}`);
console.log(`Enemies seen:`, [...enemyTypesSeen].join(", "));
console.log(`Bounds: maxSize=${maxW}x${maxH}, maxEnemies=${maxEnemies}, timeLimit=[${minTime}s..${maxTime}s]`);
