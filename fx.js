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
    const stored = localStorage.getItem(volumeKey);
    const savedVolume = stored === null ? NaN : Number(stored);
    let volume = Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 1 ? savedVolume : 0.35;
    let context, master, session;
    const fade = 0.6;
    const beat = 60 / 76;
    const bars = [
      { chord: [48, 55, 64], notes: [[0, 72], [1, 76], [2.5, 79]] },
      { chord: [45, 52, 60], notes: [[0, 81], [1.5, 79], [3, 76]] },
      { chord: [41, 48, 57], notes: [[0, 72], [2, 74], [3, 76]] },
      { chord: [43, 50, 59], notes: [[0.5, 79], [2, 74]] },
      { chord: [48, 55, 64], notes: [[0, 72], [1.5, 76], [2.5, 79]] },
      { chord: [45, 52, 60], notes: [[0, 81], [2, 84], [3, 81]] },
      { chord: [41, 48, 57], notes: [[0, 79], [1.5, 76], [3, 74]] },
      { chord: [43, 50, 59], notes: [[0, 74], [2, 67]] },
    ];
    const hz = (note) => 440 * 2 ** ((note - 69) / 12);

    function voice(bus, type, frequency, start, attack, length, level) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(level, start + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(envelope).connect(bus);
      oscillator.start(start);
      oscillator.stop(start + length);
    }

    function schedule(current) {
      const now = context.currentTime;
      if (current.time < now) current.time = now + 0.04;
      while (current.time <= now + 0.16) {
        const bar = bars[current.index];
        const barStart = current.time;
        bar.chord.forEach((note) => voice(current.bus, "sine", hz(note), barStart, 0.58, beat * 4.5, 0.11));
        bar.notes.forEach(([offset, note]) => {
          const start = barStart + offset * beat;
          voice(current.bus, "sine", hz(note), start, 0.018, 1.6, 0.19);
          voice(current.bus, "sine", hz(note) * 2, start, 0.01, 0.62, 0.045);
          voice(current.bus, "sine", hz(note) * 3, start, 0.01, 0.32, 0.015);
        });
        current.index = (current.index + 1) % bars.length;
        current.time = barStart + beat * 4;
      }
    }

    async function start() {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) throw new Error("Web Audio is unavailable.");
        context = new Audio();
        master = context.createGain();
        master.gain.value = volume;
        master.connect(context.destination);
      }
      await context.resume();
      const now = context.currentTime;
      const bus = context.createGain();
      bus.connect(master);
      bus.gain.setValueAtTime(0, now);
      bus.gain.linearRampToValueAtTime(1, now + fade);
      const current = { bus, index: 0, time: now + 0.05, started: now, timer: 0 };
      session = current;
      schedule(current);
      current.timer = setInterval(() => schedule(current), 50);
    }

    function stop() {
      const current = session;
      session = null;
      clearInterval(current.timer);
      const now = context.currentTime;
      current.bus.gain.cancelScheduledValues(now);
      current.bus.gain.setValueAtTime(Math.min(1, (now - current.started) / fade), now);
      current.bus.gain.linearRampToValueAtTime(0, now + fade);
      // Disconnect on the audio clock, even if timers are throttled in the background.
      const cleanup = context.createConstantSource();
      cleanup.onended = () => current.bus.disconnect();
      cleanup.start();
      cleanup.stop(now + fade);
    }

    return {
      isPlaying: () => Boolean(session),
      getVolume: () => volume,
      setVolume(value) {
        if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError("Music volume must be between 0 and 1.");
        volume = value;
        localStorage.setItem(volumeKey, String(value));
        if (master) master.gain.setTargetAtTime(value, context.currentTime, 0.05);
      },
      async toggle() {
        if (session) stop();
        else await start();
        return Boolean(session);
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
      flakes = snowing ? Array.from({ length: Math.min(52, Math.max(24, Math.round(width / 23))) }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.8 + Math.random() * 1.6,
        speed: 16 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2,
        crystal: i % 7 === 0,
      })) : [];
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

    function drawSnow(seconds, time) {
      ctx.save();
      ctx.fillStyle = "#fffdf5";
      ctx.strokeStyle = "#fffdf5";
      ctx.lineWidth = 0.8;
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.x += (6 + 12 * Math.sin(time / 1700 + flake.phase)) * seconds;
        if (flake.y > height + 8) flake.y = -8;
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;
        ctx.globalAlpha = 0.25 + flake.radius * 0.15;
        ctx.beginPath();
        if (flake.crystal) {
          for (let i = 0; i < 3; i++) {
            const angle = i * Math.PI / 3;
            const dx = Math.cos(angle) * (flake.radius + 1.5);
            const dy = Math.sin(angle) * (flake.radius + 1.5);
            ctx.moveTo(flake.x - dx, flake.y - dy);
            ctx.lineTo(flake.x + dx, flake.y + dy);
          }
          ctx.stroke();
        } else {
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
