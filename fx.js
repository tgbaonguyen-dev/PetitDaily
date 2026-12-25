(() => {
  // ===== 1. Procedural Tactile & Music-Box Web Audio SFX =====
  const SFX = (() => {
    let ctx = null;
    let enabled = localStorage.getItem("pp_sfx_enabled") !== "false";
    let comboIndex = 0;
    let comboTimer = null;
    const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

    function getCtx() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }

    function playTone(freq, duration = 0.2, type = "triangle", gainPeak = 0.1, delay = 0, slideTo = null) {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration * 0.85);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isEnabled: () => enabled,
      getCombo: () => comboIndex,
      toggle() {
        enabled = !enabled;
        localStorage.setItem("pp_sfx_enabled", String(enabled));
        if (enabled) playTone(659.25, 0.15, "sine", 0.09);
        return enabled;
      },
      check() {
        const freq = PENTATONIC[comboIndex % PENTATONIC.length];
        comboIndex++;
        clearTimeout(comboTimer);
        comboTimer = setTimeout(() => { comboIndex = 0; }, 2800);
        // Tactile rubber-stamp thump + music-box harmonic bell
        playTone(150, 0.055, "sine", 0.08, 0, 78);
        playTone(freq, 0.22, "triangle", 0.11, 0.015);
        playTone(freq * 1.5, 0.17, "sine", 0.055, 0.05);
        return comboIndex;
      },
      chat() {
        playTone(587.33, 0.11, "sine", 0.08, 0, 659.25);
        playTone(880.0, 0.16, "triangle", 0.09, 0.065);
      },
      gift() {
        [523.25, 659.25, 783.99, 987.77].forEach((f, idx) => {
          playTone(f, 0.24, "triangle", 0.085, idx * 0.045);
        });
      },
      uncheck() {
        playTone(392.0, 0.11, "sine", 0.065, 0, 293.66);
      },
      step(progress = 1) {
        const freq = PENTATONIC[Math.min(progress, PENTATONIC.length - 1)];
        playTone(140, 0.045, "sine", 0.06, 0, 82);
        playTone(freq, 0.18, "triangle", 0.095, 0.01);
      },
      celebrate() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
          playTone(f, 0.38, "triangle", 0.1, idx * 0.058);
        });
      },
      click() { playTone(480, 0.05, "sine", 0.04, 0); },
    };
  })();

  // ===== 2. Background Music Controller =====
  const BGM = (() => {
    const volumeKey = "pp_bgm_volume";
    const trackKey = "pp_bgm_track";
    const TRACKS = [
      { id: "winter", title: "Jingle Bells (Êm dịu)", mood: "Giáng Sinh", src: "audio/bgm-winter.mp3" },
      { id: "wish", title: "Điều Ước Đêm Đông", mood: "Giáng Sinh", src: "audio/bgm-wish.mp3" },
      { id: "reflections", title: "Phản Chiếu Mùa Đông", mood: "Thư giãn", src: "audio/bgm-reflections.mp3" },
      { id: "bossa", title: "Bossa Quán Nhỏ", mood: "Chill", src: "audio/bgm-bossa.mp3" },
      { id: "carefree", title: "Ngày Nắng Nhẹ", mood: "Vui tươi", src: "audio/bgm-carefree.mp3" },
    ];
    const stored = localStorage.getItem(volumeKey);
    const savedVolume = stored === null ? NaN : Number(stored);
    let volume = Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 1 ? savedVolume : 0.35;
    const savedTrack = localStorage.getItem(trackKey);
    let currentIndex = Math.max(0, TRACKS.findIndex((t) => t.id === savedTrack));
    let audio = null;
    let playing = false;
    let fadeRaf = 0;
    const listeners = new Set();

    function notify() {
      listeners.forEach((fn) => { try { fn(); } catch (_) {} });
    }

    function ensureAudio() {
      if (!audio) {
        audio = new Audio(TRACKS[currentIndex].src);
        audio.preload = "none";
        audio.volume = 0;
        audio.addEventListener("ended", () => {
          if (!playing) return;
          nextTrack();
        });
      }
      return audio;
    }

    function fadeVolume(target, durationMs, onDone) {
      cancelAnimationFrame(fadeRaf);
      const el = ensureAudio();
      const startVol = el.volume;
      const startTime = performance.now();
      function step(now) {
        const t = Math.min(1, (now - startTime) / durationMs);
        el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
        if (t < 1) fadeRaf = requestAnimationFrame(step);
        else if (onDone) onDone();
      }
      fadeRaf = requestAnimationFrame(step);
    }

    async function start() {
      const el = ensureAudio();
      const wantedSrc = TRACKS[currentIndex].src;
      if (!el.getAttribute("src") || el.getAttribute("src") !== wantedSrc) {
        el.setAttribute("src", wantedSrc);
        el.load();
      }
      playing = true;
      try {
        await el.play();
        fadeVolume(volume, 400);
        notify();
      } catch (err) {
        playing = false;
        notify();
        throw err;
      }
    }

    function stop() {
      playing = false;
      notify();
      if (!audio) return;
      const el = audio;
      fadeVolume(0, 320, () => {
        if (!playing) el.pause();
      });
    }

    async function selectTrack(id, autoPlay = true) {
      const idx = TRACKS.findIndex((t) => t.id === id);
      if (idx < 0) return TRACKS[currentIndex];
      const changed = idx !== currentIndex;
      currentIndex = idx;
      localStorage.setItem(trackKey, TRACKS[currentIndex].id);
      if (audio && changed) {
        audio.pause();
        audio.setAttribute("src", TRACKS[currentIndex].src);
        audio.currentTime = 0;
        audio.volume = 0;
        audio.load();
      }
      if (autoPlay || playing) await start();
      else notify();
      return TRACKS[currentIndex];
    }

    async function nextTrack() {
      const next = TRACKS[(currentIndex + 1) % TRACKS.length];
      return selectTrack(next.id, true);
    }

    return {
      isPlaying: () => playing,
      getVolume: () => volume,
      getTracks: () => TRACKS.slice(),
      getCurrentTrack: () => TRACKS[currentIndex],
      selectTrack,
      nextTrack,
      onChange(fn) { listeners.add(fn); },
      setVolume(value) {
        if (!Number.isFinite(value) || value < 0 || value > 1) return;
        volume = value;
        localStorage.setItem(volumeKey, String(value));
        if (audio && playing) {
          cancelAnimationFrame(fadeRaf);
          audio.volume = volume;
        }
      },
      async toggle() {
        if (playing) stop();
        else await start();
        return playing;
      },
    };
  })();

  // ===== 3. 60fps Canvas Physics Engine (Hearts, Chat Sparkles, Ink Rings & Snow) =====
  const CanvasFX = (() => {
    let canvas, ctx, width = 0, height = 0;
    const particles = [];
    let rafId = null;
    let winter = false;
    let flakes = [];
    let lastFrame = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const PALETTES = {
      stamp: ["#efc55a", "#ffe38e", "#469650", "#76d983", "#5bb8e8", "#fffdf5"],
      heart: ["#e85d75", "#ff8fa3", "#efc55a", "#ffe08c", "#f4976c", "#fffdf5"],
      chat:  ["#52b788", "#80ed99", "#64b5f6", "#efc55a", "#fffdf5"],
      winter: ["#fffdf5", "#efc55a", "#e56b81", "#cbe8fa", "#ffe19a"],
    };

    function init() {
      canvas = document.getElementById("fx-canvas");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
      motion.addEventListener("change", reconcileSnow);
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      reconcileSnow();
    }

    function reconcileSnow() {
      if (!ctx) return;
      const snowing = winter && !motion.matches;
      const count = Math.min(96, Math.max(44, Math.round(width / 14)));
      flakes = snowing ? Array.from({ length: count }, (_, i) => {
        const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          layer,
          radius: layer === 2 ? 4.2 + Math.random() * 2.4 : layer === 1 ? 2.2 + Math.random() * 1.6 : 1.2 + Math.random() * 1.1,
          speed: layer === 2 ? 32 + Math.random() * 20 : layer === 1 ? 20 + Math.random() * 16 : 12 + Math.random() * 10,
          drift: layer === 2 ? 20 : layer === 1 ? 14 : 8,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.85,
        };
      }) : [];
      if (motion.matches) particles.length = 0;
      if (flakes.length || particles.length) ensureRunning();
      else {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastFrame = 0;
        ctx.clearRect(0, 0, width, height);
      }
    }

    function setWinter(enabled) {
      if (winter === enabled) return;
      winter = enabled;
      reconcileSnow();
    }

    function drawCrystal(x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ex = Math.cos(a) * r;
        const ey = Math.sin(a) * r;
        ctx.moveTo(0, 0);
        ctx.lineTo(ex, ey);
        const bx = ex * 0.62;
        const by = ey * 0.62;
        const branch = r * 0.34;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.65) * branch, by + Math.sin(a + 0.65) * branch);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.65) * branch, by + Math.sin(a - 0.65) * branch);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawSnow(seconds, time) {
      ctx.save();
      const gust = Math.sin(time / 4800) * 9;
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.x += (gust + 6 + flake.drift * Math.sin(time / 1600 + flake.phase)) * seconds;
        flake.rot += flake.vrot * seconds;
        if (flake.y > height + 12) { flake.y = -12; flake.x = Math.random() * width; }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        if (flake.layer === 2) {
          ctx.globalAlpha = 0.8;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.3;
          ctx.lineCap = "round";
          drawCrystal(flake.x, flake.y, flake.radius, flake.rot);
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = flake.layer === 1 ? 0.82 : 0.55;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawStar(c, x, y, r, rot, color, alpha) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = Math.max(0, alpha);
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.36;
        const a = (Math.PI * i) / 4;
        if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      c.fill();
      c.restore();
    }

    function drawHeart(c, x, y, size, rot, color, alpha) {
      c.save();
      c.translate(x, y);
      c.rotate(rot * 0.25);
      c.scale(size / 10, size / 10);
      c.globalAlpha = Math.max(0, alpha);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, 3.5);
      c.bezierCurveTo(-5, -1.5, -10, 2.5, 0, 10);
      c.bezierCurveTo(10, 2.5, 5, -1.5, 0, 3.5);
      c.closePath();
      c.fill();
      c.restore();
    }

    function loop(time) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const seconds = lastFrame ? Math.min((time - lastFrame) / 1000, 0.04) : 0;
      lastFrame = time;
      if (flakes.length) drawSnow(seconds, time);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx + (p.sway ? Math.sin(time / 140 + p.phase) * p.sway : 0);
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.rot += p.vrot;
        p.life -= p.decay;

        if (p.life <= 0) { particles.splice(i, 1); continue; }
        if (p.kind === "ring") {
          p.r += p.vr;
          ctx.save();
          ctx.globalAlpha = p.life * 0.75;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.4 * p.life + 0.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === "heart") {
          drawHeart(ctx, p.x, p.y, p.r * (0.65 + p.life * 0.45), p.rot, p.color, p.life);
        } else if (p.kind === "star") {
          drawStar(ctx, p.x, p.y, p.r * (0.5 + p.life * 0.55), p.rot, p.color, p.life);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.roundRect(-p.r, -p.r * 0.48, p.r * 2, p.r * 0.96, 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (particles.length || flakes.length) rafId = requestAnimationFrame(loop);
      else {
        rafId = null;
        lastFrame = 0;
      }
    }

    function ensureRunning() {
      if (!rafId && ctx) rafId = requestAnimationFrame(loop);
    }

    function burst(x, y, opts = 18) {
      if (motion.matches) return;
      const count = typeof opts === "number" ? opts : (opts?.count ?? 18);
      const theme = typeof opts === "object" && opts?.theme ? opts.theme : (winter ? "winter" : "stamp");
      const palette = PALETTES[theme] || PALETTES.stamp;
      const ringColor = theme === "heart" ? "#ff8fa3" : theme === "chat" ? "#52b788" : "#efc55a";

      particles.push({
        kind: "ring", x, y, r: 6, vr: 3.4, vx: 0, vy: 0, gravity: 0, drag: 1, rot: 0, vrot: 0,
        color: ringColor, life: 1, decay: 0.048,
      });

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
        const speed = 2.4 + Math.random() * 5.4;
        let kind = i % 3 === 0 ? "confetti" : "star";
        if (theme === "heart" && i % 2 === 0) kind = "heart";
        if (theme === "chat" && i % 2 === 0) kind = "star";

        particles.push({
          kind,
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (theme === "heart" ? 3.1 : 2.3),
          gravity: theme === "heart" ? 0.09 : 0.15,
          drag: 0.962,
          sway: theme === "heart" ? 0.45 : 0,
          phase: Math.random() * Math.PI * 2,
          r: (kind === "heart" ? 6.5 : 4.6) + Math.random() * 4.2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.22,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.017 + Math.random() * 0.013,
        });
      }
      ensureRunning();
    }

    function celebration() {
      if (motion.matches) return;
      burst(width * 0.2, height * 0.34, { count: 26, theme: "stamp" });
      setTimeout(() => burst(width * 0.5, height * 0.22, { count: 34, theme: "heart" }), 110);
      setTimeout(() => burst(width * 0.8, height * 0.34, { count: 26, theme: "stamp" }), 220);
      setTimeout(() => burst(width * 0.5, height * 0.42, { count: 24, theme: "chat" }), 340);
    }

    return { init, burst, celebration, setWinter };
  })();

  window.PetitFX = { SFX, CanvasFX, BGM };
})();
