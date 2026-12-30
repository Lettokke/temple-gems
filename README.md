# Temple Gems

An original pixel-art 2D tile-based puzzle adventure game crafted for Android (Capacitor APK), mobile web (PWA), and desktop keyboards. Built with plain HTML, CSS, JavaScript, and `<canvas>` — no external libraries or images.

## Play & Download

- **Web / PWA (GitHub Pages):** https://lettokke.github.io/temple-gems/
- **Android APK:** Open the [Actions](https://github.com/Lettokke/temple-gems/actions) tab on GitHub → click the latest **Build Android Debug APK** workflow run → scroll to **Artifacts** → download **temple-gems-debug-apk** (unzip to get `app-debug.apk`).

## Features

- **Classic grid puzzle mechanics:** dig sand, collect shimmering gems, unlock the exit portal, push boulders sideways, hold up resting boulders, drop boulders/gems to crush patrolling snakes, avoid spikes, match Gold/Blue/Red keys to doors (each key opens one door), and light checkpoint braziers.
- **5 handcrafted solvable levels** of rising difficulty stored as text arrays (`Sunlit Atrium`, `Rolling Vault`, `Serpent Passage`, `Gilded Locks`, `Sanctum of Echoes`).
- **Full UI & progress:** Start screen, Level select, Pause, Level complete, Game over, 3 lives, restart level button, top HUD bar (level, gems, lives, keys), and `localStorage` persistence for unlocked levels, best steps, and mute setting.
- **Original pixel-art graphics & audio:** 16×16 procedural sprites rendered in code, dust/sparkle particles, screen shake, generated Web Audio SFX with mute button, and custom generated PNG app icons and portrait splash screen.
- **Touch-first & Android ready:** Portrait-locked immersive full-screen Capacitor app (`com.example.templegems`), large hold/slide D-pad, swipe support, keyboard Arrows/`WASD`, and Android hardware Back button handling (pauses game / navigates back from menus).
- **Offline ready:** Bundled locally inside the Android APK (no service worker registered in native app) and installable offline PWA on the web.

## Project Layout

- `www/` — Single source of truth for both GitHub Pages and Capacitor:
  - `index.html` — Portrait app shell and UI screens
  - `css/style.css` — Carved-temple styling and touch guards
  - `js/levels.js` — Tile codes and 5 text-array levels
  - `js/logic.js` — Pure simulation logic (movement, boulder physics, snakes, keys/doors, checkpoints)
  - `js/render.js` — Procedural 16×16 pixel-art renderer and effects
  - `js/input.js` — D-pad (tap/hold/slide), swipe, and keyboard controller
  - `js/audio.js` — Web Audio synthesizer with mute persistence
  - `js/main.js` — Loop, UI wiring, `localStorage`, Capacitor back-button/fullscreen hooks, web-only SW registration
  - `manifest.webmanifest`, `sw.js`, `icons/` — Web PWA assets
- `android/` — Capacitor Android native project (`com.example.templegems`, portrait lock, immersive full-screen, custom icons & splash screens)
- `scripts/generate_assets.py` — Stdlib Python pixel-art icon and splash generator
- `.github/workflows/android-apk.yml` — Builds `app-debug.apk` on every push to `main` (Node 22 + Java 21)
- `.github/workflows/pages.yml` — Publishes `www/` to GitHub Pages on every push to `main`

## Local Development

```bash
npm install
npx cap sync android
```

To regenerate pixel-art icons and splash screens:

```bash
python3 scripts/generate_assets.py
```

## Controls

- **Touch / Android:** Tap, hold, or slide across the D-pad; swipe on the board; hardware Back pauses or navigates back
- **Desktop:** Arrow keys or `WASD` to move/dig/push, `R` to restart level, `P` / `Esc` to pause
