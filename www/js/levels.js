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

  // 5 handcrafted solvable levels of rising difficulty, stored as text arrays.
  // Legend:
  //   W wall    # sand    . empty    P player spawn   E exit
  //   * gem     O boulder ^ spikes   C checkpoint
  //   S snake (horizontal)  V snake (vertical)
  //   k/d gold key/door   b/B blue key/door   r/R red key/door
  const LEVELS = [
    {
      name: "Sunlit Atrium",
      subtitle: "Dig & Collect",
      gemsNeeded: 4,
      map: [
        "WWWWWWWWWWW",
        "W*..#.#..EW",
        "W.WW#.#.#WW",
        "W...O.#.*#W",
        "W#W.#.P.#.W",
        "W*#.#.#.#*W",
        "W.#..C..#.W",
        "W.*##.##..W",
        "WWWWWWWWWWW"
      ]
    },
    {
      name: "Rolling Vault",
      subtitle: "Boulders & Balance",
      gemsNeeded: 5,
      map: [
        "WWWWWWWWWWWWW",
        "W*..O...O..EW",
        "W..###.###.#W",
        "W.P.O...O...W",
        "W.##.###.#*.W",
        "W..*..C..#..W",
        "W.WW.#O#.O..W",
        "W*...###.##.W",
        "W..O.*...*..W",
        "WWWWWWWWWWWWW"
      ]
    },
    {
      name: "Serpent Passage",
      subtitle: "Snakes & Spikes",
      gemsNeeded: 6,
      map: [
        "WWWWWWWWWWWWWWW",
        "W*..O..#..#..EW",
        "W..##..#.*#..#W",
        "W..S...#..#...W",
        "W.###WW^WW###.W",
        "W..P...C...*..W",
        "W.#WW^###WW#.VW",
        "W.*...#O#..#..W",
        "W..#S..#..*#..W",
        "W*..#..*..#...W",
        "WWWWWWWWWWWWWWW"
      ]
    },
    {
      name: "Gilded Locks",
      subtitle: "Keys & Doors",
      gemsNeeded: 7,
      map: [
        "WWWWWWWWWWWWWWW",
        "W*..k..W..*..EW",
        "W.WW#..d..WW.BW",
        "W..#O..W.*#..#W",
        "W.P..C.W..#S..W",
        "W#WW#W#W#WW#d#W",
        "W..b...#...*..W",
        "W.W#..^.^..#W.W",
        "W.*#..O#O..#k.W",
        "W..#..*.*..#*.W",
        "WWWWWWWWWWWWWWW"
      ]
    },
    {
      name: "Sanctum of Echoes",
      subtitle: "Final Gauntlet",
      gemsNeeded: 10,
      map: [
        "WWWWWWWWWWWWWWWWW",
        "W*..O..k..r..*.EW",
        "W..###.WW.WW.W#RW",
        "W.P..C.d...*.W..W",
        "W#WW#W.W.S.#.B#.W",
        "W..*.#.#...W.*..W",
        "W.O#.W.WW^WW#W#.W",
        "W.#..*..b..#...VW",
        "W..W#W.#C#.#.^..W",
        "W.*..#.O#O.k..*.W",
        "W.W#...*.*..#W..W",
        "W..S..#.#..#.*..W",
        "W*...#..*..d...*W",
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
      subtitle: def.subtitle || "",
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
