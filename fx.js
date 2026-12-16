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

  // ===== 2. 60fps HTML5 Canvas Physics Confetti & Starburst Engine =====
  const CanvasFX = (() => {
    let canvas, ctx, width = 0, height = 0;
    const particles = [];
    let rafId = null;

    function init() {
      canvas = document.getElementById("fx-canvas");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

    function loop() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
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
      if (particles.length > 0) rafId = requestAnimationFrame(loop);
      else rafId = null;
    }

    function ensureRunning() {
      if (!rafId && ctx) rafId = requestAnimationFrame(loop);
    }

    const PALETTE = ["#f5cd56", "#ffe484", "#4cae5d", "#6fe683", "#38bdf8", "#ff9e7d", "#ffffff"];

    function burst(x, y, count = 20) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
          color: PALETTE[i % PALETTE.length],
          life: 1,
          decay: 0.018 + Math.random() * 0.014,
        });
      }
      ensureRunning();
    }

    function celebration() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      burst(width * 0.22, height * 0.32, 28);
      setTimeout(() => burst(width * 0.5, height * 0.22, 34), 120);
      setTimeout(() => burst(width * 0.78, height * 0.32, 28), 240);
    }

    return { init, burst, celebration };
  })();

  window.PetitFX = { SFX, CanvasFX };
})();
