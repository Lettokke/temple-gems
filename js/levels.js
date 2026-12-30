(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  // Tile codes (Stage 1 activates EMPTY, SAND, and WALL; remaining codes are
  // reserved for subsequent stages so level format stays consistent).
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

  // Stage 1 test chamber: large enough (17x15) to showcase smooth camera follow
  // while carving winding sandstone passages between carved masonry pillars.
  const LEVELS = [
    {
      name: "Sunlit Courtyard",
      stageTag: "Stage 1",
      gemsNeeded: 0,
      map: [
        "WWWWWWWWWWWWWWWWW",
        "W####...W...####W",
        "W#WW#.#...#.#WW#W",
        "W#..#.##W##.#..#W",
        "W##.#...#...#.##W",
        "W...W##.#.##W...W",
        "W#W.#...#...#.W#W",
        "W#..#.#.P.#.#..#W",
        "W#W.#...#...#.W#W",
        "W...W##.#.##W...W",
        "W##.#...#...#.##W",
        "W#..#.WW#WW.#..#W",
        "W#WW#...#...#WW#W",
        "W#####..W..#####W",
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
    let spawn = { x: 1, y: 1 };
    let sandTotal = 0;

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
        const tile = Object.prototype.hasOwnProperty.call(CHAR_TO_TILE, ch)
          ? CHAR_TO_TILE[ch]
          : TILE.EMPTY;
        if (tile === TILE.SAND) {
          sandTotal++;
        }
        row.push(tile);
      }
      grid.push(row);
    }

    return {
      index,
      name: def.name,
      stageTag: def.stageTag || "Stage 1",
      gemsNeeded: def.gemsNeeded || 0,
      width,
      height,
      grid,
      spawn,
      sandTotal
    };
  }

  TG.TILE = TILE;
  TG.LEVELS = LEVELS;
  TG.parseLevel = parseLevel;
})(window);
