(function (global) {
  "use strict";

  const TG = (global.TempleGems = global.TempleGems || {});
  const MUTE_KEY = "temple_gems_muted_v1";

  function createAudio() {
    let ctx = null;
    let muted = false;
    let musicTimer = null;
    let musicWorld = null;
    let musicStep = 0;
    let musicPlaying = false;

    try {
      muted = global.localStorage && global.localStorage.getItem(MUTE_KEY) === "1";
    } catch (_) {
      muted = false;
    }

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function tone(freq, endFreq, dur, type, vol, delay) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function noiseBurst(dur, filterFreq, vol) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const bufSize = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq || 900, now);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol || 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    function stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
      musicPlaying = false;
    }

    function tickMusic() {
      if (muted || !musicPlaying || !musicWorld || !musicWorld.music) return;
      const ac = ctx;
      if (!ac || ac.state !== "running") return;

      const m = musicWorld.music;
      const idx = m.pattern[musicStep % m.pattern.length];
      const freq = m.scale[idx % m.scale.length];

      // Gentle melodic lead
      if (musicStep % 2 === 0 || musicStep % 7 === 0) {
        tone(freq, freq, 0.19, m.wave || "triangle", 0.022, 0);
      }
      // Subtle ambient bass pulse every beat
      if (musicStep % 4 === 0) {
        tone(m.scale[0] * 0.5, m.scale[0] * 0.5, 0.34, m.bassWave || "sine", 0.028, 0);
      }
      musicStep = (musicStep + 1) % 64;
    }

    function startMusic(world) {
      if (world && (!musicWorld || musicWorld.id !== world.id)) {
        musicWorld = world;
        musicStep = 0;
        stopMusic();
      } else if (world) {
        musicWorld = world;
      }
      if (muted || !musicWorld || musicPlaying) return;
      musicPlaying = true;
      const bpm = (musicWorld.music && musicWorld.music.tempo) || 110;
      const stepMs = Math.max(160, Math.round((60 / bpm) * 500));
      musicTimer = setInterval(tickMusic, stepMs);
    }

    function play(eventName) {
      if (muted) return;
      switch (eventName) {
        case "step": tone(165, 118, 0.04, "triangle", 0.028); break;
        case "dig": noiseBurst(0.065, 1150, 0.05); tone(180, 110, 0.045, "triangle", 0.028); break;
        case "gem": tone(660, 880, 0.08, "triangle", 0.085, 0); tone(990, 1320, 0.12, "sine", 0.08, 0.05); break;
        case "air": tone(440, 740, 0.11, "sine", 0.075, 0); tone(660, 990, 0.1, "sine", 0.06, 0.06); break;
        case "key": tone(587, 740, 0.07, "square", 0.045, 0); tone(880, 1175, 0.11, "triangle", 0.075, 0.06); break;
        case "door_open": tone(330, 440, 0.08, "square", 0.045, 0); tone(494, 659, 0.12, "triangle", 0.07, 0.06); break;
        case "door_locked":
        case "exit_locked":
        case "bump": tone(125, 85, 0.06, "square", 0.038); break;
        case "push": noiseBurst(0.11, 420, 0.055); tone(110, 82, 0.1, "sawtooth", 0.032); break;
        case "thud": tone(105, 48, 0.11, "triangle", 0.075); noiseBurst(0.06, 280, 0.04); break;
        case "enemy_crush":
        case "snake_crush":
          tone(135, 52, 0.14, "triangle", 0.1, 0);
          noiseBurst(0.11, 520, 0.08);
          tone(520, 880, 0.11, "sine", 0.065, 0.05);
          break;
        case "fire_immune":
          noiseBurst(0.12, 2100, 0.06);
          tone(680, 420, 0.09, "square", 0.035, 0);
          break;
        case "boss_hit": tone(180, 70, 0.18, "sawtooth", 0.09, 0); tone(640, 320, 0.16, "square", 0.05, 0.04); break;
        case "boss_defeated":
          tone(330, 440, 0.12, "triangle", 0.08, 0);
          tone(494, 659, 0.14, "triangle", 0.08, 0.1);
          tone(659, 988, 0.28, "sine", 0.09, 0.2);
          break;
        case "wind_warn": noiseBurst(0.28, 650, 0.03); break;
        case "checkpoint":
          tone(392, 392, 0.09, "triangle", 0.065, 0);
          tone(494, 494, 0.09, "triangle", 0.065, 0.07);
          tone(587, 784, 0.16, "sine", 0.075, 0.14);
          break;
        case "exit_open":
          tone(440, 440, 0.11, "triangle", 0.075, 0);
          tone(554, 554, 0.11, "triangle", 0.075, 0.08);
          tone(659, 880, 0.24, "sine", 0.085, 0.16);
          break;
        case "portal":
          tone(330, 660, 0.22, "sine", 0.07, 0);
          tone(495, 990, 0.28, "triangle", 0.06, 0.12);
          tone(660, 1320, 0.34, "sine", 0.06, 0.24);
          break;
        case "death": tone(360, 180, 0.15, "sawtooth", 0.065, 0); tone(220, 95, 0.22, "sawtooth", 0.055, 0.12); break;
        case "game_over":
          tone(294, 262, 0.18, "triangle", 0.075, 0);
          tone(262, 220, 0.18, "triangle", 0.075, 0.18);
          tone(196, 130, 0.34, "sawtooth", 0.055, 0.36);
          break;
        case "level_complete":
          tone(523, 523, 0.1, "triangle", 0.075, 0);
          tone(659, 659, 0.1, "triangle", 0.075, 0.09);
          tone(784, 784, 0.1, "triangle", 0.075, 0.18);
          tone(1047, 1047, 0.28, "sine", 0.085, 0.27);
          break;
        case "ui": tone(480, 600, 0.05, "triangle", 0.045); break;
        default: break;
      }
    }

    function isMuted() { return muted; }

    function toggleMute() {
      muted = !muted;
      try { if (global.localStorage) global.localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (_) {}
      if (muted) {
        stopMusic();
      } else {
        ensureContext();
        play("ui");
        if (musicWorld) startMusic(musicWorld);
      }
      return muted;
    }

    function unlock() {
      if (!muted) {
        ensureContext();
        if (musicWorld && !musicPlaying) startMusic(musicWorld);
      }
    }

    return { play, startMusic, stopMusic, isMuted, toggleMute, unlock };
  }

  TG.createAudio = createAudio;
})(window);
