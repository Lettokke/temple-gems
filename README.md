# Temple Gems

An original pixel-art 2D tile-based puzzle adventure game designed for touch-first Android portrait play and desktop keyboards. Built with plain HTML, CSS, JavaScript, and `<canvas>` — no external libraries or images.

## Status

**Stage 1 — Movement & Digging** *(current)*
- Grid-based explorer movement (one tile at a time with smooth animation)
- Sand digging with dust particles and carved tunnel shadows
- Carved sandstone temple walls with mossy top edges
- Smooth camera following clamped to the level bounds
- Procedural 16×16 pixel-art graphics rendered in code
- Touch-first portrait layout: large D-pad (slide/hold to move), canvas swipe support, and desktop Arrow/WASD controls
- Restart level button (`R` on desktop)

### Planned Stages
- [x] **Stage 1:** Movement and digging
- [ ] **Stage 2:** Gems and exit
- [ ] **Stage 3:** Boulder physics and pushing
- [ ] **Stage 4:** Snakes, spikes, keys, locked doors, and checkpoints
- [ ] **Stage 5:** 5 solvable levels, full UI screens, sound effects, localStorage progress, and offline installable PWA

## Architecture

- `index.html` — Portrait game shell with HUD, canvas viewport, and touch D-pad
- `css/style.css` — Carved-temple styling, touch-action guards, and responsive portrait layout
- `js/levels.js` — Tile codes and text-array level definitions
- `js/logic.js` — Pure simulation logic (grid state, movement, digging, camera tracking)
- `js/render.js` — Procedural pixel-art sprite atlas, particles, and canvas renderer
- `js/input.js` — Unified D-pad (hold & slide), swipe, and keyboard input handler
- `js/main.js` — Game loop, HUD binding, and canvas resize management

All asset paths are relative so the game runs cleanly on GitHub Pages.

## Controls

- **Touch / Mobile:** Hold or tap the D-pad, slide between directions, or swipe on the canvas
- **Desktop:** Arrow keys or `WASD` to move/dig, `R` to restart the chamber
