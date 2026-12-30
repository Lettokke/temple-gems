(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const TILE = TG.TILE;
  const SPRITE_SIZE = 16;

  function hash2(x, y) {
    let n = x * 374761393 + y * 668265263;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function buildEmptyTile(variant) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Warm dark carved limestone flagstone floor
    px(ctx, 0, 0, 16, 16, "#2c231c");
    px(ctx, 0, 0, 16, 1, "#221a14");
    px(ctx, 0, 0, 1, 16, "#221a14");
    px(ctx, 0, 8, 16, 1, "#211913");

    if (variant === 0) {
      px(ctx, 8, 0, 1, 8, "#211913");
      px(ctx, 4, 8, 1, 8, "#211913");
      px(ctx, 2, 2, 3, 1, "#372c23");
      px(ctx, 10, 10, 4, 1, "#362b22");
      px(ctx, 11, 4, 1, 1, "#3a2e25");
      px(ctx, 6, 13, 2, 1, "#241c16");
    } else if (variant === 1) {
      px(ctx, 5, 0, 1, 8, "#211913");
      px(ctx, 11, 8, 1, 8, "#211913");
      px(ctx, 1, 3, 2, 1, "#352a21");
      px(ctx, 7, 2, 4, 1, "#382d24");
      px(ctx, 2, 11, 3, 1, "#352a21");
      // tiny fracture
      px(ctx, 8, 11, 1, 1, "#1e1712");
      px(ctx, 9, 12, 1, 1, "#1e1712");
      px(ctx, 13, 5, 1, 1, "#221a14");
    } else {
      px(ctx, 9, 0, 1, 8, "#211913");
      px(ctx, 6, 8, 1, 8, "#211913");
      px(ctx, 2, 1, 5, 1, "#362b22");
      px(ctx, 11, 2, 2, 1, "#352a21");
      px(ctx, 1, 10, 3, 1, "#382d24");
      px(ctx, 12, 13, 2, 1, "#342920");
      px(ctx, 3, 5, 1, 1, "#201913");
      px(ctx, 10, 6, 1, 1, "#3d3127");
    }

    return c;
  }

  function buildSandTile(variant) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Rich sunlit terracotta-ochre packed sand
    px(ctx, 0, 0, 16, 16, "#b98038");

    // Subtle stratified sand bands
    px(ctx, 0, 0, 16, 2, "#cfa054");
    px(ctx, 0, 2, 16, 1, "#c49046");
    px(ctx, 0, 5, 16, 2, "#ad752f");
    px(ctx, 0, 9, 16, 2, "#c69044");
    px(ctx, 0, 13, 16, 3, "#9c6728");

    // Grain specks & pebbles
    const palettes = [
      [
        [2, 1, 2, 1, "#e2ba70"], [10, 1, 3, 1, "#e2ba70"],
        [4, 4, 2, 1, "#8f5c21"], [12, 3, 1, 1, "#dfb263"],
        [1, 7, 2, 1, "#d19b4c"], [8, 6, 2, 2, "#9a6526"],
        [13, 8, 2, 1, "#8a581f"], [3, 10, 3, 1, "#dbb060"],
        [10, 11, 2, 1, "#8f5c21"], [6, 14, 3, 1, "#7d4f1a"],
        [1, 12, 1, 1, "#e0b66b"], [14, 14, 1, 1, "#b57c35"]
      ],
      [
        [5, 0, 4, 1, "#e5be76"], [1, 3, 3, 1, "#986325"],
        [11, 2, 2, 1, "#e0b66b"], [7, 4, 2, 1, "#d4a050"],
        [3, 7, 2, 2, "#946024"], [12, 6, 2, 1, "#dcb061"],
        [0, 10, 2, 1, "#8e5b20"], [7, 9, 4, 1, "#e1b76c"],
        [12, 11, 2, 2, "#87561e"], [2, 13, 2, 1, "#b47b34"],
        [8, 14, 2, 1, "#7b4d1a"], [14, 4, 1, 1, "#8f5c21"]
      ],
      [
        [1, 1, 3, 1, "#e3bc73"], [8, 0, 3, 1, "#e3bc73"],
        [13, 2, 2, 1, "#966124"], [3, 4, 2, 1, "#d8a556"],
        [10, 5, 2, 2, "#8b591f"], [0, 8, 3, 1, "#d29d4f"],
        [6, 7, 2, 1, "#8c5920"], [13, 9, 2, 1, "#dcae5e"],
        [4, 11, 2, 1, "#e3bc73"], [9, 10, 2, 1, "#986325"],
        [1, 14, 3, 1, "#7c4e1a"], [11, 14, 2, 1, "#7c4e1a"]
      ]
    ];

    for (const [x, y, w, h, color] of palettes[variant]) {
      px(ctx, x, y, w, h, color);
    }

    // Soft bevel rim so individual tiles read crisply on a puzzle grid
    px(ctx, 0, 0, 16, 1, "rgba(255, 232, 178, 0.25)");
    px(ctx, 0, 15, 16, 1, "rgba(62, 36, 10, 0.42)");
    px(ctx, 0, 0, 1, 16, "rgba(255, 232, 178, 0.14)");
    px(ctx, 15, 0, 1, 16, "rgba(62, 36, 10, 0.30)");

    return c;
  }

  function buildWallTile(variant, mossy) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Deep mortar base
    px(ctx, 0, 0, 16, 16, "#2c2621");

    // Carved ashlar masonry blocks
    // Top row
    px(ctx, 0, 1, 7, 6, "#6b6256");
    px(ctx, 0, 1, 7, 1, "#8f8474");
    px(ctx, 0, 6, 7, 1, "#4c453c");

    px(ctx, 8, 1, 8, 6, "#635b50");
    px(ctx, 8, 1, 8, 1, "#867b6c");
    px(ctx, 8, 6, 8, 1, "#474038");

    // Bottom row staggered
    px(ctx, 0, 8, 4, 7, "#60584d");
    px(ctx, 0, 8, 4, 1, "#827768");
    px(ctx, 0, 14, 4, 1, "#433d35");

    px(ctx, 5, 8, 10, 7, "#6f6659");
    px(ctx, 5, 8, 10, 1, "#928675");
    px(ctx, 5, 14, 10, 1, "#4b443b");

    // Inner relief / glyph detail
    if (variant === 0) {
      px(ctx, 7, 10, 6, 3, "#5d554a");
      px(ctx, 8, 11, 4, 1, "#7b7163");
      px(ctx, 2, 3, 2, 1, "#7e7364");
      px(ctx, 11, 3, 2, 1, "#524a41");
    } else {
      // Subtle stepped diamond carving
      px(ctx, 9, 10, 2, 1, "#4c453c");
      px(ctx, 8, 11, 4, 1, "#4c453c");
      px(ctx, 9, 12, 2, 1, "#4c453c");
      px(ctx, 9, 11, 2, 1, "#847969");
      px(ctx, 1, 3, 1, 2, "#544c42");
      px(ctx, 12, 2, 2, 2, "#796f61");
    }

    // Top rim highlight and dark base lip
    px(ctx, 0, 0, 16, 1, "#a29684");
    px(ctx, 0, 15, 16, 1, "#1e1915");

    // Sparse moss tufts on exposed upper temple stones
    if (mossy) {
      px(ctx, 1, 0, 4, 2, "#4f7a43");
      px(ctx, 2, 0, 2, 1, "#72a459");
      px(ctx, 4, 2, 1, 1, "#3e6235");
      px(ctx, 10, 0, 4, 1, "#4f7a43");
      px(ctx, 11, 0, 2, 1, "#78ab5e");
      px(ctx, 12, 1, 2, 1, "#3e6235");
    }

    return c;
  }

  function buildExplorerSprite(facing, frame) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    const OUTLINE = "#1b130d";
    const HAT_HI = "#dfa45a";
    const HAT_MID = "#b97735";
    const HAT_DARK = "#7d4c20";
    const HAT_BAND = "#4a2a14";
    const SKIN = "#eab888";
    const SKIN_SH = "#cb9262";
    const SCARF_HI = "#57e4d3";
    const SCARF_MID = "#28a99b";
    const SCARF_DARK = "#196d65";
    const TUNIC = "#c6b084";
    const TUNIC_SH = "#96805a";
    const PACK = "#7a4c26";
    const PACK_HI = "#9e6636";
    const BOOT = "#3d2818";

    const bob = frame === 1 ? -1 : 0;
    const stepL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const stepR = -stepL;

    if (facing === "down") {
      // Wide-brim explorer hat
      px(ctx, 4, 1 + bob, 8, 1, OUTLINE);
      px(ctx, 3, 2 + bob, 10, 2, OUTLINE);
      px(ctx, 4, 2 + bob, 8, 1, HAT_HI);
      px(ctx, 4, 3 + bob, 8, 1, HAT_MID);
      px(ctx, 2, 4 + bob, 12, 2, OUTLINE);
      px(ctx, 3, 4 + bob, 10, 1, HAT_BAND);
      px(ctx, 3, 5 + bob, 10, 1, HAT_HI);
      px(ctx, 1, 5 + bob, 2, 1, HAT_DARK);
      px(ctx, 13, 5 + bob, 2, 1, HAT_DARK);

      // Head & face
      px(ctx, 4, 6 + bob, 8, 3, OUTLINE);
      px(ctx, 5, 6 + bob, 6, 3, SKIN);
      px(ctx, 5, 6 + bob, 6, 1, SKIN_SH); // hat brim shadow
      px(ctx, 6, 7 + bob, 1, 1, OUTLINE); // left eye
      px(ctx, 9, 7 + bob, 1, 1, OUTLINE); // right eye

      // Bright teal scarf
      px(ctx, 3, 9 + bob, 10, 2, OUTLINE);
      px(ctx, 4, 9 + bob, 8, 1, SCARF_HI);
      px(ctx, 4, 10 + bob, 8, 1, SCARF_MID);
      // Scarf tail flutters on step
      const tailX = frame === 1 ? 10 : 9;
      px(ctx, tailX, 11 + bob, 2, 2, OUTLINE);
      px(ctx, tailX, 11 + bob, 2, 1, SCARF_DARK);

      // Tunic & satchel strap
      px(ctx, 4, 11 + bob, 8, 2, OUTLINE);
      px(ctx, 5, 11 + bob, 6, 2, TUNIC);
      px(ctx, 5, 11 + bob, 1, 2, PACK);
      px(ctx, 6, 12 + bob, 1, 1, PACK_HI);

      // Arms
      px(ctx, 3, 11 + bob + (frame === 1 ? 1 : 0), 1, 2, SKIN);
      px(ctx, 12, 11 + bob + (frame === 2 ? 1 : 0), 1, 2, SKIN);

      // Boots
      px(ctx, 5, 13 + Math.min(0, stepL), 2, 2, BOOT);
      px(ctx, 9, 13 + Math.min(0, stepR), 2, 2, BOOT);
      px(ctx, 5, 13 + Math.min(0, stepL), 2, 1, "#5c3e26");
      px(ctx, 9, 13 + Math.min(0, stepR), 2, 1, "#5c3e26");
    } else if (facing === "up") {
      // Hat crown & brim
      px(ctx, 4, 1 + bob, 8, 1, OUTLINE);
      px(ctx, 3, 2 + bob, 10, 2, OUTLINE);
      px(ctx, 4, 2 + bob, 8, 1, HAT_HI);
      px(ctx, 4, 3 + bob, 8, 1, HAT_MID);
      px(ctx, 2, 4 + bob, 12, 2, OUTLINE);
      px(ctx, 3, 4 + bob, 10, 1, HAT_BAND);
      px(ctx, 3, 5 + bob, 10, 1, HAT_MID);

      // Back of head / hair
      px(ctx, 4, 6 + bob, 8, 3, OUTLINE);
      px(ctx, 5, 6 + bob, 6, 3, "#54351e");

      // Scarf collar
      px(ctx, 3, 9 + bob, 10, 2, OUTLINE);
      px(ctx, 4, 9 + bob, 8, 1, SCARF_HI);
      px(ctx, 4, 10 + bob, 8, 1, SCARF_MID);

      // Explorer backpack
      px(ctx, 4, 10 + bob, 8, 4, OUTLINE);
      px(ctx, 5, 10 + bob, 6, 3, PACK);
      px(ctx, 5, 10 + bob, 6, 1, PACK_HI);
      px(ctx, 6, 12 + bob, 4, 1, "#4a2c14");
      // Rolled bedroll detail
      px(ctx, 6, 11 + bob, 1, 1, "#cfa054");
      px(ctx, 9, 11 + bob, 1, 1, "#cfa054");

      // Boots
      px(ctx, 5, 13 + Math.min(0, stepL), 2, 2, BOOT);
      px(ctx, 9, 13 + Math.min(0, stepR), 2, 2, BOOT);
    } else {
      // Side profile drawn facing RIGHT; flip horizontally for LEFT
      const side = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
      const sctx = side.getContext("2d");

      // Hat
      px(sctx, 4, 1 + bob, 7, 1, OUTLINE);
      px(sctx, 3, 2 + bob, 9, 2, OUTLINE);
      px(sctx, 4, 2 + bob, 7, 1, HAT_HI);
      px(sctx, 4, 3 + bob, 7, 1, HAT_MID);
      px(sctx, 2, 4 + bob, 12, 2, OUTLINE);
      px(sctx, 3, 4 + bob, 10, 1, HAT_BAND);
      px(sctx, 3, 5 + bob, 10, 1, HAT_HI);

      // Head profile
      px(sctx, 4, 6 + bob, 7, 3, OUTLINE);
      px(sctx, 5, 6 + bob, 6, 3, SKIN);
      px(sctx, 5, 6 + bob, 6, 1, SKIN_SH);
      px(sctx, 9, 7 + bob, 1, 1, OUTLINE); // eye
      px(sctx, 5, 6 + bob, 1, 2, "#54351e"); // hair side

      // Scarf + trailing tip behind
      px(sctx, 2, 9 + bob, 9, 2, OUTLINE);
      px(sctx, 4, 9 + bob, 7, 1, SCARF_HI);
      px(sctx, 4, 10 + bob, 7, 1, SCARF_MID);
      px(sctx, 2, 9 + bob + (frame === 1 ? 1 : 0), 2, 1, SCARF_HI);
      px(sctx, 1, 10 + bob + (frame === 1 ? 1 : 0), 2, 1, SCARF_DARK);

      // Backpack behind + tunic front
      px(sctx, 3, 10 + bob, 3, 3, OUTLINE);
      px(sctx, 3, 11 + bob, 2, 2, PACK);
      px(sctx, 5, 11 + bob, 5, 2, OUTLINE);
      px(sctx, 6, 11 + bob, 4, 2, TUNIC);
      px(sctx, 6, 11 + bob, 1, 2, TUNIC_SH);

      // Striding boots
      const bx1 = frame === 1 ? 4 : frame === 2 ? 7 : 5;
      const bx2 = frame === 1 ? 9 : frame === 2 ? 5 : 8;
      px(sctx, bx1, 13, 3, 2, BOOT);
      px(sctx, bx2, 13, 3, 2, BOOT);
      px(sctx, bx1, 13, 2, 1, "#5c3e26");
      px(sctx, bx2, 13, 2, 1, "#5c3e26");

      if (facing === "left") {
        ctx.save();
        ctx.translate(SPRITE_SIZE, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(side, 0, 0);
        ctx.restore();
      } else {
        ctx.drawImage(side, 0, 0);
      }
    }

    return c;
  }

  function buildGemSprite(frame) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Original cut teal-emerald temple crystal with bright specular facets
    px(ctx, 6, 2, 4, 1, "#0d3530");
    px(ctx, 4, 3, 8, 2, "#0d3530");
    px(ctx, 3, 5, 10, 5, "#0d3530");
    px(ctx, 4, 10, 8, 2, "#0d3530");
    px(ctx, 5, 12, 6, 1, "#0d3530");
    px(ctx, 7, 13, 2, 1, "#0d3530");

    // Faceted body
    px(ctx, 6, 3, 4, 1, "#4de2cf");
    px(ctx, 4, 4, 8, 2, "#29c0ae");
    px(ctx, 4, 6, 8, 4, "#1f9c8e");
    px(ctx, 5, 10, 6, 2, "#147267");
    px(ctx, 7, 12, 2, 1, "#0f564e");

    // Top-left bright bevel facets
    px(ctx, 5, 4, 3, 2, "#87fff0");
    px(ctx, 4, 5, 2, 3, "#5ceadb");
    px(ctx, 6, 6, 2, 2, "#c8fff7");
    px(ctx, 8, 8, 3, 2, "#178175");
    px(ctx, 9, 4, 2, 2, "#45d7c4");

    // Subtle sparkle glint
    if (frame === 1) {
      px(ctx, 3, 2, 1, 3, "#fff6c2");
      px(ctx, 2, 3, 3, 1, "#fff6c2");
      px(ctx, 11, 10, 1, 1, "#b4fff4");
    } else if (frame === 2) {
      px(ctx, 11, 3, 1, 1, "#fff6c2");
      px(ctx, 6, 5, 2, 1, "#ffffff");
    }

    return c;
  }

  function buildExitSprite(open, pulse) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Carved stone temple archway
    px(ctx, 0, 0, 16, 16, "#2c231c");
    // Outer arch masonry
    px(ctx, 1, 1, 14, 15, "#5a5044");
    px(ctx, 1, 1, 14, 2, "#8b7f6e");
    px(ctx, 2, 0, 12, 2, "#736859");
    px(ctx, 1, 14, 14, 2, "#3a332b");
    // Carved pillar runes
    px(ctx, 2, 4, 1, 2, open ? "#5be8d7" : "#403830");
    px(ctx, 13, 4, 1, 2, open ? "#5be8d7" : "#403830");
    px(ctx, 2, 8, 1, 2, open ? "#ffd46b" : "#403830");
    px(ctx, 13, 8, 1, 2, open ? "#ffd46b" : "#403830");

    // Inner doorway recess
    px(ctx, 4, 3, 8, 12, "#14100c");
    px(ctx, 5, 2, 6, 1, "#14100c");

    if (!open) {
      // Sealed bronze gate bars
      px(ctx, 4, 4, 8, 1, "#7b5e36");
      px(ctx, 4, 10, 8, 1, "#7b5e36");
      px(ctx, 5, 3, 1, 12, "#9a7746");
      px(ctx, 7, 3, 2, 12, "#6c502b");
      px(ctx, 10, 3, 1, 12, "#9a7746");
      // Center lock sigil
      px(ctx, 6, 7, 4, 3, "#49371f");
      px(ctx, 7, 8, 2, 1, "#c4944e");
    } else {
      // Radiant golden-cyan open portal stairs
      const glow = pulse ? "#7fffea" : "#3ad0be";
      const core = pulse ? "#fff2ae" : "#f0cb66";
      px(ctx, 4, 3, 8, 12, "#186b63");
      px(ctx, 5, 4, 6, 10, glow);
      px(ctx, 6, 5, 4, 8, core);
      px(ctx, 7, 6, 2, 6, "#ffffff");
      // Bottom stone threshold step
      px(ctx, 3, 14, 10, 2, "#8f8371");
      px(ctx, 4, 13, 8, 1, "#b4a690");
    }

    return c;
  }

  function buildBoulderSprite() {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Heavy rounded carved temple stone boulder
    px(ctx, 4, 1, 8, 1, "#1e1915");
    px(ctx, 2, 2, 12, 2, "#1e1915");
    px(ctx, 1, 4, 14, 8, "#1e1915");
    px(ctx, 2, 12, 12, 2, "#1e1915");
    px(ctx, 4, 14, 8, 1, "#1e1915");

    // Main rock body
    px(ctx, 4, 2, 8, 1, "#8d8679");
    px(ctx, 3, 3, 10, 2, "#7d766a");
    px(ctx, 2, 5, 12, 7, "#6b655a");
    px(ctx, 3, 12, 10, 1, "#4f4a41");
    px(ctx, 4, 13, 8, 1, "#3f3b33");

    // Sunlit top-left facet & bevel
    px(ctx, 4, 3, 5, 2, "#a9a192");
    px(ctx, 3, 4, 3, 3, "#9b9384");
    px(ctx, 5, 2, 3, 1, "#bfb6a6");

    // Subtle carved temple seam/crack
    px(ctx, 9, 5, 1, 2, "#464139");
    px(ctx, 10, 7, 2, 1, "#464139");
    px(ctx, 4, 9, 3, 1, "#534e45");
    px(ctx, 7, 10, 2, 1, "#8a8275");
    // Underside shading
    px(ctx, 9, 10, 4, 2, "#514c43");
    px(ctx, 12, 6, 2, 4, "#595349");

    return c;
  }

  function buildSpikesSprite(glint) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Recessed dark iron/stone floor grate
    px(ctx, 1, 10, 14, 5, "#191410");
    px(ctx, 2, 11, 12, 3, "#3c352d");
    px(ctx, 2, 13, 12, 1, "#27211c");

    // Three forged temple spikes
    const xs = [2, 6, 10];
    for (let i = 0; i < xs.length; i++) {
      const sx = xs[i];
      px(ctx, sx, 9, 4, 3, "#4e4942");
      px(ctx, sx + 1, 5, 2, 5, "#878177");
      px(ctx, sx + 1, 3, 2, 2, "#b5afa4");
      px(ctx, sx + 1, 2, 1, 2, "#d8d1c5");
      // Metallic dark right edge
      px(ctx, sx + 2, 5, 1, 6, "#57524a");
      px(ctx, sx + 3, 9, 1, 3, "#3b3630");
    }

    if (glint) {
      px(ctx, 7, 1, 1, 2, "#fff5cc");
      px(ctx, 6, 2, 3, 1, "#fff5cc");
    }

    return c;
  }

  function buildKeySprite(colorName) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    const pal = colorName === "blue"
      ? { ol: "#0f233c", hi: "#a8dcff", mid: "#429eff", dark: "#225ea8" }
      : colorName === "red"
        ? { ol: "#3b1014", hi: "#ffb0b0", mid: "#eb4e4e", dark: "#9e2428" }
        : { ol: "#36250a", hi: "#fff1a8", mid: "#f0be40", dark: "#a87918" };

    // Ornate bow (ring head)
    px(ctx, 3, 4, 5, 1, pal.ol);
    px(ctx, 2, 5, 7, 5, pal.ol);
    px(ctx, 3, 10, 5, 1, pal.ol);
    px(ctx, 3, 5, 5, 5, pal.mid);
    px(ctx, 3, 5, 3, 2, pal.hi);
    px(ctx, 5, 8, 3, 2, pal.dark);
    px(ctx, 4, 6, 2, 2, pal.ol); // ring hole

    // Shaft & teeth
    px(ctx, 8, 6, 6, 4, pal.ol);
    px(ctx, 8, 7, 6, 2, pal.mid);
    px(ctx, 8, 7, 5, 1, pal.hi);
    px(ctx, 10, 9, 2, 3, pal.ol);
    px(ctx, 12, 9, 2, 2, pal.ol);
    px(ctx, 10, 9, 1, 2, pal.dark);
    px(ctx, 12, 9, 1, 1, pal.mid);

    return c;
  }

  function buildDoorSprite(colorName) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    const pal = colorName === "blue"
      ? { frame: "#3a78c2", hi: "#7ec2ff", dark: "#1e416e", gem: "#8ef0ff" }
      : colorName === "red"
        ? { frame: "#c23a3e", hi: "#ff8c8f", dark: "#6e1d20", gem: "#ffd1a8" }
        : { frame: "#c89632", hi: "#ffdf78", dark: "#755214", gem: "#fff6bf" };

    // Stone border frame
    px(ctx, 0, 0, 16, 16, "#2c241c");
    px(ctx, 1, 1, 14, 14, pal.frame);
    px(ctx, 1, 1, 14, 2, pal.hi);
    px(ctx, 1, 13, 14, 2, pal.dark);

    // Recessed heavy panel
    px(ctx, 3, 3, 10, 10, "#3b2c20");
    px(ctx, 4, 4, 8, 8, "#4c3929");
    // Cross reinforcement bars
    px(ctx, 3, 7, 10, 2, pal.dark);
    px(ctx, 7, 3, 2, 10, pal.dark);
    px(ctx, 4, 7, 8, 1, pal.frame);

    // Corner rivets
    px(ctx, 2, 2, 1, 1, pal.hi);
    px(ctx, 13, 2, 1, 1, pal.hi);
    px(ctx, 2, 13, 1, 1, pal.dark);
    px(ctx, 13, 13, 1, 1, pal.dark);

    // Center keyhole crest
    px(ctx, 6, 5, 4, 6, "#1f1712");
    px(ctx, 7, 6, 2, 2, pal.gem);
    px(ctx, 7, 8, 2, 2, pal.hi);

    return c;
  }

  function buildCheckpointSprite(lit, frame) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    // Stone pedestal base
    px(ctx, 3, 12, 10, 3, "#1f1914");
    px(ctx, 4, 11, 8, 3, "#6b6154");
    px(ctx, 4, 11, 8, 1, "#948774");
    px(ctx, 5, 8, 6, 4, "#544c42");
    // Bronze bowl
    px(ctx, 3, 6, 10, 3, "#2a1e13");
    px(ctx, 4, 6, 8, 2, lit ? "#d49b44" : "#735b38");
    px(ctx, 4, 6, 8, 1, lit ? "#ffd578" : "#8f744a");

    if (!lit) {
      // Unlit embers / charcoal
      px(ctx, 5, 5, 6, 1, "#4a433d");
      px(ctx, 6, 4, 4, 1, "#625a52");
    } else {
      // Blazing pixel flame
      const shift = frame === 1 ? 1 : 0;
      px(ctx, 5, 3, 6, 4, "#d95b16");
      px(ctx, 6, 2 + shift, 4, 4, "#ff9d2e");
      px(ctx, 7 - shift, 1, 2, 3, "#ffcf4a");
      px(ctx, 7, 4, 2, 2, "#fff7b8");
    }

    return c;
  }

  function buildSnakeSprite(facing, frame) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");

    const OL = "#132414";
    const DARK = "#26632c";
    const MID = "#3fa142";
    const HI = "#7de065";
    const BELLY = "#cfe087";
    const EYE = "#ffdf40";
    const TONGUE = "#f04545";

    const wave = frame === 1 ? 1 : 0;
    const base = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const bctx = base.getContext("2d");

    if (facing === "right" || facing === "left") {
      // Slithering viper drawn facing RIGHT
      // Tail wave
      px(bctx, 1, 9 + wave, 3, 2, OL);
      px(bctx, 2, 9 + wave, 2, 1, DARK);
      // Coiled body
      px(bctx, 3, 7 - wave, 4, 4, OL);
      px(bctx, 4, 8 - wave, 3, 2, MID);
      px(bctx, 4, 7 - wave, 2, 1, HI);
      px(bctx, 6, 9 + wave, 4, 3, OL);
      px(bctx, 7, 10 + wave, 3, 1, BELLY);
      px(bctx, 7, 9 + wave, 2, 1, MID);
      // Raised hood & head
      px(bctx, 9, 5, 5, 6, OL);
      px(bctx, 10, 6, 3, 4, MID);
      px(bctx, 10, 5, 3, 1, HI);
      px(bctx, 11, 8, 2, 2, BELLY);
      // Fierce glowing eye
      px(bctx, 12, 6, 1, 1, EYE);
      // Flickering forked tongue
      if (frame === 1) {
        px(bctx, 14, 8, 2, 1, TONGUE);
        px(bctx, 15, 7, 1, 1, TONGUE);
      }

      if (facing === "left") {
        ctx.save();
        ctx.translate(SPRITE_SIZE, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(base, 0, 0);
        ctx.restore();
      } else {
        ctx.drawImage(base, 0, 0);
      }
    } else {
      // Vertical snake (front/down or up)
      px(ctx, 4, 1 + wave, 8, 5, OL);
      px(ctx, 5, 2 + wave, 6, 3, MID);
      px(ctx, 5, 2 + wave, 4, 1, HI);
      // S-curve body
      px(ctx, 6 - wave, 6, 5, 4, OL);
      px(ctx, 7 - wave, 7, 3, 2, DARK);
      px(ctx, 5 + wave, 9, 5, 4, OL);
      px(ctx, 6 + wave, 10, 3, 2, MID);
      if (facing === "down") {
        // Head facing viewer
        px(ctx, 5, 3, 6, 4, OL);
        px(ctx, 6, 4, 4, 2, HI);
        px(ctx, 6, 5, 1, 1, EYE);
        px(ctx, 9, 5, 1, 1, EYE);
        if (frame === 1) {
          px(ctx, 7, 7, 2, 2, TONGUE);
        }
      } else {
        px(ctx, 7, 13, 2, 2, DARK);
      }
    }

    return c;
  }

  function createRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    const sprites = {
      empty: [buildEmptyTile(0), buildEmptyTile(1), buildEmptyTile(2)],
      sand: [buildSandTile(0), buildSandTile(1), buildSandTile(2)],
      wall: [buildWallTile(0, false), buildWallTile(1, false)],
      wallMossy: [buildWallTile(0, true), buildWallTile(1, true)],
      gem: [buildGemSprite(0), buildGemSprite(1), buildGemSprite(2)],
      boulder: buildBoulderSprite(),
      spikes: [buildSpikesSprite(false), buildSpikesSprite(true)],
      keys: {
        gold: buildKeySprite("gold"),
        blue: buildKeySprite("blue"),
        red: buildKeySprite("red")
      },
      doors: {
        gold: buildDoorSprite("gold"),
        blue: buildDoorSprite("blue"),
        red: buildDoorSprite("red")
      },
      checkpointOff: buildCheckpointSprite(false, 0),
      checkpointOn: [buildCheckpointSprite(true, 0), buildCheckpointSprite(true, 1)],
      snakes: {
        left: [buildSnakeSprite("left", 0), buildSnakeSprite("left", 1)],
        right: [buildSnakeSprite("right", 0), buildSnakeSprite("right", 1)],
        up: [buildSnakeSprite("up", 0), buildSnakeSprite("up", 1)],
        down: [buildSnakeSprite("down", 0), buildSnakeSprite("down", 1)]
      },
      exitClosed: buildExitSprite(false, false),
      exitOpen: [buildExitSprite(true, false), buildExitSprite(true, true)],
      player: {
        down: [buildExplorerSprite("down", 0), buildExplorerSprite("down", 1), buildExplorerSprite("down", 2)],
        up: [buildExplorerSprite("up", 0), buildExplorerSprite("up", 1), buildExplorerSprite("up", 2)],
        left: [buildExplorerSprite("left", 0), buildExplorerSprite("left", 1), buildExplorerSprite("left", 2)],
        right: [buildExplorerSprite("right", 0), buildExplorerSprite("right", 1), buildExplorerSprite("right", 2)]
      }
    };

    const particles = [];
    const motes = [];
    let shakeTimer = 0;
    let shakeStrength = 0;

    for (let i = 0; i < 18; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.008 + Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.5 ? 2 : 3
      });
    }

    let cssW = 320;
    let cssH = 320;
    let dpr = 1;
    let tileSize = 48;

    function computeTileSize() {
      const target = Math.min(cssW / 9.2, cssH / 9.2);
      const raw = Math.max(32, Math.min(64, Math.floor(target)));
      const snapped16 = Math.round(raw / 16) * 16;
      return Math.abs(snapped16 - raw) <= 6 && snapped16 >= 32 ? snapped16 : raw;
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      cssW = Math.max(160, Math.floor(rect.width));
      cssH = Math.max(160, Math.floor(rect.height));
      dpr = Math.min(global.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      tileSize = computeTileSize();
    }

    function getViewportTiles() {
      return { w: cssW / tileSize, h: cssH / tileSize };
    }

    function spawnBurst(tileX, tileY, colors, count, speedMax, gravity) {
      const cx = tileX + 0.5;
      const cy = tileY + 0.5;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 0.7 + Math.random() * speedMax;
        particles.push({
          x: cx + (Math.random() - 0.5) * 0.3,
          y: cy + (Math.random() - 0.5) * 0.3,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          life: 0.25 + Math.random() * 0.24,
          maxLife: 0.49,
          size: Math.random() < 0.55 ? 0.14 : 0.10,
          color: colors[i % colors.length],
          gravity: gravity != null ? gravity : 4.2
        });
      }
    }

    function spawnBumpDust(tileX, tileY, dir) {
      const dirVec = TG.DIRS[dir] || { dx: 0, dy: 0 };
      const ox = tileX + 0.5 - dirVec.dx * 0.42;
      const oy = tileY + 0.5 - dirVec.dy * 0.42;
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: ox + (Math.random() - 0.5) * 0.25,
          y: oy + (Math.random() - 0.5) * 0.25,
          vx: -dirVec.dx * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.6,
          vy: -dirVec.dy * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.6,
          life: 0.16 + Math.random() * 0.1,
          maxLife: 0.26,
          size: 0.09,
          color: "#a29684",
          gravity: 3.5
        });
      }
    }

    function triggerShake(strength, duration) {
      shakeStrength = Math.max(shakeStrength, strength);
      shakeTimer = Math.max(shakeTimer, duration);
    }

    function processEvents(events) {
      for (const evt of events) {
        if (evt.type === "dig") {
          spawnBurst(evt.x, evt.y, ["#e2ba70", "#c99044", "#a9712c", "#8c5920"], 12, 1.8, 4.2);
        } else if (evt.type === "gem") {
          spawnBurst(evt.x, evt.y, ["#87fff0", "#30ccb9", "#fff4b8", "#ffffff"], 14, 2.2, 1.2);
        } else if (evt.type === "key") {
          const kc = evt.color === "blue" ? ["#96d6ff", "#429eff", "#ffffff"]
            : evt.color === "red" ? ["#ffb0b0", "#eb4e4e", "#ffffff"]
              : ["#fff1a8", "#f0be40", "#ffffff"];
          spawnBurst(evt.x, evt.y, kc, 12, 1.9, 1.0);
        } else if (evt.type === "door_open") {
          const dc = evt.color === "blue" ? ["#7ec2ff", "#3a78c2", "#fff5cc"]
            : evt.color === "red" ? ["#ff8c8f", "#c23a3e", "#fff5cc"]
              : ["#ffdf78", "#c89632", "#fff5cc"];
          spawnBurst(evt.x, evt.y, dc, 14, 2.0, 2.6);
          triggerShake(2.0, 0.12);
        } else if (evt.type === "checkpoint") {
          spawnBurst(evt.x, evt.y - 0.1, ["#fff7b8", "#ffcf4a", "#ff9d2e", "#d95b16"], 16, 2.0, -1.2);
        } else if (evt.type === "snake_crush") {
          spawnBurst(evt.x, evt.y, ["#7de065", "#3fa142", "#26632c", "#f04545"], 14, 2.2, 3.2);
          triggerShake(3.2, 0.15);
        } else if (evt.type === "exit_open") {
          spawnBurst(evt.x, evt.y, ["#fff2ae", "#7fffea", "#ffd46b", "#ffffff"], 18, 2.4, -0.4);
          triggerShake(2.5, 0.16);
        } else if (evt.type === "thud") {
          spawnBurst(evt.x, evt.y + 0.3, ["#9c9486", "#7a7265", "#c8b38d"], 7, 1.5, 2.2);
          triggerShake(evt.tile === TILE.BOULDER ? 3.5 : 1.5, 0.13);
        } else if (evt.type === "push") {
          spawnBurst(evt.x, evt.y + 0.35, ["#9b9384", "#6e685c"], 4, 0.9, 2.8);
        } else if (evt.type === "death") {
          spawnBurst(evt.x, evt.y, ["#e86048", "#ffbe73", "#a3998b", "#ffffff"], 18, 2.6, 3.0);
          triggerShake(6, 0.28);
        } else if (evt.type === "bump" || evt.type === "exit_locked" || evt.type === "door_locked") {
          spawnBumpDust(evt.x, evt.y, evt.dir);
        }
      }
    }

    function updateEffects(dt) {
      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
        if (shakeTimer === 0) shakeStrength = 0;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += (pt.gravity != null ? pt.gravity : 4.2) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      for (const m of motes) {
        m.y -= m.speed * dt;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
      }
    }

    function resetEffects() {
      particles.length = 0;
      shakeTimer = 0;
      shakeStrength = 0;
    }

    function getDrawCoords(state, x, y) {
      const a = state.tileAnims ? state.tileAnims[x + "," + y] : null;
      if (!a) return { rx: x, ry: y };
      const t = Math.min(1, a.timer / a.dur);
      return {
        rx: a.fromX + (x - a.fromX) * t,
        ry: a.fromY + (y - a.fromY) * t
      };
    }

    function drawFloorBase(x, y, drawX, drawY, h, state) {
      ctx.drawImage(sprites.empty[h % sprites.empty.length], drawX, drawY, tileSize, tileSize);
      if (y > 0) {
        const above = state.grid[y - 1][x];
        if (above === TILE.WALL) {
          ctx.fillStyle = "rgba(12, 8, 5, 0.42)";
          ctx.fillRect(drawX, drawY, tileSize, Math.max(4, Math.round(tileSize * 0.16)));
        } else if (above === TILE.SAND) {
          ctx.fillStyle = "rgba(12, 8, 5, 0.28)";
          ctx.fillRect(drawX, drawY, tileSize, Math.max(3, Math.round(tileSize * 0.10)));
        }
      }
    }

    function render(state) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = "#16110d";
      ctx.fillRect(0, 0, cssW, cssH);

      const shakeX = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2 * shakeStrength) : 0;
      const shakeY = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2 * shakeStrength) : 0;

      const camLeft = state.camera.x * tileSize - cssW / 2;
      const camTop = state.camera.y * tileSize - cssH / 2;
      const offsetX = Math.round(-camLeft) + shakeX;
      const offsetY = Math.round(-camTop) + shakeY;

      const startX = Math.max(0, Math.floor(camLeft / tileSize) - 1);
      const endX = Math.min(state.width - 1, Math.ceil((camLeft + cssW) / tileSize) + 1);
      const startY = Math.max(0, Math.floor(camTop / tileSize) - 1);
      const endY = Math.min(state.height - 1, Math.ceil((camTop + cssH) / tileSize) + 1);

      const gemPhase = Math.floor(state.time * 4);
      const exitPulse = Math.floor(state.time * 4.5) % 2;
      const fireFrame = Math.floor(state.time * 6) % 2;
      const spikeGlint = Math.floor(state.time * 2.5) % 6 === 0;
      const snakeFrame = Math.floor(state.time * 5.5) % 2;

      const dynamicItems = [];
      for (let y = startY; y <= endY; y++) {
        for (let x = startX; x <= endX; x++) {
          const tile = state.grid[y][x];
          const drawX = offsetX + x * tileSize;
          const drawY = offsetY + y * tileSize;
          const h = hash2(x, y);

          if (tile === TILE.EMPTY || tile === TILE.GEM || tile === TILE.BOULDER) {
            drawFloorBase(x, y, drawX, drawY, h, state);
            if (tile === TILE.GEM || tile === TILE.BOULDER) {
              dynamicItems.push({ tile, x, y, h });
            }
          } else if (tile === TILE.SAND) {
            ctx.drawImage(sprites.sand[h % sprites.sand.length], drawX, drawY, tileSize, tileSize);
            const edge = Math.max(2, Math.round(tileSize / 16));
            ctx.fillStyle = "rgba(255, 232, 180, 0.26)";
            if (y > 0 && state.grid[y - 1][x] === TILE.EMPTY) {
              ctx.fillRect(drawX, drawY, tileSize, edge);
            }
            ctx.fillStyle = "rgba(38, 22, 8, 0.34)";
            if (y < state.height - 1 && state.grid[y + 1][x] === TILE.EMPTY) {
              ctx.fillRect(drawX, drawY + tileSize - edge, tileSize, edge);
            }
          } else if (tile === TILE.WALL) {
            const exposedTop = y === 0 || state.grid[y - 1][x] !== TILE.WALL;
            const showMoss = exposedTop && (h % 5 < 2);
            const bank = showMoss ? sprites.wallMossy : sprites.wall;
            ctx.drawImage(bank[h % bank.length], drawX, drawY, tileSize, tileSize);
          } else if (tile === TILE.SPIKES) {
            drawFloorBase(x, y, drawX, drawY, h, state);
            ctx.drawImage(sprites.spikes[spikeGlint && (h % 2 === 0) ? 1 : 0], drawX, drawY, tileSize, tileSize);
          } else if (tile === TILE.KEY_GOLD || tile === TILE.KEY_BLUE || tile === TILE.KEY_RED) {
            drawFloorBase(x, y, drawX, drawY, h, state);
            const kc = TG.KEY_COLORS[tile];
            const bob = Math.round(Math.sin(state.time * 4.2 + h) * (tileSize * 0.04));
            ctx.drawImage(sprites.keys[kc], drawX, drawY + bob, tileSize, tileSize);
          } else if (tile === TILE.DOOR_GOLD || tile === TILE.DOOR_BLUE || tile === TILE.DOOR_RED) {
            const dc = TG.DOOR_COLORS[tile];
            ctx.drawImage(sprites.doors[dc], drawX, drawY, tileSize, tileSize);
          } else if (tile === TILE.CHECKPOINT) {
            drawFloorBase(x, y, drawX, drawY, h, state);
            const lit = state.activeCheckpoint && state.activeCheckpoint.x === x && state.activeCheckpoint.y === y;
            ctx.drawImage(lit ? sprites.checkpointOn[fireFrame] : sprites.checkpointOff, drawX, drawY, tileSize, tileSize);
            if (lit) {
              const fg = ctx.createRadialGradient(
                drawX + tileSize / 2, drawY + tileSize * 0.35, tileSize * 0.08,
                drawX + tileSize / 2, drawY + tileSize * 0.35, tileSize * 0.85
              );
              fg.addColorStop(0, "rgba(255, 190, 72, 0.28)");
              fg.addColorStop(1, "rgba(255, 140, 32, 0)");
              ctx.fillStyle = fg;
              ctx.fillRect(drawX - tileSize / 2, drawY - tileSize / 2, tileSize * 2, tileSize * 2);
            }
          } else if (tile === TILE.EXIT) {
            const spr = state.exitOpen ? sprites.exitOpen[exitPulse] : sprites.exitClosed;
            ctx.drawImage(spr, drawX, drawY, tileSize, tileSize);
            if (state.exitOpen) {
              const halo = ctx.createRadialGradient(
                drawX + tileSize / 2, drawY + tileSize / 2, tileSize * 0.1,
                drawX + tileSize / 2, drawY + tileSize / 2, tileSize * 0.9
              );
              halo.addColorStop(0, exitPulse ? "rgba(127, 255, 234, 0.28)" : "rgba(255, 220, 120, 0.22)");
              halo.addColorStop(1, "rgba(127, 255, 234, 0)");
              ctx.fillStyle = halo;
              ctx.fillRect(drawX - tileSize / 2, drawY - tileSize / 2, tileSize * 2, tileSize * 2);
            }
          } else {
            drawFloorBase(x, y, drawX, drawY, h, state);
          }
        }
      }

      // Pass 2: dynamic fallable gems and boulders
      for (let i = 0; i < dynamicItems.length; i++) {
        const item = dynamicItems[i];
        const pos = getDrawCoords(state, item.x, item.y);
        const drawX = offsetX + Math.round(pos.rx * tileSize);
        const drawY = offsetY + Math.round(pos.ry * tileSize);
        const isFalling = state.falling && state.falling[item.y] && state.falling[item.y][item.x];

        if (item.tile === TILE.GEM) {
          const frame = (gemPhase + (item.h % 3)) % 6;
          const spriteIdx = frame === 1 ? 1 : frame === 4 ? 2 : 0;
          const bob = isFalling ? 0 : Math.round(Math.sin(state.time * 4.5 + item.h) * (tileSize * 0.04));
          ctx.fillStyle = "rgba(10, 6, 3, 0.35)";
          ctx.fillRect(drawX + Math.round(tileSize * 0.28), drawY + Math.round(tileSize * 0.84), Math.round(tileSize * 0.44), Math.max(3, Math.round(tileSize * 0.1)));
          ctx.drawImage(sprites.gem[spriteIdx], drawX, drawY + bob, tileSize, tileSize);
        } else if (item.tile === TILE.BOULDER) {
          ctx.fillStyle = "rgba(10, 6, 3, 0.42)";
          ctx.fillRect(drawX + Math.round(tileSize * 0.16), drawY + Math.round(tileSize * 0.84), Math.round(tileSize * 0.68), Math.max(4, Math.round(tileSize * 0.14)));
          ctx.drawImage(sprites.boulder, drawX, drawY, tileSize, tileSize);
        }
      }

      // Pass 3: patrolling snakes
      if (state.snakes) {
        for (let i = 0; i < state.snakes.length; i++) {
          const s = state.snakes[i];
          if (!s.alive) continue;
          const t = s.animT != null ? s.animT : 1;
          const rx = s.prevX + (s.x - s.prevX) * t;
          const ry = s.prevY + (s.y - s.prevY) * t;
          const sx = offsetX + Math.round(rx * tileSize);
          const sy = offsetY + Math.round(ry * tileSize);
          ctx.fillStyle = "rgba(10, 6, 3, 0.42)";
          ctx.fillRect(sx + Math.round(tileSize * 0.2), sy + Math.round(tileSize * 0.82), Math.round(tileSize * 0.6), Math.max(3, Math.round(tileSize * 0.12)));
          const sSpr = sprites.snakes[s.facing || "right"][(snakeFrame + i) % 2];
          ctx.drawImage(sSpr, sx, sy, tileSize, tileSize);
        }
      }

      // Draw explorer (hidden briefly during respawn burst)
      const p = state.player;
      const pxPos = offsetX + Math.round(p.renderX * tileSize);
      const pyPos = offsetY + Math.round(p.renderY * tileSize);

      if (state.status !== "respawning" && state.status !== "game_over") {
        ctx.fillStyle = "rgba(10, 6, 3, 0.45)";
        const shW = Math.round(tileSize * 0.56);
        const shH = Math.max(4, Math.round(tileSize * 0.14));
        ctx.fillRect(
          pxPos + Math.round((tileSize - shW) / 2),
          pyPos + Math.round(tileSize * 0.84),
          shW,
          shH
        );

        let frameIdx = 0;
        if (p.moving) {
          const phase = p.moveTimer / p.moveDuration;
          frameIdx = phase < 0.55 ? (p.stepToggle === 0 ? 1 : 2) : 0;
        }
        const pSprite = sprites.player[p.facing][frameIdx];
        const idleBob = !p.moving ? Math.round(Math.sin(state.time * 4.2) * (tileSize * 0.015)) : 0;
        ctx.drawImage(pSprite, pxPos, pyPos + idleBob, tileSize, tileSize);
      }

      // Dig/bump particles
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        const s = Math.max(2, Math.round(pt.size * tileSize));
        const sx = offsetX + Math.round(pt.x * tileSize - s / 2);
        const sy = offsetY + Math.round(pt.y * tileSize - s / 2);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(sx, sy, s, s);
      }
      ctx.globalAlpha = 1;

      // Ambient drifting golden temple dust motes
      ctx.fillStyle = "rgba(255, 224, 152, 0.24)";
      for (const m of motes) {
        const mx = Math.round(((m.x + Math.sin(state.time * 0.6 + m.phase) * 0.025 + 1) % 1) * cssW);
        const my = Math.round(m.y * cssH);
        ctx.fillRect(mx, my, m.size, m.size);
      }

      // Gentle warm radial lantern glow around player (subtle so everything stays bright & legible)
      const lightX = pxPos + tileSize / 2;
      const lightY = pyPos + tileSize / 2;
      const grad = ctx.createRadialGradient(
        lightX,
        lightY,
        tileSize * 1.6,
        lightX,
        lightY,
        Math.max(cssW, cssH) * 0.78
      );
      grad.addColorStop(0, "rgba(255, 210, 128, 0.05)");
      grad.addColorStop(0.55, "rgba(20, 14, 9, 0.06)");
      grad.addColorStop(1, "rgba(12, 8, 5, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.restore();
    }

    resize();

    return {
      resize,
      getViewportTiles,
      processEvents,
      updateEffects,
      resetEffects,
      render
    };
  }

  TG.createRenderer = createRenderer;
})(window);
