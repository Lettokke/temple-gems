(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});

  const CYCLE_LABELS = ["", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

  function hexToHsl(hex) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = function (v) {
      return Math.round((v + m) * 255).toString(16).padStart(2, "0");
    };
    return "#" + toHex(r) + toHex(g) + toHex(b);
  }

  function shiftHex(hex, hueDeg, satShift, lightShift) {
    if (!hex || hex[0] !== "#") return hex;
    const hsl = hexToHsl(hex);
    return hslToHex(hsl[0] + hueDeg, hsl[1] + (satShift || 0), hsl[2] + (lightShift || 0));
  }

  function romanCycle(cycle) {
    if (cycle <= 0) return "";
    if (cycle < CYCLE_LABELS.length) return CYCLE_LABELS[cycle];
    return "C" + (cycle + 1);
  }

  // 8 distinct worlds. Level 1 = Jungle Temple, Level 2 = Desert Tomb, ..., Level 8 = Space Station,
  // Level 9+ cycles again with deterministic shifted colour themes & combined hazards.
  const BASE_WORLDS = [
    {
      id: "jungle",
      name: "Jungle Temple",
      shortName: "Jungle",
      hazard: "none",
      hazardLabel: "Classic Ruins",
      particleStyle: "leaf",
      parallaxStyle: "jungle",
      palette: {
        bgTop: "#132116",
        bgBot: "#0d160f",
        parallaxFar: "#1e3622",
        parallaxMid: "#29492a",
        parallaxNear: "#1b301c",
        floorBase: "#2b251c",
        floorMortar: "#1e1a13",
        floorHi: "#3a3225",
        sandBase: "#b5843c",
        sandHi: "#dcb062",
        sandMid: "#9c6d2c",
        sandDark: "#7e531d",
        sandSpec: "#e9c880",
        wallBase: "#5e6152",
        wallHi: "#848973",
        wallDark: "#404338",
        wallMortar: "#262821",
        moss: "#4b8540",
        mossHi: "#79be60",
        gemHi: "#9afff0",
        gemMid: "#24b8a5",
        gemDark: "#126b60",
        portalA: "#76ffe8",
        portalB: "#f7d560",
        accent: "#59d98c",
        particle: "#8be06c",
        ambient: "rgba(180, 255, 160, 0.05)"
      },
      music: {
        tempo: 112,
        wave: "triangle",
        bassWave: "sine",
        scale: [262, 294, 330, 392, 440, 523],
        pattern: [0, 2, 4, 2, 3, 4, 5, 4, 2, 1, 0, 2, 3, 2, 1, 0]
      }
    },
    {
      id: "desert",
      name: "Desert Tomb",
      shortName: "Desert",
      hazard: "wind",
      hazardLabel: "Sand Wind",
      particleStyle: "sand",
      parallaxStyle: "desert",
      palette: {
        bgTop: "#362312",
        bgBot: "#1c1209",
        parallaxFar: "#633c1b",
        parallaxMid: "#825124",
        parallaxNear: "#4d2e14",
        floorBase: "#352619",
        floorMortar: "#241910",
        floorHi: "#483422",
        sandBase: "#d49b46",
        sandHi: "#f2c874",
        sandMid: "#b87f30",
        sandDark: "#915f1e",
        sandSpec: "#ffe09a",
        wallBase: "#9e774a",
        wallHi: "#c99f69",
        wallDark: "#6e502f",
        wallMortar: "#3c2b18",
        moss: "#c49a3f",
        mossHi: "#e8c56b",
        gemHi: "#9ceeff",
        gemMid: "#22a8d8",
        gemDark: "#125c80",
        portalA: "#ffd96b",
        portalB: "#7fe6ff",
        accent: "#f2be4c",
        particle: "#f2cc80",
        ambient: "rgba(255, 210, 120, 0.08)"
      },
      music: {
        tempo: 118,
        wave: "square",
        bassWave: "triangle",
        scale: [220, 233, 277, 294, 330, 349],
        pattern: [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 2, 1, 0]
      }
    },
    {
      id: "ice",
      name: "Ice Cavern",
      shortName: "Ice",
      hazard: "ice",
      hazardLabel: "Slippery Ice",
      particleStyle: "snow",
      parallaxStyle: "ice",
      palette: {
        bgTop: "#112536",
        bgBot: "#091420",
        parallaxFar: "#1d4260",
        parallaxMid: "#2b6085",
        parallaxNear: "#17334b",
        floorBase: "#1e3447",
        floorMortar: "#132331",
        floorHi: "#2d4c66",
        sandBase: "#79b4cf",
        sandHi: "#b8e4f5",
        sandMid: "#5c96b3",
        sandDark: "#41738e",
        sandSpec: "#e3f7ff",
        wallBase: "#4f7394",
        wallHi: "#84b0d6",
        wallDark: "#314c66",
        wallMortar: "#1c2d3d",
        moss: "#8cd8ff",
        mossHi: "#ccf0ff",
        gemHi: "#ffc7f0",
        gemMid: "#e35db5",
        gemDark: "#8f2c6c",
        portalA: "#9be7ff",
        portalB: "#e6a4ff",
        accent: "#7ad4ff",
        particle: "#e8f8ff",
        ambient: "rgba(150, 225, 255, 0.08)"
      },
      music: {
        tempo: 104,
        wave: "sine",
        bassWave: "triangle",
        scale: [330, 392, 440, 494, 587, 659],
        pattern: [0, 2, 4, 5, 4, 2, 1, 3, 4, 3, 2, 0, 1, 2, 4, 2]
      }
    },
    {
      id: "volcano",
      name: "Volcano Core",
      shortName: "Volcano",
      hazard: "lava",
      hazardLabel: "Rising Lava",
      particleStyle: "ember",
      parallaxStyle: "volcano",
      palette: {
        bgTop: "#2c110d",
        bgBot: "#140705",
        parallaxFar: "#521a12",
        parallaxMid: "#7d2914",
        parallaxNear: "#3d120c",
        floorBase: "#2b201e",
        floorMortar: "#1c1312",
        floorHi: "#3d2e2b",
        sandBase: "#8a4a2b",
        sandHi: "#bf6d3b",
        sandMid: "#70381e",
        sandDark: "#522512",
        sandSpec: "#e09250",
        wallBase: "#473b3a",
        wallHi: "#6e5652",
        wallDark: "#2d2322",
        wallMortar: "#191110",
        moss: "#d9571e",
        mossHi: "#ffa03b",
        gemHi: "#c7ff99",
        gemMid: "#5ad448",
        gemDark: "#2c7d22",
        portalA: "#ffad42",
        portalB: "#ff4f38",
        accent: "#ff7e38",
        particle: "#ffb347",
        ambient: "rgba(255, 110, 45, 0.08)"
      },
      music: {
        tempo: 132,
        wave: "sawtooth",
        bassWave: "sawtooth",
        scale: [147, 165, 175, 220, 233, 294],
        pattern: [0, 0, 3, 2, 0, 0, 4, 3, 1, 2, 3, 5, 4, 3, 2, 1]
      }
    },
    {
      id: "underwater",
      name: "Underwater Ruins",
      shortName: "Underwater",
      hazard: "air",
      hazardLabel: "Limited Air",
      particleStyle: "bubble",
      parallaxStyle: "underwater",
      palette: {
        bgTop: "#0a2a36",
        bgBot: "#061822",
        parallaxFar: "#104557",
        parallaxMid: "#196373",
        parallaxNear: "#0c3442",
        floorBase: "#18333b",
        floorMortar: "#0e2229",
        floorHi: "#244c57",
        sandBase: "#3b8c8f",
        sandHi: "#64bfc2",
        sandMid: "#2c6d70",
        sandDark: "#1d4f52",
        sandSpec: "#9ce6e8",
        wallBase: "#35666e",
        wallHi: "#5697a1",
        wallDark: "#20434a",
        wallMortar: "#13292e",
        moss: "#d96c85",
        mossHi: "#ffa1b5",
        gemHi: "#fff09c",
        gemMid: "#f0be35",
        gemDark: "#9c7212",
        portalA: "#6bfff0",
        portalB: "#6ea8ff",
        accent: "#54e8f0",
        particle: "#b8fbff",
        ambient: "rgba(65, 215, 235, 0.08)"
      },
      music: {
        tempo: 96,
        wave: "sine",
        bassWave: "sine",
        scale: [247, 294, 330, 370, 440, 494],
        pattern: [0, 3, 2, 4, 5, 4, 2, 1, 0, 2, 3, 5, 3, 2, 1, 2]
      }
    },
    {
      id: "sky",
      name: "Sky Islands",
      shortName: "Sky",
      hazard: "low_gravity",
      hazardLabel: "Low Gravity",
      particleStyle: "cloud",
      parallaxStyle: "sky",
      palette: {
        bgTop: "#2b5280",
        bgBot: "#1c3354",
        parallaxFar: "#4d7cad",
        parallaxMid: "#7ea9cf",
        parallaxNear: "#3c618a",
        floorBase: "#393e52",
        floorMortar: "#262a3b",
        floorHi: "#4f5670",
        sandBase: "#d6c596",
        sandHi: "#f5ebd0",
        sandMid: "#b8a472",
        sandDark: "#948051",
        sandSpec: "#fffaf0",
        wallBase: "#8e94a8",
        wallHi: "#c7cce0",
        wallDark: "#5d6273",
        wallMortar: "#363a47",
        moss: "#d9a441",
        mossHi: "#ffd97d",
        gemHi: "#9affc6",
        gemMid: "#2ed184",
        gemDark: "#14804e",
        portalA: "#ffe880",
        portalB: "#8ae8ff",
        accent: "#ffe07d",
        particle: "#f2f8ff",
        ambient: "rgba(255, 248, 220, 0.08)"
      },
      music: {
        tempo: 110,
        wave: "triangle",
        bassWave: "sine",
        scale: [294, 330, 370, 440, 494, 587],
        pattern: [0, 2, 3, 5, 4, 3, 2, 4, 5, 3, 2, 1, 0, 2, 3, 2]
      }
    },
    {
      id: "haunted",
      name: "Haunted Castle",
      shortName: "Haunted",
      hazard: "darkness",
      hazardLabel: "Deep Darkness",
      particleStyle: "wisp",
      parallaxStyle: "haunted",
      palette: {
        bgTop: "#1a1426",
        bgBot: "#0c0812",
        parallaxFar: "#2a203d",
        parallaxMid: "#382a50",
        parallaxNear: "#1f172e",
        floorBase: "#282230",
        floorMortar: "#191421",
        floorHi: "#383044",
        sandBase: "#635370",
        sandHi: "#8d7a9e",
        sandMid: "#4d3f59",
        sandDark: "#382c42",
        sandSpec: "#baa6cc",
        wallBase: "#474152",
        wallHi: "#6d647d",
        wallDark: "#2d2836",
        wallMortar: "#18151f",
        moss: "#6b9c7a",
        mossHi: "#9cd6ad",
        gemHi: "#ffe099",
        gemMid: "#f59d2a",
        gemDark: "#a6590e",
        portalA: "#d899ff",
        portalB: "#78ffcb",
        accent: "#d19cff",
        particle: "#b6f7dc",
        ambient: "rgba(180, 140, 255, 0.06)"
      },
      music: {
        tempo: 98,
        wave: "square",
        bassWave: "triangle",
        scale: [220, 247, 262, 330, 349, 415],
        pattern: [0, 2, 1, 3, 4, 2, 3, 5, 4, 3, 2, 0, 1, 2, 0, 0]
      }
    },
    {
      id: "space",
      name: "Space Station",
      shortName: "Space",
      hazard: "low_gravity",
      secondaryBaseHazard: "air",
      hazardLabel: "Low-G & Air",
      particleStyle: "star",
      parallaxStyle: "space",
      palette: {
        bgTop: "#0a0e1d",
        bgBot: "#04060d",
        parallaxFar: "#141d3b",
        parallaxMid: "#22315c",
        parallaxNear: "#0f1529",
        floorBase: "#242b38",
        floorMortar: "#151a24",
        floorHi: "#354052",
        sandBase: "#576885",
        sandHi: "#8498b8",
        sandMid: "#435169",
        sandDark: "#2f394a",
        sandSpec: "#b5c8e8",
        wallBase: "#4f596b",
        wallHi: "#8290a8",
        wallDark: "#313845",
        wallMortar: "#191e26",
        moss: "#32c2cc",
        mossHi: "#82f5ff",
        gemHi: "#a8ffba",
        gemMid: "#36d970",
        gemDark: "#14803c",
        portalA: "#6df7ff",
        portalB: "#ff8ce0",
        accent: "#63f0ff",
        particle: "#e8f2ff",
        ambient: "rgba(95, 225, 255, 0.06)"
      },
      music: {
        tempo: 124,
        wave: "sawtooth",
        bassWave: "triangle",
        scale: [262, 311, 349, 392, 466, 523],
        pattern: [0, 3, 2, 4, 5, 3, 4, 2, 0, 1, 2, 4, 3, 2, 1, 0]
      }
    }
  ];

  const EXTRA_HAZARDS = ["wind", "ice", "lava", "air", "low_gravity", "darkness"];

  function getWorldForLevel(levelNum) {
    const n = Math.max(1, Math.floor(levelNum || 1));
    const idx = (n - 1) % BASE_WORLDS.length;
    const cycle = Math.floor((n - 1) / BASE_WORLDS.length);
    const base = BASE_WORLDS[idx];

    const hazards = [];
    if (base.hazard !== "none") hazards.push(base.hazard);
    if (base.secondaryBaseHazard && hazards.indexOf(base.secondaryBaseHazard) === -1) {
      hazards.push(base.secondaryBaseHazard);
    }

    // Cycle 1+ shifts colour themes deterministically and combines hazards fairly
    let palette = Object.assign({}, base.palette);
    let displayName = base.name;
    let hazardLabel = base.hazardLabel;

    if (cycle >= 1) {
      const hueShift = ((cycle * 47 + idx * 13) % 300) + 30;
      const satShift = cycle % 2 === 0 ? 4 : -2;
      palette = {};
      Object.keys(base.palette).forEach(function (k) {
        palette[k] = shiftHex(base.palette[k], hueShift, satShift, 0);
      });
      displayName = base.name + " " + romanCycle(cycle);

      const extra = EXTRA_HAZARDS[(idx + cycle) % EXTRA_HAZARDS.length];
      if (hazards.indexOf(extra) === -1) {
        hazards.push(extra);
      }
      // Keep at most 2 active hazards so levels stay fun and fair
      while (hazards.length > 2) hazards.pop();

      const names = {
        wind: "Wind",
        ice: "Ice",
        lava: "Lava",
        air: "Air",
        low_gravity: "Low-G",
        darkness: "Dark"
      };
      hazardLabel = hazards.map(function (h) { return names[h] || h; }).join(" + ");
    }

    return {
      index: idx,
      cycle,
      id: base.id,
      name: displayName,
      shortName: base.shortName,
      baseName: base.name,
      hazard: base.hazard,
      hazards,
      hazardLabel,
      particleStyle: base.particleStyle,
      parallaxStyle: base.parallaxStyle,
      palette,
      music: base.music,
      isBoss: n % 10 === 0,
      bossTier: Math.floor(n / 10)
    };
  }

  TG.BASE_WORLDS = BASE_WORLDS;
  TG.getWorldForLevel = getWorldForLevel;
})(window);
