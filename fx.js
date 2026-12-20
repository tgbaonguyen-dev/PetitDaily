(() => {
  // ===== 1. Procedural Cozy Web Audio SFX =====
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

    function playTone(freq, duration = 0.2, type = "triangle", gainPeak = 0.1, delay = 0) {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        localStorage.setItem("pp_sfx_enabled", String(enabled));
        if (enabled) playTone(659.25, 0.14, "sine", 0.09);
        return enabled;
      },
      check() {
        const freq = PENTATONIC[comboIndex % PENTATONIC.length];
        comboIndex++;
        clearTimeout(comboTimer);
        comboTimer = setTimeout(() => { comboIndex = 0; }, 2200);
        playTone(freq, 0.2, "triangle", 0.11, 0);
        playTone(freq * 1.5, 0.15, "sine", 0.05, 0.04);
      },
      uncheck() { playTone(349.23, 0.12, "sine", 0.07, 0); },
      step(progress = 1) {
        const freq = PENTATONIC[Math.min(progress, PENTATONIC.length - 1)];
        playTone(freq, 0.16, "triangle", 0.09, 0);
      },
      celebrate() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          playTone(f, 0.36, "triangle", 0.1, idx * 0.065);
        });
      },
      click() { playTone(466.16, 0.055, "sine", 0.04, 0); },
    };
  })();

  // Music-box notes and pad chords share an audio-clock lookahead.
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
      if (autoPlay || playing) {
        await start();
      } else {
        notify();
      }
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
        if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError("Music volume must be between 0 and 1.");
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

  // ===== 2. 60fps HTML5 Canvas Physics Confetti & Starburst Engine =====
  const CanvasFX = (() => {
    let canvas, ctx, width = 0, height = 0;
    const particles = [];
    let rafId = null;
    let winter = false;
    let flakes = [];
    let lastFrame = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
      const count = Math.min(105, Math.max(48, Math.round(width / 13)));
      flakes = snowing ? Array.from({ length: count }, (_, i) => {
        const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0; // 0=far, 1=mid, 2=foreground crystal
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          layer,
          radius: layer === 2 ? 4.4 + Math.random() * 2.8 : layer === 1 ? 2.4 + Math.random() * 1.8 : 1.3 + Math.random() * 1.2,
          speed: layer === 2 ? 34 + Math.random() * 22 : layer === 1 ? 22 + Math.random() * 18 : 13 + Math.random() * 12,
          drift: layer === 2 ? 22 : layer === 1 ? 15 : 9,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.9,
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
        // Tiny crystalline V-branch at 62% along each arm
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
      const gust = Math.sin(time / 4800) * 10;
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.x += (gust + 7 + flake.drift * Math.sin(time / 1600 + flake.phase)) * seconds;
        flake.rot += flake.vrot * seconds;
        if (flake.y > height + 12) { flake.y = -12; flake.x = Math.random() * width; }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        if (flake.layer === 2) {
          ctx.globalAlpha = 0.82;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.35;
          ctx.lineCap = "round";
          ctx.shadowColor = "rgba(56, 130, 196, 0.55)";
          ctx.shadowBlur = 4;
          drawCrystal(flake.x, flake.y, flake.radius, flake.rot);
        } else {
          ctx.shadowColor = "rgba(56, 130, 196, 0.42)";
          ctx.shadowBlur = flake.layer === 1 ? 4 : 2;
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = flake.layer === 1 ? 0.85 : 0.6;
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

    function loop(time) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const seconds = lastFrame ? Math.min((time - lastFrame) / 1000, 0.04) : 0;
      lastFrame = time;
      if (flakes.length) drawSnow(seconds, time);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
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
          ctx.globalAlpha = p.life * 0.72;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === "star") {
          drawStar(ctx, p.x, p.y, p.r * (0.5 + p.life * 0.5), p.rot, p.color, p.life);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.r, -p.r * 0.52, p.r * 2, p.r * 1.04);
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

    const PALETTE = ["#f5cd56", "#ffe484", "#4cae5d", "#6fe683", "#38bdf8", "#ff9e7d", "#ffffff"];

    const WINTER_PALETTE = ["#fffdf5", "#f0c865", "#d36c85", "#dceffa", "#ffe19a", "#b84256"];

    function burst(x, y, count) {
      if (motion.matches) return;
      const palette = winter ? WINTER_PALETTE : PALETTE;
      particles.push({
        kind: "ring", x, y, r: 8, vr: 3, vx: 0, vy: 0, gravity: 0, drag: 1, rot: 0, vrot: 0,
        color: "#f5cd56", life: 1, decay: 0.044,
      });
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.5 + Math.random() * 5.2;
        particles.push({
          kind: i % 3 === 0 ? "confetti" : "star",
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.3,
          gravity: 0.16,
          drag: 0.965,
          r: 4.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.24,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.018 + Math.random() * 0.014,
        });
      }
      ensureRunning();
    }

    function celebration() {
      if (motion.matches) return;
      burst(width * 0.22, height * 0.32, 28);
      setTimeout(() => burst(width * 0.5, height * 0.22, 34), 120);
      setTimeout(() => burst(width * 0.78, height * 0.32, 28), 240);
    }

    return { init, burst, celebration, setWinter };
  })();

  window.PetitFX = { SFX, CanvasFX, BGM };
})();
