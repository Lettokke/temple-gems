# Temple Gems

An infinite pixel-art 2D tile-based puzzle adventure across 8 themed worlds with procedural solvable levels, world hazards, boss battles every 10 levels, synthesized per-world music, offline-first Firebase leaderboard, GitHub Pages PWA, and a Capacitor Android APK.

## Install Android APK (Direct Download)

- **Install Page:** https://lettokke.github.io/temple-gems/download.html
- **Direct APK Download (no login, no zip):** https://github.com/Lettokke/temple-gems/releases/latest/download/TempleGems.apk
- **Release Page:** https://github.com/Lettokke/temple-gems/releases/latest

1. Tap the direct APK link on your Android phone.
2. Open the downloaded **`TempleGems.apk`** file.
3. If prompted, enable **Allow from this source**, then tap **Install**.

## Play in Browser (Web / PWA)

- **Live Web / PWA:** https://lettokke.github.io/temple-gems/

## Upgrade Highlights

### 8 Cycling Worlds & Portal Doors
Each level ends at a glowing portal door that plays a vortex warp transition into the next world:
1. **Jungle Temple** — sunlit canopy parallax, leaf spores, classic ruins
2. **Desert Tomb** — pyramids parallax, sandstorm gusts (**Wind**)
3. **Ice Cavern** — stalactite aurora parallax, snow (**Slippery Ice**)
4. **Volcano Core** — caldera parallax, rising embers (**Rising Lava**)
5. **Underwater Ruins** — swaying kelp parallax, bubbles (**Limited Air** + refill bubbles)
6. **Sky Islands** — floating spires & clouds (**Low Gravity**)
7. **Haunted Castle** — moonlit spires & wisps (**Deep Darkness** + flickering lantern)
8. **Space Station** — starfield & ringed planet (**Low-G + Air**)

After World 8, levels cycle infinitely with deterministic shifted colour themes (`Jungle Temple II`, etc.) and combined hazards.

### Infinite Seeded Levels & Bosses
- Deterministic Mulberry32 generator seeded from level number (`level N` is identical for every player worldwide).
- Gradually scales map size (up to 19×15), boulders (up to 14), keys/doors (up to 3 colors), enemies (up to 10: **Snakes**, **Bats**, **Chasing Spiders**, **Fire Spirits**), and tightens time limits fairly (55s minimum floor).
- **Boss Challenge every 10 levels** (`L10`, `L20`, `L30`...) featuring a patrolling Guardian Boss with an HP bar — drop boulders on it to defeat it for huge bonus points or gather arena gems to open the portal.
- Verified with `node scripts/verify_levels.js`: **500 / 500 levels mathematically verified solvable** (strict BFS with keys preceding doors, borders intact, safe enemy spacing, oxygen refills reachable).

### Leaderboard & Scoring
- First-launch explorer nickname prompt (1–18 chars, `A-Z 0-9 _ - space`).
- Score = **Gems** (+100 each) + **Time Bonus** (`5 * seconds left`) + **Level Bonus** (`150 * levelNum`) + crush/checkpoint/boss bonuses.
- Bundled offline-ready Firebase JS SDK (`www/vendor/firebase-bundle.js`) using **Anonymous Authentication** and **Cloud Firestore** (Spark free plan).
- Displays Top Scorer on the Start Screen and a Top 20 list (`Name`, `Score`, `Highest Level`).
- Offline-first: saves best scores locally and queues pending updates to auto-sync once online.

## Step-by-Step Firebase Setup (Free Spark Plan)

The app works immediately in local/offline leaderboard mode. To turn on the global live leaderboard:

1. Go to https://console.firebase.google.com/ and click **Add project** (keep Google Analytics optional/off; stay on the free **Spark** plan).
2. In the left menu open **Build → Authentication → Get started → Sign-in method**, click **Anonymous**, toggle **Enable**, and click **Save**.
3. Open **Build → Firestore Database → Create database**, choose **Production mode**, pick a nearby region, and click **Enable**.
4. Open **Firestore Database → Rules**, replace the contents with [`firestore.rules`](./firestore.rules) from this repository, and click **Publish**.
5. Open **Project settings** (gear icon) → **Your apps** → click the **Web (`</>`)** icon, register an app named `Temple Gems`, and copy the `firebaseConfig` object.
6. Edit [`www/js/firebase-config.js`](./www/js/firebase-config.js): set `enabled: true` and paste your public web config fields (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
7. Commit and push to `main` — GitHub Actions automatically redeploys GitHub Pages and builds a fresh Android APK with your global leaderboard enabled!

> Note: Never paste private Admin SDK service-account keys into client code. Standard Firebase Web config values are public client identifiers; security is enforced by `firestore.rules` + Anonymous Authentication.

## Verification Scripts

```bash
node scripts/verify_levels.js   # Verify solvability & determinism for levels 1..500
npm run build:firebase          # Rebuild bundled offline Firebase SDK (www/vendor/firebase-bundle.js)
npx cap sync android            # Copy www/ into Capacitor Android project
```
