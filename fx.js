// PetitDaily v4 — Synthesized Web Audio Foley + 60fps Ambient Starsea, Cursor Stardust & Astral Burst Engine
(() => {
  // ===== 1. Web Audio Synthesizer (Astral Chimes, Tactile Seal Stamp, Chat & Gift) =====
  const SFX = (() => {
    let ctx = null;
    let enabled = localStorage.getItem("pp_sound_enabled") !== "false";
    let hoverIconSound = localStorage.getItem("pp_icon_hover_sound") !== "false";
    let combo = 0;
    let lastStampAt = 0;

    function getCtx() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }

    function tone(freq, duration, type = "sine", gainVal = 0.09, delay = 0, slideTo = null) {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isEnabled: () => enabled,
      isIconHoverEnabled: () => hoverIconSound,
      setEnabled(val) {
        enabled = Boolean(val);
        localStorage.setItem("pp_sound_enabled", String(enabled));
        window.PetitJigg?.syncVolume?.();
        if (enabled) this.click();
      },
      setIconHoverEnabled(val) {
        hoverIconSound = Boolean(val);
        localStorage.setItem("pp_icon_hover_sound", String(hoverIconSound));
        window.PetitJigg?.syncVolume?.();
        if (hoverIconSound && enabled) this.click();
      },
      toggleIconHover() {
        this.setIconHoverEnabled(!hoverIconSound);
        return hoverIconSound;
      },
      toggle() {
        this.setEnabled(!enabled);
        return enabled;
      },
      getCombo() {
        return combo;
      },
      check() {
        const nowMs = Date.now();
        combo = nowMs - lastStampAt < 3800 ? Math.min(combo + 1, 12) : 1;
        lastStampAt = nowMs;
        const semitone = Math.pow(2, ((combo - 1) * 1.5) / 12);
        // Crystal astral thump + shimmering fifth + octave sparkle
        tone(145, 0.075, "triangle", 0.12, 0, 74);
        tone(523.25 * semitone, 0.16, "sine", 0.095, 0.018);
        tone(783.99 * semitone, 0.24, "sine", 0.085, 0.065);
        tone(1046.5 * semitone, 0.22, "triangle", 0.045, 0.11);
        return combo;
      },
      step(stepIndex = 1) {
        const base = 440 * Math.pow(2, (stepIndex * 2) / 12);
        tone(135, 0.055, "triangle", 0.09, 0, 78);
        tone(base, 0.14, "sine", 0.085, 0.015, base * 1.12);
      },
      chat() {
        tone(587.33, 0.1, "sine", 0.08, 0, 659.25);
        tone(880, 0.15, "sine", 0.075, 0.065, 987.77);
      },
      gift() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, 0.22, i === 3 ? "triangle" : "sine", 0.075, i * 0.045);
        });
      },
      uncheck() {
        combo = 0;
        tone(440, 0.1, "sine", 0.06, 0, 293.66);
      },
      click() {
        tone(680, 0.045, "triangle", 0.045, 0, 820);
      },
      celebrate() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => {
          tone(n, 0.34, i % 2 === 0 ? "sine" : "triangle", 0.095, i * 0.07);
        });
      },
    };
  })();

  // ===== 2. Curated Local Ambient BGM Player (Zero External CDN Failures) =====
  const BGM = (() => {
    const TRACKS = [
      { id: "island_breeze", title: "Gió Sớm Trên Đảo Nhỏ", name: "Gió Sớm Trên Đảo Nhỏ", mood: "Tươi vui", src: "audio/bgm-carefree.mp3" },
      { id: "starsea_dream", title: "Ước Nguyện Biển Sao", name: "Ước Nguyện Biển Sao", mood: "Mơ màng", src: "audio/bgm-wish.mp3" },
      { id: "cozy_tea", title: "Quán Trà Chiều Cuối Tuần", name: "Quán Trà Chiều Cuối Tuần", mood: "Ấm áp", src: "audio/bgm-bossa.mp3" },
      { id: "luca_sprout", title: "Mặt Hồ Phản Chiếu Ánh Sao", name: "Mặt Hồ Phản Chiếu Ánh Sao", mood: "Êm dịu", src: "audio/bgm-reflections.mp3" },
      { id: "winter_chime", title: "Đêm Tuyết Đầu Mùa", name: "Đêm Tuyết Đầu Mùa", mood: "Lễ hội", src: "audio/bgm-winter.mp3" },
    ];
    const volumeKey = "pp_bgm_volume";
    const trackKey = "pp_bgm_track";
    let audio = null;
    let playing = false;
    let fadeRaf = null;
    const savedVolume = parseFloat(localStorage.getItem(volumeKey) ?? "0.35");
    let volume = Number.isFinite(savedVolume) ? Math.min(1, Math.max(0, savedVolume)) : 0.35;
    let currentIndex = Math.max(0, TRACKS.findIndex((t) => t.id === localStorage.getItem(trackKey)));
    const listeners = new Set();

    function notify() {
      const state = { playing, track: TRACKS[currentIndex], volume };
      listeners.forEach((fn) => { try { fn(state); } catch (_) {} });
    }

    function ensureAudio() {
      if (!audio) {
        audio = new Audio();
        audio.preload = "none";
        audio.loop = true;
        audio.volume = 0;
        audio.src = TRACKS[currentIndex].src;
        audio.addEventListener("error", () => {
          const next = (currentIndex + 1) % TRACKS.length;
          if (next !== currentIndex) selectTrack(TRACKS[next].id, playing);
        });
      }
      return audio;
    }

    function fadeVolume(target, ms = 450, onDone) {
      if (!audio) return;
      cancelAnimationFrame(fadeRaf);
      const from = audio.volume;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / ms);
        audio.volume = Math.max(0, Math.min(1, from + (target - from) * p));
        if (p < 1) fadeRaf = requestAnimationFrame(step);
        else if (onDone) onDone();
      };
      fadeRaf = requestAnimationFrame(step);
    }

    async function start() {
      const el = ensureAudio();
      if (!el.getAttribute("src")) el.src = TRACKS[currentIndex].src;
      try {
        await el.play();
        playing = true;
        fadeVolume(volume, 500);
        notify();
        return true;
      } catch (_) {
        playing = false;
        notify();
        return false;
      }
    }

    function stop() {
      if (!audio) { playing = false; notify(); return; }
      playing = false;
      notify();
      const el = audio;
      fadeVolume(0, 320, () => { if (!playing) el.pause(); });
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

  // ===== 3. 60fps Starsea Canvas Engine (Ambient Constellation Motes, Cursor Trail, Bursts & Snow) =====
  const CanvasFX = (() => {
    let canvas, ctx, width = 0, height = 0;
    const particles = [];
    let ambientStars = [];
    let flakes = [];
    let rafId = null;
    let winter = false;
    let lastFrame = 0;
    let pointerX = -999;
    let pointerY = -999;
    let lastPointerWakeAt = performance.now();
    let lastTrailAt = 0;
    let lastTrailX = -999;
    let lastTrailY = -999;
    const IDLE_SLEEP_MS = 4500;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const PALETTES = {
      stamp:    ["#38bdf8", "#6366f1", "#10b981", "#fbbf24", "#c084fc", "#ffffff"],
      heart:    ["#f43f5e", "#fb7185", "#fda4af", "#fbbf24", "#e879f9", "#ffffff"],
      chat:     ["#10b981", "#34d399", "#38bdf8", "#818cf8", "#fde68a", "#ffffff"],
      winter:   ["#ffffff", "#bae6fd", "#7dd3fc", "#fde68a", "#fda4af"],
      cryo:     ["#7dd3fc", "#38bdf8", "#bae6fd", "#93c5fd", "#ffffff"],
      pyro:     ["#fb7185", "#f97316", "#fdba74", "#fda4af", "#fde68a"],
      geo:      ["#fbbf24", "#f59e0b", "#fde68a", "#eab308", "#fffbeb"],
      dendro:   ["#34d399", "#10b981", "#6ee7b7", "#a7f3d0", "#fde68a"],
      electro:  ["#a78bfa", "#8b5cf6", "#c4b5fd", "#e879f9", "#f5d0fe"],
      anemo:    ["#5eead4", "#2dd4bf", "#99f6e4", "#a7f3d0", "#ffffff"],
      hydro:    ["#60a5fa", "#3b82f6", "#93c5fd", "#bae6fd", "#ffffff"],
      sakura:   ["#f472b6", "#ec4899", "#fbcfe8", "#fda4af", "#ffffff"],
      abyss:    ["#818cf8", "#6366f1", "#fbbf24", "#38bdf8", "#e0e7ff"],
      celestia: ["#fde68a", "#f472b6", "#38bdf8", "#c084fc", "#ffffff"],
      solaris:  ["#fb923c", "#f59e0b", "#fde68a", "#fdba74", "#fffbeb"],
      lunar:    ["#a5b4fc", "#818cf8", "#c7d2fe", "#fde68a", "#ffffff"],
    };

    function isDarkTheme() {
      return document.documentElement.dataset.theme === "dark";
    }

    function init() {
      canvas = document.getElementById("fx-canvas");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
      motion.addEventListener("change", reconcileAmbient);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          cancelAnimationFrame(rafId);
          rafId = null;
          lastFrame = 0;
        } else {
          reconcileAmbient();
        }
      });

      window.addEventListener("pointermove", (e) => {
        pointerX = e.clientX;
        pointerY = e.clientY;
        lastPointerWakeAt = performance.now();
        if (motion.matches || e.pointerType === "touch") return;
        ensureRunning();
        const now = lastPointerWakeAt;
        const dist = Math.hypot(e.clientX - lastTrailX, e.clientY - lastTrailY);
        if (now - lastTrailAt > 48 && dist > 30 && particles.length < 96) {
          lastTrailAt = now;
          lastTrailX = e.clientX;
          lastTrailY = e.clientY;
          const dark = isDarkTheme();
          const trailColors = dark
            ? ["#fde68a", "#7dd3fc", "#c4b5fd", "#ffffff"]
            : ["#3b82f6", "#8b5cf6", "#f59e0b", "#0ea5e9"];
          particles.push({
            kind: "star",
            x: e.clientX + (Math.random() - 0.5) * 8,
            y: e.clientY + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 0.7,
            vy: -0.45 - Math.random() * 0.65,
            gravity: -0.01,
            drag: 0.98,
            sway: 0.15,
            phase: Math.random() * Math.PI * 2,
            r: 2.6 + Math.random() * 2.4,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 0.12,
            color: trailColors[Math.floor(Math.random() * trailColors.length)],
            life: 0.85,
            decay: 0.032,
          });
          ensureRunning();
        }
      }, { passive: true });
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      reconcileAmbient();
    }

    function reconcileAmbient() {
      if (!ctx) return;
      if (motion.matches || document.hidden) {
        ambientStars = [];
        flakes = [];
        particles.length = 0;
        cancelAnimationFrame(rafId);
        rafId = null;
        lastFrame = 0;
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const starCount = Math.min(20, Math.max(10, Math.round((width * height) / 72000)));
      ambientStars = Array.from({ length: starCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: i % 5 === 0 ? 3.4 + Math.random() * 1.8 : 1.6 + Math.random() * 1.5,
        vy: -6 - Math.random() * 11,
        vx: (Math.random() - 0.5) * 6,
        phase: Math.random() * Math.PI * 2,
        sparkle: i % 3 === 0,
        hueIdx: i % 4,
      }));

      const snowCount = winter ? Math.min(88, Math.max(40, Math.round(width / 15))) : 0;
      flakes = snowCount ? Array.from({ length: snowCount }, (_, i) => {
        const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          layer,
          radius: layer === 2 ? 4.2 + Math.random() * 2.2 : layer === 1 ? 2.2 + Math.random() * 1.5 : 1.2 + Math.random() * 1,
          speed: layer === 2 ? 32 + Math.random() * 18 : layer === 1 ? 20 + Math.random() * 14 : 12 + Math.random() * 10,
          drift: layer === 2 ? 20 : layer === 1 ? 14 : 8,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.85,
        };
      }) : [];

      ensureRunning();
    }

    function setWinter(enabled) {
      if (winter === enabled) return;
      winter = enabled;
      reconcileAmbient();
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

    function drawStar(c, x, y, r, rot, color, alpha) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = Math.max(0, alpha);
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.3;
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

    function drawAmbientStarsea(seconds, time) {
      if (!ambientStars.length) return;
      const dark = isDarkTheme();
      const colors = dark
        ? ["#fde68a", "#7dd3fc", "#c4b5fd", "#bae6fd"]
        : ["#3b82f6", "#8b5cf6", "#f59e0b", "#06b6d4"];
      const lineStroke = dark ? "rgba(147, 197, 253, 0.16)" : "rgba(79, 70, 229, 0.11)";

      for (const s of ambientStars) {
        s.y += s.vy * seconds;
        s.x += (s.vx + Math.sin(time / 1800 + s.phase) * 5) * seconds;
        if (s.y < -12) { s.y = height + 12; s.x = Math.random() * width; }
        if (s.x < -12) s.x = width + 12;
        if (s.x > width + 12) s.x = -12;

        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time / 900 + s.phase));
        const alpha = dark ? pulse * 0.65 : pulse * 0.42;
        const col = colors[s.hueIdx];

        // Subtle interactive constellation thread to nearby cursor
        const distToCursor = Math.hypot(s.x - pointerX, s.y - pointerY);
        if (distToCursor < 145) {
          ctx.save();
          ctx.strokeStyle = lineStroke;
          ctx.globalAlpha = (1 - distToCursor / 145) * 0.85;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(pointerX, pointerY);
          ctx.stroke();
          ctx.restore();
        }

        if (s.sparkle) {
          drawStar(ctx, s.x, s.y, s.r * (0.85 + pulse * 0.35), time / 2600 + s.phase, col, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    function drawSnow(seconds, time) {
      ctx.save();
      const gust = Math.sin(time / 4800) * 9;
      const snowCol = isDarkTheme() ? "#ffffff" : "#60a5fa";
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.x += (gust + 6 + flake.drift * Math.sin(time / 1600 + flake.phase)) * seconds;
        flake.rot += flake.vrot * seconds;
        if (flake.y > height + 12) { flake.y = -12; flake.x = Math.random() * width; }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        if (flake.layer === 2) {
          ctx.globalAlpha = 0.78;
          ctx.strokeStyle = snowCol;
          ctx.lineWidth = 1.3;
          ctx.lineCap = "round";
          drawCrystal(flake.x, flake.y, flake.radius, flake.rot);
        } else {
          ctx.fillStyle = snowCol;
          ctx.globalAlpha = flake.layer === 1 ? 0.78 : 0.48;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function loop(time) {
      if (!ctx || document.hidden) { rafId = null; return; }
      ctx.clearRect(0, 0, width, height);
      const seconds = lastFrame ? Math.min((time - lastFrame) / 1000, 0.04) : 0.016;
      lastFrame = time;

      drawAmbientStarsea(seconds, time);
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
          ctx.globalAlpha = p.life * 0.78;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.4 * p.life + 0.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === "diamond-ring") {
          p.r += p.vr;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4 + (1 - p.life) * 0.45);
          ctx.globalAlpha = p.life * 0.85;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2 * p.life + 0.5;
          ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2);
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
          ctx.roundRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9, 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const pointerActive = (time - lastPointerWakeAt) < IDLE_SLEEP_MS;
      if (particles.length || flakes.length || (ambientStars.length && pointerActive)) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
        lastFrame = 0;
      }
    }

    function ensureRunning() {
      lastPointerWakeAt = performance.now();
      if (!rafId && ctx && !document.hidden) rafId = requestAnimationFrame(loop);
    }

    function burst(x, y, opts = 20) {
      if (motion.matches) return;
      const count = typeof opts === "number" ? opts : (opts?.count ?? 20);
      const theme = typeof opts === "object" && opts?.theme ? opts.theme : (winter ? "winter" : "stamp");
      const palette = PALETTES[theme] || PALETTES.stamp;
      const RING_COLORS = {
        heart: "#fb7185",
        chat: "#34d399",
        cryo: "#38bdf8",
        pyro: "#fb7185",
        geo: "#f59e0b",
        dendro: "#10b981",
        electro: "#a78bfa",
        anemo: "#2dd4bf",
        hydro: "#3b82f6",
        sakura: "#f472b6",
        abyss: "#818cf8",
        celestia: "#fbbf24",
        solaris: "#f97316",
        lunar: "#818cf8",
      };
      const ringColor = RING_COLORS[theme] || "#38bdf8";

      // Expanding circle + rotating astral diamond shockwave
      particles.push({
        kind: "ring", x, y, r: 5, vr: 3.6, vx: 0, vy: 0, gravity: 0, drag: 1, rot: 0, vrot: 0,
        color: ringColor, life: 1, decay: 0.045,
      });
      particles.push({
        kind: "diamond-ring", x, y, r: 4, vr: 2.5, vx: 0, vy: 0, gravity: 0, drag: 1, rot: 0, vrot: 0,
        color: "#fbbf24", life: 1, decay: 0.04,
      });

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
        const speed = 2.6 + Math.random() * 5.8;
        let kind = i % 4 === 0 ? "confetti" : "star";
        if (theme === "heart" && i % 2 === 0) kind = "heart";

        particles.push({
          kind,
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (theme === "heart" ? 3.2 : 2.4),
          gravity: theme === "heart" ? 0.085 : 0.14,
          drag: 0.962,
          sway: theme === "heart" ? 0.45 : 0.12,
          phase: Math.random() * Math.PI * 2,
          r: (kind === "heart" ? 6.8 : 5.2) + Math.random() * 4.4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.24,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.016 + Math.random() * 0.012,
        });
      }
      ensureRunning();
    }

    function celebration() {
      if (motion.matches) return;
      burst(width * 0.2, height * 0.34, { count: 28, theme: "stamp" });
      setTimeout(() => burst(width * 0.5, height * 0.22, { count: 36, theme: "heart" }), 110);
      setTimeout(() => burst(width * 0.8, height * 0.34, { count: 28, theme: "stamp" }), 220);
      setTimeout(() => burst(width * 0.5, height * 0.42, { count: 26, theme: "chat" }), 340);
    }

    return { init, burst, celebration, setWinter };
  })();

  window.PetitFX = { SFX, CanvasFX, BGM };
})();
