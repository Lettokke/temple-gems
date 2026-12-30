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
vm.runInNewContext(fs.readFileSync(path.join(root, "www/js/logic.js"), "utf8"), sb);

const { logic, TILE, generateLevel } = sb.TempleGems;

function makeCustom(w, h, cells, enemies) {
  const s = logic.createState(0, { levelNum: 1 });
  s.width = w;
  s.height = h;
  s.grid = [];
  s.falling = [];
  s.ice = [];
  s.tileAnims = {};
  for (let y = 0; y < h; y++) {
    const row = [], frow = [], irow = [];
    for (let x = 0; x < w; x++) {
      const ch = cells[y][x];
      row.push(
        ch === "W" ? TILE.WALL :
        ch === "#" ? TILE.SAND :
        ch === "O" ? TILE.BOULDER :
        ch === "P" ? TILE.EMPTY : TILE.EMPTY
      );
      if (ch === "P") { s.player.x = x; s.player.y = y; s.player.prevX = x; s.player.prevY = y; }
      frow.push(false);
      irow.push(false);
    }
    s.grid.push(row);
    s.falling.push(frow);
    s.ice.push(irow);
  }
  s.snakes = enemies || [];
  s.boss = null;
  s.score = 0;
  s.levelScore = 0;
  s.events = [];
  s.status = "playing";
  return s;
}

function assert(cond, msg) {
  if (!cond) throw new Error("FAIL: " + msg);
}

// 1. Digging away sand drops stone onto snake (BOTH right-moving and left-moving!)
for (const dir of [1, -1]) {
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W.P#..W",
    "W.....W",
    "WWWWWWW"
  ], [{ type: "snake", x: 3, y: 3, prevX: 3, prevY: 3, dx: dir, dy: 0, alive: true, animT: 1, facing: dir > 0 ? "right" : "left" }]);
  assert(logic.tryMove(s, "right"), "Player digs sand under stone");
  s.player.moving = false;
  s.player.x = 2; // move back out from under stone
  logic.stepPhysics(s); // stone falls into (3,2), falling=true
  assert(s.grid[2][3] === TILE.BOULDER && s.falling[2][3], "Stone starts falling");
  logic.stepPhysics(s); // stone drops onto snake at (3,3)
  assert(!s.snakes[0].alive, `Snake dir=${dir} should be crushed by dropped stone`);
  assert(s.grid[3][3] === TILE.BOULDER, `Stone should land in snake's place (dir=${dir})`);
  assert(s.score === 100, `Crush should award +100 points, got ${s.score}`);
  const evts = logic.consumeEvents(s);
  assert(evts.some(e => e.type === "enemy_crush" && e.pts === 100), "Should emit enemy_crush pts=100");
}

// 2. Unsupported stationary stone directly above snake crushes it EVEN IF NOT ALREADY MOVING (both directions!)
for (const dir of [1, -1]) {
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W.....W",
    "W.P...W",
    "WWWWWWW"
  ], [{ type: "snake", x: 3, y: 2, prevX: 3, prevY: 2, dx: dir, dy: 0, alive: true, animT: 1, facing: dir > 0 ? "right" : "left" }]);
  assert(!s.falling[1][3], "Stone starts stationary (not moving)");
  logic.stepPhysics(s);
  assert(!s.snakes[0].alive, `Stationary unsupported stone must crush snake dir=${dir}`);
  assert(s.grid[2][3] === TILE.BOULDER, "Stone lands in snake's tile");
  assert(s.score === 100, "Stationary unsupported crush gives +100");
}

// 3. Snake moving out from under a stone causes the stone to fall
for (const dir of [1, -1]) {
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W.....W",
    "W.P...W",
    "WWWWWWW"
  ], [{ type: "snake", x: 3, y: 2, prevX: 3, prevY: 2, dx: dir, dy: 0, alive: true, animT: 1, facing: dir > 0 ? "right" : "left" }]);
  logic.stepEnemies(s, "other");
  assert(s.snakes[0].x === 3 + dir, `Snake moved out dir=${dir}`);
  logic.stepPhysics(s);
  assert(s.grid[2][3] === TILE.BOULDER && s.falling[2][3], `Stone falls after snake leaves dir=${dir}`);
  assert(s.snakes[0].alive, "Snake escaped safely");
}

// 4. Resting stone blocks snakes moving in both directions (reverses them)
for (const dir of [1, -1]) {
  const sx = dir > 0 ? 2 : 4;
  const s = makeCustom(7, 4, [
    "WWWWWWW",
    "W..O..W",
    "W..#..W",
    "WWWWWWW"
  ], [{ type: "snake", x: sx, y: 1, prevX: sx, prevY: 1, dx: dir, dy: 0, alive: true, animT: 1, facing: dir > 0 ? "right" : "left" }]);
  logic.stepEnemies(s, "other");
  assert(s.snakes[0].dx === -dir, `Resting stone must block & reverse snake dir=${dir}`);
  assert(s.snakes[0].alive, "Resting stone must NOT kill snake");
}

