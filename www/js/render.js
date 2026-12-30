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

  function buildEmptyTile(v, pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 0, 0, 16, 16, pal.floorBase);
    px(ctx, 0, 0, 16, 1, pal.floorMortar);
    px(ctx, 0, 0, 1, 16, pal.floorMortar);
    px(ctx, 0, 8, 16, 1, pal.floorMortar);
    if (v === 0) {
      px(ctx, 8, 0, 1, 8, pal.floorMortar);
      px(ctx, 4, 8, 1, 8, pal.floorMortar);
      px(ctx, 2, 2, 3, 1, pal.floorHi);
      px(ctx, 10, 10, 4, 1, pal.floorHi);
    } else if (v === 1) {
      px(ctx, 5, 0, 1, 8, pal.floorMortar);
      px(ctx, 11, 8, 1, 8, pal.floorMortar);
      px(ctx, 1, 3, 2, 1, pal.floorHi);
      px(ctx, 7, 2, 4, 1, pal.floorHi);
      px(ctx, 8, 11, 1, 1, pal.floorMortar);
      px(ctx, 9, 12, 1, 1, pal.floorMortar);
    } else {
      px(ctx, 9, 0, 1, 8, pal.floorMortar);
      px(ctx, 6, 8, 1, 8, pal.floorMortar);
      px(ctx, 2, 1, 5, 1, pal.floorHi);
      px(ctx, 1, 10, 3, 1, pal.floorHi);
      px(ctx, 12, 13, 2, 1, pal.floorHi);
    }
    return c;
  }

  function buildSandTile(v, pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 0, 0, 16, 16, pal.sandBase);
    px(ctx, 0, 0, 16, 2, pal.sandHi);
    px(ctx, 0, 5, 16, 2, pal.sandMid);
    px(ctx, 0, 9, 16, 2, pal.sandHi);
    px(ctx, 0, 13, 16, 3, pal.sandDark);

    const offsets = v === 0 ? [[2, 1], [10, 1], [4, 4], [8, 6], [3, 10], [11, 11], [6, 14]]
      : v === 1 ? [[5, 0], [1, 3], [11, 2], [3, 7], [7, 9], [12, 11], [8, 14]]
        : [[1, 1], [8, 0], [13, 2], [10, 5], [0, 8], [4, 11], [1, 14]];

    for (let i = 0; i < offsets.length; i++) {
      const [ox, oy] = offsets[i];
      px(ctx, ox, oy, 2, 1, i % 2 === 0 ? pal.sandSpec : pal.sandDark);
    }
    px(ctx, 0, 0, 16, 1, "rgba(255,255,255,0.2)");
    px(ctx, 0, 15, 16, 1, "rgba(0,0,0,0.34)");
    return c;
  }

  function buildWallTile(v, mossy, pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 0, 0, 16, 16, pal.wallMortar);
    px(ctx, 0, 1, 7, 6, pal.wallBase);
    px(ctx, 0, 1, 7, 1, pal.wallHi);
    px(ctx, 0, 6, 7, 1, pal.wallDark);
    px(ctx, 8, 1, 8, 6, pal.wallBase);
    px(ctx, 8, 1, 8, 1, pal.wallHi);
    px(ctx, 8, 6, 8, 1, pal.wallDark);
    px(ctx, 0, 8, 4, 7, pal.wallBase);
    px(ctx, 0, 8, 4, 1, pal.wallHi);
    px(ctx, 0, 14, 4, 1, pal.wallDark);
    px(ctx, 5, 8, 10, 7, pal.wallBase);
    px(ctx, 5, 8, 10, 1, pal.wallHi);
    px(ctx, 5, 14, 10, 1, pal.wallDark);

    if (v === 0) {
      px(ctx, 7, 10, 6, 3, pal.wallDark);
      px(ctx, 8, 11, 4, 1, pal.wallHi);
    } else {
      px(ctx, 9, 10, 2, 3, pal.wallDark);
      px(ctx, 8, 11, 4, 1, pal.wallDark);
      px(ctx, 9, 11, 2, 1, pal.wallHi);
    }
    px(ctx, 0, 0, 16, 1, pal.wallHi);
    px(ctx, 0, 15, 16, 1, pal.wallMortar);

    if (mossy) {
      px(ctx, 1, 0, 4, 2, pal.moss);
      px(ctx, 2, 0, 2, 1, pal.mossHi);
      px(ctx, 10, 0, 4, 1, pal.moss);
      px(ctx, 11, 0, 2, 1, pal.mossHi);
    }
    return c;
  }

  function buildGemSprite(frame, pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 6, 2, 4, 1, "#101818");
    px(ctx, 4, 3, 8, 2, "#101818");
    px(ctx, 3, 5, 10, 5, "#101818");
    px(ctx, 4, 10, 8, 2, "#101818");
    px(ctx, 5, 12, 6, 1, "#101818");
    px(ctx, 7, 13, 2, 1, "#101818");

    px(ctx, 6, 3, 4, 1, pal.gemHi);
    px(ctx, 4, 4, 8, 6, pal.gemMid);
    px(ctx, 5, 10, 6, 2, pal.gemDark);
    px(ctx, 7, 12, 2, 1, pal.gemDark);

    px(ctx, 5, 4, 3, 2, pal.gemHi);
    px(ctx, 4, 5, 2, 3, pal.gemHi);
    px(ctx, 6, 6, 2, 2, "#ffffff");
    px(ctx, 8, 8, 3, 2, pal.gemDark);

    if (frame === 1) {
      px(ctx, 3, 2, 1, 3, "#fff6c4");
      px(ctx, 2, 3, 3, 1, "#fff6c4");
    } else if (frame === 2) {
      px(ctx, 11, 3, 1, 1, "#fff6c4");
      px(ctx, 6, 5, 2, 1, "#ffffff");
    }
    return c;
  }

  function buildBoulderSprite(pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 4, 1, 8, 1, pal.wallMortar);
    px(ctx, 2, 2, 12, 2, pal.wallMortar);
    px(ctx, 1, 4, 14, 8, pal.wallMortar);
    px(ctx, 2, 12, 12, 2, pal.wallMortar);
    px(ctx, 4, 14, 8, 1, pal.wallMortar);

    px(ctx, 4, 2, 8, 1, pal.wallHi);
    px(ctx, 3, 3, 10, 2, pal.wallBase);
    px(ctx, 2, 5, 12, 7, pal.wallBase);
    px(ctx, 3, 12, 10, 1, pal.wallDark);
    px(ctx, 4, 13, 8, 1, pal.wallDark);
    px(ctx, 4, 3, 5, 2, pal.wallHi);
    px(ctx, 3, 4, 3, 3, pal.wallHi);
    px(ctx, 9, 5, 1, 2, pal.wallDark);
    px(ctx, 10, 7, 2, 1, pal.wallDark);
    px(ctx, 9, 10, 4, 2, pal.wallDark);
    return c;
  }

  function buildPortalSprite(open, pulse, pal) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    px(ctx, 1, 1, 14, 15, pal.wallDark);
    px(ctx, 1, 1, 14, 2, pal.wallHi);
    px(ctx, 2, 0, 12, 2, pal.wallBase);
    px(ctx, 2, 4, 1, 2, open ? pal.portalA : pal.wallMortar);
    px(ctx, 13, 4, 1, 2, open ? pal.portalA : pal.wallMortar);
    px(ctx, 2, 8, 1, 2, open ? pal.portalB : pal.wallMortar);
    px(ctx, 13, 8, 1, 2, open ? pal.portalB : pal.wallMortar);

    px(ctx, 4, 3, 8, 12, "#0d0c10");
    px(ctx, 5, 2, 6, 1, "#0d0c10");

    if (!open) {
      px(ctx, 4, 4, 8, 1, "#7b5e36");
      px(ctx, 4, 10, 8, 1, "#7b5e36");
      px(ctx, 5, 3, 1, 12, "#9a7746");
      px(ctx, 7, 3, 2, 12, "#6c502b");
      px(ctx, 10, 3, 1, 12, "#9a7746");
      px(ctx, 6, 7, 4, 3, "#49371f");
      px(ctx, 7, 8, 2, 1, pal.portalB);
    } else {
      const a = pulse ? pal.portalA : pal.portalB;
      const b = pulse ? pal.portalB : pal.portalA;
      px(ctx, 4, 3, 8, 12, b);
      px(ctx, 5, 4, 6, 10, a);
      px(ctx, 6, 5, 4, 8, "#ffffff");
      px(ctx, 3, 14, 10, 2, pal.wallHi);
    }
    return c;
  }

  function buildExplorerSprite(facing, frame) {
    const c = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
    const ctx = c.getContext("2d");
    const OL = "#1b130d", HH = "#dfa45a", HM = "#b97735", HD = "#7d4c20", HB = "#4a2a14";
    const SK = "#eab888", SS = "#cb9262", FH = "#57e4d3", FM = "#28a99b", FD = "#196d65";
    const TU = "#c6b084", TS = "#96805a", PK = "#7a4c26", PH = "#9e6636", BT = "#3d2818";
    const bob = frame === 1 ? -1 : 0;
    const stepL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const stepR = -stepL;

    if (facing === "down") {
      px(ctx, 4, 1 + bob, 8, 1, OL); px(ctx, 3, 2 + bob, 10, 2, OL); px(ctx, 4, 2 + bob, 8, 1, HH); px(ctx, 4, 3 + bob, 8, 1, HM);
      px(ctx, 2, 4 + bob, 12, 2, OL); px(ctx, 3, 4 + bob, 10, 1, HB); px(ctx, 3, 5 + bob, 10, 1, HH); px(ctx, 1, 5 + bob, 2, 1, HD); px(ctx, 13, 5 + bob, 2, 1, HD);
      px(ctx, 4, 6 + bob, 8, 3, OL); px(ctx, 5, 6 + bob, 6, 3, SK); px(ctx, 5, 6 + bob, 6, 1, SS); px(ctx, 6, 7 + bob, 1, 1, OL); px(ctx, 9, 7 + bob, 1, 1, OL);
      px(ctx, 3, 9 + bob, 10, 2, OL); px(ctx, 4, 9 + bob, 8, 1, FH); px(ctx, 4, 10 + bob, 8, 1, FM);
      const tx = frame === 1 ? 10 : 9; px(ctx, tx, 11 + bob, 2, 2, OL); px(ctx, tx, 11 + bob, 2, 1, FD);
      px(ctx, 4, 11 + bob, 8, 2, OL); px(ctx, 5, 11 + bob, 6, 2, TU); px(ctx, 5, 11 + bob, 1, 2, PK); px(ctx, 6, 12 + bob, 1, 1, PH);
      px(ctx, 5, 13 + Math.min(0, stepL), 2, 2, BT); px(ctx, 9, 13 + Math.min(0, stepR), 2, 2, BT);
    } else if (facing === "up") {
      px(ctx, 4, 1 + bob, 8, 1, OL); px(ctx, 3, 2 + bob, 10, 2, OL); px(ctx, 4, 2 + bob, 8, 1, HH); px(ctx, 4, 3 + bob, 8, 1, HM);
      px(ctx, 2, 4 + bob, 12, 2, OL); px(ctx, 3, 4 + bob, 10, 1, HB); px(ctx, 3, 5 + bob, 10, 1, HM);
      px(ctx, 4, 6 + bob, 8, 3, OL); px(ctx, 5, 6 + bob, 6, 3, "#54351e");
      px(ctx, 3, 9 + bob, 10, 2, OL); px(ctx, 4, 9 + bob, 8, 1, FH); px(ctx, 4, 10 + bob, 8, 1, FM);
      px(ctx, 4, 10 + bob, 8, 4, OL); px(ctx, 5, 10 + bob, 6, 3, PK); px(ctx, 5, 10 + bob, 6, 1, PH);
      px(ctx, 5, 13 + Math.min(0, stepL), 2, 2, BT); px(ctx, 9, 13 + Math.min(0, stepR), 2, 2, BT);
    } else {
      const s = makeCanvas(16, 16), sc = s.getContext("2d");
      px(sc, 4, 1 + bob, 7, 1, OL); px(sc, 3, 2 + bob, 9, 2, OL); px(sc, 4, 2 + bob, 7, 1, HH); px(sc, 4, 3 + bob, 7, 1, HM);
      px(sc, 2, 4 + bob, 12, 2, OL); px(sc, 3, 4 + bob, 10, 1, HB); px(sc, 3, 5 + bob, 10, 1, HH);
      px(sc, 4, 6 + bob, 7, 3, OL); px(sc, 5, 6 + bob, 6, 3, SK); px(sc, 5, 6 + bob, 6, 1, SS); px(sc, 9, 7 + bob, 1, 1, OL); px(sc, 5, 6 + bob, 1, 2, "#54351e");
      px(sc, 2, 9 + bob, 9, 2, OL); px(sc, 4, 9 + bob, 7, 1, FH); px(sc, 4, 10 + bob, 7, 1, FM);
      px(sc, 2, 9 + bob + (frame === 1 ? 1 : 0), 2, 1, FH); px(sc, 1, 10 + bob + (frame === 1 ? 1 : 0), 2, 1, FD);
      px(sc, 3, 10 + bob, 3, 3, OL); px(sc, 3, 11 + bob, 2, 2, PK); px(sc, 5, 11 + bob, 5, 2, OL); px(sc, 6, 11 + bob, 4, 2, TU); px(sc, 6, 11 + bob, 1, 2, TS);
      const bx1 = frame === 1 ? 4 : frame === 2 ? 7 : 5, bx2 = frame === 1 ? 9 : frame === 2 ? 5 : 8;
      px(sc, bx1, 13, 3, 2, BT); px(sc, bx2, 13, 3, 2, BT);
      if (facing === "left") { ctx.save(); ctx.translate(16, 0); ctx.scale(-1, 1); ctx.drawImage(s, 0, 0); ctx.restore(); }
      else ctx.drawImage(s, 0, 0);
    }
    return c;
  }

  function buildSpikesSprite(glint) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    px(ctx, 1, 10, 14, 5, "#191410"); px(ctx, 2, 11, 12, 3, "#3c352d");
    const xs = [2, 6, 10];
    for (let i = 0; i < xs.length; i++) {
      const sx = xs[i];
      px(ctx, sx, 9, 4, 3, "#4e4942"); px(ctx, sx + 1, 5, 2, 5, "#878177"); px(ctx, sx + 1, 2, 1, 3, "#d8d1c5");
      px(ctx, sx + 2, 5, 1, 6, "#57524a");
    }
    if (glint) { px(ctx, 7, 1, 1, 2, "#fff5cc"); px(ctx, 6, 2, 3, 1, "#fff5cc"); }
    return c;
  }

  function buildKeySprite(colorName) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const pal = colorName === "blue"
      ? { ol: "#0f233c", hi: "#a8dcff", mid: "#429eff", dark: "#225ea8" }
      : colorName === "red"
        ? { ol: "#3b1014", hi: "#ffb0b0", mid: "#eb4e4e", dark: "#9e2428" }
        : { ol: "#36250a", hi: "#fff1a8", mid: "#f0be40", dark: "#a87918" };
    px(ctx, 3, 4, 5, 1, pal.ol); px(ctx, 2, 5, 7, 5, pal.ol); px(ctx, 3, 10, 5, 1, pal.ol);
    px(ctx, 3, 5, 5, 5, pal.mid); px(ctx, 3, 5, 3, 2, pal.hi); px(ctx, 4, 6, 2, 2, pal.ol);
    px(ctx, 8, 6, 6, 4, pal.ol); px(ctx, 8, 7, 6, 2, pal.mid); px(ctx, 8, 7, 5, 1, pal.hi);
    px(ctx, 10, 9, 2, 3, pal.ol); px(ctx, 12, 9, 2, 2, pal.ol);
    return c;
  }

  function buildDoorSprite(colorName) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const pal = colorName === "blue"
      ? { frame: "#3a78c2", hi: "#7ec2ff", dark: "#1e416e", gem: "#8ef0ff" }
      : colorName === "red"
        ? { frame: "#c23a3e", hi: "#ff8c8f", dark: "#6e1d20", gem: "#ffd1a8" }
        : { frame: "#c89632", hi: "#ffdf78", dark: "#755214", gem: "#fff6bf" };
    px(ctx, 0, 0, 16, 16, "#2c241c"); px(ctx, 1, 1, 14, 14, pal.frame);
    px(ctx, 1, 1, 14, 2, pal.hi); px(ctx, 1, 13, 14, 2, pal.dark);
    px(ctx, 3, 3, 10, 10, "#3b2c20"); px(ctx, 4, 4, 8, 8, "#4c3929");
    px(ctx, 3, 7, 10, 2, pal.dark); px(ctx, 7, 3, 2, 10, pal.dark);
    px(ctx, 6, 5, 4, 6, "#1f1712"); px(ctx, 7, 6, 2, 2, pal.gem); px(ctx, 7, 8, 2, 2, pal.hi);
    return c;
  }

  function buildCheckpointSprite(lit, frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    px(ctx, 3, 12, 10, 3, "#1f1914"); px(ctx, 4, 11, 8, 3, "#6b6154"); px(ctx, 4, 11, 8, 1, "#948774");
    px(ctx, 5, 8, 6, 4, "#544c42"); px(ctx, 3, 6, 10, 3, "#2a1e13");
    px(ctx, 4, 6, 8, 2, lit ? "#d49b44" : "#735b38");
    if (!lit) { px(ctx, 5, 5, 6, 1, "#4a433d"); }
    else {
      const sh = frame === 1 ? 1 : 0;
      px(ctx, 5, 3, 6, 4, "#d95b16"); px(ctx, 6, 2 + sh, 4, 4, "#ff9d2e");
      px(ctx, 7 - sh, 1, 2, 3, "#ffcf4a"); px(ctx, 7, 4, 2, 2, "#fff7b8");
    }
    return c;
  }

  function buildAirBubbleSprite(frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const r = frame === 1 ? 1 : 0;
    px(ctx, 5, 3 - r, 6, 1, "#b8fbff");
    px(ctx, 3, 5, 10, 6, "#2c8da8");
    px(ctx, 4, 4, 8, 8, "#47c4db");
    px(ctx, 5, 5, 6, 6, "#7ae8f7");
    px(ctx, 5, 5, 3, 2, "#e8feff");
    px(ctx, 6, 4, 2, 1, "#ffffff");
    px(ctx, 9, 9, 2, 2, "#2f9ab5");
    return c;
  }

  function buildSnakeSprite(facing, frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const wave = frame === 1 ? 1 : 0;
    const base = makeCanvas(16, 16), b = base.getContext("2d");
    px(b, 1, 9 + wave, 3, 2, "#132414"); px(b, 3, 7 - wave, 4, 4, "#132414"); px(b, 4, 8 - wave, 3, 2, "#3fa142");
    px(b, 6, 9 + wave, 4, 3, "#132414"); px(b, 7, 10 + wave, 3, 1, "#cfe087");
    px(b, 9, 5, 5, 6, "#132414"); px(b, 10, 6, 3, 4, "#3fa142"); px(b, 10, 5, 3, 1, "#7de065"); px(b, 12, 6, 1, 1, "#ffdf40");
    if (frame === 1) { px(b, 14, 8, 2, 1, "#f04545"); }
    if (facing === "left") { ctx.save(); ctx.translate(16, 0); ctx.scale(-1, 1); ctx.drawImage(base, 0, 0); ctx.restore(); }
    else ctx.drawImage(base, 0, 0);
    return c;
  }

  function buildBatSprite(frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const up = frame === 1;
    // Wings
    px(ctx, 1, up ? 4 : 8, 4, 4, "#241930"); px(ctx, 2, up ? 5 : 8, 3, 2, "#614280");
    px(ctx, 11, up ? 4 : 8, 4, 4, "#241930"); px(ctx, 11, up ? 5 : 8, 3, 2, "#614280");
    // Body + ears
    px(ctx, 5, 5, 6, 6, "#1b1224"); px(ctx, 6, 6, 4, 4, "#4b3363");
    px(ctx, 5, 3, 2, 2, "#241930"); px(ctx, 9, 3, 2, 2, "#241930");
    // Glowing eyes
    px(ctx, 6, 7, 1, 1, "#ff5c5c"); px(ctx, 9, 7, 1, 1, "#ff5c5c");
    px(ctx, 7, 9, 1, 1, "#ffffff"); px(ctx, 8, 9, 1, 1, "#ffffff");
    return c;
  }

  function buildSpiderSprite(frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const s = frame === 1 ? 1 : 0;
    // 8 animated legs
    px(ctx, 1, 5 + s, 4, 1, "#1a1418"); px(ctx, 11, 5 - s, 4, 1, "#1a1418");
    px(ctx, 1, 8 - s, 4, 1, "#2a1f26"); px(ctx, 11, 8 + s, 4, 1, "#2a1f26");
    px(ctx, 2, 11 + s, 3, 1, "#1a1418"); px(ctx, 11, 11 - s, 3, 1, "#1a1418");
    // Body
    px(ctx, 4, 5, 8, 7, "#140e12"); px(ctx, 5, 6, 6, 5, "#33222b");
    px(ctx, 6, 6, 4, 2, "#4f3240");
    // Red eyes + hourglass mark
    px(ctx, 6, 9, 1, 1, "#ff3b3b"); px(ctx, 9, 9, 1, 1, "#ff3b3b");
    px(ctx, 7, 7, 2, 1, "#e63b4b");
    return c;
  }

  function buildFireSpiritSprite(frame) {
    const c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const sh = frame === 1 ? 1 : 0;
    px(ctx, 4, 5, 8, 8, "#a62b12");
    px(ctx, 5, 2 + sh, 6, 10, "#e65b1c");
    px(ctx, 6, 1 + (1 - sh), 4, 10, "#ff9d2e");
    px(ctx, 6, 6, 4, 5, "#fff199");
    px(ctx, 6, 8, 1, 2, "#2a0e06"); px(ctx, 9, 8, 1, 2, "#2a0e06");
    return c;
  }

  function buildBossSprite(frame, pal) {
    const c = makeCanvas(24, 24), ctx = c.getContext("2d");
    const bob = frame === 1 ? 1 : 0;
    // Crowned Ancient Guardian Idol
    px(ctx, 4, 2 + bob, 16, 18, "#120c0e");
    px(ctx, 5, 3 + bob, 14, 16, pal.wallBase);
    px(ctx, 5, 3 + bob, 14, 3, pal.wallHi);
    // Crown horns
    px(ctx, 3, 1 + bob, 3, 5, pal.portalB);
    px(ctx, 18, 1 + bob, 3, 5, pal.portalB);
    px(ctx, 10, 0 + bob, 4, 4, pal.portalA);
    // Glowing armor core
    px(ctx, 7, 13 + bob, 10, 5, pal.wallDark);
    px(ctx, 9, 14 + bob, 6, 3, frame === 1 ? pal.portalA : pal.portalB);
    px(ctx, 11, 15 + bob, 2, 1, "#ffffff");
    // Fierce eyes
    px(ctx, 7, 7 + bob, 4, 3, "#140a0a"); px(ctx, 13, 7 + bob, 4, 3, "#140a0a");
    px(ctx, 8, 8 + bob, 2, 2, "#ff4d4d"); px(ctx, 14, 8 + bob, 2, 2, "#ff4d4d");
    // Shoulder plates
    px(ctx, 1, 9 + bob, 4, 8, pal.wallDark); px(ctx, 19, 9 + bob, 4, 8, pal.wallDark);
    px(ctx, 1, 9 + bob, 4, 2, pal.wallHi); px(ctx, 19, 9 + bob, 4, 2, pal.wallHi);
    return c;
  }

  function createRenderer(canvas) {
    const ctx = canvas.getContext("2d");

    // Static world-independent sprites
    const staticSprites = {
      spikes: [buildSpikesSprite(false), buildSpikesSprite(true)],
      keys: { gold: buildKeySprite("gold"), blue: buildKeySprite("blue"), red: buildKeySprite("red") },
      doors: { gold: buildDoorSprite("gold"), blue: buildDoorSprite("blue"), red: buildDoorSprite("red") },
      checkpointOff: buildCheckpointSprite(false, 0),
      checkpointOn: [buildCheckpointSprite(true, 0), buildCheckpointSprite(true, 1)],
      airBubble: [buildAirBubbleSprite(0), buildAirBubbleSprite(1)],
      snake: {
        left: [buildSnakeSprite("left", 0), buildSnakeSprite("left", 1)],
        right: [buildSnakeSprite("right", 0), buildSnakeSprite("right", 1)],
        up: [buildSnakeSprite("left", 0), buildSnakeSprite("left", 1)],
        down: [buildSnakeSprite("right", 0), buildSnakeSprite("right", 1)]
      },
      bat: [buildBatSprite(0), buildBatSprite(1)],
      spider: [buildSpiderSprite(0), buildSpiderSprite(1)],
      fire: [buildFireSpiritSprite(0), buildFireSpiritSprite(1)],
      player: {
        down: [buildExplorerSprite("down", 0), buildExplorerSprite("down", 1), buildExplorerSprite("down", 2)],
        up: [buildExplorerSprite("up", 0), buildExplorerSprite("up", 1), buildExplorerSprite("up", 2)],
        left: [buildExplorerSprite("left", 0), buildExplorerSprite("left", 1), buildExplorerSprite("left", 2)],
        right: [buildExplorerSprite("right", 0), buildExplorerSprite("right", 1), buildExplorerSprite("right", 2)]
      }
    };

    let cachedThemeKey = "";
    let themeSprites = null;

    function ensureWorldSprites(world) {
      const key = world.id + ":" + world.cycle;
      if (key === cachedThemeKey && themeSprites) return themeSprites;
      cachedThemeKey = key;
      const pal = world.palette;
      themeSprites = {
        empty: [buildEmptyTile(0, pal), buildEmptyTile(1, pal), buildEmptyTile(2, pal)],
        sand: [buildSandTile(0, pal), buildSandTile(1, pal), buildSandTile(2, pal)],
        wall: [buildWallTile(0, false, pal), buildWallTile(1, false, pal)],
        wallMossy: [buildWallTile(0, true, pal), buildWallTile(1, true, pal)],
        gem: [buildGemSprite(0, pal), buildGemSprite(1, pal), buildGemSprite(2, pal)],
        boulder: buildBoulderSprite(pal),
        exitClosed: buildPortalSprite(false, false, pal),
        exitOpen: [buildPortalSprite(true, false, pal), buildPortalSprite(true, true, pal)],
        boss: [buildBossSprite(0, pal), buildBossSprite(1, pal)]
      };
      return themeSprites;
    }

    const particles = [];
    const popups = [];
    const crushAnims = [];
    const motes = [];
    for (let i = 0; i < 24; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.015 + Math.random() * 0.03,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.5 ? 2 : 3
      });
    }

    let shakeTimer = 0;
    let shakeStrength = 0;
    let cssW = 320, cssH = 320, dpr = 1, tileSize = 48;

    function resize() {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: 320, height: 320 };
      cssW = Math.max(160, Math.floor(rect.width || global.innerWidth || 320));
      cssH = Math.max(160, Math.floor(rect.height || 320));
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      const raw = Math.max(30, Math.min(60, Math.floor(Math.min(cssW / 9.4, cssH / 9.4))));
      const sn = Math.round(raw / 16) * 16;
      tileSize = Math.abs(sn - raw) <= 6 && sn >= 32 ? sn : raw;
    }

    function getViewportTiles() { return { w: cssW / tileSize, h: cssH / tileSize }; }

    function spawnBurst(tx, ty, colors, count, speedMax, gravity) {
      if (particles.length > 160) particles.splice(0, count);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const sp = 0.7 + Math.random() * speedMax;
        particles.push({
          x: tx + 0.5 + (Math.random() - 0.5) * 0.28,
          y: ty + 0.5 + (Math.random() - 0.5) * 0.28,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.5,
          life: 0.26 + Math.random() * 0.24,
          maxLife: 0.5,
          size: Math.random() < 0.55 ? 0.14 : 0.10,
          color: colors[i % colors.length],
          gravity: gravity != null ? gravity : 4.0
        });
      }
    }

    function spawnPopup(tx, ty, text, color) {
      popups.push({ x: tx + 0.5, y: ty + 0.2, text, color: color || "#fff4a8", life: 0.9, maxLife: 0.9 });
    }

    function triggerShake(strength, duration) {
      shakeStrength = Math.max(shakeStrength, strength);
      shakeTimer = Math.max(shakeTimer, duration);
    }

    function processEvents(events, world) {
      const pal = world ? world.palette : { sandHi: "#e2ba70", sandBase: "#b5843c", sandMid: "#9c6d2c", wallHi: "#848973", wallBase: "#5e6152", wallDark: "#404338", gemHi: "#87fff0", gemMid: "#24b8a5", portalA: "#76ffe8", portalB: "#f7d560" };
      for (let i = 0; i < events.length; i++) {
        const evt = events[i];
        if (evt.type === "dig") {
          spawnBurst(evt.x, evt.y, [pal.sandHi, pal.sandBase, pal.sandMid], 10, 1.7, 4.2);
        } else if (evt.type === "gem") {
          spawnBurst(evt.x, evt.y, [pal.gemHi, pal.gemMid, "#fff4b8", "#ffffff"], 14, 2.2, 1.1);
          spawnPopup(evt.x, evt.y, "+100", pal.gemHi);
        } else if (evt.type === "air") {
          spawnBurst(evt.x, evt.y, ["#b8fbff", "#47c4db", "#ffffff"], 12, 1.8, -1.6);
          spawnPopup(evt.x, evt.y, "AIR!", "#a6f9ff");
        } else if (evt.type === "key") {
          const kc = evt.color === "blue" ? ["#96d6ff", "#429eff"] : evt.color === "red" ? ["#ffb0b0", "#eb4e4e"] : ["#fff1a8", "#f0be40"];
          spawnBurst(evt.x, evt.y, kc.concat(["#ffffff"]), 12, 1.9, 1.0);
        } else if (evt.type === "door_open") {
          spawnBurst(evt.x, evt.y, [pal.portalA, pal.portalB, "#fff5cc"], 14, 2.0, 2.5);
          triggerShake(2.0, 0.12);
        } else if (evt.type === "checkpoint") {
          spawnBurst(evt.x, evt.y - 0.1, ["#fff7b8", "#ffcf4a", "#ff9d2e"], 14, 2.0, -1.2);
          spawnPopup(evt.x, evt.y, "+50", "#ffd56b");
        } else if (evt.type === "enemy_crush" || evt.type === "snake_crush") {
          crushAnims.push({
            enemyType: evt.enemyType || "snake",
            x: evt.x,
            y: evt.y,
            timer: 0,
            dur: 0.44
          });
          const splatColors = evt.enemyType === "bat" ? ["#9e75c9", "#ff5c5c"]
            : evt.enemyType === "spider" ? ["#5e3b4c", "#ff4a4a"]
              : ["#7de065", "#3fa142"];
          spawnBurst(evt.x, evt.y + 0.25, splatColors.concat(["#ffffff"]), 12, 2.2, 2.6);
          spawnBurst(evt.x, evt.y + 0.38, [pal.wallHi, pal.wallBase, "#d4c3a3"], 10, 1.8, 1.9);
          spawnPopup(evt.x, evt.y, "+" + (evt.pts != null ? evt.pts : 100), "#ffe678");
          triggerShake(4.2, 0.19);
        } else if (evt.type === "fire_immune") {
          spawnBurst(evt.x, evt.y, ["#ffcf4a", "#ff6d24", "#ffffff"], 12, 2.0, -1.4);
          spawnPopup(evt.x, evt.y - 0.2, "IMMUNE!", "#ffaa5c");
          triggerShake(2.0, 0.1);
        } else if (evt.type === "boss_hit") {
          spawnBurst(evt.x, evt.y, ["#ffcf4a", "#ff5c42", "#ffffff"], 20, 2.9, 2.0);
          spawnPopup(evt.x, evt.y, "+250", "#ffcf4a");
          triggerShake(5.5, 0.24);
        } else if (evt.type === "boss_defeated") {
          spawnBurst(evt.x, evt.y, [pal.portalA, pal.portalB, "#ffffff", "#ffcf4a"], 30, 3.6, 1.2);
          spawnPopup(evt.x, evt.y, "+" + evt.pts, "#fff6a8");
          triggerShake(7.5, 0.36);
        } else if (evt.type === "exit_open") {
          spawnBurst(evt.x, evt.y, [pal.portalA, pal.portalB, "#ffffff"], 18, 2.4, -0.4);
          triggerShake(2.5, 0.16);
        } else if (evt.type === "thud") {
          spawnBurst(evt.x, evt.y + 0.3, [pal.wallHi, pal.wallBase], 6, 1.4, 2.2);
          triggerShake(evt.tile === TILE.BOULDER ? 3.2 : 1.4, 0.12);
        } else if (evt.type === "push") {
          spawnBurst(evt.x, evt.y + 0.35, [pal.wallHi, pal.wallDark], 4, 0.9, 2.8);
        } else if (evt.type === "death") {
          spawnBurst(evt.x, evt.y, ["#ff6a4f", "#ffcf70", "#ffffff"], 20, 2.8, 3.0);
          triggerShake(6.5, 0.3);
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
        if (pt.life <= 0) { particles.splice(i, 1); continue; }
        pt.vy += (pt.gravity != null ? pt.gravity : 4.0) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
      for (let i = crushAnims.length - 1; i >= 0; i--) {
        const ca = crushAnims[i];
        ca.timer += dt;
        if (ca.timer >= ca.dur) crushAnims.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.life -= dt;
        if (pp.life <= 0) { popups.splice(i, 1); continue; }
        pp.y -= 1.05 * dt;
      }
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.speed * dt;
        if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
      }
    }

    function resetEffects() {
      particles.length = 0;
      popups.length = 0;
      crushAnims.length = 0;
      shakeTimer = 0;
      shakeStrength = 0;
    }

    function drawParallax(world, camX, camY, time) {
      const pal = world.palette;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
      bgGrad.addColorStop(0, pal.bgTop);
      bgGrad.addColorStop(1, pal.bgBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      const pxFar = -((camX * 6) % cssW);
      const pxMid = -((camX * 14) % cssW);
      const st = world.parallaxStyle;

      if (st === "space") {
        // Twinkling starfield & ringed planet
        ctx.fillStyle = "#e8f2ff";
        for (let i = 0; i < 28; i++) {
          const sx = ((i * 73 + pxFar * 0.4) % cssW + cssW) % cssW;
          const sy = (i * 53) % cssH;
          if ((Math.floor(time * 2) + i) % 5 !== 0) ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
        }
        const planetX = cssW * 0.72 + Math.sin(time * 0.12) * 8;
        const planetY = cssH * 0.18;
        ctx.fillStyle = pal.parallaxMid;
        ctx.beginPath(); ctx.arc(planetX, planetY, 34, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = pal.portalA; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(planetX, planetY, 54, 11, -0.25, 0, Math.PI * 2); ctx.stroke();
        return;
      }

      if (st === "haunted") {
        // Full moon & gothic castle spires
        ctx.fillStyle = "#e9dff7";
        ctx.beginPath(); ctx.arc(cssW * 0.76, cssH * 0.14, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.parallaxFar;
        for (let i = -1; i < 5; i++) {
          const bx = i * 96 + (pxFar * 0.5) % 96;
          ctx.fillRect(bx + 12, cssH * 0.18, 28, cssH);
          ctx.fillRect(bx + 18, cssH * 0.11, 16, 40);
          ctx.fillRect(bx + 24, cssH * 0.05, 4, 30);
        }
        return;
      }

      // Far ridge / arches / pyramids / clouds
      ctx.fillStyle = pal.parallaxFar;
      for (let i = -1; i < 6; i++) {
        const bx = i * 92 + (pxFar * 0.6) % 92;
        if (st === "desert") {
          ctx.beginPath();
          ctx.moveTo(bx, cssH * 0.34);
          ctx.lineTo(bx + 46, cssH * 0.08);
          ctx.lineTo(bx + 92, cssH * 0.34);
          ctx.closePath();
          ctx.fill();
        } else if (st === "sky") {
          ctx.fillRect(bx + 10, 28 + (i % 2) * 26, 62, 16);
          ctx.fillRect(bx + 22, 18 + (i % 2) * 26, 38, 12);
        } else if (st === "underwater") {
          const sway = Math.sin(time * 1.4 + i) * 6;
          ctx.fillRect(bx + 18 + sway, 0, 10, cssH);
          ctx.fillRect(bx + 54 - sway * 0.6, 0, 6, cssH);
        } else if (st === "ice") {
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 22, 58 + (i % 3) * 14);
          ctx.lineTo(bx + 44, 0);
          ctx.fill();
        } else {
          ctx.fillRect(bx, cssH * 0.16 + (i % 2) * 18, 86, cssH);
        }
      }

      // Mid silhouette layer
      ctx.fillStyle = pal.parallaxMid;
      ctx.globalAlpha = 0.38;
      for (let i = -1; i < 7; i++) {
        const bx = i * 72 + (pxMid * 0.7) % 72;
        ctx.fillRect(bx, cssH * 0.84 - (i % 3) * 16, 64, cssH);
      }
      ctx.globalAlpha = 1;
    }

    function getDrawCoords(state, x, y) {
      const a = state.tileAnims ? state.tileAnims[x + "," + y] : null;
      if (!a) return { rx: x, ry: y };
      const t = Math.min(1, a.timer / a.dur);
      return { rx: a.fromX + (x - a.fromX) * t, ry: a.fromY + (y - a.fromY) * t };
    }

    function render(state, transition) {
      const world = state.world || TG.getWorldForLevel(1);
      const pal = world.palette;
      const ws = ensureWorldSprites(world);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      // 1. Animated world parallax background
      drawParallax(world, state.camera.x, state.camera.y, state.time);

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
      const exitPulse = Math.floor(state.time * 5) % 2;
      const fireFrame = Math.floor(state.time * 6) % 2;
      const spikeGlint = Math.floor(state.time * 2.5) % 6 === 0;
      const anim2 = Math.floor(state.time * 5.5) % 2;

      const dynamicItems = [];
      const glowSources = [];

      function drawFloor(x, y, dx, dy, h) {
        ctx.drawImage(ws.empty[h % 3], dx, dy, tileSize, tileSize);
        if (state.hasIce && state.ice && state.ice[y] && state.ice[y][x]) {
          ctx.fillStyle = "rgba(130, 224, 255, 0.34)";
          ctx.fillRect(dx + 1, dy + 1, tileSize - 2, tileSize - 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
          const sh = Math.floor((state.time * 18 + x * 9 + y * 5) % tileSize);
          ctx.fillRect(dx + 4, dy + 3, Math.max(6, Math.round(tileSize * 0.25)), 3);
          ctx.fillRect(dx + Math.max(4, sh - 6), dy + Math.round(tileSize * 0.65), 8, 2);
        }
        if (y > 0) {
          const ab = state.grid[y - 1][x];
          if (ab === TILE.WALL) { ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.fillRect(dx, dy, tileSize, Math.max(4, Math.round(tileSize * 0.15))); }
          else if (ab === TILE.SAND) { ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.fillRect(dx, dy, tileSize, Math.max(3, Math.round(tileSize * 0.09))); }
        }
      }

      // 2. Grid pass
      for (let y = startY; y <= endY; y++) {
        for (let x = startX; x <= endX; x++) {
          const tile = state.grid[y][x];
          const dx = offsetX + x * tileSize;
          const dy = offsetY + y * tileSize;
          const h = hash2(x, y);

          if (tile === TILE.EMPTY || tile === TILE.GEM || tile === TILE.BOULDER) {
            drawFloor(x, y, dx, dy, h);
            if (tile === TILE.GEM || tile === TILE.BOULDER) dynamicItems.push({ tile, x, y, h });
          } else if (tile === TILE.SAND) {
            ctx.drawImage(ws.sand[h % 3], dx, dy, tileSize, tileSize);
            const e = Math.max(2, Math.round(tileSize / 16));
            if (y > 0 && state.grid[y - 1][x] === TILE.EMPTY) { ctx.fillStyle = "rgba(255,240,200,0.22)"; ctx.fillRect(dx, dy, tileSize, e); }
            if (y < state.height - 1 && state.grid[y + 1][x] === TILE.EMPTY) { ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(dx, dy + tileSize - e, tileSize, e); }
          } else if (tile === TILE.WALL) {
            const top = y === 0 || state.grid[y - 1][x] !== TILE.WALL;
            ctx.drawImage((top && h % 5 < 2 ? ws.wallMossy : ws.wall)[h % 2], dx, dy, tileSize, tileSize);
          } else if (tile === TILE.SPIKES) {
            drawFloor(x, y, dx, dy, h);
            ctx.drawImage(staticSprites.spikes[spikeGlint && h % 2 === 0 ? 1 : 0], dx, dy, tileSize, tileSize);
          } else if (tile === TILE.AIR_BUBBLE) {
            drawFloor(x, y, dx, dy, h);
            const bob = Math.round(Math.sin(state.time * 4 + h) * 3);
            ctx.drawImage(staticSprites.airBubble[anim2], dx, dy + bob, tileSize, tileSize);
            glowSources.push({ x: dx + tileSize / 2, y: dy + tileSize / 2, r: tileSize * 1.4, color: "rgba(120,240,255,0.25)" });
          } else if (tile === TILE.KEY_GOLD || tile === TILE.KEY_BLUE || tile === TILE.KEY_RED) {
            drawFloor(x, y, dx, dy, h);
            const bob = Math.round(Math.sin(state.time * 4.2 + h) * (tileSize * 0.04));
            ctx.drawImage(staticSprites.keys[TG.KEY_COLORS[tile]], dx, dy + bob, tileSize, tileSize);
          } else if (tile === TILE.DOOR_GOLD || tile === TILE.DOOR_BLUE || tile === TILE.DOOR_RED) {
            ctx.drawImage(staticSprites.doors[TG.DOOR_COLORS[tile]], dx, dy, tileSize, tileSize);
          } else if (tile === TILE.CHECKPOINT) {
            drawFloor(x, y, dx, dy, h);
            const lit = state.activeCheckpoint && state.activeCheckpoint.x === x && state.activeCheckpoint.y === y;
            ctx.drawImage(lit ? staticSprites.checkpointOn[fireFrame] : staticSprites.checkpointOff, dx, dy, tileSize, tileSize);
            if (lit) glowSources.push({ x: dx + tileSize / 2, y: dy + tileSize * 0.4, r: tileSize * 2.1, color: "rgba(255,195,85,0.28)" });
          } else if (tile === TILE.EXIT) {
            ctx.drawImage(state.exitOpen ? ws.exitOpen[exitPulse] : ws.exitClosed, dx, dy, tileSize, tileSize);
            if (state.exitOpen) {
              // Glowing animated portal aura
              const aura = ctx.createRadialGradient(dx + tileSize / 2, dy + tileSize / 2, 4, dx + tileSize / 2, dy + tileSize / 2, tileSize * 1.1);
              aura.addColorStop(0, exitPulse ? pal.portalA : pal.portalB);
              aura.addColorStop(1, "rgba(0,0,0,0)");
              ctx.globalAlpha = 0.36;
              ctx.fillStyle = aura;
              ctx.fillRect(dx - tileSize * 0.7, dy - tileSize * 0.7, tileSize * 2.4, tileSize * 2.4);
              ctx.globalAlpha = 1;
              glowSources.push({ x: dx + tileSize / 2, y: dy + tileSize / 2, r: tileSize * 2.8, color: "rgba(180,255,245,0.3)" });
            }
          } else {
            drawFloor(x, y, dx, dy, h);
          }
        }
      }

      // 3. Falling/rolling gems & boulders with glowing halos
      for (let i = 0; i < dynamicItems.length; i++) {
        const item = dynamicItems[i];
        const pos = getDrawCoords(state, item.x, item.y);
        const dx = offsetX + Math.round(pos.rx * tileSize);
        const dy = offsetY + Math.round(pos.ry * tileSize);
        const isFall = state.falling && state.falling[item.y] && state.falling[item.y][item.x];
        if (item.tile === TILE.GEM) {
          const fi = (gemPhase + (item.h % 3)) % 6;
          const si = fi === 1 ? 1 : fi === 4 ? 2 : 0;
          const bob = isFall ? 0 : Math.round(Math.sin(state.time * 4.5 + item.h) * (tileSize * 0.04));
          // Soft gem glow
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = pal.gemHi;
          ctx.beginPath(); ctx.arc(dx + tileSize / 2, dy + tileSize / 2 + bob, tileSize * 0.42, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.drawImage(ws.gem[si], dx, dy + bob, tileSize, tileSize);
          glowSources.push({ x: dx + tileSize / 2, y: dy + tileSize / 2, r: tileSize * 1.4, color: "rgba(200,255,245,0.22)" });
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.38)";
          ctx.fillRect(dx + Math.round(tileSize * 0.16), dy + Math.round(tileSize * 0.84), Math.round(tileSize * 0.68), Math.max(4, Math.round(tileSize * 0.14)));
          ctx.drawImage(ws.boulder, dx, dy, tileSize, tileSize);
        }
      }

      // 4. Enemies (snake, bat, spider, fire spirit)
      for (let i = 0; i < (state.snakes || []).length; i++) {
        const e = state.snakes[i];
        if (!e.alive) continue;
        const t = e.animT != null ? e.animT : 1;
        const rx = e.prevX + (e.x - e.prevX) * t;
        const ry = e.prevY + (e.y - e.prevY) * t;
        const ex = offsetX + Math.round(rx * tileSize);
        const ey = offsetY + Math.round(ry * tileSize);
        const f = (anim2 + i) % 2;
        if (e.type === "bat") ctx.drawImage(staticSprites.bat[f], ex, ey - Math.round(Math.sin(state.time * 8 + i) * 3), tileSize, tileSize);
        else if (e.type === "spider") ctx.drawImage(staticSprites.spider[f], ex, ey, tileSize, tileSize);
        else if (e.type === "fire") {
          ctx.drawImage(staticSprites.fire[f], ex, ey - Math.round(Math.sin(state.time * 7 + i) * 2), tileSize, tileSize);
          glowSources.push({ x: ex + tileSize / 2, y: ey + tileSize / 2, r: tileSize * 2.2, color: "rgba(255,150,55,0.32)" });
        } else ctx.drawImage(staticSprites.snake[e.facing || "right"][f], ex, ey, tileSize, tileSize);
      }

      // 4b. Active squash crush animations + expanding shockwave ring
      for (let i = 0; i < crushAnims.length; i++) {
        const ca = crushAnims[i];
        const t = Math.min(1, ca.timer / ca.dur);
        const cx = offsetX + Math.round((ca.x + 0.5) * tileSize);
        const baseY = offsetY + Math.round((ca.y + 0.94) * tileSize);
        const spr = ca.enemyType === "bat" ? staticSprites.bat[0]
          : ca.enemyType === "spider" ? staticSprites.spider[0]
            : staticSprites.snake.right[0];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        const squashW = Math.round(tileSize * (1.25 + t * 0.4));
        const squashH = Math.max(3, Math.round(tileSize * (0.34 * (1 - t * 0.8))));
        ctx.drawImage(spr, cx - Math.round(squashW / 2), baseY - squashH, squashW, squashH);
        // Expanding impact ring
        ctx.strokeStyle = "#fff6c2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, offsetY + Math.round((ca.y + 0.65) * tileSize), Math.round(tileSize * (0.2 + t * 0.65)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Boss Guardian (every 10 levels)
      if (state.boss && state.boss.alive) {
        const b = state.boss;
        const t = b.animT != null ? b.animT : 1;
        const bx = offsetX + Math.round((b.prevX + (b.x - b.prevX) * t) * tileSize);
        const by = offsetY + Math.round(b.y * tileSize);
        const size = Math.round(tileSize * 1.18);
        const pad = Math.round((size - tileSize) / 2);
        ctx.drawImage(ws.boss[fireFrame], bx - pad, by - pad - 2, size, size);
        if (b.hitFlash > 0 && Math.floor(b.hitFlash * 20) % 2 === 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.72;
          ctx.drawImage(ws.boss[fireFrame], bx - pad, by - pad - 2, size, size);
          ctx.restore();
        }

        // Crisp floating Boss HP bar
        const barW = Math.round(tileSize * 1.1);
        const barX = bx + Math.round((tileSize - barW) / 2);
        const barY = by - pad - 9;
        ctx.fillStyle = "#120c0c";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 7);
        ctx.fillStyle = "#4d2323";
        ctx.fillRect(barX, barY, barW, 5);
        ctx.fillStyle = "#ff5a4a";
        ctx.fillRect(barX, barY, Math.round(barW * Math.max(0, b.hp / b.maxHp)), 5);
        glowSources.push({ x: bx + tileSize / 2, y: by + tileSize / 2, r: tileSize * 2.5, color: "rgba(255,95,95,0.28)" });
      }

      // 6. Explorer with subtle squash-and-stretch step feel
      const p = state.player;
      const pxPos = offsetX + Math.round(p.renderX * tileSize);
      const pyPos = offsetY + Math.round(p.renderY * tileSize);
      if (state.status !== "respawning" && state.status !== "game_over") {
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fillRect(pxPos + Math.round(tileSize * 0.22), pyPos + Math.round(tileSize * 0.84), Math.round(tileSize * 0.56), Math.max(4, Math.round(tileSize * 0.14)));

        let fi = 0;
        let sqX = 1, sqY = 1;
        if (p.moving) {
          const ph = p.moveTimer / p.moveDuration;
          fi = ph < 0.55 ? (p.stepToggle === 0 ? 1 : 2) : 0;
          const stretch = Math.sin(ph * Math.PI) * 0.08;
          sqX = 1 - stretch * 0.5;
          sqY = 1 + stretch;
        }
        const bob = !p.moving ? Math.round(Math.sin(state.time * 4.2) * (tileSize * 0.018)) : 0;
        const dw = Math.round(tileSize * sqX);
        const dh = Math.round(tileSize * sqY);
        ctx.drawImage(
          staticSprites.player[p.facing][fi],
          pxPos + Math.round((tileSize - dw) / 2),
          pyPos + (tileSize - dh) + bob,
          dw,
          dh
        );
      }

      // 6b. Tutorial golden arrow above drop-stone on Level 3 (and first Stone Gate)
      if (state.tutorialTarget && !state.tutorialDone && state.status === "playing") {
        const tx = offsetX + Math.round((state.tutorialTarget.x + 0.5) * tileSize);
        const ty = offsetY + Math.round(state.tutorialTarget.y * tileSize) - 6 + Math.round(Math.sin(state.time * 6) * 4);
        ctx.fillStyle = "#1a1206";
        ctx.beginPath();
        ctx.moveTo(tx, ty + 6);
        ctx.lineTo(tx - 9, ty - 6);
        ctx.lineTo(tx + 9, ty - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffe45e";
        ctx.beginPath();
        ctx.moveTo(tx, ty + 3);
        ctx.lineTo(tx - 6, ty - 5);
        ctx.lineTo(tx + 6, ty - 5);
        ctx.closePath();
        ctx.fill();
      }

      // 7. Rising Lava surface (Volcano Core / combined hazard)
      if (state.hasLava && state.lavaRow < state.height + 1) {
        const ly = offsetY + Math.round(state.lavaRow * tileSize);
        if (ly < cssH) {
          const lg = ctx.createLinearGradient(0, ly, 0, Math.min(cssH, ly + tileSize * 2));
          lg.addColorStop(0, "#ffbe3b");
          lg.addColorStop(0.28, "#f04e18");
          lg.addColorStop(1, "#6b1106");
          ctx.fillStyle = lg;
          ctx.fillRect(0, ly, cssW, cssH - ly);
          // Bubbling magma crust crest
          ctx.fillStyle = "#fff199";
          for (let wx = 0; wx < cssW; wx += 14) {
            const wh = Math.round(Math.sin(state.time * 6 + wx * 0.12) * 3);
            ctx.fillRect(wx, ly - 2 + wh, 10, 4);
          }
        }
      }

      // 8. Burst particles & score popups
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const s = Math.max(2, Math.round(pt.size * tileSize));
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(offsetX + Math.round(pt.x * tileSize - s / 2), offsetY + Math.round(pt.y * tileSize - s / 2), s, s);
      }
      ctx.globalAlpha = 1;

      if (popups.length > 0) {
        ctx.font = "bold " + Math.max(11, Math.round(tileSize * 0.28)) + "px monospace";
        ctx.textAlign = "center";
        for (let i = 0; i < popups.length; i++) {
          const pp = popups[i];
          ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
          const sx = offsetX + Math.round(pp.x * tileSize);
          const sy = offsetY + Math.round(pp.y * tileSize);
          ctx.fillStyle = "#120c08";
          ctx.fillText(pp.text, sx + 1, sy + 1);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, sx, sy);
        }
        ctx.globalAlpha = 1;
      }

      // 9. World-specific ambient particles & wind gust streaks
      ctx.fillStyle = pal.particle;
      const gustBoost = state.hasWind && state.windState === "gust" ? state.windDir * 1.9 : state.hasWind && state.windState === "warn" ? state.windDir * 0.6 : 0;
      ctx.globalAlpha = state.hasWind && state.windState === "gust" ? 0.58 : 0.28;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        let mx = (m.x + Math.sin(state.time * 0.8 + m.phase) * 0.03 + state.time * gustBoost * 0.25) % 1;
        if (mx < 0) mx += 1;
        let my = world.particleStyle === "snow" || world.particleStyle === "leaf" ? (1 - m.y) : m.y;
        const wPx = state.hasWind && state.windState === "gust" ? 12 : m.size;
        ctx.fillRect(Math.round(mx * cssW), Math.round(my * cssH), wPx, m.size);
      }
      ctx.globalAlpha = 1;

      // 10. Lighting / Haunted Castle Darkness Mask
      const lx = pxPos + tileSize / 2;
      const ly = pyPos + tileSize / 2;
      if (state.hasDark) {
        const flicker = Math.sin(state.time * 9) * 6;
        const darkGrad = ctx.createRadialGradient(lx, ly, tileSize * 1.3 + flicker * 0.3, lx, ly, tileSize * 4.5 + flicker);
        darkGrad.addColorStop(0, "rgba(10, 6, 16, 0.0)");
        darkGrad.addColorStop(0.55, "rgba(10, 6, 16, 0.62)");
        darkGrad.addColorStop(1, "rgba(6, 4, 10, 0.92)");
        ctx.fillStyle = darkGrad;
        ctx.fillRect(0, 0, cssW, cssH);
      } else {
        const vig = ctx.createRadialGradient(lx, ly, tileSize * 1.8, lx, ly, Math.max(cssW, cssH) * 0.82);
        vig.addColorStop(0, pal.ambient);
        vig.addColorStop(1, "rgba(0, 0, 0, 0.38)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      // Soft additive lantern glow around special objects
      for (let i = 0; i < glowSources.length; i++) {
        const gs = glowSources[i];
        if (gs.x < -gs.r || gs.x > cssW + gs.r || gs.y < -gs.r || gs.y > cssH + gs.r) continue;
        const g = ctx.createRadialGradient(gs.x, gs.y, 4, gs.x, gs.y, gs.r * 0.7);
        g.addColorStop(0, gs.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(gs.x - gs.r, gs.y - gs.r, gs.r * 2, gs.r * 2);
      }

      // 11. Portal vortex transition animation between worlds!
      if (transition && transition.active) {
        const prog = Math.min(1, transition.timer / transition.duration);
        const targetPal = transition.nextWorld ? transition.nextWorld.palette : pal;
        const cx = cssW / 2;
        const cy = cssH / 2;
        const maxR = Math.hypot(cssW, cssH) * 0.75;

        ctx.fillStyle = targetPal.bgTop;
        ctx.globalAlpha = Math.min(1, prog < 0.5 ? prog * 2 : (1 - prog) * 2);
        ctx.fillRect(0, 0, cssW, cssH);

        ctx.globalAlpha = 0.85 * Math.sin(prog * Math.PI);
        for (let r = 0; r < 5; r++) {
          ctx.strokeStyle = r % 2 === 0 ? targetPal.portalA : targetPal.portalB;
          ctx.lineWidth = 4;
          const rad = ((prog * 1.4 + r * 0.18) % 1) * maxR;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(4, rad), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    resize();
    return { resize, getViewportTiles, processEvents, updateEffects, resetEffects, render };
  }

  TG.createRenderer = createRenderer;
})(window);
