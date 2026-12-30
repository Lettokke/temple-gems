(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const NICK_KEY = "temple_gems_nickname_v1";
  const LOCAL_KEY = "temple_gems_local_lb_v1";
  const PENDING_KEY = "temple_gems_pending_score_v1";
  const CACHE_KEY = "temple_gems_top20_cache_v1";

  function sanitizeNickname(raw) {
    if (typeof raw !== "string") return "";
    const cleaned = raw.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, " ");
    return cleaned.slice(0, 18);
  }

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (_) {}
  }

  function createLeaderboard() {
    let nickname = "";
    try {
      nickname = sanitizeNickname(global.localStorage && global.localStorage.getItem(NICK_KEY));
    } catch (_) {}

    let localBest = readJson(LOCAL_KEY, { name: nickname || "Explorer", score: 0, highestLevel: 1 });
    let pending = readJson(PENDING_KEY, null);
    let cachedTop = readJson(CACHE_KEY, []);

    let fbApp = null;
    let fbAuth = null;
    let fbDb = null;
    let fbUser = null;
    let syncing = false;
    let statusCallback = null;

    function isConfigured() {
      const cfg = global.TEMPLE_GEMS_FIREBASE_CONFIG;
      return Boolean(
        cfg &&
        cfg.enabled &&
        cfg.apiKey &&
        cfg.projectId &&
        global.TempleGemsFirebase
      );
    }

    function initFirebase() {
      if (!isConfigured() || fbDb) return Boolean(fbDb);
      try {
        const fb = global.TempleGemsFirebase;
        fbApp = fb.initializeApp(global.TEMPLE_GEMS_FIREBASE_CONFIG);
        fbAuth = fb.getAuth(fbApp);
        fbDb = fb.getFirestore(fbApp);
        return true;
      } catch (_) {
        fbDb = null;
        return false;
      }
    }

    function getNickname() { return nickname; }

    function setNickname(raw) {
      const clean = sanitizeNickname(raw);
      if (!clean) return "";
      nickname = clean;
      try {
        if (global.localStorage) global.localStorage.setItem(NICK_KEY, nickname);
      } catch (_) {}
      localBest.name = nickname;
      writeJson(LOCAL_KEY, localBest);
      if (pending) {
        pending.name = nickname;
        writeJson(PENDING_KEY, pending);
      }
      return nickname;
    }

    function getLocalBest() {
      return Object.assign({}, localBest);
    }

    function emitStatus(text) {
      if (typeof statusCallback === "function") statusCallback(text);
    }

    function onStatus(cb) {
      statusCallback = cb;
    }

    function mergeWithLocal(entries) {
      const list = Array.isArray(entries) ? entries.slice() : [];
      if (localBest.score > 0 || localBest.highestLevel > 1) {
        const idx = list.findIndex(function (e) {
          return fbUser && e.uid === fbUser.uid;
        });
        const mine = {
          uid: fbUser ? fbUser.uid : "local",
          name: nickname || localBest.name || "Explorer",
          score: localBest.score,
          highestLevel: localBest.highestLevel,
          isMe: true
        };
        if (idx === -1) {
          // Avoid duplicate row if offline matching name & score already cached
          const dup = list.findIndex(function (e) {
            return e.name === mine.name && e.score === mine.score;
          });
          if (dup === -1) list.push(mine);
          else list[dup].isMe = true;
        } else if (mine.score >= list[idx].score) {
          list[idx] = mine;
        } else {
          list[idx].isMe = true;
        }
      }
      list.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return (b.highestLevel || 1) - (a.highestLevel || 1);
      });
      return list.slice(0, 20);
    }

    function getTop20Cached() {
      return mergeWithLocal(cachedTop);
    }

    function getTopScorer() {
      const top = getTop20Cached();
      return top.length > 0 ? top[0] : null;
    }

    function recordProgress(score, highestLevel) {
      const cleanScore = Math.max(0, Math.min(9999999, Math.floor(score || 0)));
      const cleanLevel = Math.max(1, Math.min(10000, Math.floor(highestLevel || 1)));
      const improved = cleanScore > localBest.score || cleanLevel > localBest.highestLevel;

      if (improved) {
        localBest = {
          name: nickname || "Explorer",
          score: Math.max(localBest.score, cleanScore),
          highestLevel: Math.max(localBest.highestLevel, cleanLevel)
        };
        writeJson(LOCAL_KEY, localBest);
        pending = Object.assign({}, localBest, { ts: Date.now() });
        writeJson(PENDING_KEY, pending);
      }

      if (pending && navigator.onLine !== false) {
        syncPending().catch(function () {});
      }
    }

    async function ensureAnonAuth() {
      if (!initFirebase()) return null;
      if (fbAuth.currentUser) {
        fbUser = fbAuth.currentUser;
        return fbUser;
      }
      const fb = global.TempleGemsFirebase;
      const cred = await fb.signInAnonymously(fbAuth);
      fbUser = cred.user;
      return fbUser;
    }

    async function syncPending() {
      if (syncing) return false;
      if (!isConfigured()) {
        emitStatus("Local mode (Firebase not configured)");
        return false;
      }
      if (navigator.onLine === false) {
        emitStatus("Offline — score saved locally");
        return false;
      }
      if (!pending && localBest.score <= 0) return false;

      syncing = true;
      try {
        const user = await ensureAnonAuth();
        if (!user) return false;
        const fb = global.TempleGemsFirebase;
        const payload = pending || localBest;
        const safeName = sanitizeNickname(payload.name || nickname) || "Explorer";
        const ref = fb.doc(fbDb, "leaderboard", user.uid);
        const existing = await fb.getDoc(ref);

        let nextScore = Math.max(0, Math.min(9999999, Math.floor(payload.score || 0)));
        let nextLevel = Math.max(1, Math.min(10000, Math.floor(payload.highestLevel || 1)));
        if (existing.exists()) {
          const prev = existing.data();
          nextScore = Math.max(nextScore, Math.floor(prev.score || 0));
          nextLevel = Math.max(nextLevel, Math.floor(prev.highestLevel || 1));
        }

        await fb.setDoc(ref, {
          name: safeName,
          score: nextScore,
          highestLevel: nextLevel,
          updatedAt: fb.serverTimestamp()
        });

        localBest = { name: safeName, score: nextScore, highestLevel: nextLevel };
        writeJson(LOCAL_KEY, localBest);
        pending = null;
        try { if (global.localStorage) global.localStorage.removeItem(PENDING_KEY); } catch (_) {}
        emitStatus("Synced to global leaderboard");
        return true;
      } catch (_) {
        emitStatus("Offline — will retry sync");
        return false;
      } finally {
        syncing = false;
      }
    }

    async function fetchTop20() {
      if (!isConfigured()) {
        emitStatus("Local scores · Add Firebase config for global ranking");
        return getTop20Cached();
      }
      if (navigator.onLine === false) {
        emitStatus("Offline · Showing cached Top 20");
        return getTop20Cached();
      }
      try {
        await ensureAnonAuth();
        const fb = global.TempleGemsFirebase;
        const q = fb.query(
          fb.collection(fbDb, "leaderboard"),
          fb.orderBy("score", "desc"),
          fb.limit(20)
        );
        const snap = await fb.getDocs(q);
        const rows = [];
        snap.forEach(function (d) {
          const data = d.data();
          rows.push({
            uid: d.id,
            name: sanitizeNickname(data.name) || "Explorer",
            score: Math.floor(data.score || 0),
            highestLevel: Math.floor(data.highestLevel || 1),
            isMe: Boolean(fbUser && d.id === fbUser.uid)
          });
        });
        cachedTop = rows;
        writeJson(CACHE_KEY, cachedTop);
        emitStatus(pending ? "Online · Syncing score..." : "Global Top 20 (Live)");
        return mergeWithLocal(rows);
      } catch (_) {
        emitStatus("Offline · Showing cached Top 20");
        return getTop20Cached();
      }
    }

    // Auto-sync queued scores whenever the device comes back online
    global.addEventListener("online", function () {
      syncPending().then(function (ok) {
        if (ok) fetchTop20().catch(function () {});
      });
    });

    return {
      isConfigured,
      getNickname,
      setNickname,
      sanitizeNickname,
      getLocalBest,
      getTop20Cached,
      getTopScorer,
      recordProgress,
      syncPending,
      fetchTop20,
      hasPending: function () { return Boolean(pending); },
      onStatus
    };
  }

  TG.createLeaderboard = createLeaderboard;
})(window);
