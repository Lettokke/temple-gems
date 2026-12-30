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
    CHECKPOINT: 15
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

  // Stage 4 showcase chamber: snakes, spikes, gold/blue/red keys & doors, checkpoint, boulders, gems.
  const LEVELS = [
    {
      name: "Serpent Locks",
      gemsNeeded: 6,
      map: [
        "WWWWWWWWWWWWWWWWW",
        "W*..k..W...r..E.W",
        "W.WW#..d..#W##R#W",
        "W..#O..W.S.*..W.W",
        "W#.#...#...W..#.W",
        "W..#.C.P..bW^.*.W",
        "W*#WWW###W#W.##.W",
        "W..B...*...#.V..W",
        "W.^#..O#O..#....W",
        "W..#..*.*..#.*..W",
        "WWWWWWWWWWWWWWWWW"
      ]
    }
  ];

  function parseLevel(index) {
    const def = LEVELS[index];
    if (!def) {
      throw new Error("Unknown level index: " + index);
    }

    const height = def.map.length;
    const width = def.map[0].length;
    const grid = [];
    const snakes = [];
    let spawn = { x: 1, y: 1 };
    let exit = null;
    let sandTotal = 0;
    let gemTotal = 0;

    for (let y = 0; y < height; y++) {
      const rowStr = def.map[y];
      if (rowStr.length !== width) {
        throw new Error(
          "Level '" + def.name + "' row " + y + " width mismatch: " + rowStr.length + " vs " + width
        );
      }
      const row = [];
      for (let x = 0; x < width; x++) {
        const ch = rowStr[x];
        if (ch === "P") {
          spawn = { x, y };
        }
        if (ch === "S") {
          snakes.push({ x, y, prevX: x, prevY: y, dx: 1, dy: 0, alive: true, animT: 1, facing: "right" });
          row.push(TILE.EMPTY);
          continue;
        }
        if (ch === "V") {
          snakes.push({ x, y, prevX: x, prevY: y, dx: 0, dy: 1, alive: true, animT: 1, facing: "down" });
          row.push(TILE.EMPTY);
          continue;
        }
        const tile = Object.prototype.hasOwnProperty.call(CHAR_TO_TILE, ch)
          ? CHAR_TO_TILE[ch]
          : TILE.EMPTY;
        if (tile === TILE.SAND) sandTotal++;
        if (tile === TILE.GEM) gemTotal++;
        if (tile === TILE.EXIT) exit = { x, y };
        row.push(tile);
      }
      grid.push(row);
    }

    const gemsNeeded = Math.min(gemTotal, def.gemsNeeded != null ? def.gemsNeeded : gemTotal);

    return {
      index,
      name: def.name,
      width,
      height,
      grid,
      snakes,
      spawn,
      exit,
      sandTotal,
      gemTotal,
      gemsNeeded
    };
  }

  TG.TILE = TILE;
  TG.KEY_COLORS = KEY_COLORS;
  TG.DOOR_COLORS = DOOR_COLORS;
  TG.LEVELS = LEVELS;
  TG.parseLevel = parseLevel;
})(window);