// 5. Pushing a stone sideways off a ledge onto a snake kills it (both push directions!)
for (const pushDir of ["right", "left"]) {
  const dx = pushDir === "right" ? 1 : -1;
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    pushDir === "right" ? "W.PO..W" : "W..OP.W",
    "W##.##W",
    "W.....W",
    "WWWWWWW"
  ], [{ type: "snake", x: 3, y: 3, prevX: 3, prevY: 3, dx: -dx, dy: 0, alive: true, animT: 1, facing: -dx > 0 ? "right" : "left" }]);
  // Wait: put O at (2,1) for right-push off ledge at (3,1), or O at (4,1) for left-push off ledge at (3,1)!
  s.grid[1] = pushDir === "right"
    ? [TILE.WALL, TILE.EMPTY, TILE.BOULDER, TILE.EMPTY, TILE.EMPTY, TILE.EMPTY, TILE.WALL]
    : [TILE.WALL, TILE.EMPTY, TILE.EMPTY, TILE.EMPTY, TILE.BOULDER, TILE.EMPTY, TILE.WALL];
  s.player.x = pushDir === "right" ? 1 : 5;
  s.player.y = 1;
  assert(logic.tryMove(s, pushDir), `Push stone ${pushDir} off ledge`);
  s.player.moving = false;
  assert(s.grid[1][3] === TILE.BOULDER, "Stone now sits on ledge above snake");
  logic.stepPhysics(s); // falls to (3,2)
  logic.stepPhysics(s); // crushes snake at (3,3)
  assert(!s.snakes[0].alive && s.score === 100 && s.grid[3][3] === TILE.BOULDER, `Push ${pushDir} off ledge must crush snake for +100`);
}

// 6. Player moving out from under a resting stone above a snake crushes the snake
{
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W..P..W",
    "W.....W",
    "WWWWWWW"
  ], [{ type: "snake", x: 2, y: 3, prevX: 2, prevY: 3, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" }]);
  logic.stepPhysics(s); // player safely holds resting stone
  assert(s.status === "playing" && s.grid[1][3] === TILE.BOULDER, "Player holds resting stone safely");
  logic.tryMove(s, "right"); s.player.moving = false; // move out from under
  logic.stepEnemies(s, "other"); // snake steps into (3,3)
  logic.stepPhysics(s); // stone falls to (3,2)
  logic.stepPhysics(s); // crushes snake at (3,3)
  assert(!s.snakes[0].alive && s.score === 100 && s.grid[3][3] === TILE.BOULDER, "Moving out from under drops stone on snake");
}

// 7. Spiders & Bats crushed for +100; Fire Spirits are IMMUNE
for (const eType of ["spider", "bat"]) {
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W.....W",
    "W.P...W",
    "WWWWWWW"
  ], [{ type: eType, x: 3, y: 2, prevX: 3, prevY: 2, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" }]);
  logic.stepPhysics(s);
  assert(!s.snakes[0].alive && s.score === 100 && s.grid[2][3] === TILE.BOULDER, `${eType} must be crushed for +100`);
}
{
  const s = makeCustom(7, 5, [
    "WWWWWWW",
    "W..O..W",
    "W.....W",
    "W.P...W",
    "WWWWWWW"
  ], [{ type: "fire", x: 3, y: 3, prevX: 3, prevY: 3, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" }]);
  logic.stepPhysics(s); // falls into (3,2)
  logic.stepPhysics(s); // hits fire spirit at (3,3) -> IMMUNE!
  assert(s.snakes[0].alive, "Fire spirit must be IMMUNE to falling stones!");
  assert(s.score === 0, "Fire spirit must NOT grant crush points");
  assert(s.grid[2][3] === TILE.BOULDER && !s.falling[2][3], "Stone stops safely above fire spirit");
  const evts = logic.consumeEvents(s);
  assert(evts.some(e => e.type === "fire_immune"), "Should emit fire_immune event");
}

// 8. Bosses take EXACTLY 3 stone hits (check L10, L20, L30)
for (const bossLvl of [10, 20, 30]) {
  const bs = logic.createState(0, { levelNum: bossLvl });
  assert(bs.isBoss && bs.boss.hp === 3 && bs.boss.maxHp === 3, `Boss L${bossLvl} must require 3 hits, got ${bs.boss.hp}`);
  // Drop stone onto boss 3 times
  for (let hit = 1; hit <= 3; hit++) {
    bs.grid[bs.boss.y - 1][bs.boss.x] = TILE.BOULDER;
    bs.falling[bs.boss.y - 1][bs.boss.x] = false;
    logic.stepPhysics(bs);
    assert(bs.boss.hp === 3 - hit, `Boss L${bossLvl} hit ${hit}: expected hp=${3 - hit}, got ${bs.boss.hp}`);
  }
  assert(!bs.boss.alive && bs.exitOpen, `Boss L${bossLvl} must die on 3rd hit and open exit`);
}

// 9. Level 3 tutorial & later Stone-Kill Gate levels check
const l3 = generateLevel(3);
assert(l3.tutorialHint.length > 0 && l3.tutorialTarget, "Level 3 must have stone-kill tutorial");
assert(l3.grid[4][6] === TILE.BOULDER && l3.grid[5][6] === TILE.SAND, "Level 3 boulder over sand check");
assert(l3.snakes.some(e => e.type === "snake" && e.y === 6), "Level 3 must have patrolling snake below stone");

for (const gateLvl of [5, 7, 11, 15, 19]) {
  const lv = generateLevel(gateLvl);
  assert(lv.hasStoneGate, `Level ${gateLvl} must have a Stone-Kill Gate`);
  assert(lv.snakes.some(e => e.isGateGuard && e.type === "snake"), `Level ${gateLvl} must have gate guard snake`);
}

console.log("ALL STONE-KILL TESTS PASSED (both snake directions, spiders, bats, fire immune, 3-hit bosses, L3 tutorial, stone gates)!");
