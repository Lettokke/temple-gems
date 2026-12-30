(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const PROGRESS_KEY = "temple_gems_progress_v2";

  function loadProgress() {
    const fallback = { unlockedLevel: 1, highestCompleted: 0, bestScores: {} };
    try {
      const raw = global.localStorage && global.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Number(p.unlockedLevel) || 1),
        highestCompleted: Math.max(0, Number(p.highestCompleted) || 0),
        bestScores: p.bestScores && typeof p.bestScores === "object" ? p.bestScores : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveProgress(progress) {
    try {
      if (global.localStorage) global.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function isCapacitorNative() {
    return Boolean(
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === "function" &&
      global.Capacitor.isNativePlatform()
    );
  }

  function registerServiceWorkerIfWeb() {
    if (isCapacitorNative()) return;
    if ("serviceWorker" in navigator) {
      global.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
          .then(function (reg) { if (reg && typeof reg.update === "function") reg.update().catch(function () {}); })
          .catch(function () {});
      });
    }
  }

  function init() {
    const canvas = document.getElementById("game-canvas");
    const dpadEl = document.getElementById("dpad");

    const hudLevel = document.getElementById("hud-level");
    const hudWorld = document.getElementById("hud-world");
    const gemCounter = document.getElementById("gem-counter");
    const livesCounter = document.getElementById("lives-counter");
    const heartEls = Array.from(livesCounter.querySelectorAll(".heart"));
    const hudScore = document.getElementById("hud-score");
    const hudTimer = document.getElementById("hud-timer");
    const hudAirWrap = document.getElementById("hud-air-wrap");
    const hudAirFill = document.getElementById("hud-air-fill");
    const hudWind = document.getElementById("hud-wind");
    const keyGoldEl = document.getElementById("key-gold");
    const keyBlueEl = document.getElementById("key-blue");
    const keyRedEl = document.getElementById("key-red");

    const muteBtn = document.getElementById("mute-btn");
    const muteIconOn = document.getElementById("mute-icon-on");
    const muteIconOff = document.getElementById("mute-icon-off");
    const restartBtn = document.getElementById("restart-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const levelBanner = document.getElementById("level-banner");

    const nicknameOverlay = document.getElementById("nickname-overlay");
    const nicknameInput = document.getElementById("nickname-input");
    const nicknameError = document.getElementById("nickname-error");
    const startOverlay = document.getElementById("start-overlay");
    const levelsOverlay = document.getElementById("levels-overlay");
    const leaderboardOverlay = document.getElementById("leaderboard-overlay");
    const pauseOverlay = document.getElementById("pause-overlay");
    const completeOverlay = document.getElementById("complete-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");

    const topScorerBanner = document.getElementById("top-scorer-banner");
    const playerGreeting = document.getElementById("player-greeting");
    const startMuteBtn = document.getElementById("start-mute-btn");
    const levelGrid = document.getElementById("level-grid");
    const levelsSummary = document.getElementById("levels-summary");
    const lbStatus = document.getElementById("lb-status");
    const lbBody = document.getElementById("lb-body");
    const pauseSubtitle = document.getElementById("pause-subtitle");
    const completeTitle = document.getElementById("complete-title");
    const completeStats = document.getElementById("complete-stats");
    const completeBreakdown = document.getElementById("complete-breakdown");
    const completeNextBtn = document.getElementById("complete-next-btn");
    const gameoverStats = document.getElementById("gameover-stats");

    const renderer = TG.createRenderer(canvas);
    const audio = TG.createAudio();
    const leaderboard = TG.createLeaderboard();
    const progress = loadProgress();

    // screen: nickname | start | levels | leaderboard | playing | warping | paused | complete | gameover
    let screen = "start";
    let returnTo = "start";
    let runScore = 0;
    let state = TG.logic.createState(0, { levelNum: 1, baseScore: 0 });
    let bannerTimer = null;
    let portalTransition = { active: false, timer: 0, duration: 0.95, nextLevelNum: 2, nextWorld: null };

    leaderboard.onStatus(function (msg) {
      lbStatus.textContent = msg;
    });

    function syncMuteUI() {
      const muted = audio.isMuted();
      muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      muteBtn.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
      muteIconOn.classList.toggle("hidden", muted);
      muteIconOff.classList.toggle("hidden", !muted);
      startMuteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    }

    function syncTopScorer() {
      const top = leaderboard.getTopScorer();
      if (top && top.score > 0) {
        topScorerBanner.textContent = "Top: " + top.name + " · " + top.score + " pts (L" + top.highestLevel + ")";
      } else {
        topScorerBanner.textContent = "Top Explorer: Play to set a record!";
      }
      const nick = leaderboard.getNickname();
      playerGreeting.textContent = (nick ? nick + " · " : "") + "8 worlds · Infinite levels · Bosses every 10";
    }

    function syncHud() {
      hudLevel.textContent = "L" + state.levelNum;
      hudWorld.textContent = state.world ? state.world.shortName : "Jungle";
      if (state.world && state.world.palette) {
        hudWorld.style.borderColor = state.world.palette.accent;
      }
      gemCounter.textContent = state.gemsCollected + "/" + state.gemsNeeded;
      hudScore.textContent = state.score + " pts";

      const secs = Math.ceil(state.timeLeft);
      hudTimer.textContent = secs + "s";
      hudTimer.classList.toggle("urgent", secs <= 15);

      hudAirWrap.classList.toggle("hidden", !state.hasAir);
      if (state.hasAir) {
        hudAirFill.style.width = Math.max(0, Math.min(100, Math.round(state.air))) + "%";
        hudAirFill.style.background = state.air < 28 ? "#ff5c4a" : "linear-gradient(90deg, #32b8e0, #96fbff)";
      }

      if (state.hasWind && state.windState !== "calm") {
        hudWind.classList.remove("hidden");
        const arrow = state.windDir > 0 ? "→" : "←";
        hudWind.textContent = (state.windState === "warn" ? "WIND " : "GUST ") + arrow;
      } else {
        hudWind.classList.add("hidden");
      }

      livesCounter.setAttribute("aria-label", state.lives + " lives remaining");
      for (let i = 0; i < heartEls.length; i++) {
        heartEls[i].classList.toggle("lost", i >= state.lives);
      }

      keyGoldEl.textContent = String(state.keys.gold);
      keyGoldEl.classList.toggle("hidden", state.keys.gold <= 0);
      keyBlueEl.textContent = String(state.keys.blue);
      keyBlueEl.classList.toggle("hidden", state.keys.blue <= 0);
      keyRedEl.textContent = String(state.keys.red);
      keyRedEl.classList.toggle("hidden", state.keys.red <= 0);
    }

    function showBanner(text, ms) {
      levelBanner.textContent = text;
      levelBanner.classList.add("visible");
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(function () {
        levelBanner.classList.remove("visible");
      }, ms || 2000);
    }

    function hideAllOverlays() {
      nicknameOverlay.classList.add("hidden");
      startOverlay.classList.add("hidden");
      levelsOverlay.classList.add("hidden");
      leaderboardOverlay.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      completeOverlay.classList.add("hidden");
      gameoverOverlay.classList.add("hidden");
    }

    function setScreen(next) {
      screen = next;
      hideAllOverlays();
      input.clearAll();
      if (next === "nickname") {
        nicknameInput.value = leaderboard.getNickname();
        nicknameError.classList.add("hidden");
        nicknameOverlay.classList.remove("hidden");
        setTimeout(function () { try { nicknameInput.focus(); } catch (_) {} }, 50);
      } else if (next === "start") {
        syncTopScorer();
        startOverlay.classList.remove("hidden");
        audio.stopMusic();
      } else if (next === "levels") {
        renderLevelGrid();
        levelsOverlay.classList.remove("hidden");
      } else if (next === "leaderboard") {
        renderLeaderboard(leaderboard.getTop20Cached());
        leaderboardOverlay.classList.remove("hidden");
        leaderboard.syncPending().then(function () {
          return leaderboard.fetchTop20();
        }).then(function (rows) {
          renderLeaderboard(rows);
          syncTopScorer();
        }).catch(function () {});
      } else if (next === "paused") {
        pauseSubtitle.textContent = "L" + state.levelNum + " · " + state.world.name + " · " + state.score + " pts";
        pauseOverlay.classList.remove("hidden");
        audio.stopMusic();
      } else if (next === "complete") {
        completeOverlay.classList.remove("hidden");
      } else if (next === "gameover") {
        gameoverOverlay.classList.remove("hidden");
        audio.stopMusic();
      } else if (next === "playing") {
        audio.startMusic(state.world);
      }
    }

    function renderLevelGrid() {
      const showUpTo = Math.max(10, progress.unlockedLevel + 2);
      levelsSummary.textContent = "Highest unlocked: Level " + progress.unlockedLevel + " · Infinite worlds";
      levelGrid.innerHTML = "";
      for (let lvl = 1; lvl <= showUpTo; lvl++) {
        const w = TG.getWorldForLevel(lvl);
        const unlocked = lvl <= progress.unlockedLevel;
        const best = progress.bestScores[lvl];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-tile";
        btn.disabled = !unlocked;

        const main = document.createElement("div");
        main.className = "level-tile-main";

        const num = document.createElement("span");
        num.className = "level-num";
        num.textContent = w.isBoss ? ("B" + lvl) : String(lvl);
        if (unlocked && w.palette) num.style.background = w.palette.accent;

        const meta = document.createElement("div");
        meta.className = "level-meta";
        const nm = document.createElement("span");
        nm.className = "level-name";
        nm.textContent = w.name + (w.isBoss ? " · BOSS" : "");
        const sub = document.createElement("span");
        sub.className = "level-sub";
        sub.textContent = unlocked ? w.hazardLabel : "Locked";
        meta.appendChild(nm);
        meta.appendChild(sub);

        main.appendChild(num);
        main.appendChild(meta);

        const badge = document.createElement("span");
        badge.className = "level-badge";
        badge.textContent = best ? (best + "p") : (unlocked ? "Play" : "");

        btn.appendChild(main);
        btn.appendChild(badge);

        if (unlocked) {
          btn.addEventListener("click", function () {
            audio.unlock();
            audio.play("ui");
            runScore = 0;
            startLevel(lvl, TG.logic.MAX_LIVES, 0);
          });
        }
        levelGrid.appendChild(btn);
      }
    }

    function renderLeaderboard(rows) {
      lbBody.innerHTML = "";
      if (!rows || rows.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 4;
        td.textContent = "No scores yet. Play to claim #1!";
        tr.appendChild(td);
        lbBody.appendChild(tr);
        return;
      }
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const tr = document.createElement("tr");
        if (r.isMe) tr.className = "me";
        const tdRank = document.createElement("td");
        tdRank.textContent = String(i + 1);
        const tdName = document.createElement("td");
        tdName.textContent = r.name;
        const tdScore = document.createElement("td");
        tdScore.className = "num";
        tdScore.textContent = String(r.score);
        const tdLv = document.createElement("td");
        tdLv.className = "num";
        tdLv.textContent = "L" + r.highestLevel;
        tr.appendChild(tdRank);
        tr.appendChild(tdName);
        tr.appendChild(tdScore);
        tr.appendChild(tdLv);
        lbBody.appendChild(tr);
      }
    }

    function startLevel(levelNum, livesOverride, baseScore) {
      portalTransition.active = false;
      state = TG.logic.createState(levelNum - 1, {
        levelNum,
        lives: livesOverride != null ? livesOverride : TG.logic.MAX_LIVES,
        baseScore: baseScore != null ? baseScore : runScore
      });
      renderer.resetEffects();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
      prevHudSig = "";
      syncHud();
      setScreen("playing");
      const title = state.isBoss
        ? ("BOSS · " + state.boss.name)
        : state.tutorialHint
          ? state.tutorialHint
          : ("L" + levelNum + " · " + state.world.name);
      showBanner(title, state.tutorialHint ? 3600 : 2400);
    }

    function startPortalWarp(nextLevelNum) {
      const nextWorld = TG.getWorldForLevel(nextLevelNum);
      portalTransition = {
        active: true,
        timer: 0,
        duration: 0.95,
        nextLevelNum,
        nextWorld
      };
      screen = "warping";
      hideAllOverlays();
      audio.play("portal");
      showBanner("Entering " + nextWorld.name + "...", 1100);
    }

    function restartLevel() {
      audio.unlock();
      audio.play("ui");
      const keepLives = screen === "gameover" ? TG.logic.MAX_LIVES : Math.max(1, state.lives);
      startLevel(state.levelNum, keepLives, runScore);
    }

    function togglePause() {
      if (screen === "playing") { audio.play("ui"); setScreen("paused"); }
      else if (screen === "paused") { audio.play("ui"); setScreen("playing"); }
    }

    function handleBackAction() {
      if (screen === "playing") { setScreen("paused"); return true; }
      if (screen === "paused") { setScreen("playing"); return true; }
      if (screen === "levels" || screen === "leaderboard") { setScreen(returnTo); return true; }
      if (screen === "nickname" && leaderboard.getNickname()) { setScreen("start"); return true; }
      if (screen === "complete" || screen === "gameover") { setScreen("start"); return true; }
      return false;
    }

    const input = TG.createInput(canvas, dpadEl, function () {
      if (screen === "playing" || screen === "paused" || screen === "gameover" || screen === "complete") {
        restartLevel();
      }
    });

    global.addEventListener("pointerdown", function () { audio.unlock(); }, { once: true });
    global.addEventListener("keydown", function (e) {
      audio.unlock();
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (!e.repeat) {
          if (screen === "levels" || screen === "leaderboard") {
            e.preventDefault();
            setScreen(returnTo);
          } else if (screen === "playing" || screen === "paused") {
            e.preventDefault();
            togglePause();
          }
        }
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) audio.stopMusic();
      else if (screen === "playing") audio.startMusic(state.world);
    });

    // Save nickname handler
    function saveNickname() {
      const clean = leaderboard.setNickname(nicknameInput.value);
      if (!clean) {
        nicknameError.classList.remove("hidden");
        return;
      }
      audio.unlock();
      audio.play("ui");
      syncTopScorer();
      setScreen("start");
    }
    document.getElementById("nickname-save-btn").addEventListener("click", saveNickname);
    nicknameInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") saveNickname();
    });

    // Main UI buttons
    muteBtn.addEventListener("click", function () { audio.toggleMute(); syncMuteUI(); });
    startMuteBtn.addEventListener("click", function () { audio.toggleMute(); syncMuteUI(); });
    restartBtn.addEventListener("click", function () {
      if (screen !== "start" && screen !== "levels" && screen !== "leaderboard" && screen !== "nickname") {
        restartLevel();
      }
    });
    pauseBtn.addEventListener("click", function () {
      if (screen === "playing" || screen === "paused") togglePause();
    });

    document.getElementById("start-play-btn").addEventListener("click", function () {
      audio.unlock();
      audio.play("ui");
      runScore = 0;
      startLevel(progress.unlockedLevel, TG.logic.MAX_LIVES, 0);
    });
    document.getElementById("start-levels-btn").addEventListener("click", function () {
      audio.unlock(); audio.play("ui"); returnTo = "start"; setScreen("levels");
    });
    document.getElementById("start-leaderboard-btn").addEventListener("click", function () {
      audio.unlock(); audio.play("ui"); returnTo = "start"; setScreen("leaderboard");
    });
    document.getElementById("start-nick-btn").addEventListener("click", function () {
      audio.unlock(); audio.play("ui"); setScreen("nickname");
    });
    document.getElementById("levels-back-btn").addEventListener("click", function () {
      audio.play("ui"); setScreen(returnTo);
    });
    document.getElementById("lb-refresh-btn").addEventListener("click", function () {
      audio.play("ui");
      lbStatus.textContent = "Refreshing...";
      leaderboard.syncPending().then(function () { return leaderboard.fetchTop20(); }).then(function (rows) {
        renderLeaderboard(rows);
        syncTopScorer();
      });
    });
    document.getElementById("lb-back-btn").addEventListener("click", function () {
      audio.play("ui"); setScreen(returnTo);
    });
    document.getElementById("pause-resume-btn").addEventListener("click", function () { audio.play("ui"); setScreen("playing"); });
    document.getElementById("pause-restart-btn").addEventListener("click", restartLevel);
    document.getElementById("pause-levels-btn").addEventListener("click", function () { audio.play("ui"); returnTo = "paused"; setScreen("levels"); });
    document.getElementById("pause-lb-btn").addEventListener("click", function () { audio.play("ui"); returnTo = "paused"; setScreen("leaderboard"); });
    document.getElementById("pause-menu-btn").addEventListener("click", function () { audio.play("ui"); setScreen("start"); });

    completeNextBtn.addEventListener("click", function () {
      audio.play("ui");
      startPortalWarp(state.levelNum + 1);
    });
    document.getElementById("complete-replay-btn").addEventListener("click", function () {
      audio.play("ui");
      startLevel(state.levelNum, TG.logic.MAX_LIVES, runScore);
    });
    document.getElementById("complete-menu-btn").addEventListener("click", function () {
      audio.play("ui"); setScreen("start");
    });
    document.getElementById("gameover-retry-btn").addEventListener("click", function () {
      audio.play("ui"); startLevel(state.levelNum, TG.logic.MAX_LIVES, runScore);
    });
    document.getElementById("gameover-lb-btn").addEventListener("click", function () {
      audio.play("ui"); returnTo = "start"; setScreen("leaderboard");
    });
    document.getElementById("gameover-menu-btn").addEventListener("click", function () {
      audio.play("ui"); setScreen("start");
    });

    function hideNativeSplash() {
      try {
        if (!isCapacitorNative()) return;
        const plugins = global.Capacitor && global.Capacitor.Plugins ? global.Capacitor.Plugins : {};
        if (plugins.SplashScreen && typeof plugins.SplashScreen.hide === "function") {
          plugins.SplashScreen.hide().catch(function () {});
        }
      } catch (_) {}
    }

    function setupCapacitorHooks() {
      try {
        if (!isCapacitorNative()) return;
        const apkLink = document.getElementById("start-apk-link");
        if (apkLink) apkLink.classList.add("hidden");
        const plugins = global.Capacitor && global.Capacitor.Plugins ? global.Capacitor.Plugins : {};
        if (plugins.StatusBar && typeof plugins.StatusBar.hide === "function") {
          plugins.StatusBar.hide().catch(function () {});
        }
        if (plugins.App && typeof plugins.App.addListener === "function") {
          plugins.App.addListener("backButton", function () {
            const handled = handleBackAction();
            if (!handled && typeof plugins.App.exitApp === "function") {
              plugins.App.exitApp();
            }
          });
        }
      } catch (err) {
        if (global.console && console.warn) console.warn("Capacitor hook warning:", err);
      }
    }

    function handleResize() {
      renderer.resize();
      const view = renderer.getViewportTiles();
      TG.logic.updateCamera(state, 0, view.w, view.h, true);
    }

    global.addEventListener("resize", handleResize);
    syncMuteUI();
    handleResize();
    syncHud();
    setupCapacitorHooks();
    registerServiceWorkerIfWeb();

    // Fetch live top scorer quietly after deferred scripts (firebase-bundle.js) have executed
    const bootSync = function () {
      try {
        leaderboard.syncPending().then(function () { return leaderboard.fetchTop20(); }).then(syncTopScorer).catch(function () {});
      } catch (_) {}
    };
    if (document.readyState === "complete") setTimeout(bootSync, 0);
    else global.addEventListener("load", bootSync, { once: true });

    // Ask for nickname on first launch
    if (!leaderboard.getNickname()) {
      setScreen("nickname");
    } else {
      setScreen("start");
    }

    let prevHudSig = "";
    let lastTime = performance.now();

    function handleEvents(events) {
      renderer.processEvents(events, state.world);
      for (let i = 0; i < events.length; i++) {
        const evt = events[i];
        audio.play(evt.type);

        if (evt.type === "exit_open") showBanner("Portal Open!", 2200);
        else if (evt.type === "exit_locked") {
          const need = state.gemsNeeded - state.gemsCollected;
          showBanner("Need " + need + " more gem" + (need === 1 ? "" : "s"), 1500);
        } else if (evt.type === "door_locked") {
          showBanner("Need " + evt.color.toUpperCase() + " Key", 1500);
        } else if (evt.type === "checkpoint") showBanner("Checkpoint Lit! +50", 1600);
        else if (evt.type === "enemy_crush") {
          state.tutorialDone = true;
          const label = evt.enemyType === "bat" ? "Bat" : evt.enemyType === "spider" ? "Spider" : "Snake";
          showBanner(label + " Crushed! +100", 1500);
        } else if (evt.type === "fire_immune") {
          showBanner("Fire Spirit is immune!", 1500);
        } else if (evt.type === "boss_hit") showBanner("Boss HP " + evt.hp + "/" + evt.maxHp, 1200);
        else if (evt.type === "boss_defeated") showBanner("BOSS DEFEATED! +" + evt.pts, 2400);
        else if (evt.type === "wind_warn") showBanner("Sand Gust " + (evt.dir > 0 ? "→" : "←"), 1100);
        else if (evt.type === "death") {
          if (evt.livesLeft > 0) {
            const labels = {
              crushed: "Crushed!", snake: "Bitten!", spider: "Caught!", fire: "Burned!",
              enemy: "Hit!", boss: "Boss Hit!", spikes: "Spiked!", lava: "Lava!",
              air: "Out of Air!", timeout: "Time Up!"
            };
            showBanner((labels[evt.reason] || "Ouch!") + " " + evt.livesLeft + " left", 1300);
          }
        } else if (evt.type === "respawn") {
          showBanner(state.activeCheckpoint ? "Checkpoint Respawn" : "Try Again", 1300);
        } else if (evt.type === "level_complete") {
          runScore = state.score;
          progress.highestCompleted = Math.max(progress.highestCompleted, state.levelNum);
          progress.unlockedLevel = Math.max(progress.unlockedLevel, state.levelNum + 1);
          const prevBest = progress.bestScores[state.levelNum] || 0;
          if (state.levelScore > prevBest) progress.bestScores[state.levelNum] = state.levelScore;
          saveProgress(progress);
          leaderboard.recordProgress(runScore, state.levelNum);

          const nextW = TG.getWorldForLevel(state.levelNum + 1);
          completeTitle.textContent = state.isBoss ? "Boss Cleared!" : "Chamber Clear!";
          completeStats.textContent = state.world.name + " · Level " + state.levelNum;
          completeBreakdown.innerHTML =
            "<div class='score-line'><span>Gems</span><span>+" + state.gemsScore + "</span></div>" +
            "<div class='score-line'><span>Time Bonus</span><span>+" + state.timeBonus + "</span></div>" +
            "<div class='score-line'><span>Level Bonus</span><span>+" + state.levelBonus + "</span></div>" +
            "<div class='score-line total'><span>Total Run Score</span><span>" + runScore + " pts</span></div>";
          completeNextBtn.textContent = "Enter " + nextW.shortName;
          setScreen("complete");
        } else if (evt.type === "game_over") {
          leaderboard.recordProgress(state.score, state.levelNum);
          gameoverStats.textContent = "Fell in " + state.world.name + " (L" + state.levelNum + ") · Score: " + state.score + " pts";
          setScreen("gameover");
        }
      }
    }

    let firstFrameDone = false;
    let frameErrLogged = false;

    function frame(now) {
      const dt = Math.min(Math.max(0, (now - lastTime) / 1000), 0.05);
      lastTime = now;

      try {
        const view = renderer.getViewportTiles();
        if (screen === "warping") {
          portalTransition.timer += dt;
          state.time += dt;
          if (portalTransition.timer >= portalTransition.duration) {
            startLevel(portalTransition.nextLevelNum, Math.max(state.lives, 1), runScore);
          }
        } else if (screen === "playing") {
          const desiredDir = state.status === "playing" ? input.getDesiredDirection() : null;
          TG.logic.update(state, dt, desiredDir, view.w, view.h);
          const events = TG.logic.consumeEvents(state);
          if (events.length > 0) handleEvents(events);
        } else {
          state.time += dt;
        }

        renderer.updateEffects(dt);
        renderer.render(state, portalTransition.active ? portalTransition : null);

        if (!firstFrameDone) {
          firstFrameDone = true;
          hideNativeSplash();
        }

        const sig = [
          state.levelNum, state.gemsCollected, state.lives, state.score, Math.ceil(state.timeLeft),
          Math.round(state.air), state.windState, state.keys.gold, state.keys.blue, state.keys.red
        ].join("|");
        if (sig !== prevHudSig) {
          prevHudSig = sig;
          syncHud();
        }
      } catch (err) {
        if (!frameErrLogged) {
          frameErrLogged = true;
          if (global.console && console.error) console.error("Temple Gems frame error:", err);
          showBanner("Render error: " + (err && err.message ? err.message : "unknown"), 5000);
        }
        if (!firstFrameDone) {
          firstFrameDone = true;
          hideNativeSplash();
        }
      }

      global.requestAnimationFrame(frame);
    }

    global.__TEMPLE_GEMS_DEBUG__ = {
      getState: function () { return state; },
      getScreen: function () { return screen; },
      startLevel: function (n) { startLevel(n, TG.logic.MAX_LIVES, runScore); },
      startPortalWarp: startPortalWarp,
      handleBack: handleBackAction
    };

    global.requestAnimationFrame(frame);
  }

  function safeBoot() {
    try {
      init();
    } catch (err) {
      if (global.console && console.error) console.error("Temple Gems boot error:", err);
      try {
        const plugins = global.Capacitor && global.Capacitor.Plugins ? global.Capacitor.Plugins : {};
        if (plugins.SplashScreen && typeof plugins.SplashScreen.hide === "function") {
          plugins.SplashScreen.hide().catch(function () {});
        }
        const banner = document.getElementById("level-banner");
        if (banner) {
          banner.textContent = "Boot error: " + (err && err.message ? err.message : "unknown");
          banner.classList.add("visible");
        }
      } catch (_) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", safeBoot);
  } else {
    safeBoot();
  }
})(window);
