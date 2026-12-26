(() => {
  const {
    ICON_LIST,
    TONE_LIST,
    renderIcon,
    renderControl,
    isValidIconKey,
    isCustomImageIcon,
    getStickerSrc,
    findStickerKeyBySrc,
  } = window.PetitIcons;
  const { NEIGHBORS, STAGE_GROUPS, PRESET_TASKS, SERVER_REGIONS } = window.PetitCatalog;
  const ICON_KEYS = { has: (k) => isValidIconKey(k) };
  const TONE_KEYS = new Set(TONE_LIST.map(({ key }) => key));
  const PRESET_MAP = new Map(PRESET_TASKS.map((t) => [t.id, t]));
  const STAGE_MAP = new Map(STAGE_GROUPS.map((g) => [g.id, g]));
  const NEIGHBOR_MAP = new Map(NEIGHBORS.map((n) => [n.id, n]));

  const LEGACY_GROUP_MAP = {
    core: "planet",
    stars: "phone",
    shops: "planet",
    chill: "extra",
  };

  const STAR_PATH_4 = "M6 0L7.4 4.6L12 6L7.4 7.4L6 12L4.6 7.4L0 6L4.6 4.6Z";
  const STAR_PATH_8 = "M6 0L7.1 3.5L10.2 1.8L8.5 4.9L12 6L8.5 7.1L10.2 10.2L7.1 8.5L6 12L4.9 8.5L1.8 10.2L3.5 7.1L0 6L3.5 4.9L1.8 1.8L4.9 3.5Z";
  const STAR_SVG = `<svg viewBox="0 0 12 12" width="9" height="9" fill="currentColor" aria-hidden="true"><path d="${STAR_PATH_4}"/></svg>`;
  const GRIP_ICON = `<svg viewBox="0 0 16 16" class="ico-sm" fill="currentColor" stroke="none" aria-hidden="true">
    ${[3, 8, 13].map((y) => `<circle cx="5" cy="${y}" r="1.25"/><circle cx="11" cy="${y}" r="1.25"/>`).join("")}
  </svg>`;

  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
  const STORAGE_KEY = "petit_planet_daily_web_v1";
  const SYNC_CODE_KEY = "petit_planet_sync_code_v1";
  const COLLAPSED_KEY = "pp_collapsed_groups";
  const WINTER_KEY = "pp_christmas_enabled";
  const THEME_KEY = "pp_theme";
  const SKY_MODE_KEY = "pp_sky_mode";
  const PAGE_BG_KEY = "pp_custom_page_bg";
  const HERO_BG_KEY = "pp_custom_hero_bg";
  const EMPTY_PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const RELEASE_KEY = "pp_seen_release";
  const APP_RELEASE = "2026.12.26.v5";

  const SKY_MODES = ["auto", "dawn", "day", "sunset", "night"];
  const SKY_META = {
    dawn:   { key: "dawn",   label: "Bình minh", icon: "sunrise" },
    day:    { key: "day",    label: "Ban ngày",  icon: "sun" },
    sunset: { key: "sunset", label: "Hoàng hôn", icon: "sunset" },
    night:  { key: "night",  label: "Đêm sao",   icon: "moon" },
  };

  const WHATS_NEW_ITEMS = [
    {
      icon: "sticker:nb",
      tone: "peach",
      title: "Thẻ sưu tầm Hàng Xóm 12 chủ đề & đổi số thứ tự",
      desc: "Chọn 12 giao diện hoa văn nguyên tố riêng cho từng thẻ, bấm #01..#11 để đổi vị trí thẻ và đặt tên gọi riêng cho từng Hàng Xóm.",
    },
    {
      icon: "sticker:teapot",
      tone: "gold",
      title: "Kho 47 nhãn dán Petit Planet & tải sticker riêng",
      desc: "Bổ sung 16 nhãn dán vẽ mới cùng 31 sticker gốc và 56 icon động Jiggicons; hỗ trợ nút + Tải ảnh làm biểu tượng riêng.",
    },
    {
      icon: "sticker:telescope",
      tone: "sky",
      title: "Kéo thả trực tiếp GSAP Flip & bỏ viền icon cũ",
      desc: "Kéo đổi vị trí Task và Mục lớn trượt mượt theo thời gian thực, bỏ hộp viền quanh icon nhiệm vụ và cho đổi tên, đổi icon mọi mục.",
    },
    {
      icon: "sticker:planet_build",
      tone: "lavender",
      title: "Ảnh Đài Quan Sát, tắt tiếng rê icon & 5 nhạc nền",
      desc: "Hiển thị trọn vẹn ảnh Đài Quan Sát tự chọn, thêm nút tắt tiếng khi rê chuột qua icon và phát tức thì 5 bản nhạc nền nội bộ.",
    },
    {
      icon: "sticker:star",
      tone: "leaf",
      title: "Tối ưu khóa cứng 60/120 FPS & căn chỉnh toàn bộ popup",
      desc: "Loại bỏ các lớp làm mờ gây tụt khung hình khi cuộn, đóng khung popup 3 tầng gọn gàng không tràn viền trên mọi màn hình.",
    },
  ];

  let appState = null;
  let activeFilter = "all";
  let selectedNewGroup = "";
  let editingGroupId = null;
  let editingTaskId = null;
  let inspectingNeighborId = null;
  let collapsedGroups = new Set();
  let skyMode = localStorage.getItem(SKY_MODE_KEY) || "auto";
  if (!SKY_MODES.includes(skyMode)) skyMode = "auto";
  let toastTimer = null;
  let comboHideTimer = null;
  let syncCode = "";
  let cloudSyncTimer = null;
  let cloudUpload = Promise.resolve();
  const modalTriggers = new Map();
  let pendingResetMinutes = 300;
  let deleteConfirmTimer = null;
  let restoreConfirmTimer = null;
  let selectedCadence = "daily";
  let suppressCardClickUntil = 0;
  let suppressSectionClickUntil = 0;
  let renderedFpMax = 0;
  const displayedCounters = { pct: 0, footprints: 0 };
  const DEFAULT_HERO_TITLE = "Checklist Hằng Ngày Petit Planet";
  let layoutEpoch = 0;
  let stageVisibilityObserver = null;
  window.addEventListener("scroll", () => { layoutEpoch++; }, { passive: true });
  window.addEventListener("resize", () => { layoutEpoch++; }, { passive: true });

  const hasGsap = () => typeof window.gsap !== "undefined";
  const hasFlip = () => typeof window.Flip !== "undefined";
  const hasScrollTrigger = () => typeof window.ScrollTrigger !== "undefined";
  const hasAnime = () => typeof window.anime !== "undefined" && typeof window.anime.animate === "function";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = () => !window.matchMedia("(pointer: coarse)").matches;
  const isHttp = () => location.protocol === "http:" || location.protocol === "https:";

  function refreshIcons(root = document) {
    root.querySelectorAll("[data-ui-icon]").forEach((placeholder) => {
      const template = document.createElement("template");
      template.innerHTML = renderControl(placeholder.dataset.uiIcon, placeholder.className);
      const svg = template.content.firstElementChild;
      if (placeholder.id) svg.id = placeholder.id;
      if (placeholder.hidden) svg.setAttribute("hidden", "");
      placeholder.replaceWith(svg);
    });
  }

  // ===== Choreographed GSAP Motion Helpers =====
  function spawnFloatLabel(x, y, text) {
    if (reducedMotion()) return;
    const layer = document.getElementById("fx-layer");
    if (!layer) return;
    const el = document.createElement("div");
    el.className = "fx-float-text";
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y - 10}px`;
    layer.appendChild(el);
    if (hasGsap()) {
      const tl = gsap.timeline({ onComplete: () => el.remove() });
      tl.fromTo(
        el,
        { xPercent: -50, y: 6, scale: 0.6, rotation: (Math.random() - 0.5) * 8, autoAlpha: 0 },
        { y: -34, scale: 1, rotation: 0, autoAlpha: 1, duration: 0.36, ease: "back.out(2)" }
      ).to(el, { y: -54, autoAlpha: 0, scale: 0.92, duration: 0.24, ease: "power2.in" }, "+=0.14");
    } else {
      setTimeout(() => el.remove(), 680);
    }
  }

  function showComboBadge(comboCount) {
    const pill = document.getElementById("combo-pill");
    if (!pill || comboCount < 2) return;
    pill.textContent = `Combo x${comboCount}`;
    pill.hidden = false;
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(
        pill,
        { scale: 0.65, y: -6, rotation: -6 },
        { scale: 1, y: 0, rotation: 0, duration: 0.38, ease: "elastic.out(1.1, 0.45)", overwrite: true }
      );
    }
    clearTimeout(comboHideTimer);
    comboHideTimer = setTimeout(() => {
      if (hasGsap() && !reducedMotion()) {
        gsap.to(pill, {
          scale: 0.8,
          autoAlpha: 0,
          duration: 0.2,
          onComplete: () => {
            pill.hidden = true;
            gsap.set(pill, { clearProps: "all" });
          },
        });
      } else {
        pill.hidden = true;
      }
    }, 2400);
  }

  // ===== Anime.js v4.5.0 Tween Value Types Micro-Choreography =====
  function animeDrawConstellations() {
    if (!hasAnime() || reducedMotion()) return;
    const { animate, stagger, createDrawable, createSpring } = window.anime;
    const lines = document.querySelectorAll(".constellation-line");
    const nodes = document.querySelectorAll(".constellation-node");
    if (lines.length && createDrawable) {
      animate(createDrawable(lines), {
        draw: ["0 0", "0 1"],
        opacity: [0.06, 0.3],
        duration: 1200,
        delay: stagger(160),
        ease: "inOutQuart",
      });
    }
    if (nodes.length) {
      animate(nodes, {
        scale: [0, 1.35, 1],
        opacity: [0, 0.85, 0.62],
        delay: stagger(95, { start: 120 }),
        ease: createSpring ? createSpring({ stiffness: 260, damping: 14 }) : "outBack",
      });
    }
  }

  function animeStageShockwave(sourceCard) {
    if (!hasAnime() || reducedMotion() || !sourceCard) return;
    const { animate, stagger, createSpring } = window.anime;
    const dark = document.documentElement.dataset.theme === "dark";
    const restStarColor = dark ? "#d8c292" : "#93b4e8";
    const restBorder = dark ? "rgba(148, 185, 255, 0.15)" : "rgba(100, 132, 186, 0.18)";

    // 1. Relative ('+=90deg') + Color + Spring mechanical ratchet on clicked card's star pins or Drip-Card crown
    const ownStars = sourceCard.querySelectorAll(".c-star");
    const ownCrown = sourceCard.querySelector(".nb-star-crown-svg");
    if (ownStars.length) {
      animate(ownStars, {
        rotate: "+=90deg",
        scale: [1, 1.55, 1],
        color: [restStarColor, "#fbbf24", "#10b981", restStarColor],
        delay: stagger(32),
        ease: createSpring ? createSpring({ stiffness: 320, damping: 15 }) : "outBack",
      });
    } else if (ownCrown) {
      animate(ownCrown, {
        translateY: [0, -3, 0],
        scale: [1, 1.08, 1],
        ease: createSpring ? createSpring({ stiffness: 300, damping: 15 }) : "outBack",
      });
    }

    // 2. CSS Variable ('--pulse-glow') + Function-based Color shockwave across sibling cards in stage
    const stageBody = sourceCard.closest(".stage-body");
    if (!stageBody) return;
    const siblingCards = [...stageBody.querySelectorAll(".task-card, .neighbor-card")];
    const clickedIdx = Math.max(0, siblingCards.indexOf(sourceCard));
    const siblingFrames = siblingCards.map((c) => c.querySelector(".astral-frame")).filter(Boolean);
    if (siblingFrames.length > 1) {
      animate(siblingFrames, {
        "--pulse-glow": [0, 1, 0],
        borderColor: [
          restBorder,
          (_, i) => (i === clickedIdx ? "#10b981" : "#60a5fa"),
          restBorder,
        ],
        duration: 640,
        delay: stagger(52, { from: clickedIdx }),
        ease: "outCubic",
      });
    }
  }

  function animeMorphChapterStar(stageRow, completed) {
    if (!hasAnime() || reducedMotion() || !stageRow) return;
    const { animate, morphTo, createSpring } = window.anime;
    const starWrap = stageRow.querySelector(".chapter-star");
    const starPath = starWrap?.querySelector("path");
    if (!starWrap || !starPath) return;
    const targetPath = completed ? STAR_PATH_8 : STAR_PATH_4;
    if (morphTo) {
      const proxy = document.createElementNS("http://www.w3.org/2000/svg", "path");
      proxy.setAttribute("d", targetPath);
      animate(starPath, {
        d: morphTo(proxy),
        duration: 560,
        ease: "outQuart",
      });
    } else {
      starPath.setAttribute("d", targetPath);
    }
    animate(starWrap, {
      rotate: "+=0.25turn",
      scale: [1, 1.45, 1],
      color: completed ? ["#60a5fa", "#fbbf24", "#10b981"] : "#60a5fa",
      ease: createSpring ? createSpring({ stiffness: 280, damping: 14 }) : "outBack",
    });
  }

  function animeCascadeServerClocks() {
    if (!hasAnime() || reducedMotion()) return;
    const { animate, stagger, createSpring } = window.anime;
    const vals = document.querySelectorAll(".ticket-clock-cell .timer-value");
    if (!vals.length) return;
    animate(vals, {
      y: ["-0.38rem", "0rem"],
      opacity: [0.28, 1],
      delay: stagger(55),
      ease: createSpring ? createSpring({ stiffness: 300, damping: 18 }) : "outCubic",
    });
  }

  function animeFootprintsWave(reachedLap) {
    if (!hasAnime() || reducedMotion() || reachedLap < 1) return;
    const { animate, stagger, createSpring } = window.anime;
    const dots = [...document.querySelectorAll("#fp-nodes .fp-node")]
      .filter((n) => parseInt(n.dataset.lap, 10) <= reachedLap)
      .map((n) => n.querySelector(".fp-dot"))
      .filter(Boolean);
    if (!dots.length) return;
    animate(dots, {
      scale: (_, i, total) => [1, 1.1 + ((i + 1) / Math.max(1, total)) * 0.28, 1],
      rotate: ["-10deg", "0deg"],
      delay: stagger(36, { from: "first" }),
      ease: createSpring ? createSpring({ stiffness: 310, damping: 14 }) : "outBack",
    });
  }

  function animateRubberStamp(buttonEl, artEl = null) {
    if (!hasGsap() || reducedMotion() || !buttonEl) return;
    const isDiamond = buttonEl.classList.contains("stamp-btn") || buttonEl.classList.contains("step-stamp-btn");
    if (isDiamond) {
      gsap.fromTo(
        buttonEl,
        { scale: 1.48, rotation: -45 },
        { scale: 1, rotation: 45, duration: 0.48, ease: "elastic.out(1.15, 0.44)", overwrite: true }
      );
    } else {
      const tilt = (Math.random() - 0.5) * 14;
      gsap.fromTo(
        buttonEl,
        { scale: 1.36, rotation: tilt },
        { scale: 1, rotation: 0, duration: 0.44, ease: "elastic.out(1.15, 0.42)", overwrite: true }
      );
    }
    const hostCard = buttonEl.closest(".task-card, .neighbor-card");
    if (hostCard) animeStageShockwave(hostCard);
    const shimmer = hostCard?.querySelector(".ticket-shimmer");
    if (shimmer) {
      gsap.fromTo(
        shimmer,
        { xPercent: -140, opacity: 0.95 },
        { xPercent: 240, opacity: 0, duration: 0.68, ease: "power2.out", overwrite: true }
      );
    }
    const jiggBtn = buttonEl.querySelector("jigg-icon");
    if (jiggBtn?.play) jiggBtn.play();
    else {
      const svgPath = buttonEl.querySelector("svg path");
      if (svgPath) {
        gsap.fromTo(svgPath, { scale: 0.4, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.28, ease: "back.out(2.2)" });
      }
    }
    if (artEl) {
      artEl.querySelector?.("jigg-icon")?.play?.();
      gsap.fromTo(
        artEl,
        { y: -7, scale: 1.16, rotation: -7 },
        { y: 0, scale: 1, rotation: 0, duration: 0.48, ease: "elastic.out(1, 0.45)", overwrite: true }
      );
    }
  }

  function attachMagnetic(el, strength = 0.24) {
    if (!el || reducedMotion() || !hasGsap() || !finePointer()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.28, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.28, ease: "power3.out" });
    let cachedRect = null;
    let rectEpoch = -1;
    el.addEventListener("pointerenter", () => {
      cachedRect = el.getBoundingClientRect();
      rectEpoch = layoutEpoch;
    });
    el.addEventListener("pointermove", (e) => {
      if (!cachedRect || rectEpoch !== layoutEpoch) {
        cachedRect = el.getBoundingClientRect();
        rectEpoch = layoutEpoch;
      }
      const dx = (e.clientX - (cachedRect.left + cachedRect.width / 2)) * strength;
      const dy = (e.clientY - (cachedRect.top + cachedRect.height / 2)) * strength;
      xTo(dx);
      yTo(dy);
    });
    el.addEventListener("pointerleave", () => {
      cachedRect = null;
      gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
    });
  }

  function attach3DCardTilt(card, avatarSelector = null, maxDeg = 2.4) {
    if (reducedMotion() || !hasGsap() || !finePointer()) return;
    const rotX = gsap.quickTo(card, "rotationX", { duration: 0.34, ease: "power2.out" });
    const rotY = gsap.quickTo(card, "rotationY", { duration: 0.34, ease: "power2.out" });
    const liftY = gsap.quickTo(card, "y", { duration: 0.28, ease: "power2.out" });
    let cachedRect = null;
    let rectEpoch = -1;
    let tiltRaf = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    card.addEventListener("pointerenter", () => {
      if (document.body.classList.contains("is-dragging-card")) return;
      cachedRect = card.getBoundingClientRect();
      rectEpoch = layoutEpoch;
    });

    card.addEventListener("pointermove", (e) => {
      if (document.body.classList.contains("is-dragging-card")) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(() => {
        tiltRaf = 0;
        if (!cachedRect || rectEpoch !== layoutEpoch || cachedRect.width <= 0) {
          cachedRect = card.getBoundingClientRect();
          rectEpoch = layoutEpoch;
        }
        const r = cachedRect;
        if (r.width <= 0 || r.height <= 0) return;
        const px = Math.min(1, Math.max(0, (lastClientX - r.left) / r.width));
        const py = Math.min(1, Math.max(0, (lastClientY - r.top) / r.height));
        card.style.setProperty("--mx", `${Math.round(px * 100)}%`);
        card.style.setProperty("--my", `${Math.round(py * 100)}%`);
        card.style.setProperty("--foil-angle", `${Math.round(118 + (px - 0.5) * 44)}deg`);
        rotX((0.5 - py) * maxDeg * 2);
        rotY((px - 0.5) * maxDeg * 2);
        liftY(-1.8);
      });
    }, { passive: true });

    card.addEventListener("pointerleave", () => {
      if (tiltRaf) {
        cancelAnimationFrame(tiltRaf);
        tiltRaf = 0;
      }
      cachedRect = null;
      rotX(0);
      rotY(0);
      liftY(0);
    });

    if (avatarSelector) {
      const avatar = card.querySelector(avatarSelector);
      if (avatar) {
        card.addEventListener("pointerenter", () => {
          if (reducedMotion()) return;
          gsap.to(avatar, { y: -2.2, scale: 1.035, rotation: 0, duration: 0.3, ease: "power2.out", overwrite: "auto" });
        });
        card.addEventListener("pointerleave", () => {
          gsap.to(avatar, { y: 0, scale: 1, rotation: 0, duration: 0.32, ease: "power2.out", overwrite: "auto" });
        });
      }
    }
  }

  function movePillGlider(containerId, gliderId, activeSelector, animate = true) {
    const container = document.getElementById(containerId);
    const glider = document.getElementById(gliderId);
    const active = container?.querySelector(activeSelector);
    if (!container || !glider || !active) return;
    const x = active.offsetLeft;
    const y = active.offsetTop;
    const width = active.offsetWidth;
    const height = active.offsetHeight;
    if (width <= 0 || height <= 0) {
      container.classList.remove("is-gliding");
      return;
    }
    const hadBox = parseFloat(glider.style.width || "0") > 0;
    if (hasGsap() && animate && hadBox && !reducedMotion()) {
      container.classList.add("is-gliding");
      gsap.to(glider, {
        x,
        y,
        width,
        height,
        duration: 0.34,
        ease: "back.out(1.35)",
        overwrite: true,
        onComplete: () => container.classList.remove("is-gliding"),
      });
    } else {
      container.classList.remove("is-gliding");
      if (hasGsap()) gsap.set(glider, { x, y, width, height });
      else Object.assign(glider.style, { transform: `translate3d(${x}px, ${y}px, 0)`, width: `${width}px`, height: `${height}px` });
    }
  }

  let heroPlanetFloatTween = null;

  function initScrollChoreography() {
    if (!hasGsap() || !hasScrollTrigger() || reducedMotion()) return;
    ScrollTrigger.getAll().forEach((t) => t.kill());

    const beam = document.getElementById("scroll-star-beam");
    if (beam) {
      gsap.set(beam, { scaleX: 0, transformOrigin: "0% 50%" });
      gsap.to(beam, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.15,
        },
      });
    }
  }

  function playEntranceChoreography() {
    if (!hasGsap()) return;
    attachMagnetic(document.getElementById("planet-orrery"), 0.22);
    attachMagnetic(document.getElementById("btn-customize-list"), 0.16);

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      heroPlanetFloatTween = gsap.to(".orrery-planet-core", {
        y: -5,
        rotation: 3,
        duration: 3.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          initScrollChoreography();
          animeDrawConstellations();
        },
      });
      tl.from(".top-navbar", { y: -20, autoAlpha: 0, duration: 0.36 })
        .from(".observatory-passport", { y: 20, scale: 0.98, autoAlpha: 0, duration: 0.46, clearProps: "transform" }, "-=0.2")
        .from(".planet-orrery", { scale: 0.5, rotation: -26, autoAlpha: 0, duration: 0.58, ease: "back.out(1.75)" }, "-=0.32")
        .from(".stage-medallion", { scale: 0.55, rotation: -18, autoAlpha: 0, duration: 0.4, stagger: 0.07, ease: "back.out(1.65)", clearProps: "transform" }, "-=0.32")
        .from(".section-header", { y: 14, autoAlpha: 0, duration: 0.36, stagger: 0.06, clearProps: "transform" }, "<0.04")
        .from(".task-card, .neighbor-card", {
          y: 16,
          scale: 0.94,
          autoAlpha: 0,
          duration: 0.34,
          stagger: { each: 0.018, from: "start" },
          clearProps: "transform,opacity,visibility",
        }, "-=0.26");
    });
  }

  // ===== Realtime & Interactive Sky Phase =====
  function getAutoPhase(now) {
    const h = now.getHours();
    if (h >= 5 && h < 9) return SKY_META.dawn;
    if (h >= 9 && h < 17) return SKY_META.day;
    if (h >= 17 && h < 20) return SKY_META.sunset;
    return SKY_META.night;
  }

  function updateRealtimeClockAndSky(forceAnimate = false) {
    const phase = skyMode === "auto" ? getAutoPhase(new Date()) : (SKY_META[skyMode] || SKY_META.day);
    const hero = document.getElementById("hero-banner");
    if (hero) {
      hero.classList.remove("sky-dawn", "sky-day", "sky-sunset", "sky-night");
      hero.classList.add(`sky-${phase.key}`);
    }
    document.body.classList.remove("phase-dawn", "phase-day", "phase-sunset", "phase-night");
    document.body.classList.add(`phase-${phase.key}`);

    const labelWrap = document.getElementById("live-sky-label");
    if (labelWrap) {
      const suffix = skyMode === "auto" ? " · Tự động" : " · Thủ công";
      labelWrap.innerHTML = `<i data-ui-icon="${phase.icon}" class="ico-xs"></i><span>${phase.label}${suffix}</span>`;
      refreshIcons(labelWrap);
    }

    if (forceAnimate && hasGsap() && !reducedMotion()) {
      gsap.fromTo(".orrery-planet-img", { scale: 0.84, rotation: -18 }, { scale: 1, rotation: 0, duration: 0.48, ease: "back.out(1.8)" });
    }
  }

  // ===== Server Region & Reset Time Math =====
  function getEffectiveResetLocalMinutes(settings) {
    const regionId = settings?.server_region || "asia";
    const preset = SERVER_REGIONS.find((r) => r.id === regionId);
    if (!preset || preset.utcResetMinutes === null) {
      return ((settings?.reset_hour ?? 5) * 60 + (settings?.reset_minute ?? 0) + 1440) % 1440;
    }
    const offsetMinutes = -new Date().getTimezoneOffset();
    return ((preset.utcResetMinutes + offsetMinutes) % 1440 + 1440) % 1440;
  }

  function getGameDayString(date, settings) {
    const d = new Date(date.getTime());
    const curMins = d.getHours() * 60 + d.getMinutes();
    const rstMins = getEffectiveResetLocalMinutes(settings);
    if (curMins < rstMins) d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getGameWeekString(gameDayStr) {
    const d = new Date(`${gameDayStr}T00:00:00`);
    const day = d.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diffToMon);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const PRESET_LIST = window.PetitCardPresets?.PRESETS || [];
  const CARD_THEMES = Object.freeze([
    { key: "auto", label: "Mặc định", fill: "" },
    ...PRESET_LIST.map((p) => Object.freeze({ key: p.key, label: p.label, fill: p.swatch })),
  ]);
  const CARD_THEME_KEYS = new Set(CARD_THEMES.map((t) => t.key));

  function normalizeNeighborOrder(rawOrder) {
    const seen = new Set();
    const out = [];
    if (Array.isArray(rawOrder)) {
      rawOrder.forEach((id) => {
        if (NEIGHBOR_MAP.has(id) && !seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      });
    }
    NEIGHBORS.forEach((n) => {
      if (!seen.has(n.id)) {
        seen.add(n.id);
        out.push(n.id);
      }
    });
    return out;
  }

  function createDefaultNeighborsState() {
    const map = {};
    NEIGHBORS.forEach((n) => {
      map[n.id] = {
        active: Boolean(n.defaultActive),
        chat: false,
        gift: false,
        affinity: 1,
        memo: "",
        nickname: "",
        cardTheme: "auto",
      };
    });
    return map;
  }

  function normalizeNeighborsState(rawNeighbors) {
    const fresh = createDefaultNeighborsState();
    if (!rawNeighbors || typeof rawNeighbors !== "object") return fresh;
    NEIGHBORS.forEach((n) => {
      const entry = rawNeighbors[n.id];
      if (!entry || typeof entry !== "object") return;
      const aff = Number(entry.affinity);
      fresh[n.id] = {
        active: typeof entry.active === "boolean" ? entry.active : Boolean(n.defaultActive),
        chat: Boolean(entry.chat),
        gift: Boolean(entry.gift),
        affinity: Number.isFinite(aff) ? Math.min(7, Math.max(1, Math.round(aff))) : 1,
        memo: typeof entry.memo === "string" ? entry.memo.slice(0, 120) : "",
        nickname: typeof entry.nickname === "string" ? entry.nickname.trim().slice(0, 32) : "",
        cardTheme: CARD_THEME_KEYS.has(entry.cardTheme) ? entry.cardTheme : "auto",
      };
    });
    return fresh;
  }

  function getNeighborDisplayName(nb) {
    if (!nb) return "";
    const nick = appState?.neighbors?.[nb.id]?.nickname;
    return nick && nick.trim() ? nick.trim() : nb.name;
  }

  function defaultStageStickerKey(stageId) {
    const meta = STAGE_MAP.get(stageId);
    return (meta?.img && findStickerKeyBySrc(meta.img)) || meta?.icon || "sticker:star";
  }

  function createDefaultState() {
    const settings = { reset_hour: 5, reset_minute: 0, server_region: "asia", island_title: "" };
    const today = getGameDayString(new Date(), settings);
    return {
      version: 8,
      groups: STAGE_GROUPS.map((g) => ({
        id: g.id,
        label: g.label,
        tag: "",
        icon: defaultStageStickerKey(g.id),
        edited: false,
        custom: false,
      })),
      updated_at: Date.now(),
      current_game_day: today,
      current_game_week: getGameWeekString(today),
      streak_days: 0,
      last_completed_day: null,
      settings,
      footprints: { laps: 0, max_laps: 9 },
      neighbors: createDefaultNeighborsState(),
      neighbor_order: NEIGHBORS.map((n) => n.id),
      tasks: PRESET_TASKS.map((p) => ({
        id: p.id,
        title: p.title,
        note: p.note,
        group: p.group,
        icon: p.icon,
        tone: p.tone,
        priority: p.priority,
        completed: false,
        progress: 0,
        target: p.target,
        unit: p.unit,
        hidden: !p.enabled,
        custom: false,
      })),
    };
  }

  function migrateState(state) {
    if (!state || !Array.isArray(state.tasks)) throw new TypeError("Danh sách việc không hợp lệ.");
    const validId = (id) => typeof id === "string" && /^[a-z0-9_-]+$/i.test(id);

    const rawGroups = Array.isArray(state.groups) && state.groups.length > 0 ? state.groups : STAGE_GROUPS;
    const isLegacyGroups = rawGroups.some((g) => g && LEGACY_GROUP_MAP[g.id]);
    let groups;
    if (isLegacyGroups) {
      const customGroups = rawGroups
        .filter((g) => g && g.custom && validId(g.id) && !STAGE_MAP.has(g.id))
        .map((g) => ({
          id: g.id,
          label: String(g.label || "Chặng riêng").trim() || "Chặng riêng",
          icon: ICON_KEYS.has(g.icon) ? g.icon : "sparkles",
          custom: true,
        }));
      groups = [
        ...STAGE_GROUPS.map((g) => ({
          id: g.id,
          label: g.label,
          tag: "",
          icon: defaultStageStickerKey(g.id),
          edited: false,
          custom: false,
        })),
        ...customGroups,
      ];
    } else {
      groups = rawGroups
        .filter((g) => g && validId(g.id) && typeof g.label === "string" && g.label.trim())
        .map((g) => {
          const fallbackIcon = g.custom ? "sticker:star" : defaultStageStickerKey(g.id);
          const edited = Boolean(g.edited);
          return {
            id: g.id,
            label: g.label.trim(),
            tag: typeof g.tag === "string" ? g.tag.trim().slice(0, 20) : "",
            icon: edited && ICON_KEYS.has(g.icon) ? g.icon : (g.custom && ICON_KEYS.has(g.icon) ? g.icon : fallbackIcon),
            edited,
            custom: Boolean(g.custom),
          };
        });
      if (!groups.some((g) => g.id === "neighbors_stage")) {
        const nbStage = STAGE_MAP.get("neighbors_stage");
        groups.splice(Math.min(2, groups.length), 0, {
          id: nbStage.id,
          label: nbStage.label,
          tag: "",
          icon: defaultStageStickerKey("neighbors_stage"),
          edited: false,
          custom: false,
        });
      }
    }

    const groupIds = new Set(groups.map((g) => g.id));
    const legacyFp = state.tasks.find((t) => t && t.id === "daily_footprints");
    const maxLapsRaw = Number(state.footprints?.max_laps ?? legacyFp?.target ?? 9);
    const max_laps = Math.min(20, Math.max(1, Number.isFinite(maxLapsRaw) ? Math.round(maxLapsRaw) : 9));
    const lapsRaw = Number(state.footprints?.laps ?? legacyFp?.progress ?? 0);
    const laps = Math.min(max_laps, Math.max(0, Number.isFinite(lapsRaw) ? Math.round(lapsRaw) : 0));

    const existingMap = new Map();
    const customTasks = [];

    state.tasks.forEach((task) => {
      if (!task || !validId(task.id) || typeof task.title !== "string") return;
      if (task.id === "daily_footprints" || task.id === "neighbors") return;
      const mappedGroup = LEGACY_GROUP_MAP[task.group] || task.group;
      const safeGroup = groupIds.has(mappedGroup) ? mappedGroup : groups[0].id;
      if (PRESET_MAP.has(task.id)) {
        const preset = PRESET_MAP.get(task.id);
        const iconEdited = Boolean(task.iconEdited) || (Boolean(task.edited) && Boolean(getStickerSrc(task.icon) || (ICON_KEYS.has(task.icon) && task.icon !== preset.icon)));
        existingMap.set(task.id, {
          ...task,
          title: task.edited ? task.title : preset.title,
          note: task.edited ? task.note : preset.note,
          group: isLegacyGroups && !task.edited ? preset.group : safeGroup,
          icon: ICON_KEYS.has(task.icon) ? task.icon : preset.icon,
          iconEdited,
          tone: TONE_KEYS.has(task.tone) ? task.tone : preset.tone,
          target: task.edited ? task.target : preset.target,
          unit: task.edited ? task.unit : preset.unit,
          hidden: typeof task.hidden === "boolean" ? task.hidden : false,
          custom: false,
        });
      } else {
        customTasks.push({
          ...task,
          group: safeGroup,
          icon: ICON_KEYS.has(task.icon) ? task.icon : "sticker:star",
          iconEdited: true,
          tone: TONE_KEYS.has(task.tone) ? task.tone : "gold",
          hidden: Boolean(task.hidden),
          custom: true,
        });
      }
    });

    const mergedTasks = [];
    if (!isLegacyGroups && Number(state.version) >= 8) {
      state.tasks.forEach((t) => {
        if (!t) return;
        if (existingMap.has(t.id)) {
          mergedTasks.push(existingMap.get(t.id));
          existingMap.delete(t.id);
        } else {
          const custom = customTasks.find((c) => c.id === t.id);
          if (custom) mergedTasks.push(custom);
        }
      });
      PRESET_TASKS.forEach((p) => {
        if (existingMap.has(p.id)) mergedTasks.push(existingMap.get(p.id));
        else if (!mergedTasks.some((m) => m.id === p.id)) {
          mergedTasks.push({
            id: p.id,
            title: p.title,
            note: p.note,
            group: groupIds.has(p.group) ? p.group : groups[0].id,
            icon: p.icon,
            tone: p.tone,
            priority: p.priority,
            completed: p.id === "daily_footprints_card" ? laps > 0 : false,
            progress: 0,
            target: p.target,
            unit: p.unit,
            hidden: !p.enabled,
            custom: false,
          });
        }
      });
    } else {
      PRESET_TASKS.forEach((p) => {
        if (existingMap.has(p.id)) mergedTasks.push(existingMap.get(p.id));
        else {
          mergedTasks.push({
            id: p.id,
            title: p.title,
            note: p.note,
            group: groupIds.has(p.group) ? p.group : groups[0].id,
            icon: p.icon,
            tone: p.tone,
            priority: p.priority,
            completed: p.id === "daily_footprints_card" ? laps > 0 : false,
            progress: 0,
            target: p.target,
            unit: p.unit,
            hidden: !p.enabled,
            custom: false,
          });
        }
      });
      customTasks.forEach((c) => mergedTasks.push(c));
    }

    const rawSettings = state.settings || {};
    const validRegion = SERVER_REGIONS.some((r) => r.id === rawSettings.server_region)
      ? rawSettings.server_region
      : (rawSettings.reset_hour !== undefined && (rawSettings.reset_hour !== 5 || (rawSettings.reset_minute || 0) !== 0) ? "custom" : "asia");

    const settings = {
      reset_hour: Number.isFinite(Number(rawSettings.reset_hour)) ? Number(rawSettings.reset_hour) : 5,
      reset_minute: Number.isFinite(Number(rawSettings.reset_minute)) ? Number(rawSettings.reset_minute) : 0,
      server_region: validRegion,
      island_title: typeof rawSettings.island_title === "string" ? rawSettings.island_title.trim().slice(0, 64) : "",
    };

    const neighbors = normalizeNeighborsState(state.neighbors);
    const legacyNeighborsTask = state.tasks.find((t) => t && t.id === "neighbors");
    if (!state.neighbors && legacyNeighborsTask?.completed) {
      Object.values(neighbors).forEach((nb) => {
        if (nb.active) {
          nb.chat = true;
          nb.gift = true;
        }
      });
    }

    return {
      ...state,
      version: 8,
      settings,
      footprints: { laps, max_laps },
      neighbors,
      neighbor_order: normalizeNeighborOrder(state.neighbor_order),
      groups,
      tasks: mergedTasks,
    };
  }

  function loadLocal() {
    const raw = localStorage.getItem(STORAGE_KEY);
    const state = raw === null ? createDefaultState() : migrateState(JSON.parse(raw));
    writeLocal(state);
    return state;
  }

  function writeLocal(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function saveLocal(st) {
    st.updated_at = Date.now();
    writeLocal(st);
  }

  function persistState() {
    saveLocal(appState);
    scheduleCloudUpload();
  }

  function ensureDailyReset(st) {
    const today = getGameDayString(new Date(), st.settings);
    const thisWeek = getGameWeekString(today);
    if (!st.current_game_week) st.current_game_week = getGameWeekString(st.current_game_day || today);
    const dayChanged = st.current_game_day !== today;
    const weekChanged = st.current_game_week !== thisWeek;
    if (!dayChanged && !weekChanged) return false;

    if (dayChanged && st.last_completed_day) {
      const prev = new Date(`${st.last_completed_day}T00:00:00`);
      const curr = new Date(`${today}T00:00:00`);
      if (Math.round((curr - prev) / 86400000) > 1) st.streak_days = 0;
    }

    st.tasks.forEach((t) => {
      const isWeekly = t.cadence === "weekly";
      if ((isWeekly && weekChanged) || (!isWeekly && dayChanged)) {
        t.completed = false;
        t.progress = 0;
      }
    });

    if (dayChanged) {
      if (st.footprints) st.footprints.laps = 0;
      if (st.neighbors) {
        Object.values(st.neighbors).forEach((nb) => {
          nb.chat = false;
          nb.gift = false;
        });
      }
    }

    st.current_game_day = today;
    st.current_game_week = thisWeek;
    return true;
  }

  function updateLocalStreak(st) {
    const prio = st.tasks.filter((x) => !x.hidden && x.priority && x.cadence !== "weekly");
    if (prio.length > 0 && prio.every((x) => x.completed) && st.last_completed_day !== st.current_game_day) {
      st.streak_days = (st.streak_days || 0) + 1;
      st.last_completed_day = st.current_game_day;
      window.PetitFX?.CanvasFX.celebration();
      window.PetitFX?.SFX.celebrate();
      showToast(`Hoàn tất mọi mục ưu tiên hôm nay · Chuỗi ${st.streak_days} ngày`);
    }
  }

  // ===== Sync Code + Upstash Redis Cloud Sync =====
  const SYNC_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function generateSyncCode() {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    let raw = "";
    for (let i = 0; i < 8; i++) raw += SYNC_ALPHABET[bytes[i] % SYNC_ALPHABET.length];
    return `PP-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
  }

  function normalizeSyncCode(raw) {
    const clean = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const body = clean.startsWith("PP") ? clean.slice(2) : clean;
    if (body.length !== 8) return "";
    const formatted = `PP-${body.slice(0, 4)}-${body.slice(4, 8)}`;
    return /^PP-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(formatted) ? formatted : "";
  }

  function saveSyncCodeLocal(code) {
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = null;
    syncCode = code || "";
    try {
      if (syncCode) localStorage.setItem(SYNC_CODE_KEY, syncCode);
      else localStorage.removeItem(SYNC_CODE_KEY);
    } catch (_) {}
  }

  function updateSyncUI(statusText = "") {
    const btn = document.getElementById("btn-sync");
    const btnLabel = document.getElementById("btn-sync-label");
    const viewOff = document.getElementById("sync-view-off");
    const viewOn = document.getElementById("sync-view-on");
    const codeDisplay = document.getElementById("sync-code-display");
    const badge = document.getElementById("sync-status-badge");

    if (syncCode) {
      btn?.classList.add("is-synced");
      if (btnLabel) btnLabel.textContent = "Đã đồng bộ";
      if (viewOff) viewOff.hidden = true;
      if (viewOn) viewOn.hidden = false;
      if (codeDisplay) codeDisplay.textContent = syncCode;
      if (badge) {
        badge.textContent = statusText || "Đã kết nối";
        badge.classList.add("is-connected");
      }
    } else {
      btn?.classList.remove("is-synced");
      if (btnLabel) btnLabel.textContent = "Đồng bộ";
      if (viewOff) viewOff.hidden = false;
      if (viewOn) viewOn.hidden = true;
    }
  }

  async function syncRequest(url, options) {
    for (let attempt = 1; ; attempt++) {
      let response;
      try {
        response = await fetch(url, options);
      } catch (error) {
        if (attempt === 3) throw error;
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
        continue;
      }
      const body = await response.text();
      if (response.ok) return JSON.parse(body);
      if (response.status === 503 && response.headers.get("content-type")?.includes("application/json")) {
        const data = JSON.parse(body);
        if (data.configured === false) return data;
      }
      const error = new Error(`Sync ${options.method} /api/sync failed (${response.status}): ${body}`);
      if (attempt === 3 || (response.status < 500 && response.status !== 429)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    }
  }

  function pushToCloud(code) {
    const upload = cloudUpload.then(async () => {
      if (code !== syncCode) return { ok: false };
      const data = await syncRequest("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, state: appState }),
      });
      if (code !== syncCode) return { ok: false };
      if (data.configured === false) {
        updateSyncUI("Chưa nối Redis");
        return { ok: false, unconfigured: true };
      }
      if (data.ok !== true) throw new TypeError("Sync upload did not acknowledge.");
      updateSyncUI("Đã lưu lên mạng");
      return { ok: true };
    });
    cloudUpload = upload.catch(() => {});
    return upload;
  }

  async function pullFromCloud(code, selectState, reportFailure) {
    try {
      const data = await syncRequest(`/api/sync?code=${encodeURIComponent(code)}`, { method: "GET" });
      if (code !== syncCode) return { ok: false };
      if (data.configured === false) {
        reportFailure("Cần kết nối Upstash Redis trong Vercel Storage để đồng bộ trực tuyến.");
        updateSyncUI("Chưa nối Redis");
        return { ok: false };
      }
      if (typeof data.exists !== "boolean") throw new TypeError("Missing checklist status.");
      const remote = data.exists ? migrateState(data.state) : null;
      if (remote && selectState(remote)) {
        appState = remote;
        if (ensureDailyReset(appState)) persistState();
        else writeLocal(appState);
        renderFullList();
        if (cloudSyncTimer === null) updateSyncUI("Đã lưu lên mạng");
        return { ok: true, existed: true };
      }
      if (ensureDailyReset(appState)) {
        saveLocal(appState);
        renderFullList();
      }
      const result = await pushToCloud(code);
      return { ...result, existed: data.exists };
    } catch (_) {
      if (code === syncCode) {
        updateSyncUI("Lỗi đồng bộ");
        reportFailure("Chưa kết nối được máy chủ đồng bộ. Thử lại sau giây lát.");
      }
      return { ok: false };
    }
  }

  const isRemoteNewer = (remote) => (remote.updated_at || 0) > (appState.updated_at || 0);

  function scheduleCloudUpload() {
    if (!syncCode || !isHttp()) return;
    const code = syncCode;
    updateSyncUI("Đang lưu…");
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      cloudSyncTimer = null;
      try {
        await pushToCloud(code);
      } catch (_) {
        if (code === syncCode) updateSyncUI("Lỗi đồng bộ");
      }
    }, 400);
  }

  // ===== Daily Footprints Calculator =====
  function lapAmount(lap) {
    if (lap <= 4) return 400;
    if (lap <= 6) return 200;
    if (lap <= 9) return 100;
    return 20;
  }

  function calcFootprints(laps) {
    let total = 0;
    for (let i = 1; i <= laps; i++) total += lapAmount(i);
    return total;
  }

  function lapReward(lap) {
    if (lap === 1) return "+400 Dấu Chân + 25 Mầm Luca";
    return `+${lapAmount(lap)} Dấu Chân`;
  }

  function ensureFootprintsState() {
    if (!appState) return { laps: 0, max_laps: 9 };
    if (!appState.footprints) appState.footprints = { laps: 0, max_laps: 9 };
    appState.footprints.max_laps = Math.min(20, Math.max(1, Math.round(Number(appState.footprints.max_laps) || 9)));
    appState.footprints.laps = Math.min(appState.footprints.max_laps, Math.max(0, Math.round(Number(appState.footprints.laps) || 0)));
    return appState.footprints;
  }

  function syncFootprintsTaskCard() {
    const fp = ensureFootprintsState();
    const fpTask = appState?.tasks.find((t) => t.id === "daily_footprints_card");
    if (fpTask) {
      fpTask.completed = fp.laps >= 1;
      patchCardInPlace(fpTask, false);
    }
  }

  function setFootprintsMaxLaps(nextMax) {
    const fp = ensureFootprintsState();
    const clamped = Math.min(20, Math.max(1, Math.round(Number(nextMax) || 9)));
    if (clamped === fp.max_laps) {
      const inp = document.getElementById("fp-max-input");
      if (inp) inp.value = String(fp.max_laps);
      return;
    }
    fp.max_laps = clamped;
    if (fp.laps > clamped) fp.laps = clamped;
    buildFootprintsTrack();
    updateFootprintsTrackUI();
    syncFootprintsTaskCard();
    updateSummaryUI();
    window.PetitFX?.SFX.click();
    persistState();
  }

  function handleFootprintsLapClick(lap, evt) {
    const fp = ensureFootprintsState();
    const prev = fp.laps;
    const next = prev === lap ? lap - 1 : lap;
    fp.laps = Math.min(fp.max_laps, Math.max(0, next));
    if (fp.laps > prev) {
      window.PetitFX?.SFX.step(fp.laps);
      animeFootprintsWave(fp.laps);
      const dot = evt?.currentTarget?.querySelector(".fp-dot");
      if (dot && !hasAnime()) animateRubberStamp(dot);
      const r = evt?.currentTarget?.getBoundingClientRect();
      if (r) {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        window.PetitFX?.CanvasFX.burst(cx, cy, { count: fp.laps === fp.max_laps ? 26 : 12, theme: "stamp" });
        spawnFloatLabel(cx, cy, lapReward(fp.laps));
      }
      if (fp.laps === fp.max_laps) {
        window.PetitFX?.SFX.celebrate();
        window.PetitFX?.CanvasFX.celebration();
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    syncFootprintsTaskCard();
    updateLocalStreak(appState);
    updateFootprintsTrackUI(true);
    updateSummaryUI(true);
    persistState();
  }

  function buildFootprintsTrack() {
    const wrap = document.getElementById("fp-nodes");
    if (!wrap) return;
    const { max_laps } = ensureFootprintsState();
    renderedFpMax = max_laps;
    wrap.style.setProperty("--fp-count", String(max_laps));
    wrap.innerHTML = "";
    for (let lap = 1; lap <= max_laps; lap++) {
      const reward = lapAmount(lap);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `fp-node ${lap === max_laps ? "is-final" : ""}`;
      btn.dataset.lap = String(lap);
      btn.setAttribute("aria-label", `Vòng Dấu Chân ${lap}: cộng ${reward}`);
      btn.title = `Vòng ${lap}: +${reward} Dấu Chân${lap === 1 ? " + 25 Mầm Luca" : ""}`;
      btn.innerHTML = `<span class="fp-dot">${lap}</span><span class="fp-node-reward">+${reward}</span>`;
      btn.addEventListener("click", (e) => handleFootprintsLapClick(lap, e));
      wrap.appendChild(btn);
    }
  }

  function updateFootprintsTrackUI(animateScore = false) {
    const { laps, max_laps } = ensureFootprintsState();
    if (renderedFpMax !== max_laps) buildFootprintsTrack();
    const inp = document.getElementById("fp-max-input");
    if (inp && document.activeElement !== inp) inp.value = String(max_laps);
    const total = calcFootprints(laps);
    const maxTotal = calcFootprints(max_laps);
    const scoreEl = document.getElementById("fp-track-score");
    if (scoreEl) {
      if (animateScore && hasGsap() && !reducedMotion()) {
        gsap.to(displayedCounters, {
          footprints: total,
          duration: 0.36,
          ease: "power2.out",
          overwrite: "auto",
          onUpdate: () => {
            scoreEl.textContent = `${Math.round(displayedCounters.footprints).toLocaleString("vi-VN")} / ${maxTotal.toLocaleString("vi-VN")} Dấu Chân`;
          },
        });
      } else {
        displayedCounters.footprints = total;
        scoreEl.textContent = `${total.toLocaleString("vi-VN")} / ${maxTotal.toLocaleString("vi-VN")} Dấu Chân`;
      }
    }
    const bonus = document.getElementById("fp-track-bonus");
    if (bonus) {
      bonus.textContent = laps >= 1 ? "Đã nhận +25 Mầm Luca" : "+25 Mầm Luca ở vòng 1";
      bonus.classList.toggle("is-claimed", laps >= 1);
    }
    const fillPct = max_laps <= 1 ? (laps >= 1 ? 100 : 0) : (laps <= 1 ? (laps === 1 ? 6 : 0) : ((laps - 1) / (max_laps - 1)) * 100);
    const fillEl = document.getElementById("fp-rail-fill");
    if (fillEl) fillEl.style.width = `${fillPct}%`;
    document.querySelectorAll(".fp-node").forEach((node) => {
      const reached = parseInt(node.dataset.lap, 10) <= laps;
      node.classList.toggle("is-reached", reached);
      node.setAttribute("aria-pressed", String(reached));
    });
  }

  // ===== Timers, Draggable Dial & Toast =====
  function renderResetDial(totalMinutes) {
    const clean = ((totalMinutes % 1440) + 1440) % 1440;
    pendingResetMinutes = clean;
    const h = Math.floor(clean / 60);
    const m = clean % 60;
    const str = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const input = document.getElementById("input-reset-time");
    if (input && input.value !== str) input.value = str;

    const angle = (clean / 1440) * Math.PI * 2 - Math.PI / 2;
    const r = 52;
    const x = 75 + Math.cos(angle) * r;
    const y = 75 + Math.sin(angle) * r;
    document.getElementById("dial-hand")?.setAttribute("x2", x.toFixed(1));
    document.getElementById("dial-hand")?.setAttribute("y2", y.toFixed(1));
    document.getElementById("dial-knob")?.setAttribute("cx", x.toFixed(1));
    document.getElementById("dial-knob")?.setAttribute("cy", y.toFixed(1));
  }

  function bindResetDial() {
    const wrap = document.getElementById("reset-dial-wrap");
    const svg = document.getElementById("reset-dial-svg");
    const input = document.getElementById("input-reset-time");
    if (!wrap || !svg || !input) return;

    let dragging = false;
    function updateFromPointer(e) {
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let angle = Math.atan2(e.clientY - cy, e.clientX - cx) + Math.PI / 2;
      if (angle < 0) angle += Math.PI * 2;
      const rawMins = Math.round(((angle / (Math.PI * 2)) * 1440) / 15) * 15;
      renderResetDial(rawMins % 1440);
    }

    wrap.addEventListener("pointerdown", (e) => {
      dragging = true;
      wrap.setPointerCapture?.(e.pointerId);
      wrap.classList.add("is-dragging");
      updateFromPointer(e);
    });
    wrap.addEventListener("pointermove", (e) => { if (dragging) updateFromPointer(e); });
    const stop = () => { dragging = false; wrap.classList.remove("is-dragging"); };
    wrap.addEventListener("pointerup", stop);
    wrap.addEventListener("pointercancel", stop);

    input.addEventListener("input", () => {
      const [hh, mm] = (input.value || "05:00").split(":").map((n) => parseInt(n, 10));
      if (Number.isFinite(hh) && Number.isFinite(mm)) renderResetDial(hh * 60 + mm);
    });
  }

  function formatCountdownShort(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${String(h).padStart(2, "0")}g ${String(m).padStart(2, "0")}p`;
  }

  function formatCountdownWords(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${h}\u00A0giờ ${String(m).padStart(2, "0")}\u00A0phút`;
  }

  function getMarketSlotInfo(now) {
    const h = now.getHours();
    if (h >= 12 && h < 20) return { label: "Đang mở đợt giá 12:00" };
    if (h >= 20) return { label: "Đang mở đợt giá 20:00" };
    return { label: "Chờ đợt giá 12:00" };
  }

  function updateServerRegionUI(animate = true) {
    const region = appState?.settings?.server_region || "asia";
    document.querySelectorAll("#server-region-group .server-pill").forEach((pill) => {
      const active = pill.dataset.region === region;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-checked", String(active));
    });
    movePillGlider("server-region-group", "server-pill-glider", ".server-pill.is-active", animate);
  }

  function updateTimers() {
    if (!appState) return;
    const now = new Date();
    const rstMins = getEffectiveResetLocalMinutes(appState.settings);
    const rh = Math.floor(rstMins / 60);
    const rm = rstMins % 60;

    const nextReset = new Date(now.getTime());
    nextReset.setHours(rh, rm, 0, 0);
    if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
    const timeTag = `${String(rh).padStart(2, "0")}:${String(rm).padStart(2, "0")}`;
    document.getElementById("reset-label").textContent = `Ngày mới (${timeTag})`;
    document.getElementById("reset-countdown").textContent = formatCountdownWords(nextReset - now);

    const noon = new Date(now.getTime()); noon.setHours(12, 0, 0, 0);
    const evening = new Date(now.getTime()); evening.setHours(20, 0, 0, 0);
    let nextMarket, marketSlot;
    if (now < noon) { nextMarket = noon; marketSlot = "12:00"; }
    else if (now < evening) { nextMarket = evening; marketSlot = "20:00"; }
    else { nextMarket = new Date(noon.getTime()); nextMarket.setDate(nextMarket.getDate() + 1); marketSlot = "12:00"; }
    document.getElementById("market-label").textContent = `Chợ Xanh (${marketSlot})`;
    document.getElementById("market-countdown").textContent = formatCountdownShort(nextMarket - now);

    const morningShift = new Date(now.getTime()); morningShift.setHours(6, 0, 0, 0);
    const duskShift = new Date(now.getTime()); duskShift.setHours(18, 0, 0, 0);
    let nextShift, shiftSlot;
    if (now < morningShift) { nextShift = morningShift; shiftSlot = "06:00"; }
    else if (now < duskShift) { nextShift = duskShift; shiftSlot = "18:00"; }
    else { nextShift = new Date(morningShift.getTime()); nextShift.setDate(nextShift.getDate() + 1); shiftSlot = "06:00"; }
    document.getElementById("creature-label").textContent = `Sinh vật (${shiftSlot})`;
    document.getElementById("creature-countdown").textContent = formatCountdownShort(nextShift - now);

    const marketChip = document.getElementById("market-live-chip");
    if (marketChip) marketChip.textContent = getMarketSlotInfo(now).label;
  }

  function showToast(msg, action = null) {
    const el = document.getElementById("toast");
    const actBtn = document.getElementById("toast-action");
    document.getElementById("toast-message").textContent = msg;
    if (actBtn) {
      if (action && action.label && typeof action.onClick === "function") {
        actBtn.textContent = action.label;
        actBtn.hidden = false;
        actBtn.onclick = () => {
          clearTimeout(toastTimer);
          el.hidden = true;
          actBtn.hidden = true;
          action.onClick();
        };
      } else {
        actBtn.hidden = true;
        actBtn.onclick = null;
      }
    }
    el.hidden = false;
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(el, { y: 18, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.26, ease: "back.out(1.7)" });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
      if (actBtn) actBtn.hidden = true;
    }, action ? 5200 : 2800);
  }

  // ===== Neighbor Helpers =====
  function getOrderedNeighbors() {
    const order = normalizeNeighborOrder(appState?.neighbor_order);
    return order.map((id) => NEIGHBOR_MAP.get(id)).filter(Boolean);
  }

  function getActiveNeighbors() {
    if (!appState?.neighbors) return [];
    return getOrderedNeighbors().filter((n) => appState.neighbors[n.id]?.active);
  }

  function moveNeighborToActiveSlot(nbId, targetSlotOneBased) {
    if (!appState) return;
    const activeIds = getActiveNeighbors().map((n) => n.id);
    const curIdx = activeIds.indexOf(nbId);
    if (curIdx < 0) return;
    const targetIdx = Math.max(0, Math.min(activeIds.length - 1, targetSlotOneBased - 1));
    if (curIdx === targetIdx) {
      closeAllCardPopovers();
      return;
    }
    const reorderedActive = activeIds.slice();
    const [moved] = reorderedActive.splice(curIdx, 1);
    reorderedActive.splice(targetIdx, 0, moved);

    const activeSet = new Set(activeIds);
    const fullOrder = normalizeNeighborOrder(appState.neighbor_order);
    let ptr = 0;
    appState.neighbor_order = fullOrder.map((id) => (activeSet.has(id) ? reorderedActive[ptr++] : id));
    persistState();
    window.PetitFX?.SFX.step(3);
    closeAllCardPopovers();
    renderFullList(true);
    if (inspectingNeighborId === nbId && !document.getElementById("modal-neighbor")?.hidden) {
      renderNeighborModalContent(nbId);
    }
    const nb = NEIGHBOR_MAP.get(nbId);
    if (nb) showToast(`Đã chuyển thẻ ${nb.name} sang vị trí #${String(targetIdx + 1).padStart(2, "0")}.`);
  }

  function isNeighborDone(nbState) {
    return Boolean(nbState?.chat && nbState?.gift);
  }

  function getBirthdayStatus(birthday) {
    if (!birthday) return "";
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if (birthday.month === m && birthday.day === d) return "Sinh nhật hôm nay";
    const target = new Date(now.getFullYear(), birthday.month - 1, birthday.day);
    const today = new Date(now.getFullYear(), m - 1, d);
    const diff = Math.round((target - today) / 86400000);
    if (diff > 0 && diff <= 7) return `Còn ${diff} ngày tới sinh nhật`;
    return "";
  }

  // ===== Summary & Stage Completion Metrics =====
  function getStageMetrics(groupId) {
    const activeTasks = appState.tasks.filter((t) => !t.hidden && t.group === groupId);
    let total = activeTasks.length;
    let done = activeTasks.filter((t) => t.completed).length;

    if (groupId === "neighbors_stage") {
      const activeNbs = getActiveNeighbors();
      total += activeNbs.length;
      done += activeNbs.filter((n) => isNeighborDone(appState.neighbors[n.id])).length;
    }
    const ratio = total > 0 ? done / total : 0;
    return { done, total, ratio, complete: total > 0 && done === total };
  }

  function updateHeroTitleUI() {
    const customTitle = appState?.settings?.island_title?.trim() || "";
    const shown = customTitle || DEFAULT_HERO_TITLE;
    const h1 = document.getElementById("hero-title-text");
    if (h1) h1.textContent = shown;
    const inp = document.getElementById("input-island-title");
    if (inp && document.activeElement !== inp) inp.value = customTitle;
  }

  function updateSummaryUI(animateBump = false) {
    if (!appState) return;
    updateHeroTitleUI();
    document.getElementById("streak-text").textContent = `Chuỗi ${appState.streak_days} ngày`;
    document.getElementById("streak-pill")?.classList.toggle("is-lit", appState.streak_days > 0);

    const activeTasks = appState.tasks.filter((t) => !t.hidden);
    const activeNbs = getActiveNeighbors();

    const taskDone = activeTasks.filter((t) => t.completed).length;
    const nbDone = activeNbs.filter((n) => isNeighborDone(appState.neighbors[n.id])).length;

    const totalItems = activeTasks.length + activeNbs.length;
    const doneItems = taskDone + nbDone;

    const prioAll = activeTasks.filter((t) => t.priority);
    const prioDone = prioAll.filter((t) => t.completed).length;

    const ratio = totalItems > 0 ? doneItems / totalItems : 0;
    const pct = Math.round(ratio * 100);

    const countEl = document.getElementById("progress-count");
    countEl.textContent = `${doneItems} / ${totalItems} mục`;
    const pctEl = document.getElementById("progress-pct");

    if (animateBump && hasGsap() && !reducedMotion()) {
      gsap.to(displayedCounters, {
        pct,
        duration: 0.42,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: () => {
          pctEl.textContent = `${Math.round(displayedCounters.pct)}%`;
        },
      });
      gsap.fromTo(countEl, { scale: 1.1 }, { scale: 1, duration: 0.28, ease: "back.out(2)" });
    } else {
      displayedCounters.pct = pct;
      pctEl.textContent = `${pct}%`;
    }

    const arc = document.getElementById("progress-ring-arc");
    if (arc) {
      const targetOffset = RING_CIRCUMFERENCE * (1 - ratio);
      if (hasGsap() && !reducedMotion()) {
        gsap.to(arc, { strokeDashoffset: targetOffset, duration: 0.52, ease: "power2.out", overwrite: "auto" });
      } else {
        arc.setAttribute("stroke-dashoffset", String(targetOffset));
      }
    }

    const sat = document.getElementById("orrery-satellite-group");
    if (sat) {
      const deg = -90 + ratio * 360;
      sat.setAttribute("transform", `rotate(${deg.toFixed(1)} 70 70)`);
    }

    document.getElementById("priority-summary").textContent =
      prioAll.length > 0 && prioDone === prioAll.length
        ? `Ưu tiên: ${prioDone}/${prioAll.length} · đã giữ chuỗi`
        : `Ưu tiên: ${prioDone}/${prioAll.length} · Hàng Xóm: ${nbDone}/${activeNbs.length}`;

    document.getElementById("count-all").textContent = String(totalItems);
    document.getElementById("count-todo").textContent = String(totalItems - doneItems);
    document.getElementById("count-neighbors").textContent = String(activeNbs.length);
    document.getElementById("count-priority").textContent = String(prioAll.length);
    document.getElementById("count-weekly").textContent = String(activeTasks.filter((t) => t.cadence === "weekly").length);

    document.querySelectorAll(".filter-pill").forEach((btn) => {
      const isActive = btn.dataset.filter === activeFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    movePillGlider("filter-group", "nav-filter-glider", ".filter-pill.is-active", animateBump);

    updateServerRegionUI(animateBump);
    updateFootprintsTrackUI(false);

    const nbChatCount = activeNbs.filter((n) => appState.neighbors[n.id]?.chat).length;
    const nbGiftCount = activeNbs.filter((n) => appState.neighbors[n.id]?.gift).length;
    const chatLegend = document.getElementById("nb-chat-summary");
    const giftLegend = document.getElementById("nb-gift-summary");
    if (chatLegend) chatLegend.textContent = `Đã trò chuyện ${nbChatCount}/${activeNbs.length}`;
    if (giftLegend) giftLegend.textContent = `Đã tặng ${nbGiftCount}/${activeNbs.length}`;

    appState.groups.forEach((g) => {
      const metrics = getStageMetrics(g.id);
      const badge = document.querySelector(`.section-badge[data-group="${g.id}"]`);
      const stageRow = document.querySelector(`.journey-stage[data-group="${g.id}"]`);
      const wasComplete = stageRow?.classList.contains("is-stage-complete");

      if (badge) {
        badge.textContent = `${metrics.done}/${metrics.total}`;
        badge.classList.toggle("is-complete", metrics.complete);
      }
      if (stageRow) {
        stageRow.style.setProperty("--stage-ratio", metrics.ratio.toFixed(3));
        stageRow.classList.toggle("is-stage-complete", metrics.complete);

        if (animateBump && wasComplete !== metrics.complete && !reducedMotion()) {
          animeMorphChapterStar(stageRow, metrics.complete);
        }

        if (animateBump && !wasComplete && metrics.complete && hasGsap() && !reducedMotion()) {
          const med = stageRow.querySelector(".stage-medallion");
          if (med) {
            const r = med.getBoundingClientRect();
            if (r.width > 0) {
              window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 22, theme: "stamp" });
            }
            gsap.fromTo(med, { scale: 0.78, rotation: -10 }, { scale: 1, rotation: 0, duration: 0.55, ease: "elastic.out(1.1, 0.4)" });
          }
          if (badge) gsap.fromTo(badge, { scale: 1.3 }, { scale: 1, duration: 0.42, ease: "elastic.out(1, 0.45)" });
        }
      }
    });
  }

  function getStageIconKey(group) {
    const stageMeta = STAGE_MAP.get(group.id);
    if (!group.edited && !group.custom && stageMeta?.img) {
      return findStickerKeyBySrc(stageMeta.img) || group.icon || "sticker:star";
    }
    return ICON_KEYS.has(group.icon) ? group.icon : defaultStageStickerKey(group.id);
  }

  function renderStageVisual(group, mode = "medallion") {
    const key = getStageIconKey(group);
    const stickerSrc = getStickerSrc(key);
    const stageMeta = STAGE_MAP.get(group.id);
    const imgSrc = stickerSrc || (!group.edited && !group.custom ? stageMeta?.img : null);
    if (imgSrc) {
      const sz = mode === "medallion" ? 44 : (mode === "ghost" ? 26 : 22);
      return `<img src="${imgSrc}" alt="" width="${sz}" height="${sz}" decoding="async" />`;
    }
    const cls = mode === "medallion" ? "ico-md" : "ico-sm";
    return renderIcon(key, cls);
  }

  function getTaskVisual(task) {
    const preset = PRESET_MAP.get(task.id);
    const tone = TONE_KEYS.has(task.tone) ? task.tone : (preset?.tone || "gold");
    const stickerSrc = getStickerSrc(task.icon);
    if (stickerSrc) {
      return { img: stickerSrc, icon: task.icon, pickerKey: task.icon, tone };
    }
    if (task.custom || task.iconEdited) {
      const key = ICON_KEYS.has(task.icon) ? task.icon : "sticker:star";
      return { img: getStickerSrc(key), icon: key, pickerKey: key, tone };
    }
    if (preset?.img) {
      const pickerKey = findStickerKeyBySrc(preset.img) || preset.icon || "sticker:star";
      return { img: preset.img, icon: pickerKey, pickerKey, tone };
    }
    const fallback = ICON_KEYS.has(task.icon) ? task.icon : (preset?.icon || "sticker:star");
    return { img: getStickerSrc(fallback), icon: fallback, pickerKey: fallback, tone };
  }

  function patchCardInPlace(task, animatePop = false) {
    const card = document.querySelector(`.task-card[data-id="${task.id}"]`);
    if (!card) return false;
    card.classList.toggle("is-done", task.completed);

    const singleStamp = card.querySelector(".stamp-btn");
    const artEl = card.querySelector(".task-art, .emblem-badge");
    if (singleStamp) {
      singleStamp.setAttribute("aria-pressed", String(task.completed));
      if (animatePop && task.completed) animateRubberStamp(singleStamp, artEl);
    }

    card.querySelectorAll(".step-stamp-btn").forEach((btn) => {
      const stepNum = parseInt(btn.dataset.step, 10);
      const stamped = (task.progress || 0) >= stepNum;
      const wasStamped = btn.classList.contains("is-stamped");
      btn.classList.toggle("is-stamped", stamped);
      btn.setAttribute("aria-pressed", String(stamped));
      if (animatePop && stamped && !wasStamped) animateRubberStamp(btn, artEl);
    });

    const stepVal = card.querySelector(".stepper-value");
    if (stepVal && task.target) {
      stepVal.textContent = `${task.progress}/${task.target}`;
      if (animatePop && hasGsap() && !reducedMotion()) {
        gsap.fromTo(stepVal, { scale: 1.3 }, { scale: 1, duration: 0.25, ease: "back.out(2)" });
      }
    }

    const starBtn = card.querySelector(".star-btn");
    if (starBtn) {
      starBtn.classList.toggle("is-starred", Boolean(task.priority));
      starBtn.title = task.priority ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên";
      starBtn.setAttribute("aria-label", starBtn.title);
      const starJigg = starBtn.querySelector("jigg-icon");
      if (starJigg) starJigg.setAttribute("variant", task.priority ? "solid" : "duotone");
    }
    return true;
  }

  function resolveNeighborCardElem(nbId, st) {
    const custom = st?.cardTheme;
    if (custom && custom !== "auto" && CARD_THEME_KEYS.has(custom)) return custom;
    return NEIGHBOR_ELEM_MAP[nbId] || "cryo";
  }

  function closeAllCardPopovers(exceptCard = null, keepKind = null) {
    document.querySelectorAll(".neighbor-card.is-picking-theme, .neighbor-card.is-picking-order").forEach((card) => {
      if (card === exceptCard && keepKind === "theme") {
        card.classList.remove("is-picking-order");
        const op = card.querySelector(".nb-order-popover");
        const ob = card.querySelector(".nb-serial-btn");
        if (op) op.hidden = true;
        if (ob) ob.setAttribute("aria-expanded", "false");
        return;
      }
      if (card === exceptCard && keepKind === "order") {
        card.classList.remove("is-picking-theme");
        const tp = card.querySelector(".nb-theme-popover");
        const tb = card.querySelector(".nb-theme-trigger");
        if (tp) tp.hidden = true;
        if (tb) tb.setAttribute("aria-expanded", "false");
        return;
      }
      card.classList.remove("is-picking-theme", "is-picking-order");
      const tp = card.querySelector(".nb-theme-popover");
      const tb = card.querySelector(".nb-theme-trigger");
      const op = card.querySelector(".nb-order-popover");
      const ob = card.querySelector(".nb-serial-btn");
      if (tp) tp.hidden = true;
      if (tb) tb.setAttribute("aria-expanded", "false");
      if (op) op.hidden = true;
      if (ob) ob.setAttribute("aria-expanded", "false");
    });
  }

  function applyNeighborPresetArtwork(card, elemKey) {
    const preset = window.PetitCardPresets?.getPreset?.(elemKey);
    if (!card || !preset) return;
    card.style.setProperty("--nb-frieze-light", preset.friezeUri);
    card.style.setProperty("--nb-frieze-dark", preset.friezeUriDark);
    const gothicBg = card.querySelector(".nb-gothic-bg");
    if (gothicBg) gothicBg.innerHTML = preset.backdropSvg;
    const artSlot = card.querySelector(".nb-preset-mandala-wrap");
    if (artSlot) {
      artSlot.innerHTML = `${preset.crownSvg}${preset.mandalaOuterSvg}${preset.mandalaInnerSvg}`;
    }
    const divWrap = card.querySelector(".nb-divider-wrap");
    if (divWrap) divWrap.innerHTML = preset.dividerSvg;
  }

  function setNeighborCardTheme(nbId, themeKey, evt = null) {
    const st = appState?.neighbors?.[nbId];
    const nb = NEIGHBOR_MAP.get(nbId);
    if (!st || !nb || !CARD_THEME_KEYS.has(themeKey)) return;
    st.cardTheme = themeKey;
    persistState();
    patchNeighborCard(nbId);
    if (inspectingNeighborId === nbId && !document.getElementById("modal-neighbor")?.hidden) {
      renderNeighborModalContent(nbId);
    }

    const card = document.querySelector(`.neighbor-card[data-neighbor="${nbId}"]`);
    const resolvedElem = resolveNeighborCardElem(nbId, st);
    const preset = window.PetitCardPresets?.getPreset?.(resolvedElem);
    const themeMeta = CARD_THEMES.find((t) => t.key === themeKey) || CARD_THEMES[0];
    window.PetitFX?.SFX.step(5);

    if (card && !reducedMotion()) {
      const r = evt?.currentTarget?.getBoundingClientRect?.() || card.getBoundingClientRect();
      window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, {
        count: 20,
        theme: preset?.burstTheme || resolvedElem,
      });
      if (hasGsap()) {
        const shimmer = card.querySelector(".ticket-shimmer");
        const avatarImg = card.querySelector(".nb-chibi-stage img");
        if (shimmer) {
          gsap.fromTo(
            shimmer,
            { xPercent: -140, opacity: 0.95 },
            { xPercent: 240, opacity: 0, duration: 0.65, ease: "power2.out", overwrite: true }
          );
        }
        if (avatarImg) {
          gsap.fromTo(
            avatarImg,
            { y: -5, scale: 1.08 },
            { y: 0, scale: 1, duration: 0.4, ease: "back.out(2)", overwrite: "auto" }
          );
        }
      }
      if (hasAnime()) {
        const crown = card.querySelector(".nb-star-crown-svg");
        if (crown) {
          window.anime.animate(crown, {
            translateY: [0, -3.5, 0],
            scale: [1, 1.1, 1],
            duration: 540,
            ease: window.anime.createSpring ? window.anime.createSpring({ stiffness: 280, damping: 14 }) : "outBack",
          });
        }
        animeStageShockwave(card);
      }
    }
    if (card) closeAllCardPopovers();
    showToast(`${nb.name} · Giao diện thẻ: ${themeMeta.label}`);
  }

  function patchNeighborCard(nbId, actionField = null) {
    const card = document.querySelector(`.neighbor-card[data-neighbor="${nbId}"]`);
    const st = appState?.neighbors?.[nbId];
    if (!card || !st) return false;
    const bothDone = isNeighborDone(st);
    const wasComplete = card.classList.contains("is-nb-complete");
    card.classList.toggle("is-nb-complete", bothDone);

    const elem = resolveNeighborCardElem(nbId, st);
    const prevElem = card.dataset.elem;
    const chosenKey = st.cardTheme || "auto";
    card.dataset.elem = elem;
    card.dataset.customTheme = String(chosenKey !== "auto");
    if (prevElem !== elem) {
      applyNeighborPresetArtwork(card, elem);
    }
    card.querySelectorAll(".nb-theme-gem").forEach((gem) => {
      gem.setAttribute("aria-checked", String(gem.dataset.themeChoice === chosenKey));
    });

    const chatBtn = card.querySelector(".nb-stamp-btn.is-chat");
    const giftBtn = card.querySelector(".nb-stamp-btn.is-gift");
    const avatarImg = card.querySelector(".nb-chibi-stage img");
    if (chatBtn) {
      chatBtn.setAttribute("aria-pressed", String(Boolean(st.chat)));
      chatBtn.querySelector("jigg-icon")?.setAttribute("variant", st.chat ? "solid" : "duotone");
    }
    if (giftBtn) {
      giftBtn.setAttribute("aria-pressed", String(Boolean(st.gift)));
      giftBtn.querySelector("jigg-icon")?.setAttribute("variant", st.gift ? "solid" : "duotone");
    }

    const heartBadge = card.querySelector(".nb-done-heart");
    if (heartBadge) heartBadge.hidden = !bothDone;

    const lvDot = card.querySelector(".nb-lv-text");
    const lvWrap = card.querySelector(".nb-lv-dot");
    if (lvDot && lvWrap) {
      const aff = st.affinity || 1;
      lvDot.textContent = `Lv.${aff}`;
      lvWrap.classList.toggle("is-high-lv", aff >= 4);
    }
    const nbMeta = NEIGHBOR_MAP.get(nbId);
    const nameEl = card.querySelector(".neighbor-name");
    if (nbMeta && nameEl) {
      nameEl.textContent = getNeighborDisplayName(nbMeta);
    }

    if (actionField && !reducedMotion()) {
      const targetBtn = actionField === "chat" ? chatBtn : giftBtn;
      if (st[actionField] && hasGsap()) animateRubberStamp(targetBtn);

      if (bothDone && !wasComplete) {
        if (hasGsap() && avatarImg) {
          gsap.timeline({ overwrite: "auto" })
            .to(avatarImg, { y: -10, scale: 1.16, rotation: -7, duration: 0.16, ease: "power2.out" })
            .to(avatarImg, { rotation: 7, duration: 0.14, ease: "sine.inOut" })
            .to(avatarImg, { y: 0, scale: 1, rotation: 0, duration: 0.34, ease: "bounce.out" });
          if (heartBadge) {
            gsap.fromTo(heartBadge, { scale: 0 }, { scale: 1, duration: 0.4, ease: "back.out(2.4)" });
          }
        }
        if (hasAnime()) {
          const crown = card.querySelector(".nb-star-crown-svg");
          if (crown) {
            window.anime.animate(crown, {
              translateY: [0, -4, 0],
              scale: [1, 1.12, 1],
              duration: 560,
              ease: window.anime.createSpring ? window.anime.createSpring({ stiffness: 280, damping: 14 }) : "outBack",
            });
          }
        }
      } else if (st[actionField] && hasGsap() && avatarImg) {
        gsap.fromTo(
          avatarImg,
          { y: -5, rotation: actionField === "chat" ? -6 : 6 },
          { y: 0, rotation: 0, duration: 0.36, ease: "elastic.out(1.1, 0.45)" }
        );
      }
    }
    return true;
  }

  const NEIGHBOR_ELEM_MAP = {
    yunguo: "pyro",
    isaki: "geo",
    manna: "solaris",
    dorjelang: "electro",
    heyu: "dendro",
    tika: "anemo",
    msafiri: "geo",
    harpeno: "lunar",
    medowlyn: "sakura",
    rebella: "cryo",
    nerina: "hydro",
    glenn: "solaris",
    mors: "celestia",
    mobai: "dendro",
    elsasani: "abyss",
    trixie: "electro",
  };

  const MANDALA_ROSETTES_SVG = Array.from({ length: 8 }, (_, i) => {
    const rad = (i * 45 * Math.PI) / 180;
    const cx = (56 + 33.5 * Math.cos(rad)).toFixed(2);
    const cy = (56 + 33.5 * Math.sin(rad)).toFixed(2);
    return `<g transform="translate(${cx} ${cy})">
      <circle r="7.8" class="nb-rosette-disc" />
      <path d="M0 -4.8L1.25 -1.25L4.8 0L1.25 1.25L0 4.8L-1.25 1.25L-4.8 0L-1.25 -1.25Z" class="nb-rosette-star" />
    </g>`;
  }).join("");

  const GOTHIC_ARCHES_SVG = `<svg class="nb-gothic-svg" viewBox="0 0 160 110" preserveAspectRatio="none" aria-hidden="true">
    <path d="M12 110V52Q12 22 34 10Q56 22 56 52V110M58 110V44Q58 12 80 2Q102 12 102 44V110M104 110V52Q104 22 126 10Q148 22 148 52V110" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <path d="M34 26L36.5 32.5L43 35L36.5 37.5L34 44L31.5 37.5L25 35L31.5 32.5ZM80 18L83 25.5L90.5 28.5L83 31.5L80 39L77 31.5L69.5 28.5L77 25.5ZM126 26L128.5 32.5L135 35L128.5 37.5L126 44L123.5 37.5L117 35L123.5 32.5Z" fill="currentColor" opacity="0.55"/>
  </svg>`;

  // ===== Build Mini Genshin Drip-Marketing Collector Deck for Stage 3 =====
  function buildNeighborsDeckElement() {
    const activeNbs = getActiveNeighbors();
    const visibleNbs = activeNbs.filter((n) => {
      if (activeFilter === "todo") return !isNeighborDone(appState.neighbors[n.id]);
      return true;
    });

    const wrap = document.createElement("div");
    wrap.className = "neighbor-deck-wrap";

    if (activeNbs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "section-drop-zone";
      empty.innerHTML = `Chưa chọn Hàng Xóm nào trên đảo. <button type="button" class="section-text-btn" id="btn-empty-pick-nb">Chọn Hàng Xóm</button>`;
      wrap.appendChild(empty);
      return wrap;
    }

    if (visibleNbs.length === 0 && activeFilter === "todo") {
      const doneNote = document.createElement("div");
      doneNote.className = "section-drop-zone";
      doneNote.textContent = "Đã trò chuyện và tặng quà đủ tất cả Hàng Xóm hôm nay.";
      wrap.appendChild(doneNote);
      return wrap;
    }

    const grid = document.createElement("div");
    grid.className = "neighbor-grid";

    const activeSlotMap = new Map(activeNbs.map((n, i) => [n.id, i + 1]));

    visibleNbs.forEach((nb, idx) => {
      const st = appState.neighbors[nb.id] || { active: true, chat: false, gift: false, affinity: 1, cardTheme: "auto" };
      const bothDone = isNeighborDone(st);
      const bdayStatus = getBirthdayStatus(nb.birthday);
      const isTodayBday = bdayStatus === "Sinh nhật hôm nay";
      const slotNum = activeSlotMap.get(nb.id) || (idx + 1);
      const serialCode = `#${String(slotNum).padStart(2, "0")}`;
      const aff = st.affinity || 1;
      const chosenTheme = st.cardTheme || "auto";
      const elem = resolveNeighborCardElem(nb.id, st);
      const preset = window.PetitCardPresets?.getPreset?.(elem);

      const tile = document.createElement("article");
      tile.className = `neighbor-card ${bothDone ? "is-nb-complete" : ""}`;
      tile.dataset.neighbor = nb.id;
      tile.dataset.elem = elem;
      tile.dataset.customTheme = String(chosenTheme !== "auto");
      tile.dataset.flipId = `nb-${nb.id}`;
      tile.style.setProperty("--float-delay", `${-(idx * 0.37).toFixed(2)}s`);
      if (preset) {
        tile.style.setProperty("--nb-frieze-light", preset.friezeUri);
        tile.style.setProperty("--nb-frieze-dark", preset.friezeUriDark);
      }

      const friezeL = document.createElement("span");
      friezeL.className = "nb-drip-frieze is-left";
      friezeL.setAttribute("aria-hidden", "true");

      const friezeR = document.createElement("span");
      friezeR.className = "nb-drip-frieze is-right";
      friezeR.setAttribute("aria-hidden", "true");

      const gothicBg = document.createElement("span");
      gothicBg.className = "nb-gothic-bg";
      gothicBg.setAttribute("aria-hidden", "true");
      gothicBg.innerHTML = preset ? preset.backdropSvg : GOTHIC_ARCHES_SVG;

      // Live Rising Elemental Stardust Motes
      const sparks = document.createElement("span");
      sparks.className = "nb-elem-sparks";
      sparks.setAttribute("aria-hidden", "true");
      sparks.innerHTML = [
        { x: "18%", dx: "7px", delay: "-0.3s" },
        { x: "42%", dx: "-6px", delay: "-1.6s" },
        { x: "66%", dx: "8px", delay: "-2.5s" },
        { x: "82%", dx: "-5px", delay: "-1.0s" },
      ]
        .map((s) => `<i class="nb-spark" style="--sp-x:${s.x};--sp-dx:${s.dx};--sp-delay:${s.delay}">${STAR_SVG}</i>`)
        .join("");

      const foil = document.createElement("span");
      foil.className = "holo-foil";
      foil.setAttribute("aria-hidden", "true");

      const shimmer = document.createElement("span");
      shimmer.className = "ticket-shimmer";
      shimmer.setAttribute("aria-hidden", "true");

      const frame = document.createElement("span");
      frame.className = "astral-frame is-drip-frame";
      frame.setAttribute("aria-hidden", "true");

      // Zone 1: Top Celestial Crest Bar (Interactive Slot Number Button + Palette Button + Affinity Gem)
      const topBar = document.createElement("div");
      topBar.className = "nb-drip-crest";

      const serialBtn = document.createElement("button");
      serialBtn.type = "button";
      serialBtn.className = "nb-serial-btn";
      serialBtn.setAttribute("aria-label", `Đổi số thứ tự thẻ ${nb.name} (hiện tại ${serialCode})`);
      serialBtn.setAttribute("aria-expanded", "false");
      serialBtn.title = `Bấm để đổi số thứ tự vị trí thẻ ${nb.name}`;
      serialBtn.innerHTML = `${STAR_SVG}<span>${serialCode}</span>`;

      const rightBadges = document.createElement("span");
      rightBadges.className = "nb-head-badges";

      const themeBtn = document.createElement("button");
      themeBtn.type = "button";
      themeBtn.className = "nb-theme-trigger";
      themeBtn.setAttribute("aria-label", `Đổi giao diện màu thẻ ${nb.name}`);
      themeBtn.setAttribute("aria-expanded", "false");
      themeBtn.title = `Đổi giao diện và hoa văn thẻ ${nb.name}`;
      themeBtn.innerHTML = `<i data-ui-icon="palette" class="ico-xs"></i>`;

      if (isTodayBday) {
        const bday = document.createElement("span");
        bday.className = "nb-bday-badge";
        bday.textContent = "SN";
        bday.title = `Hôm nay là sinh nhật ${nb.name} (${nb.birthday.label})`;
        rightBadges.appendChild(bday);
      }
      const lvDot = document.createElement("span");
      lvDot.className = `nb-lv-dot ${aff >= 4 ? "is-high-lv" : ""}`;
      lvDot.innerHTML = `${STAR_SVG}<span class="nb-lv-text">Lv.${aff}</span>`;
      rightBadges.append(themeBtn, lvDot);
      topBar.append(serialBtn, rightBadges);

      // Floating Per-Card Slot Number Picker Popover
      const orderPop = document.createElement("div");
      orderPop.className = "nb-order-popover";
      orderPop.setAttribute("role", "radiogroup");
      orderPop.setAttribute("aria-label", `Chọn số thứ tự mới cho thẻ ${nb.name}`);
      orderPop.hidden = true;
      activeNbs.forEach((_, sIdx) => {
        const num = sIdx + 1;
        const code = `#${String(num).padStart(2, "0")}`;
        const slotBtn = document.createElement("button");
        slotBtn.type = "button";
        slotBtn.role = "radio";
        slotBtn.className = "nb-order-slot-btn";
        slotBtn.textContent = code;
        slotBtn.setAttribute("aria-label", `Chuyển ${nb.name} tới vị trí ${code}`);
        slotBtn.setAttribute("aria-checked", String(num === slotNum));
        slotBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          moveNeighborToActiveSlot(nb.id, num);
        });
        orderPop.appendChild(slotBtn);
      });

      serialBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = orderPop.hidden;
        closeAllCardPopovers(tile, "order");
        tile.classList.toggle("is-picking-order", willOpen);
        orderPop.hidden = !willOpen;
        serialBtn.setAttribute("aria-expanded", String(willOpen));
        window.PetitFX?.SFX.click();
        if (willOpen && hasGsap() && !reducedMotion()) {
          gsap.fromTo(
            orderPop,
            { y: -6, scale: 0.94, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.2, ease: "power2.out" }
          );
        }
      });

      // Floating Per-Card Elemental Jewel Tray (13 Presets: Auto + 12 Codex Ornate Themes)
      const themePop = document.createElement("div");
      themePop.className = "nb-theme-popover";
      themePop.setAttribute("role", "radiogroup");
      themePop.setAttribute("aria-label", `Chọn giao diện thẻ ${nb.name}`);
      themePop.hidden = true;
      CARD_THEMES.forEach((th) => {
        const gem = document.createElement("button");
        gem.type = "button";
        gem.role = "radio";
        gem.dataset.themeChoice = th.key;
        gem.className = `nb-theme-gem ${th.key === "auto" ? "is-auto-gem" : ""}`;
        if (th.fill) gem.style.setProperty("--gem-fill", th.fill);
        gem.setAttribute("aria-label", `${nb.name}: ${th.label}`);
        gem.setAttribute("aria-checked", String(chosenTheme === th.key));
        gem.title = `Theme: ${th.label}`;
        gem.addEventListener("click", (e) => {
          e.stopPropagation();
          setNeighborCardTheme(nb.id, th.key, e);
        });
        themePop.appendChild(gem);
      });

      themeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = themePop.hidden;
        closeAllCardPopovers(tile, "theme");
        tile.classList.toggle("is-picking-theme", willOpen);
        themePop.hidden = !willOpen;
        themeBtn.setAttribute("aria-expanded", String(willOpen));
        themeBtn.querySelector("jigg-icon")?.play?.();
        if (willOpen && hasGsap() && !reducedMotion()) {
          gsap.fromTo(
            themePop,
            { y: -6, scale: 0.94, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.2, ease: "power2.out" }
          );
        }
      });

      const faceBtn = document.createElement("button");
      faceBtn.type = "button";
      faceBtn.className = "neighbor-face-btn";
      faceBtn.setAttribute("aria-label", `Xem quà yêu thích và hồ sơ ${nb.name}`);
      faceBtn.title = `${nb.name} · Chạm để mở Sổ tay Quà Chuẩn Gu`;

      const avWrap = document.createElement("span");
      avWrap.className = "nb-mandala-stage";
      const auraGlow = document.createElement("span");
      auraGlow.className = "nb-aura-glow";
      auraGlow.setAttribute("aria-hidden", "true");

      const presetArtWrap = document.createElement("span");
      presetArtWrap.className = "nb-preset-mandala-wrap";
      presetArtWrap.setAttribute("aria-hidden", "true");
      if (preset) {
        presetArtWrap.innerHTML = `${preset.crownSvg}${preset.mandalaOuterSvg}${preset.mandalaInnerSvg}`;
      } else {
        presetArtWrap.innerHTML = `<svg class="nb-mandala-svg" viewBox="0 0 112 112" aria-hidden="true">${MANDALA_ROSETTES_SVG}</svg>`;
      }
      avWrap.append(auraGlow, presetArtWrap);

      const chibiStage = document.createElement("span");
      chibiStage.className = "nb-chibi-stage";
      const img = document.createElement("img");
      img.src = nb.avatar;
      img.alt = "";
      img.width = 72;
      img.height = 72;
      img.loading = "lazy";
      chibiStage.appendChild(img);
      avWrap.appendChild(chibiStage);

      const heart = document.createElement("span");
      heart.className = "nb-done-heart";
      heart.hidden = !bothDone;
      heart.setAttribute("aria-hidden", "true");
      heart.innerHTML = `<i data-ui-icon="check" class="ico-xs"></i>`;
      avWrap.appendChild(heart);

      const titleGroup = document.createElement("span");
      titleGroup.className = "nb-herald-plaque";

      const nameEl = document.createElement("span");
      nameEl.className = "neighbor-name";
      nameEl.textContent = getNeighborDisplayName(nb);

      const planetEl = document.createElement("span");
      planetEl.className = "neighbor-planet";
      planetEl.textContent = (nb.planet || "")
        .replace(/^Hành [Tt]inh [Nn]hỏ\s+/u, "")
        .replace(/^Hành [Tt]inh [Cc]ủa [^·]+·\s*/u, "Tinh hệ ")
        .replace(/\s*·\s*Biển Sao$/u, "");

      titleGroup.append(nameEl, planetEl);

      const dividerWrap = document.createElement("span");
      dividerWrap.className = "nb-divider-wrap";
      dividerWrap.setAttribute("aria-hidden", "true");
      if (preset) dividerWrap.innerHTML = preset.dividerSvg;

      const giftStrip = document.createElement("span");
      giftStrip.className = "nb-gift-medallions";
      if (Array.isArray(nb.gifts) && nb.gifts.length > 0) {
        nb.gifts.slice(0, 2).forEach((g) => {
          const slot = document.createElement("span");
          slot.className = "nb-gift-rosette";
          slot.title = `Quà yêu thích: ${g.name}`;
          const gImg = document.createElement("img");
          gImg.src = g.img;
          gImg.alt = "";
          gImg.width = 18;
          gImg.height = 18;
          gImg.loading = "lazy";
          slot.appendChild(gImg);
          giftStrip.appendChild(slot);
        });
      } else {
        const roleTag = document.createElement("span");
        roleTag.className = "nb-gift-role";
        roleTag.textContent = nb.id === "nerina" ? "Độc Diễn Lv.4" : "Cư dân đảo";
        giftStrip.appendChild(roleTag);
      }

      faceBtn.append(avWrap, titleGroup, dividerWrap, giftStrip);
      faceBtn.addEventListener("click", () => {
        closeAllCardPopovers();
        openNeighborModal(nb.id);
      });

      const stamps = document.createElement("div");
      stamps.className = "neighbor-stamps";

      const chatBtn = document.createElement("button");
      chatBtn.type = "button";
      chatBtn.className = "nb-stamp-btn is-chat";
      chatBtn.setAttribute("aria-label", `${nb.name}: Đã trò chuyện`);
      chatBtn.setAttribute("aria-pressed", String(Boolean(st.chat)));
      chatBtn.title = `${nb.name}: Đã trò chuyện`;
      chatBtn.innerHTML = `<jigg-icon class="ico-xs" name="message" variant="${st.chat ? "solid" : "duotone"}" size="15" animate="hover" sound></jigg-icon><span>Chat</span>`;
      chatBtn.addEventListener("click", (e) => toggleNeighborAction(nb.id, "chat", e));

      const giftBtn = document.createElement("button");
      giftBtn.type = "button";
      giftBtn.className = "nb-stamp-btn is-gift";
      giftBtn.setAttribute("aria-label", `${nb.name}: Đã tặng quà`);
      giftBtn.setAttribute("aria-pressed", String(Boolean(st.gift)));
      giftBtn.title = `${nb.name}: Đã tặng quà`;
      giftBtn.innerHTML = `<jigg-icon class="ico-xs" name="gift" variant="${st.gift ? "solid" : "duotone"}" size="15" animate="hover" sound></jigg-icon><span>Quà</span>`;
      giftBtn.addEventListener("click", (e) => toggleNeighborAction(nb.id, "gift", e));

      stamps.append(chatBtn, giftBtn);
      tile.append(friezeL, friezeR, gothicBg, sparks, foil, shimmer, frame, topBar, orderPop, themePop, faceBtn, stamps);
      attach3DCardTilt(tile, ".nb-chibi-stage img", 2.8);
      grid.appendChild(tile);
    });

    wrap.appendChild(grid);
    return wrap;
  }

  function toggleNeighborAction(nbId, field, evt) {
    const st = appState?.neighbors?.[nbId];
    const nb = NEIGHBOR_MAP.get(nbId);
    if (!st || !nb) return;
    st[field] = !st[field];

    if (st[field]) {
      const combo = window.PetitFX?.SFX.check() || 1;
      if (field === "gift") window.PetitFX?.SFX.gift();
      else window.PetitFX?.SFX.chat();
      showComboBadge(combo);

      const r = evt?.currentTarget?.getBoundingClientRect();
      if (r) {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const both = isNeighborDone(st);
        window.PetitFX?.CanvasFX.burst(cx, cy, {
          count: both ? 24 : 14,
          theme: field === "gift" || both ? "heart" : "chat",
        });
        spawnFloatLabel(cx, cy, both ? `${nb.name} thân thiết` : (field === "chat" ? "Đã trò chuyện" : "Đã tặng quà"));
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }

    if (activeFilter === "todo" && isNeighborDone(st)) {
      renderFullList(true);
    } else {
      patchNeighborCard(nbId, field);
      refreshIcons(document.querySelector(`.neighbor-card[data-neighbor="${nbId}"]`) || document);
      updateSummaryUI(true);
    }
    persistState();
  }

  function markAllNeighborsToday() {
    const activeNbs = getActiveNeighbors();
    if (!activeNbs.length) return;
    const allDone = activeNbs.every((n) => isNeighborDone(appState.neighbors[n.id]));
    const prevSnapshot = {};
    activeNbs.forEach((n) => {
      prevSnapshot[n.id] = {
        chat: appState.neighbors[n.id].chat,
        gift: appState.neighbors[n.id].gift,
      };
      appState.neighbors[n.id].chat = !allDone;
      appState.neighbors[n.id].gift = !allDone;
    });

    if (!allDone) {
      window.PetitFX?.SFX.celebrate();
      window.PetitFX?.CanvasFX.celebration();
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    persistState();
    renderFullList(true);
    showToast(
      !allDone ? `Đã đóng dấu xong ${activeNbs.length} Hàng Xóm hôm nay.` : "Đã bỏ tích Hàng Xóm hôm nay.",
      {
        label: "Hoàn tác",
        onClick: () => {
          Object.entries(prevSnapshot).forEach(([id, snap]) => {
            if (appState.neighbors[id]) {
              appState.neighbors[id].chat = snap.chat;
              appState.neighbors[id].gift = snap.gift;
            }
          });
          persistState();
          renderFullList(true);
        },
      }
    );
  }

  // ===== Render Full 4-Stage Journey List with GSAP Flip =====
  function renderFullList(useFlip = false) {
    if (!appState) return;
    const fpDrawer = document.getElementById("footprints-drawer");
    if (fpDrawer && fpDrawer.parentElement !== document.getElementById("app")) {
      document.getElementById("app").insertBefore(fpDrawer, document.querySelector(".app-footer"));
    }

    const flipState = useFlip && hasFlip() && !reducedMotion()
      ? Flip.getState(".task-card, .neighbor-card, .journey-stage")
      : null;

    const visibleTasks = appState.tasks.filter((t) => {
      if (t.hidden) return false;
      if (activeFilter === "neighbors") return t.group === "neighbors_stage";
      if (activeFilter === "todo") return !t.completed;
      if (activeFilter === "priority") return t.priority;
      if (activeFilter === "weekly") return t.cadence === "weekly";
      return true;
    });

    const container = document.getElementById("checklist-container");
    container.innerHTML = "";

    const activeNbs = getActiveNeighbors();
    const hasTodoNeighbors = activeNbs.some((n) => !isNeighborDone(appState.neighbors[n.id]));
    const nothingToShow =
      (activeFilter === "todo" && visibleTasks.length === 0 && !hasTodoNeighbors) ||
      ((activeFilter === "priority" || activeFilter === "weekly") && visibleTasks.length === 0);

    if (nothingToShow) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const rstMins = getEffectiveResetLocalMinutes(appState.settings);
      const rh = String(Math.floor(rstMins / 60)).padStart(2, "0");
      const rm = String(rstMins % 60).padStart(2, "0");
      empty.innerHTML = activeFilter === "todo"
        ? `<h3>Hôm nay đã hoàn tất mọi chặng</h3><p>Danh sách sẽ tự làm mới vào mốc ${rh}:${rm} cho ngày tiếp theo.</p><button class="gameta-btn gameta-btn-gold" type="button" id="empty-show-all">Xem toàn bộ danh sách</button>`
        : `<h3>Chưa có việc nào trong bộ lọc này</h3><p>Thêm việc riêng có chu kỳ tương ứng hoặc quay lại chế độ xem tất cả.</p><button class="gameta-btn gameta-btn-gold" type="button" id="empty-show-all">Xem tất cả</button>`;
      container.appendChild(empty);
      if (hasGsap() && !reducedMotion()) {
        gsap.from(empty, { y: 12, scale: 0.96, autoAlpha: 0, duration: 0.32, ease: "back.out(1.6)" });
      }
      document.getElementById("empty-show-all")?.addEventListener("click", () => {
        activeFilter = "all";
        renderFullList(true);
      });
      updateSummaryUI(useFlip);
      updateTimers();
      return;
    }

    const frag = document.createDocumentFragment();
    const groupsToRender = appState.groups.filter((g) => {
      if (activeFilter === "neighbors") return g.id === "neighbors_stage";
      if ((activeFilter === "priority" || activeFilter === "weekly") && g.id === "neighbors_stage") {
        return visibleTasks.some((t) => t.group === g.id);
      }
      return true;
    });

    groupsToRender.forEach((g, stageIdx) => {
      const groupTasks = visibleTasks.filter((t) => t.group === g.id);
      const stageMeta = STAGE_MAP.get(g.id);
      const metrics = getStageMetrics(g.id);
      const isNeighborsStage = g.id === "neighbors_stage";

      const stageRow = document.createElement("div");
      stageRow.className = `journey-stage ${metrics.complete ? "is-stage-complete" : ""}`;
      stageRow.style.setProperty("--stage-ratio", metrics.ratio.toFixed(3));
      stageRow.dataset.group = g.id;
      stageRow.dataset.flipId = `stage-${g.id}`;

      // Left Medallion & Animated Progress Trail (Click to rename/change sticker, Drag to reorder stage)
      const rail = document.createElement("div");
      rail.className = "stage-rail";
      const medallionVisual = renderStageVisual(g, "medallion");
      rail.innerHTML = `
        <div class="stage-medallion" role="button" tabindex="0" aria-label="Đổi biểu tượng hoặc kéo đổi vị trí chặng ${g.label}" title="Bấm để đổi tên & biểu tượng · Kéo để đổi thứ tự chặng">
          <svg class="stage-medallion-ring" viewBox="0 0 88 88" aria-hidden="true">
            <circle cx="44" cy="44" r="40" fill="none" stroke-width="1.3" stroke-dasharray="3 6" />
          </svg>
          <div class="stage-medallion-inner">${medallionVisual}</div>
          <span class="stage-seal"><i data-ui-icon="check" class="ico-xs"></i></span>
        </div>
        <div class="stage-trail"><div class="stage-trail-fill"></div></div>
      `;
      rail.querySelector(".stage-medallion")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openGroupModal(g.id);
        }
      });

      const section = document.createElement("section");
      section.className = `task-section ${collapsedGroups.has(g.id) ? "is-collapsed" : ""}`;
      section.dataset.group = g.id;

      const head = document.createElement("div");
      head.className = "section-header";

      const mobileBadgeVisual = renderStageVisual(g, "mobile");

      const nbChatCount = activeNbs.filter((n) => appState.neighbors[n.id]?.chat).length;
      const nbGiftCount = activeNbs.filter((n) => appState.neighbors[n.id]?.gift).length;
      const allNbsDone = activeNbs.length > 0 && activeNbs.every((n) => isNeighborDone(appState.neighbors[n.id]));

      head.innerHTML = `
        <div class="section-heading-group">
          <span class="section-mobile-badge" aria-hidden="true">${mobileBadgeVisual}</span>
          <h2 class="section-title" title="Bấm đúp hoặc bấm nút bút để đổi tên mục lớn"></h2>
          ${isNeighborsStage ? `
            <div class="nb-legend-row">
              <span class="nb-legend-item"><i data-ui-icon="chat" class="ico-xs"></i><span id="nb-chat-summary">Đã trò chuyện ${nbChatCount}/${activeNbs.length}</span></span>
              <span class="nb-legend-item"><i data-ui-icon="gift_box" class="ico-xs"></i><span id="nb-gift-summary">Đã tặng ${nbGiftCount}/${activeNbs.length}</span></span>
            </div>
          ` : ""}
        </div>
        <span class="chapter-constellation-line" aria-hidden="true"><i class="chapter-star">${STAR_SVG}</i></span>
        <div class="section-actions">
          ${isNeighborsStage ? `
            <button type="button" class="section-text-btn" data-nb-action="pick">Chọn Hàng Xóm</button>
            <button type="button" class="section-text-btn" data-nb-action="mark-all">${allNbsDone ? "Bỏ tích hết" : "Tích xong hết"}</button>
          ` : ""}
          <span class="section-badge ${metrics.complete ? "is-complete" : ""}" data-group="${g.id}">${metrics.done}/${metrics.total}</span>
          <button class="icon-btn section-toggle" type="button" aria-expanded="${!collapsedGroups.has(g.id)}" aria-controls="body-${g.id}">
            <i data-ui-icon="chevron-down" class="section-chevron ico-sm"></i>
          </button>
          <button class="icon-btn section-edit" type="button">
            <i data-ui-icon="pencil" class="ico-xs"></i>
          </button>
          <button class="icon-btn section-grip" type="button" aria-describedby="drag-help">
            ${GRIP_ICON}
          </button>
        </div>
      `;

      const secTitleEl = head.querySelector(".section-title");
      secTitleEl.textContent = g.label;
      secTitleEl.addEventListener("dblclick", () => openGroupModal(g.id));
      const toggleBtn = head.querySelector(".section-toggle");
      toggleBtn.setAttribute("aria-label", `Thu gọn hoặc mở chặng ${g.label}`);
      toggleBtn.addEventListener("click", () => {
        if (Date.now() < suppressSectionClickUntil) return;
        window.PetitFX?.SFX.click();
        const collapse = !collapsedGroups.has(g.id);
        if (collapse) collapsedGroups.add(g.id);
        else collapsedGroups.delete(g.id);
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
        section.classList.toggle("is-collapsed", collapse);
        toggleBtn.setAttribute("aria-expanded", String(!collapse));
      });

      const editBtn = head.querySelector(".section-edit");
      editBtn.setAttribute("aria-label", `Sửa chặng ${g.label}`);
      editBtn.title = "Sửa chặng";
      editBtn.addEventListener("click", () => openGroupModal(g.id));

      const gripBtn = head.querySelector(".section-grip");
      gripBtn.setAttribute("aria-label", `Di chuyển chặng ${g.label}`);
      gripBtn.title = "Kéo để đổi thứ tự chặng";

      if (isNeighborsStage) {
        head.querySelector('[data-nb-action="pick"]')?.addEventListener("click", () => openCustomizeModal());
        head.querySelector('[data-nb-action="mark-all"]')?.addEventListener("click", () => markAllNeighborsToday());
      }

      section.appendChild(head);

      const body = document.createElement("div");
      body.className = "stage-body";
      body.id = `body-${g.id}`;

      if (isNeighborsStage && activeFilter !== "priority" && activeFilter !== "weekly") {
        body.appendChild(buildNeighborsDeckElement());
      }

      if (!isNeighborsStage || groupTasks.length > 0) {
        const list = document.createElement("div");
        list.className = "task-list";
        list.id = `tasks-${g.id}`;

        if (!groupTasks.length) {
          const drop = document.createElement("p");
          drop.className = "section-drop-zone";
          drop.textContent = "Chưa có việc nào hiển thị trong chặng này. Bấm Sửa danh sách hoặc kéo việc vào đây.";
          list.appendChild(drop);
        } else {
          groupTasks.forEach((task) => {
            list.appendChild(buildTaskCardElement(task));
          });
        }
        body.appendChild(list);
      }

      const fpCardTask = appState.tasks.find((t) => t.id === "daily_footprints_card");
      const fpHostGroup = fpCardTask && !fpCardTask.hidden ? fpCardTask.group : "phone";
      if (g.id === fpHostGroup && fpDrawer) {
        fpDrawer.hidden = false;
        body.appendChild(fpDrawer);
      }

      section.appendChild(body);
      stageRow.append(rail, section);
      frag.appendChild(stageRow);
    });

    if (fpDrawer && fpDrawer.parentElement === document.getElementById("app")) {
      fpDrawer.hidden = activeFilter === "neighbors";
    }

    container.appendChild(frag);
    document.getElementById("btn-empty-pick-nb")?.addEventListener("click", () => openCustomizeModal());

    refreshIcons(container);
    updateSummaryUI(useFlip);
    updateTimers();
    observeStageVisibility();

    if (flipState) {
      Flip.from(flipState, {
        duration: 0.36,
        ease: "power2.inOut",
        scale: false,
        stagger: 0.012,
        onEnter: (els) => gsap.fromTo(els, { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.26, ease: "back.out(1.6)" }),
      });
    }
  }

  function observeStageVisibility() {
    if (stageVisibilityObserver) {
      stageVisibilityObserver.disconnect();
      stageVisibilityObserver = null;
    }
    if (typeof IntersectionObserver === "undefined") return;
    stageVisibilityObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const off = !entry.isIntersecting;
          entry.target.classList.toggle("is-offscreen", off);
          if (entry.target.id === "hero-banner" && heroPlanetFloatTween) {
            if (off) heroPlanetFloatTween.pause();
            else heroPlanetFloatTween.play();
          }
        });
      },
      { rootMargin: "200px 0px" }
    );
    const hero = document.getElementById("hero-banner");
    if (hero) stageVisibilityObserver.observe(hero);
    document.querySelectorAll("#checklist-container .journey-stage").forEach((el) => {
      stageVisibilityObserver.observe(el);
    });
  }

  function buildTaskCardElement(task) {
    const hasSteps = Boolean(task.target && task.target >= 2);
    const visual = getTaskVisual(task);
    const card = document.createElement("article");
    card.className = `task-card ${task.completed ? "is-done" : ""} ${hasSteps ? "has-steps" : ""}`;
    card.dataset.id = task.id;
    card.dataset.tone = visual.tone || "sky";
    card.dataset.flipId = `card-${task.id}`;

    const holo = document.createElement("span");
    holo.className = "holo-foil";
    holo.setAttribute("aria-hidden", "true");

    const shimmer = document.createElement("span");
    shimmer.className = "ticket-shimmer";
    shimmer.setAttribute("aria-hidden", "true");

    const astralFrame = document.createElement("span");
    astralFrame.className = "astral-frame";
    astralFrame.setAttribute("aria-hidden", "true");
    astralFrame.innerHTML = `<i class="c-star tl">${STAR_SVG}</i><i class="c-star tr">${STAR_SVG}</i><i class="c-star bl">${STAR_SVG}</i><i class="c-star br">${STAR_SVG}</i>`;

    card.addEventListener("click", (e) => {
      if (Date.now() < suppressCardClickUntil) return;
      if (e.target.closest(".task-stamp-zone, .task-card-tools")) return;
      if (task.target && task.target >= 2 && task.target <= 3) {
        const nextStep = task.completed ? 0 : Math.min(task.target, (task.progress || 0) + 1);
        handleStepTarget(task.id, nextStep, e);
      } else {
        handleToggle(task.id, e);
      }
    });

    let artEl;
    if (visual.img) {
      artEl = document.createElement("span");
      artEl.className = `task-art tone-${visual.tone || "sky"}`;
      artEl.setAttribute("aria-hidden", "true");
      const im = document.createElement("img");
      im.src = visual.img;
      im.alt = "";
      im.width = 40;
      im.height = 40;
      im.decoding = "async";
      artEl.appendChild(im);
    } else {
      artEl = document.createElement("span");
      artEl.className = `emblem-badge emblem-${visual.tone}`;
      artEl.setAttribute("aria-hidden", "true");
      artEl.innerHTML = renderIcon(visual.icon, "ico-md");
    }

    const content = document.createElement("div");
    content.className = "task-content";

    const titleEl = document.createElement("span");
    titleEl.className = "task-title";
    titleEl.textContent = task.title;
    titleEl.title = "Bấm đúp hoặc bấm nút bút để sửa việc";
    titleEl.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      openTaskModal(task.id);
    });
    if (task.cadence === "weekly") {
      const w = document.createElement("span");
      w.className = "cadence-chip";
      w.textContent = "Tuần";
      titleEl.appendChild(w);
    }
    content.appendChild(titleEl);

    if (task.note) {
      const noteEl = document.createElement("p");
      noteEl.className = "task-note";
      noteEl.textContent = task.note;
      content.appendChild(noteEl);
    }

    if (task.id === "glenns_goods") {
      const chip = document.createElement("span");
      chip.id = "market-live-chip";
      chip.className = "market-live-text";
      chip.textContent = getMarketSlotInfo(new Date()).label;
      content.appendChild(chip);
    }

    const stampZone = document.createElement("div");
    stampZone.className = "task-stamp-zone";

    if (task.target && task.target >= 2 && task.target <= 3) {
      const group = document.createElement("div");
      group.className = "step-stamps";
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", `${task.title}: ${task.progress || 0} trên ${task.target}`);
      for (let i = 1; i <= task.target; i++) {
        const sBtn = document.createElement("button");
        sBtn.type = "button";
        const stamped = (task.progress || 0) >= i;
        sBtn.className = `step-stamp-btn ${stamped ? "is-stamped" : ""}`;
        sBtn.dataset.step = String(i);
        sBtn.innerHTML = `<span class="diamond-inner">${i}</span>`;
        sBtn.setAttribute("aria-label", `${task.title} lần ${i}`);
        sBtn.setAttribute("aria-pressed", String(stamped));
        sBtn.addEventListener("click", (e) => {
          const cur = task.progress || 0;
          const next = cur === i ? i - 1 : i;
          handleStepTarget(task.id, next, e);
        });
        group.appendChild(sBtn);
      }
      stampZone.appendChild(group);
    } else if (task.target && task.target > 3) {
      const stepper = document.createElement("div");
      stepper.className = "stepper";
      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "stepper-btn";
      minusBtn.textContent = "−";
      minusBtn.setAttribute("aria-label", `Giảm ${task.title}`);
      minusBtn.addEventListener("click", (e) => handleProgress(task.id, -1, e));

      const val = document.createElement("span");
      val.className = "stepper-value";
      val.textContent = `${task.progress}/${task.target}`;

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "stepper-btn";
      plusBtn.textContent = "+";
      plusBtn.setAttribute("aria-label", `Tăng ${task.title}`);
      plusBtn.addEventListener("click", (e) => handleProgress(task.id, 1, e));

      stepper.append(minusBtn, val, plusBtn);
      stampZone.appendChild(stepper);
    } else {
      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "stamp-btn";
      checkBtn.setAttribute("aria-label", `Đánh dấu ${task.title}`);
      checkBtn.setAttribute("aria-pressed", String(Boolean(task.completed)));
      checkBtn.innerHTML = `<span class="diamond-inner"><i data-ui-icon="check" class="ico-sm"></i></span>`;
      checkBtn.addEventListener("click", (e) => handleToggle(task.id, e));
      stampZone.appendChild(checkBtn);
    }

    const tools = document.createElement("div");
    tools.className = "task-card-tools";

    const starBtn = document.createElement("button");
    starBtn.type = "button";
    starBtn.className = `task-tool-btn star-btn ${task.priority ? "is-starred" : ""}`;
    starBtn.title = task.priority ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên";
    starBtn.setAttribute("aria-label", starBtn.title);
    starBtn.innerHTML = `<jigg-icon class="ico-xs" name="star" variant="${task.priority ? "solid" : "duotone"}" size="15" animate="hover" sound></jigg-icon>`;
    starBtn.addEventListener("click", () => handlePriority(task.id));

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "task-tool-btn";
    editBtn.title = "Sửa hoặc xóa việc";
    editBtn.setAttribute("aria-label", `Sửa ${task.title}`);
    editBtn.innerHTML = `<i data-ui-icon="pencil" class="ico-xs"></i>`;
    editBtn.addEventListener("click", () => openTaskModal(task.id));

    const grip = document.createElement("button");
    grip.type = "button";
    grip.className = "task-tool-btn task-grip";
    grip.title = "Kéo để đổi vị trí";
    grip.setAttribute("aria-label", `Di chuyển ${task.title}`);
    grip.setAttribute("aria-describedby", "drag-help");
    grip.innerHTML = GRIP_ICON;

    tools.append(starBtn, editBtn, grip);
    card.append(holo, shimmer, astralFrame, artEl, content, stampZone, tools);
    attach3DCardTilt(card, null, 2.0);
    return card;
  }

  // ===== Task Actions =====
  function handleToggle(id, evt) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    if (t.target) {
      t.progress = t.completed ? t.target : 0;
    }
    if (t.id === "daily_footprints_card") {
      const fp = ensureFootprintsState();
      if (t.completed && fp.laps === 0) fp.laps = fp.max_laps;
      else if (!t.completed) fp.laps = 0;
      updateFootprintsTrackUI(true);
    }
    if (t.completed) {
      const combo = window.PetitFX?.SFX.check() || 1;
      showComboBadge(combo);
      if (evt?.clientX) {
        window.PetitFX?.CanvasFX.burst(evt.clientX, evt.clientY, { count: 20, theme: "stamp" });
        spawnFloatLabel(evt.clientX, evt.clientY, combo >= 3 ? `Combo x${combo}` : "Đã đóng dấu");
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    updateLocalStreak(appState);
    if (activeFilter === "todo") renderFullList(true);
    else {
      patchCardInPlace(t, true);
      updateSummaryUI(true);
    }
    persistState();
  }

  function handleStepTarget(id, nextProgress, evt) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t || !t.target) return;
    const prev = t.progress || 0;
    const clamped = Math.max(0, Math.min(t.target, nextProgress));
    if (clamped === prev && t.completed === (clamped >= t.target)) return;
    t.progress = clamped;
    t.completed = clamped >= t.target;

    if (clamped > prev) {
      if (t.completed) {
        const combo = window.PetitFX?.SFX.check() || 1;
        showComboBadge(combo);
      } else {
        window.PetitFX?.SFX.step(clamped);
      }
      if (evt?.clientX) {
        window.PetitFX?.CanvasFX.burst(evt.clientX, evt.clientY, { count: t.completed ? 24 : 12, theme: "stamp" });
        spawnFloatLabel(evt.clientX, evt.clientY, `${clamped}/${t.target} ${t.unit || ""}`.trim());
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    updateLocalStreak(appState);
    if (activeFilter === "todo" && t.completed) renderFullList(true);
    else {
      patchCardInPlace(t, true);
      updateSummaryUI(true);
    }
    persistState();
  }

  function handleProgress(id, delta, evt) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    const cap = t.target || 99;
    handleStepTarget(id, Math.max(0, Math.min(cap, (t.progress || 0) + delta)), evt);
  }

  function handlePriority(id) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    t.priority = !t.priority;
    window.PetitFX?.SFX.click();
    updateLocalStreak(appState);
    if (activeFilter === "priority") renderFullList(true);
    else {
      patchCardInPlace(t);
      updateSummaryUI(false);
    }
    persistState();
  }

  // ===== "Sửa danh sách" Quick Customizer Modal =====
  function renderCustomizeModalContent() {
    const nbGrid = document.getElementById("customize-neighbors-grid");
    const resGrid = document.getElementById("customize-residents-grid");
    const tasksGrid = document.getElementById("customize-tasks-grid");
    const nbSummary = document.getElementById("customize-nb-summary");
    if (!nbGrid || !resGrid || !tasksGrid) return;

    const buildNbButtons = (list) =>
      list.map((nb) => {
        const active = Boolean(appState.neighbors[nb.id]?.active);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "customize-nb-btn";
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute("aria-label", `${nb.name}: ${active ? "Đang theo dõi" : "Chưa gặp trên đảo"}`);
        btn.title = active ? `Bấm để ẩn ${nb.name}` : `Bấm để hiện ${nb.name}`;
        btn.innerHTML = `<img src="${nb.avatar}" alt="" width="40" height="40" /><span></span>`;
        btn.querySelector("span").textContent = getNeighborDisplayName(nb);
        btn.addEventListener("click", () => {
          appState.neighbors[nb.id].active = !appState.neighbors[nb.id].active;
          window.PetitFX?.SFX.click();
          persistState();
          renderCustomizeModalContent();
          renderFullList(false);
        });
        return btn;
      });

    nbGrid.replaceChildren(...buildNbButtons(NEIGHBORS.filter((n) => n.kind === "neighbor")));
    resGrid.replaceChildren(...buildNbButtons(NEIGHBORS.filter((n) => n.kind === "resident")));

    const activeCount = getActiveNeighbors().length;
    if (nbSummary) nbSummary.textContent = `Đang theo dõi ${activeCount} gương mặt trên đảo`;

    tasksGrid.replaceChildren(
      ...appState.tasks.map((task) => {
        const enabled = !task.hidden;
        const visual = getTaskVisual(task);
        const row = document.createElement("button");
        row.type = "button";
        row.role = "switch";
        row.className = "customize-switch-row";
        row.setAttribute("aria-checked", String(enabled));

        const artHtml = visual.img
          ? `<img src="${visual.img}" alt="" width="30" height="30" />`
          : `<span class="emblem-badge emblem-${visual.tone}">${renderIcon(visual.icon, "ico-sm")}</span>`;

        row.innerHTML = `
          <span class="customize-switch-info">
            ${artHtml}
            <span class="customize-switch-title"></span>
          </span>
          <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        `;
        row.querySelector(".customize-switch-title").textContent = task.title;
        row.addEventListener("click", () => {
          task.hidden = !task.hidden;
          window.PetitFX?.SFX.click();
          updateLocalStreak(appState);
          persistState();
          renderCustomizeModalContent();
          renderFullList(false);
        });
        return row;
      })
    );
  }

  function openCustomizeModal() {
    renderCustomizeModalContent();
    openModal("modal-customize");
  }

  // ===== Neighbor Gift & Affinity Pocket Modal =====
  function renderNeighborModalContent(nbId) {
    const nb = NEIGHBOR_MAP.get(nbId);
    const st = appState?.neighbors?.[nbId];
    if (!nb || !st) return;

    document.getElementById("nb-modal-name").textContent = st.nickname ? `${st.nickname} (${nb.name})` : nb.name;
    const quoteEl = document.getElementById("nb-modal-quote");
    quoteEl.textContent = nb.quote || "";
    quoteEl.hidden = !nb.quote;

    const av = document.getElementById("nb-modal-avatar");
    av.src = nb.avatar;
    av.alt = nb.name;

    document.getElementById("nb-modal-planet").textContent = nb.planet;
    document.getElementById("nb-modal-birthday").textContent = nb.birthday.label;
    const bdayStatus = getBirthdayStatus(nb.birthday);
    const bdayTag = document.getElementById("nb-modal-bday-tag");
    bdayTag.textContent = bdayStatus;
    bdayTag.hidden = !bdayStatus;

    document.getElementById("nb-modal-specialty").textContent = nb.specialty;

    const chatBtn = document.getElementById("btn-nb-modal-chat");
    const giftBtn = document.getElementById("btn-nb-modal-gift");
    chatBtn.classList.toggle("is-done-chat", Boolean(st.chat));
    chatBtn.setAttribute("aria-pressed", String(Boolean(st.chat)));
    document.getElementById("nb-modal-chat-text").textContent = st.chat ? "Đã trò chuyện hôm nay" : "Đánh dấu đã trò chuyện";

    giftBtn.classList.toggle("is-done-gift", Boolean(st.gift));
    giftBtn.setAttribute("aria-pressed", String(Boolean(st.gift)));
    document.getElementById("nb-modal-gift-text").textContent = st.gift ? "Đã tặng quà hôm nay" : "Đánh dấu đã tặng quà";

    const giftsWrap = document.getElementById("nb-modal-gifts");
    if (nb.gifts && nb.gifts.length > 0) {
      giftsWrap.replaceChildren(
        ...nb.gifts.map((g) => {
          const card = document.createElement("div");
          card.className = "nb-gift-card";
          card.innerHTML = `<img src="${g.img}" alt="" width="38" height="38" /><span class="nb-gift-name"></span>`;
          card.querySelector(".nb-gift-name").textContent = g.name;
          return card;
        })
      );
    } else {
      const empty = document.createElement("div");
      empty.className = "nb-gift-empty";
      empty.textContent = nb.kind === "resident"
        ? "Cư dân đặc biệt trên đảo · Ghé trò chuyện và sử dụng dịch vụ hằng ngày."
        : "Tặng món ăn, hoa trái hoặc nội thất hợp chủ đề bờ biển để tăng nhanh Độ Thân Thiết.";
      giftsWrap.replaceChildren(empty);
    }

    const chosenTheme = st.cardTheme || "auto";
    const themeMeta = CARD_THEMES.find((t) => t.key === chosenTheme) || CARD_THEMES[0];
    const themeLabelEl = document.getElementById("nb-card-theme-label");
    const themeTrackEl = document.getElementById("nb-card-theme-track");
    if (themeLabelEl) themeLabelEl.textContent = themeMeta.label;
    if (themeTrackEl) {
      themeTrackEl.replaceChildren(
        ...CARD_THEMES.map((th) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.role = "radio";
          chip.className = "nb-theme-chip";
          chip.setAttribute("aria-checked", String(th.key === chosenTheme));
          chip.setAttribute("aria-label", `Giao diện thẻ: ${th.label}`);
          const dot = document.createElement("span");
          dot.className = `nb-theme-dot ${th.key === "auto" ? "is-auto-gem" : ""}`;
          if (th.fill) dot.style.setProperty("--gem-fill", th.fill);
          const lbl = document.createElement("span");
          lbl.textContent = th.label;
          chip.append(dot, lbl);
          chip.addEventListener("click", (e) => setNeighborCardTheme(nbId, th.key, e));
          return chip;
        })
      );
    }

    const orderSectionEl = document.getElementById("nb-card-order-section");
    const orderLabelEl = document.getElementById("nb-card-order-label");
    const orderTrackEl = document.getElementById("nb-card-order-track");
    const activeNbs = getActiveNeighbors();
    const activeIdx = activeNbs.findIndex((n) => n.id === nbId);
    if (orderSectionEl && orderLabelEl && orderTrackEl) {
      if (activeIdx < 0) {
        orderSectionEl.hidden = true;
      } else {
        orderSectionEl.hidden = false;
        const curSlot = activeIdx + 1;
        orderLabelEl.textContent = `#${String(curSlot).padStart(2, "0")} / ${activeNbs.length}`;
        orderTrackEl.replaceChildren(
          ...activeNbs.map((_, idx) => {
            const slotNum = idx + 1;
            const code = `#${String(slotNum).padStart(2, "0")}`;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.role = "radio";
            btn.className = "nb-order-chip";
            btn.textContent = code;
            btn.setAttribute("aria-checked", String(slotNum === curSlot));
            btn.setAttribute("aria-label", `Đặt vị trí thẻ ${code}`);
            btn.addEventListener("click", () => moveNeighborToActiveSlot(nbId, slotNum));
            return btn;
          })
        );
      }
    }

    const curLv = st.affinity || 1;
    document.getElementById("nb-affinity-label").textContent = `Cấp ${curLv} / 7`;
    const track = document.getElementById("nb-affinity-track");
    track.replaceChildren(
      ...Array.from({ length: 7 }, (_, idx) => {
        const lv = idx + 1;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.role = "radio";
        btn.className = `nb-lv-btn ${lv <= curLv ? "is-reached" : ""}`;
        btn.setAttribute("aria-checked", String(lv === curLv));
        btn.setAttribute("aria-label", `Độ Thân Thiết cấp ${lv}`);
        btn.textContent = `Lv.${lv}`;
        btn.addEventListener("click", (e) => {
          st.affinity = lv;
          window.PetitFX?.SFX.step(lv);
          const r = e.currentTarget.getBoundingClientRect();
          window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 12, theme: "heart" });
          persistState();
          renderNeighborModalContent(nbId);
          patchNeighborCard(nbId);
        });
        return btn;
      })
    );

    const nickInput = document.getElementById("nb-modal-nickname");
    if (nickInput && document.activeElement !== nickInput) nickInput.value = st.nickname || "";

    const memoInput = document.getElementById("nb-modal-memo");
    if (document.activeElement !== memoInput) memoInput.value = st.memo || "";

    const toggleActiveBtn = document.getElementById("btn-nb-toggle-active");
    toggleActiveBtn.textContent = st.active ? "Tạm ẩn (chưa gặp)" : "Hiện trên đảo";
  }

  function openNeighborModal(nbId) {
    inspectingNeighborId = nbId;
    renderNeighborModalContent(nbId);
    openModal("modal-neighbor");
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo("#nb-modal-avatar", { scale: 0.55, rotation: -12 }, { scale: 1, rotation: 0, duration: 0.48, ease: "back.out(1.9)" });
      gsap.fromTo("#nb-modal-gifts > *", { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.06, ease: "power2.out" });
    }
  }

  // ===== Pickers & Group / Task Editors =====
  function setPickerTab(picker, tabKind) {
    if (!picker) return;
    picker.dataset.activeTab = tabKind;
    picker.querySelectorAll("[data-picker-tab]").forEach((tabBtn) => {
      const active = tabBtn.dataset.pickerTab === tabKind;
      tabBtn.classList.toggle("is-active", active);
      tabBtn.setAttribute("aria-selected", String(active));
    });
    picker.querySelectorAll(".icon-choice").forEach((choice) => {
      choice.hidden = choice.dataset.iconKind && choice.dataset.iconKind !== tabKind;
    });
  }

  function ensureCustomChoiceButton(picker, dataUrl, label = "Ảnh sticker riêng") {
    const options = picker?.querySelector(".icon-options");
    if (!options || !isCustomImageIcon(dataUrl)) return null;
    const existing = [...options.querySelectorAll(".icon-choice")].find((btn) => btn.dataset.choice === dataUrl);
    if (existing) return existing;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-choice";
    btn.dataset.choice = dataUrl;
    btn.dataset.iconKind = "sticker";
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.innerHTML = renderIcon(dataUrl, "picker-sticker");
    options.prepend(btn);
    return btn;
  }

  function selectPickerOption(picker, key) {
    if (!picker) return;
    if (isCustomImageIcon(key)) ensureCustomChoiceButton(picker, key);
    const allChoices = [...picker.querySelectorAll("[data-choice]")];
    const option = allChoices.find((btn) => btn.dataset.choice === key) || allChoices[0];
    if (!option) return;
    if (option.dataset.iconKind && picker.querySelector("[data-picker-tab]")) {
      setPickerTab(picker, option.dataset.iconKind);
    }
    picker.dataset.selected = option.dataset.choice;
    allChoices.forEach((button) => {
      button.setAttribute("aria-pressed", String(button === option));
    });
    const selection = picker.querySelector("output");
    if (selection) selection.value = `Đang chọn: ${option.getAttribute("aria-label")}`;
  }

  function bindPicker(picker) {
    picker.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-picker-tab]");
      if (tabBtn) {
        setPickerTab(picker, tabBtn.dataset.pickerTab);
        window.PetitFX?.SFX.click();
        return;
      }
      const uploadBtn = e.target.closest(".picker-upload-btn");
      if (uploadBtn) {
        picker.querySelector(".picker-upload-input")?.click();
        return;
      }
      const option = e.target.closest("[data-choice]");
      if (option) {
        selectPickerOption(picker, option.dataset.choice);
        window.PetitFX?.SFX.click();
      }
    });

    const uploadInput = picker.querySelector(".picker-upload-input");
    uploadInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 88, 0.84, true);
        ensureCustomChoiceButton(picker, dataUrl, `Ảnh riêng (${file.name.slice(0, 20)})`);
        setPickerTab(picker, "sticker");
        selectPickerOption(picker, dataUrl);
        revealPickedIcon(picker.id);
        window.PetitFX?.SFX.check();
        showToast("Đã tải biểu tượng riêng.");
      } catch (_) {
        showToast("Không đọc được ảnh biểu tượng, hãy chọn ảnh khác.");
      }
    });
  }

  function buildPickers() {
    const template = document.getElementById("icon-picker-template");
    for (const id of ["task-icon-picker", "group-icon-picker"]) {
      const picker = document.getElementById(id);
      picker.append(template.content.cloneNode(true));
      picker.querySelector(".icon-options").innerHTML = ICON_LIST.map(({ key, label, kind }) => {
        const cls = kind === "sticker" ? "picker-sticker" : "picker-icon";
        return `<button type="button" class="icon-choice" data-choice="${key}" data-icon-kind="${kind || "jigg"}" aria-label="${label}" title="${label}">${renderIcon(key, cls)}</button>`;
      }).join("");
      setPickerTab(picker, "sticker");
      bindPicker(picker);
    }
    const tones = document.getElementById("task-tones");
    tones.innerHTML = TONE_LIST.map(({ key, label }) =>
      `<button type="button" class="emblem-badge emblem-${key} tone-choice" data-choice="${key}" aria-label="${label}" title="${label}"></button>`
    ).join("");
    bindPicker(tones);
  }

  function revealPickedIcon(id) {
    const options = document.querySelector(`#${id} .icon-options`);
    const selected = options?.querySelector('[aria-pressed="true"]');
    if (!options || !selected) return;
    const top = selected.offsetTop;
    const bottom = top + selected.offsetHeight;
    if (bottom <= options.clientHeight - 8) {
      options.scrollTop = 0;
    } else {
      options.scrollTop = Math.max(0, top - options.clientHeight / 2 + selected.offsetHeight / 2);
    }
  }

  function setGroupDropdownOpen(open) {
    const wrap = document.getElementById("group-dropdown");
    const trigger = document.getElementById("group-select-trigger");
    const menu = document.getElementById("group-pills");
    if (!wrap || !trigger || !menu) return;
    wrap.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  }

  function updateGroupDropdownValue() {
    const val = document.getElementById("group-select-value");
    if (!val) return;
    const current = appState.groups.find((g) => g.id === selectedNewGroup) || appState.groups[0];
    if (!current) return;
    selectedNewGroup = current.id;
    val.innerHTML = `${renderStageVisual(current, "mobile")}<span></span>`;
    val.querySelector("span").textContent = current.label;
  }

  function renderGroupPills() {
    const menu = document.getElementById("group-pills");
    updateGroupDropdownValue();
    menu.replaceChildren(
      ...appState.groups.map((group) => {
        const selected = group.id === selectedNewGroup;
        const opt = document.createElement("button");
        opt.type = "button";
        opt.role = "option";
        opt.dataset.group = group.id;
        opt.className = "pp-select-option";
        opt.setAttribute("aria-selected", String(selected));
        const main = document.createElement("span");
        main.className = "pp-select-option-main";
        main.innerHTML = renderStageVisual(group, "mobile");
        const label = document.createElement("span");
        label.textContent = group.label;
        main.appendChild(label);
        opt.appendChild(main);
        return opt;
      })
    );
    setGroupDropdownOpen(false);
  }

  function updateGroupOrderButtons() {
    const orderRow = document.getElementById("group-order-row");
    const upBtn = document.getElementById("btn-group-move-up");
    const downBtn = document.getElementById("btn-group-move-down");
    if (!orderRow || !upBtn || !downBtn) return;
    const idx = editingGroupId ? appState.groups.findIndex((g) => g.id === editingGroupId) : -1;
    if (idx < 0 || appState.groups.length < 2) {
      orderRow.hidden = true;
      return;
    }
    orderRow.hidden = false;
    upBtn.disabled = idx === 0;
    downBtn.disabled = idx >= appState.groups.length - 1;
  }

  function openGroupModal(id) {
    const group = appState.groups.find((item) => item.id === id);
    editingGroupId = id;
    document.getElementById("modal-group-title").textContent = group ? "Sửa mục lớn" : "Thêm mục lớn mới";
    document.getElementById("btn-save-group").textContent = group ? "Lưu thay đổi" : "Lưu mục lớn";
    const input = document.getElementById("input-group-label");
    input.value = group?.label ?? "";
    const remove = document.getElementById("btn-delete-group");
    const message = document.getElementById("group-delete-message");
    const protectedStage = group?.id === "neighbors_stage";
    const lastGroup = Boolean(group) && appState.groups.length <= 1;
    remove.hidden = !group;
    remove.disabled = lastGroup || protectedStage;
    remove.classList.remove("is-confirm");
    remove.textContent = "Xóa chặng";
    message.hidden = !(lastGroup || protectedStage);
    message.textContent = protectedStage
      ? "Chặng Hàng Xóm là chặng cố định của đảo (vẫn đổi tên, biểu tượng và thứ tự tự do)."
      : (lastGroup ? "Cần giữ lại ít nhất một chặng." : "");
    updateGroupOrderButtons();
    const initialIcon = group ? getStageIconKey(group) : "sticker:teapot";
    selectPickerOption(document.getElementById("group-icon-picker"), initialIcon);
    openModal("modal-group");
    input.focus();
    revealPickedIcon("group-icon-picker");
  }

  function bindGroupEditor() {
    buildPickers();
    document.getElementById("group-select-trigger").addEventListener("click", () => {
      const wrap = document.getElementById("group-dropdown");
      setGroupDropdownOpen(!wrap.classList.contains("is-open"));
    });
    document.getElementById("group-pills").addEventListener("click", (e) => {
      const opt = e.target.closest(".pp-select-option");
      if (!opt) return;
      selectedNewGroup = opt.dataset.group;
      renderGroupPills();
      window.PetitFX?.SFX.click();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#group-dropdown")) setGroupDropdownOpen(false);
    });
    document.getElementById("btn-add-group").addEventListener("click", () => {
      if (!document.getElementById("modal-customize").hidden) closeModal("modal-customize");
      openGroupModal(null);
    });
    document.getElementById("btn-group-move-up")?.addEventListener("click", () => {
      if (!editingGroupId) return;
      const idx = appState.groups.findIndex((g) => g.id === editingGroupId);
      if (idx > 0 && moveGroup(editingGroupId, appState.groups[idx - 1].id, true)) {
        window.PetitFX?.SFX.step(3);
        updateGroupOrderButtons();
        showToast("Đã đưa chặng lên trên.");
      }
    });
    document.getElementById("btn-group-move-down")?.addEventListener("click", () => {
      if (!editingGroupId) return;
      const idx = appState.groups.findIndex((g) => g.id === editingGroupId);
      if (idx >= 0 && idx < appState.groups.length - 1 && moveGroup(editingGroupId, appState.groups[idx + 1].id, false)) {
        window.PetitFX?.SFX.step(3);
        updateGroupOrderButtons();
        showToast("Đã đưa chặng xuống dưới.");
      }
    });
    document.getElementById("form-group").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("input-group-label");
      const label = input.value.trim();
      if (!label) {
        input.value = "";
        input.focus();
        return;
      }
      const icon = document.getElementById("group-icon-picker").dataset.selected || "sticker:teapot";
      if (editingGroupId) {
        appState.groups = appState.groups.map((g) => (g.id === editingGroupId ? { ...g, label, icon, edited: true } : g));
      } else {
        appState.groups = [...appState.groups, { id: `group_${crypto.randomUUID()}`, label, icon, edited: true, custom: true }];
      }
      window.PetitFX?.SFX.check();
      closeModal("modal-group");
      persistState();
      renderFullList(true);
      showToast(editingGroupId ? "Đã cập nhật mục lớn." : "Đã thêm mục lớn mới.");
    });

    document.getElementById("btn-delete-group").addEventListener("click", (e) => {
      if (!editingGroupId || editingGroupId === "neighbors_stage") return;
      const remaining = appState.groups.filter(({ id }) => id !== editingGroupId);
      if (!remaining.length) return;
      const button = e.currentTarget;
      const destination = remaining[0];
      if (!button.classList.contains("is-confirm")) {
        const message = document.getElementById("group-delete-message");
        const count = appState.tasks.filter(({ group }) => group === editingGroupId).length;
        message.textContent = count
          ? `${count} việc sẽ chuyển sang chặng “${destination.label}”.`
          : "Chặng trống này sẽ bị xóa.";
        message.hidden = false;
        button.classList.add("is-confirm");
        button.textContent = "Xác nhận xóa";
        return;
      }
      const snapshot = {
        groups: appState.groups.map((g) => ({ ...g })),
        tasks: appState.tasks.map((t) => ({ ...t })),
      };
      appState.tasks = appState.tasks.map((t) => (t.group === editingGroupId ? { ...t, group: destination.id } : t));
      appState.groups = remaining;
      collapsedGroups.delete(editingGroupId);
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
      closeModal("modal-group");
      persistState();
      renderFullList(true);
      showToast("Đã xóa chặng.", {
        label: "Hoàn tác",
        onClick: () => {
          appState.groups = snapshot.groups;
          appState.tasks = snapshot.tasks;
          persistState();
          renderFullList(true);
        },
      });
    });
  }

  // ===== Drag & Drop =====
  function moveGroup(groupId, targetGroupId, before) {
    const fromIdx = appState.groups.findIndex((g) => g.id === groupId);
    if (fromIdx < 0) return false;
    const groups = appState.groups.slice();
    const [moved] = groups.splice(fromIdx, 1);
    let toIdx = targetGroupId ? groups.findIndex((g) => g.id === targetGroupId) : groups.length;
    if (toIdx < 0) toIdx = groups.length;
    else if (!before) toIdx += 1;
    groups.splice(toIdx, 0, moved);
    if (groups.every((g, i) => g.id === appState.groups[i].id)) return false;
    appState.groups = groups;
    persistState();
    renderFullList(true);
    return true;
  }

  function bindSectionDragAndDrop() {
    const container = document.getElementById("checklist-container");
    let sdrag = null;
    let lastSwapAt = 0;

    function finishSectionDrag(commitDrop = false) {
      if (!sdrag) return;
      const { stageRow, section, ghost, captureEl, pointer, active, moved, fromMedallion, groupId } = sdrag;
      sdrag = null;
      if (captureEl?.hasPointerCapture?.(pointer)) captureEl.releasePointerCapture(pointer);
      document.body.classList.remove("is-dragging-card");

      if (!active) {
        stageRow.classList.remove("is-section-dragging");
        ghost?.remove();
        if (commitDrop && fromMedallion) openGroupModal(groupId);
        return;
      }

      const headerEl = section.querySelector(".section-header");
      const finalize = () => {
        stageRow.classList.remove("is-section-dragging");
        ghost?.remove();
        if (commitDrop && moved) {
          const domOrder = [...container.querySelectorAll(".journey-stage")].map((r) => r.dataset.group);
          const posMap = new Map(domOrder.map((id, i) => [id, i]));
          let ptr = 0;
          const reordered = domOrder.map((id) => appState.groups.find((g) => g.id === id)).filter(Boolean);
          appState.groups = appState.groups.map((g) => (posMap.has(g.id) ? reordered[ptr++] : g));
          persistState();
          layoutEpoch++;
          if (hasScrollTrigger()) ScrollTrigger.refresh();
          headerEl?.classList.remove("is-just-dropped");
          void headerEl?.offsetWidth;
          headerEl?.classList.add("is-just-dropped");
          window.PetitFX?.SFX.step(4);
          showToast("Đã đổi thứ tự mục lớn.");
        }
      };

      if (ghost && headerEl && hasGsap() && !reducedMotion()) {
        const targetRect = headerEl.getBoundingClientRect();
        gsap.to(ghost, {
          x: targetRect.left,
          y: targetRect.top,
          scale: 0.98,
          autoAlpha: 0,
          duration: 0.18,
          ease: "power2.out",
          onComplete: finalize,
        });
      } else {
        finalize();
      }
    }

    container.addEventListener("pointerdown", (e) => {
      if (sdrag || !e.isPrimary || e.button !== 0) return;
      const grip = e.target.closest(".section-grip");
      const medallion = !grip ? e.target.closest(".stage-medallion") : null;
      const handle = grip || medallion;
      if (!handle) return;
      const stageRow = handle.closest(".journey-stage");
      const section = stageRow?.querySelector(".task-section");
      if (!stageRow || !section) return;
      const hRect = section.querySelector(".section-header").getBoundingClientRect();
      sdrag = {
        captureEl: handle,
        fromMedallion: Boolean(medallion),
        stageRow,
        section,
        groupId: stageRow.dataset.group,
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        offsetX: medallion ? 24 : Math.min(Math.max(e.clientX - hRect.left, 36), 300),
        offsetY: 22,
        width: Math.min(Math.max(hRect.width, 240), 420),
        ghost: null,
        active: false,
        moved: false,
      };
      handle.setPointerCapture(e.pointerId);
    });

    container.addEventListener("pointermove", (e) => {
      if (!sdrag || sdrag.pointer !== e.pointerId) return;
      if (!sdrag.active) {
        if (Math.hypot(e.clientX - sdrag.startX, e.clientY - sdrag.startY) < 6) return;
        if (container.querySelectorAll(".journey-stage").length < 2) return;
        sdrag.active = true;
        const g = appState.groups.find((item) => item.id === sdrag.groupId);
        const ghost = document.createElement("div");
        ghost.className = "section-drag-ghost";
        ghost.style.width = `${sdrag.width}px`;
        ghost.innerHTML = `<span class="section-ghost-ico">${g ? renderStageVisual(g, "ghost") : ""}</span><span class="section-ghost-title"></span><span class="section-ghost-pill">Kéo đổi chặng</span>`;
        ghost.querySelector(".section-ghost-title").textContent = g?.label || "";
        document.body.appendChild(ghost);
        sdrag.ghost = ghost;
        sdrag.stageRow.classList.add("is-section-dragging");
        document.body.classList.add("is-dragging-card");
      }
      sdrag.x = e.clientX;
      sdrag.y = e.clientY;
      if (sdrag.ghost) {
        sdrag.ghost.style.transform = `translate3d(${sdrag.x - sdrag.offsetX}px, ${sdrag.y - sdrag.offsetY}px, 0) rotate(1deg)`;
      }

      const now = performance.now();
      if (now - lastSwapAt < 130) return;
      const siblings = [...container.querySelectorAll(".journey-stage")];
      const curIdx = siblings.indexOf(sdrag.stageRow);
      for (let i = 0; i < siblings.length; i++) {
        const other = siblings[i];
        if (other === sdrag.stageRow) continue;
        const r = other.getBoundingClientRect();
        const triggerBand = Math.min(84, r.height * 0.42);
        const swapUp = i < curIdx && e.clientY < r.top + triggerBand;
        const swapDown = i > curIdx && e.clientY > r.bottom - triggerBand;
        if (swapUp || swapDown) {
          const flipState = hasFlip() && !reducedMotion() ? Flip.getState(".journey-stage") : null;
          if (swapUp) container.insertBefore(sdrag.stageRow, other);
          else container.insertBefore(sdrag.stageRow, other.nextSibling);
          sdrag.moved = true;
          lastSwapAt = now;
          layoutEpoch++;
          window.PetitFX?.SFX.step(2);
          if (flipState) {
            Flip.from(flipState, { duration: 0.3, ease: "power2.out", scale: false, simple: true, overwrite: true });
          }
          break;
        }
      }
    });

    container.addEventListener("pointerup", (e) => {
      if (!sdrag || sdrag.pointer !== e.pointerId) return;
      const wasActive = sdrag.active;
      finishSectionDrag(true);
      if (wasActive) suppressSectionClickUntil = Date.now() + 220;
    });

    container.addEventListener("pointercancel", () => finishSectionDrag(false));
    container.addEventListener("keydown", (e) => {
      const grip = e.target.closest(".section-grip");
      if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      const sec = grip.closest(".task-section");
      const id = sec.dataset.group;
      const idx = appState.groups.findIndex((g) => g.id === id);
      const neighbor = appState.groups[e.key === "ArrowUp" ? idx - 1 : idx + 1];
      if (neighbor && moveGroup(id, neighbor.id, e.key === "ArrowUp")) {
        window.PetitFX?.SFX.step(3);
        container.querySelector(`.task-section[data-group="${id}"] .section-grip`)?.focus();
      }
    });
  }

  function moveTask(id, destination) {
    const task = appState.tasks.find((item) => item.id === id);
    if (!task || !appState.groups.some(({ id: gid }) => gid === destination.group)) return false;
    const tasks = appState.tasks.filter((item) => item !== task);
    let index = destination.anchor ? tasks.findIndex((item) => item.id === destination.anchor) : -1;
    if (index >= 0) {
      if (!destination.before) index++;
    } else {
      index = tasks.findLastIndex(({ group }) => group === destination.group);
      index = index < 0 ? tasks.length : index + 1;
    }
    const moved = { ...task, group: destination.group, edited: true };
    tasks.splice(index, 0, moved);
    appState.tasks = tasks;
    persistState();
    renderFullList(true);
    return true;
  }

  function syncTasksFromLiveDOM(container, movedId, targetGroupId) {
    const movedTask = appState.tasks.find((t) => t.id === movedId);
    if (!movedTask) return false;
    movedTask.group = targetGroupId;
    movedTask.edited = true;

    const visibleIdsInDom = [...container.querySelectorAll(".task-card")].map((el) => el.dataset.id);
    const visibleSet = new Set(visibleIdsInDom);
    const byId = new Map(appState.tasks.map((t) => [t.id, t]));
    let ptr = 0;
    appState.tasks = appState.tasks.map((t) => (visibleSet.has(t.id) ? byId.get(visibleIdsInDom[ptr++]) : t));
    persistState();
    updateSummaryUI(true);
    return true;
  }

  function ensureSectionTaskList(section) {
    let list = section.querySelector(".task-list");
    if (!list) {
      const body = section.querySelector(".stage-body");
      if (!body) return null;
      list = document.createElement("div");
      list.className = "task-list";
      list.id = `tasks-${section.dataset.group}`;
      body.appendChild(list);
    }
    list.querySelector(".section-drop-zone")?.remove();
    return list;
  }

  function bindDragAndDrop() {
    const container = document.getElementById("checklist-container");
    let drag = null;
    let lastSwapAt = 0;

    function clearDropSectionHighlights() {
      container.querySelectorAll(".task-section.is-drop-target").forEach((s) => s.classList.remove("is-drop-target"));
    }

    function finishTaskDrag(commitDrop = false) {
      if (!drag) return;
      const { card, ghost, captureEl, pointer, active, moved, originSection } = drag;
      drag = null;
      clearDropSectionHighlights();
      if (captureEl?.hasPointerCapture?.(pointer)) captureEl.releasePointerCapture(pointer);
      document.body.classList.remove("is-dragging-card");

      if (!active) {
        card.classList.remove("is-dragging");
        ghost?.remove();
        return;
      }

      const finalize = () => {
        card.classList.remove("is-dragging");
        ghost?.remove();
        if (commitDrop && moved) {
          const landedSection = card.closest(".task-section");
          const targetGroup = landedSection?.dataset.group || originSection?.dataset.group || appState.groups[0].id;
          if (originSection && originSection !== landedSection) {
            const oldList = originSection.querySelector(".task-list");
            if (oldList && !oldList.querySelector(".task-card")) {
              if (originSection.dataset.group === "neighbors_stage") {
                oldList.remove();
              } else {
                const drop = document.createElement("p");
                drop.className = "section-drop-zone";
                drop.textContent = "Chưa có việc nào hiển thị trong chặng này. Bấm Sửa danh sách hoặc kéo việc vào đây.";
                oldList.appendChild(drop);
              }
            }
          }
          syncTasksFromLiveDOM(container, card.dataset.id, targetGroup);
          layoutEpoch++;
          card.classList.remove("is-just-dropped");
          void card.offsetWidth;
          card.classList.add("is-just-dropped");
          animeStageShockwave(card);
          window.PetitFX?.SFX.step(3);
        }
      };

      if (ghost && hasGsap() && !reducedMotion()) {
        const r = card.getBoundingClientRect();
        gsap.to(ghost, {
          x: r.left,
          y: r.top,
          rotation: 0,
          scale: 1,
          autoAlpha: 0,
          duration: 0.17,
          ease: "power3.out",
          onComplete: finalize,
        });
      } else {
        finalize();
      }
    }

    container.addEventListener("pointerdown", (e) => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      const grip = e.target.closest(".task-grip");
      if (!grip) return;
      const card = grip.closest(".task-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      drag = {
        captureEl: grip,
        card,
        originSection: card.closest(".task-section"),
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        ghost: null,
        active: false,
        moved: false,
      };
      grip.setPointerCapture(e.pointerId);
    });

    container.addEventListener("pointermove", (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (!drag.active) {
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
        drag.active = true;
        const ghost = drag.card.cloneNode(true);
        ghost.classList.add("drag-ghost");
        ghost.style.width = `${drag.width}px`;
        ghost.style.height = `${drag.height}px`;
        document.body.appendChild(ghost);
        drag.ghost = ghost;
        drag.card.classList.add("is-dragging");
        document.body.classList.add("is-dragging-card");
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.ghost) {
        drag.ghost.style.transform = `translate3d(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px, 0) rotate(1.5deg) scale(1.02)`;
      }

      const now = performance.now();
      if (now - lastSwapAt < 95) return;
      const hit = document.elementFromPoint(drag.x, drag.y);
      const section = hit?.closest(".task-section");
      if (!section || section.classList.contains("is-collapsed")) return;

      clearDropSectionHighlights();
      if (section !== drag.card.closest(".task-section")) {
        section.classList.add("is-drop-target");
      }

      const overCard = hit?.closest(".task-card");
      if (overCard && overCard !== drag.card) {
        const rect = overCard.getBoundingClientRect();
        const before = drag.x < rect.left + rect.width * 0.5 && drag.y < rect.bottom - 6;
        const targetSibling = before ? overCard : overCard.nextSibling;
        if (targetSibling !== drag.card && overCard.parentElement) {
          const flipState = hasFlip() && !reducedMotion() ? Flip.getState(".task-card") : null;
          overCard.parentElement.insertBefore(drag.card, targetSibling);
          drag.moved = true;
          lastSwapAt = now;
          layoutEpoch++;
          window.PetitFX?.SFX.click();
          if (flipState) {
            Flip.from(flipState, { duration: 0.24, ease: "power2.out", scale: false, simple: true, overwrite: true });
          }
        }
      } else if (!overCard && section !== drag.card.closest(".task-section")) {
        const list = ensureSectionTaskList(section);
        if (list && !list.contains(drag.card)) {
          const flipState = hasFlip() && !reducedMotion() ? Flip.getState(".task-card") : null;
          list.appendChild(drag.card);
          drag.moved = true;
          lastSwapAt = now;
          layoutEpoch++;
          window.PetitFX?.SFX.click();
          if (flipState) {
            Flip.from(flipState, { duration: 0.24, ease: "power2.out", scale: false, simple: true, overwrite: true });
          }
        }
      }
    });

    container.addEventListener("pointerup", (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      const wasActive = drag.active;
      finishTaskDrag(true);
      if (wasActive) suppressCardClickUntil = Date.now() + 200;
    });

    container.addEventListener("pointercancel", () => finishTaskDrag(false));
    container.addEventListener("keydown", (e) => {
      const grip = e.target.closest(".task-grip");
      if (!grip || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const card = grip.closest(".task-card");
      const id = card?.dataset.id;
      if (!id) return;
      const visibleTasks = [...container.querySelectorAll(".task-card")];
      const idx = visibleTasks.indexOf(card);
      const step = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1;
      const targetCard = visibleTasks[idx + step];
      if (targetCard && moveTask(id, { group: targetCard.closest(".task-section").dataset.group, anchor: targetCard.dataset.id, before: step < 0 })) {
        window.PetitFX?.SFX.click();
        container.querySelector(`.task-card[data-id="${id}"] .task-grip`)?.focus();
      }
    });
  }

  // ===== Custom Backgrounds & Ambience =====
  function compressImageFile(file, maxWidth, quality = 0.82, forceReencode = true) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("read failed"));
      reader.onload = () => {
        const rawUrl = String(reader.result);
        const img = new Image();
        img.onerror = () => reject(new Error("decode failed"));
        img.onload = () => {
          if (!forceReencode && img.naturalWidth <= maxWidth && file.size <= 240 * 1024) {
            resolve(rawUrl);
            return;
          }
          const scale = Math.min(1, maxWidth / Math.max(img.naturalWidth, img.naturalHeight, 1));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, w, h);
          const webp = canvas.toDataURL("image/webp", quality);
          resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png"));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function applyBgLayer(layerId, imgId, dataUrl) {
    const layer = document.getElementById(layerId);
    const img = document.getElementById(imgId);
    if (!layer || !img) return;
    if (!dataUrl) {
      layer.hidden = true;
      if (img.getAttribute("src") !== EMPTY_PIXEL) img.src = EMPTY_PIXEL;
      return;
    }
    if (img.getAttribute("src") !== dataUrl) img.src = dataUrl;
    layer.hidden = false;
  }

  function applyCustomBackgrounds() {
    let pageBg = "";
    let heroBg = "";
    try {
      pageBg = localStorage.getItem(PAGE_BG_KEY) || "";
      heroBg = localStorage.getItem(HERO_BG_KEY) || "";
    } catch (_) {}

    applyBgLayer("page-bg-layer", "page-bg-img", pageBg);
    applyBgLayer("hero-bg-layer", "hero-bg-img", heroBg);
    document.body.classList.toggle("has-page-bg", Boolean(pageBg));
    document.getElementById("hero-banner")?.classList.toggle("has-hero-bg", Boolean(heroBg));

    const pThumb = document.getElementById("preview-page-bg");
    const pStatus = document.getElementById("status-page-bg");
    const pClear = document.getElementById("btn-clear-page-bg");
    if (pThumb) pThumb.style.backgroundImage = pageBg ? `url("${pageBg}")` : "";
    if (pStatus) pStatus.textContent = pageBg ? "Đang dùng ảnh riêng" : "Mặc định";
    if (pClear) pClear.hidden = !pageBg;

    const hThumb = document.getElementById("preview-hero-bg");
    const hStatus = document.getElementById("status-hero-bg");
    const hClear = document.getElementById("btn-clear-hero-bg");
    if (hThumb) hThumb.style.backgroundImage = heroBg ? `url("${heroBg}")` : "";
    if (hStatus) hStatus.textContent = heroBg ? "Đang dùng ảnh riêng" : "Theo bầu trời thực";
    if (hClear) hClear.hidden = !heroBg;
  }

  function bindCustomBackgrounds() {
    const wire = (pickId, inputId, clearId, storageKey, maxW, label) => {
      const input = document.getElementById(inputId);
      document.getElementById(pickId)?.addEventListener("click", () => input?.click());
      input?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
          let dataUrl = await compressImageFile(file, maxW, 0.82, true);
          try {
            localStorage.setItem(storageKey, dataUrl);
          } catch (quotaErr) {
            dataUrl = await compressImageFile(file, Math.min(1080, maxW), 0.66, true);
            localStorage.setItem(storageKey, dataUrl);
          }
          applyCustomBackgrounds();
          window.PetitFX?.SFX.check();
          showToast(`Đã cập nhật ${label}.`);
        } catch (err) {
          const isQuota = err && (err.name === "QuotaExceededError" || String(err).includes("Quota"));
          showToast(isQuota ? "Bộ nhớ trình duyệt đã đầy, hãy gỡ bớt một ảnh nền cũ." : "Không đọc được tệp ảnh này, hãy chọn ảnh khác.");
        }
      });
      document.getElementById(clearId)?.addEventListener("click", () => {
        try { localStorage.removeItem(storageKey); } catch (_) {}
        applyCustomBackgrounds();
        window.PetitFX?.SFX.click();
        showToast(`Đã gỡ ${label}.`);
      });
    };
    wire("btn-pick-page-bg", "input-page-bg", "btn-clear-page-bg", PAGE_BG_KEY, 1600, "ảnh nền trang");
    wire("btn-pick-hero-bg", "input-hero-bg", "btn-clear-hero-bg", HERO_BG_KEY, 1400, "ảnh đài quan sát");
  }

  function updateThemeUI() {
    const dark = document.documentElement.dataset.theme === "dark";
    const btn = document.getElementById("btn-theme");
    const iconWrap = document.getElementById("theme-icon");
    if (btn) {
      btn.setAttribute("aria-pressed", String(dark));
      btn.title = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
    }
    if (iconWrap) iconWrap.innerHTML = renderIcon(dark ? "sun" : "moon", "ico-md");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#16171c" : "#26231d");
    applyCustomBackgrounds();
  }

  function setMusicPopoverOpen(open) {
    const pop = document.getElementById("music-popover");
    const btn = document.getElementById("btn-music");
    if (!pop || !btn) return;
    if (open) {
      const r = btn.getBoundingClientRect();
      pop.style.top = `${Math.max(8, Math.round(r.bottom + 8))}px`;
      const popWidth = Math.min(320, window.innerWidth - 24);
      const maxRight = Math.max(12, window.innerWidth - popWidth - 12);
      const rightOffset = Math.min(maxRight, Math.max(12, Math.round(window.innerWidth - r.right)));
      pop.style.right = `${rightOffset}px`;
    }
    pop.hidden = !open;
    if (open && hasGsap() && !reducedMotion()) {
      gsap.fromTo(pop, { y: -8, scale: 0.96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.2, ease: "power2.out" });
    }
  }

  function updateAmbienceUI() {
    updateThemeUI();
    const { BGM, CanvasFX } = window.PetitFX;
    const winterEnabled = localStorage.getItem(WINTER_KEY) === "true";
    const playing = BGM.isPlaying();
    const track = BGM.getCurrentTrack();
    const volume = Math.round(BGM.getVolume() * 100);
    document.body.classList.toggle("is-winter", winterEnabled);
    document.getElementById("btn-winter").setAttribute("aria-pressed", String(winterEnabled));
    document.getElementById("winter-lights").hidden = !winterEnabled;
    const musicBtn = document.getElementById("btn-music");
    musicBtn.setAttribute("aria-pressed", String(playing));
    musicBtn.title = playing ? `Đang phát: ${track.title}` : `Mở trình phát nhạc (${track.title})`;
    const nextBtn = document.getElementById("btn-music-next");
    if (nextBtn) nextBtn.hidden = !playing;
    document.getElementById("bgm-volume").value = String(volume);
    document.getElementById("bgm-volume-value").value = `${volume}%`;
    const popVol = document.getElementById("pop-volume");
    const popVolVal = document.getElementById("pop-volume-value");
    if (popVol) popVol.value = String(volume);
    if (popVolVal) popVolVal.value = `${volume}%`;
    const popTitle = document.getElementById("pop-now-playing");
    if (popTitle) popTitle.textContent = track.title;
    const popToggle = document.getElementById("btn-pop-toggle");
    if (popToggle) popToggle.textContent = playing ? "Tạm dừng" : "Phát";
    const nowTag = document.getElementById("bgm-now-playing");
    if (nowTag) nowTag.textContent = track.title;
    document.querySelectorAll("#bgm-track-list .bgm-track-item, #pop-track-list .bgm-track-item").forEach((el) => {
      const active = el.dataset.track === track.id;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", String(active));
    });
    CanvasFX.setWinter(winterEnabled);
  }

  function buildTrackListInto(listEl) {
    if (!listEl || !window.PetitFX?.BGM) return;
    const tracks = window.PetitFX.BGM.getTracks();
    listEl.replaceChildren(
      ...tracks.map((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.role = "option";
        btn.className = "bgm-track-item";
        btn.dataset.track = t.id;
        const name = document.createElement("span");
        name.textContent = t.title;
        const mood = document.createElement("span");
        mood.className = "bgm-track-mood";
        mood.textContent = t.mood;
        btn.append(name, mood);
        btn.addEventListener("click", async () => {
          try {
            const picked = await window.PetitFX.BGM.selectTrack(t.id, true);
            updateAmbienceUI();
            showToast(`Đang phát: ${picked.title}`);
          } catch (_) {
            showToast("Chưa phát được bài nhạc này, hãy thử lại.");
          }
        });
        return btn;
      })
    );
  }

  function bindAmbience() {
    document.getElementById("winter-icon").innerHTML = renderIcon("snowflake", "ico-md");
    document.getElementById("music-icon").innerHTML = renderIcon("music", "ico-md");
    document.getElementById("winter-lights").innerHTML = "<span></span>".repeat(16);
    buildTrackListInto(document.getElementById("bgm-track-list"));
    buildTrackListInto(document.getElementById("pop-track-list"));
    window.PetitFX?.BGM?.onChange(updateAmbienceUI);

    document.getElementById("btn-theme").addEventListener("click", () => {
      const nextDark = document.documentElement.dataset.theme !== "dark";
      if (nextDark) document.documentElement.dataset.theme = "dark";
      else delete document.documentElement.dataset.theme;
      try { localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light"); } catch (_) {}
      updateThemeUI();
      window.PetitFX?.SFX.click();
    });

    document.getElementById("btn-sky-cycle").addEventListener("click", () => {
      const nextIdx = (SKY_MODES.indexOf(skyMode) + 1) % SKY_MODES.length;
      skyMode = SKY_MODES[nextIdx];
      try { localStorage.setItem(SKY_MODE_KEY, skyMode); } catch (_) {}
      window.PetitFX?.SFX.click();
      updateRealtimeClockAndSky(true);
      animeDrawConstellations();
    });

    // Interactive Easter-egg spin on the Miniature Planet Orrery
    document.getElementById("planet-orrery")?.addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      window.PetitFX?.SFX.gift();
      animeDrawConstellations();
      window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 24, theme: "stamp" });
      if (hasGsap() && !reducedMotion()) {
        gsap.fromTo(
          ".orrery-planet-img",
          { rotation: 0, scale: 0.9 },
          { rotation: 360, scale: 1, duration: 0.72, ease: "back.out(1.5)" }
        );
      }
    });

    document.getElementById("btn-winter").addEventListener("click", (e) => {
      const next = e.currentTarget.getAttribute("aria-pressed") !== "true";
      localStorage.setItem(WINTER_KEY, String(next));
      updateAmbienceUI();
    });

    document.getElementById("btn-music").addEventListener("click", () => {
      const pop = document.getElementById("music-popover");
      setMusicPopoverOpen(pop.hidden);
    });

    document.getElementById("btn-pop-toggle").addEventListener("click", async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        const on = await window.PetitFX.BGM.toggle();
        updateAmbienceUI();
        if (on) showToast(`Đang phát: ${window.PetitFX.BGM.getCurrentTrack().title}`);
      } catch (_) {
        showToast("Trình duyệt chặn tự phát nhạc, hãy bấm lại một lần nữa.");
      } finally {
        button.disabled = false;
      }
    });

    const doNextTrack = async () => {
      try {
        const next = await window.PetitFX.BGM.nextTrack();
        updateAmbienceUI();
        showToast(`Đang phát: ${next.title}`);
      } catch (_) {
        showToast("Chưa chuyển được bài nhạc.");
      }
    };
    document.getElementById("btn-music-next").addEventListener("click", doNextTrack);
    document.getElementById("btn-pop-next").addEventListener("click", doNextTrack);

    const onVolChange = (e) => {
      window.PetitFX.BGM.setVolume(Number(e.currentTarget.value) / 100);
      updateAmbienceUI();
    };
    document.getElementById("bgm-volume").addEventListener("input", onVolChange);
    document.getElementById("pop-volume").addEventListener("input", onVolChange);
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#music-popover") && !e.target.closest("#btn-music")) {
        setMusicPopoverOpen(false);
      }
    });
  }

  // ===== Add / Edit Task Modal =====
  function resetDeleteConfirm() {
    clearTimeout(deleteConfirmTimer);
    deleteConfirmTimer = null;
    const btn = document.getElementById("btn-delete-task");
    if (!btn) return;
    btn.classList.remove("is-confirm");
    const span = btn.querySelector("span");
    if (span) span.textContent = "Xóa việc";
  }

  function setCadenceUI(cadence) {
    selectedCadence = cadence === "weekly" ? "weekly" : "daily";
    document.querySelectorAll("#cadence-pills .cadence-pill").forEach((pill) => {
      const active = pill.dataset.cadence === selectedCadence;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
  }

  function updateTaskOrderButtons() {
    const orderRow = document.getElementById("task-order-row");
    const upBtn = document.getElementById("btn-task-move-up");
    const downBtn = document.getElementById("btn-task-move-down");
    if (!orderRow || !upBtn || !downBtn) return;
    const task = editingTaskId ? appState?.tasks.find((x) => x.id === editingTaskId) : null;
    if (!task) {
      orderRow.hidden = true;
      return;
    }
    const peers = appState.tasks.filter((t) => !t.hidden && t.group === task.group);
    const idx = peers.findIndex((t) => t.id === task.id);
    orderRow.hidden = peers.length < 2 || idx < 0;
    upBtn.disabled = idx <= 0;
    downBtn.disabled = idx >= peers.length - 1;
  }

  function openTaskModal(taskId) {
    const form = document.getElementById("form-add-task");
    const modalTitle = document.getElementById("modal-add-title");
    const saveBtn = document.getElementById("btn-save-task");
    const delBtn = document.getElementById("btn-delete-task");
    form.reset();
    resetDeleteConfirm();

    const task = taskId ? appState?.tasks.find((x) => x.id === taskId) : null;
    if (task) {
      editingTaskId = task.id;
      modalTitle.textContent = "Sửa việc";
      saveBtn.textContent = "Lưu thay đổi";
      delBtn.hidden = false;
      document.getElementById("input-title").value = task.title || "";
      document.getElementById("input-note").value = task.note || "";
      document.getElementById("input-target").value = task.target ? String(task.target) : "";
      document.getElementById("input-unit").value = task.unit || "";
      document.getElementById("input-priority").checked = Boolean(task.priority);
      selectedNewGroup = task.group;
      setCadenceUI(task.cadence || "daily");
    } else {
      editingTaskId = null;
      modalTitle.textContent = "Thêm việc mới";
      saveBtn.textContent = "Lưu việc";
      delBtn.hidden = true;
      selectedNewGroup = appState.groups.find(({ id }) => id === "extra")?.id ?? appState.groups[0].id;
      setCadenceUI(activeFilter === "weekly" ? "weekly" : "daily");
    }

    updateTaskOrderButtons();
    renderGroupPills();
    const visual = task ? getTaskVisual(task) : { pickerKey: "sticker:star", tone: "gold" };
    selectPickerOption(document.getElementById("task-icon-picker"), visual.pickerKey || visual.icon);
    selectPickerOption(document.getElementById("task-tones"), visual.tone);
    openModal("modal-add");
    document.getElementById("input-title").focus();
    revealPickedIcon("task-icon-picker");
  }

  function handleDeleteTask(id) {
    const idx = appState.tasks.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const removed = { ...appState.tasks[idx] };
    if (!removed.custom) {
      appState.tasks[idx].hidden = true;
    } else {
      appState.tasks = appState.tasks.filter((x) => x.id !== id);
    }
    editingTaskId = null;
    resetDeleteConfirm();
    updateLocalStreak(appState);
    closeModal("modal-add");
    renderFullList(true);
    persistState();
    showToast(removed.custom ? "Đã xóa việc." : "Đã ẩn việc khỏi danh sách.", {
      label: "Hoàn tác",
      onClick: () => {
        if (!removed.custom) {
          const t = appState.tasks.find((x) => x.id === removed.id);
          if (t) t.hidden = false;
        } else {
          const list = appState.tasks.slice();
          list.splice(Math.min(idx, list.length), 0, removed);
          appState.tasks = list;
        }
        persistState();
        renderFullList(true);
      },
    });
  }

  // ===== Modals & Focus Trapping =====
  function renderWhatsNew() {
    const list = document.getElementById("wn-list");
    if (!list) return;
    list.replaceChildren(
      ...WHATS_NEW_ITEMS.map((item) => {
        const row = document.createElement("div");
        row.className = "wn-item";
        row.innerHTML = `
          <span class="wn-item-art" aria-hidden="true">${renderIcon(item.icon, "picker-sticker")}</span>
          <div class="wn-item-body">
            <span class="wn-item-title"></span>
            <p class="wn-item-desc"></p>
          </div>
        `;
        row.querySelector(".wn-item-title").textContent = item.title;
        row.querySelector(".wn-item-desc").textContent = item.desc;
        return row;
      })
    );
  }

  function openWhatsNew(markSeen = true) {
    renderWhatsNew();
    if (markSeen) {
      try { localStorage.setItem(RELEASE_KEY, APP_RELEASE); } catch (_) {}
    }
    openModal("modal-whats-new");
  }

  function openModal(id) {
    const backdrop = document.getElementById(id);
    if (!backdrop) return;
    const card = backdrop.querySelector(".modal-card");
    modalTriggers.set(id, document.activeElement);
    document.getElementById("app").inert = true;
    backdrop.hidden = false;
    card.scrollTop = 0;
    const scrollBody = card.querySelector(".modal-scroll-body, .wn-list");
    if (scrollBody) scrollBody.scrollTop = 0;
    if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
    const primaryInput = (id === "modal-add" || id === "modal-group")
      ? card.querySelector(".modal-scroll-body input[type='text']")
      : null;
    (primaryInput || card).focus({ preventScroll: true });
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18, clearProps: "visibility" });
      gsap.fromTo(card, { y: 18, scale: 0.94, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.28, ease: "back.out(1.55)", clearProps: "transform,visibility" });
    }
  }

  function closeModal(id) {
    if (id === "modal-add") {
      editingTaskId = null;
      resetDeleteConfirm();
    }
    if (id === "modal-neighbor") {
      inspectingNeighborId = null;
    }
    if (id === "modal-whats-new") {
      try { localStorage.setItem(RELEASE_KEY, APP_RELEASE); } catch (_) {}
    }
    const backdrop = document.getElementById(id);
    if (!backdrop) return;
    backdrop.hidden = true;
    document.getElementById("app").inert = false;
    const trigger = modalTriggers.get(id);
    modalTriggers.delete(id);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }

  function updateSoundButton() {
    const on = window.PetitFX ? window.PetitFX.SFX.isEnabled() : true;
    const hoverOn = window.PetitFX ? window.PetitFX.SFX.isIconHoverEnabled() : true;
    const effectiveHover = on && hoverOn;
    document.getElementById("btn-sound").setAttribute("aria-pressed", String(on));
    document.getElementById("icon-sound-on").toggleAttribute("hidden", !on);
    document.getElementById("icon-sound-off").toggleAttribute("hidden", on);

    const iconSfxBtn = document.getElementById("btn-icon-sfx");
    const iconSlash = document.getElementById("icon-sfx-slash");
    if (iconSfxBtn) {
      iconSfxBtn.setAttribute("aria-pressed", String(effectiveHover));
      iconSfxBtn.title = hoverOn
        ? "Âm thanh khi rê chuột qua icon: Đang bật (bấm để tắt)"
        : "Âm thanh khi rê chuột qua icon: Đang tắt (bấm để bật)";
    }
    if (iconSlash) iconSlash.toggleAttribute("hidden", effectiveHover);

    const settingsIconBtn = document.getElementById("btn-settings-icon-sfx");
    const statusIconSfx = document.getElementById("status-icon-sfx");
    if (settingsIconBtn) {
      settingsIconBtn.setAttribute("aria-pressed", String(hoverOn));
      settingsIconBtn.textContent = hoverOn ? "Đang bật" : "Đang tắt";
    }
    if (statusIconSfx) {
      statusIconSfx.textContent = hoverOn
        ? "Đang bật âm thanh khi rê chuột qua icon"
        : "Đã tắt tiếng khi rê chuột qua icon";
    }
  }

  // ===== Event Wiring =====
  function bindEvents() {
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeFilter === btn.dataset.filter) return;
        activeFilter = btn.dataset.filter;
        window.PetitFX?.SFX.click();
        renderFullList(true);
      });
    });

    document.getElementById("server-region-group").addEventListener("click", (e) => {
      const pill = e.target.closest(".server-pill");
      if (!pill) return;
      const nextRegion = pill.dataset.region;
      if (nextRegion === "custom") {
        appState.settings.server_region = "custom";
        persistState();
        updateServerRegionUI(true);
        updateTimers();
        const rh = appState.settings.reset_hour ?? 5;
        const rm = appState.settings.reset_minute ?? 0;
        renderResetDial(rh * 60 + rm);
        openModal("modal-settings");
        return;
      }
      appState.settings.server_region = nextRegion;
      ensureDailyReset(appState);
      persistState();
      window.PetitFX?.SFX.click();
      renderFullList(false);
      updateServerRegionUI(true);
      animeCascadeServerClocks();
    });

    document.getElementById("btn-customize-list").addEventListener("click", () => openCustomizeModal());
    document.getElementById("btn-customize-advanced-task")?.addEventListener("click", () => {
      closeModal("modal-customize");
      openTaskModal(null);
    });

    document.getElementById("form-quick-task").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("input-quick-task");
      const title = input.value.trim();
      if (!title) {
        input.focus();
        return;
      }
      const group = appState.groups.find((g) => g.id === "extra")?.id || appState.groups[0].id;
      appState.tasks.push({
        id: `custom_${Date.now()}`,
        title,
        note: "",
        group,
        icon: "sticker:star",
        iconEdited: true,
        tone: "gold",
        priority: false,
        cadence: "daily",
        completed: false,
        progress: 0,
        target: null,
        unit: null,
        hidden: false,
        custom: true,
        edited: true,
      });
      input.value = "";
      window.PetitFX?.SFX.check();
      persistState();
      renderCustomizeModalContent();
      renderFullList(false);
      showToast("Đã thêm việc riêng vào chặng Nếu còn thời gian.");
    });

    document.getElementById("btn-nb-modal-chat").addEventListener("click", (e) => {
      if (!inspectingNeighborId) return;
      toggleNeighborAction(inspectingNeighborId, "chat", e);
      renderNeighborModalContent(inspectingNeighborId);
    });
    document.getElementById("btn-nb-modal-gift").addEventListener("click", (e) => {
      if (!inspectingNeighborId) return;
      toggleNeighborAction(inspectingNeighborId, "gift", e);
      renderNeighborModalContent(inspectingNeighborId);
    });
    document.getElementById("btn-nb-both-done").addEventListener("click", (e) => {
      if (!inspectingNeighborId) return;
      const st = appState.neighbors[inspectingNeighborId];
      if (!st) return;
      st.chat = true;
      st.gift = true;
      const r = e.currentTarget.getBoundingClientRect();
      window.PetitFX?.SFX.gift();
      window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 24, theme: "heart" });
      persistState();
      const targetId = inspectingNeighborId;
      closeModal("modal-neighbor");
      patchNeighborCard(targetId, "gift");
      refreshIcons(document.querySelector(`.neighbor-card[data-neighbor="${targetId}"]`) || document);
      updateSummaryUI(true);
    });
    document.getElementById("btn-nb-toggle-active").addEventListener("click", () => {
      if (!inspectingNeighborId) return;
      const st = appState.neighbors[inspectingNeighborId];
      const nb = NEIGHBOR_MAP.get(inspectingNeighborId);
      if (!st || !nb) return;
      st.active = !st.active;
      window.PetitFX?.SFX.click();
      persistState();
      closeModal("modal-neighbor");
      renderFullList(false);
      showToast(st.active ? `Đã hiện ${nb.name} trên đảo.` : `Đã tạm ẩn ${nb.name} khỏi danh sách hằng ngày.`);
    });
    document.getElementById("nb-modal-nickname")?.addEventListener("input", (e) => {
      if (!inspectingNeighborId) return;
      const st = appState.neighbors[inspectingNeighborId];
      const nb = NEIGHBOR_MAP.get(inspectingNeighborId);
      if (!st || !nb) return;
      st.nickname = e.currentTarget.value.trim().slice(0, 32);
      document.getElementById("nb-modal-name").textContent = st.nickname ? `${st.nickname} (${nb.name})` : nb.name;
      patchNeighborCard(inspectingNeighborId);
      persistState();
    });
    document.getElementById("nb-modal-memo").addEventListener("input", (e) => {
      if (!inspectingNeighborId) return;
      const st = appState.neighbors[inspectingNeighborId];
      if (!st) return;
      st.memo = e.currentTarget.value.slice(0, 120);
      persistState();
    });

    document.getElementById("btn-task-move-up")?.addEventListener("click", () => {
      const task = editingTaskId ? appState?.tasks.find((x) => x.id === editingTaskId) : null;
      if (!task) return;
      const peers = appState.tasks.filter((t) => !t.hidden && t.group === task.group);
      const idx = peers.findIndex((t) => t.id === task.id);
      if (idx > 0 && moveTask(task.id, { group: task.group, anchor: peers[idx - 1].id, before: true })) {
        window.PetitFX?.SFX.click();
        updateTaskOrderButtons();
        showToast("Đã đưa việc lên trước.");
      }
    });
    document.getElementById("btn-task-move-down")?.addEventListener("click", () => {
      const task = editingTaskId ? appState?.tasks.find((x) => x.id === editingTaskId) : null;
      if (!task) return;
      const peers = appState.tasks.filter((t) => !t.hidden && t.group === task.group);
      const idx = peers.findIndex((t) => t.id === task.id);
      if (idx >= 0 && idx < peers.length - 1 && moveTask(task.id, { group: task.group, anchor: peers[idx + 1].id, before: false })) {
        window.PetitFX?.SFX.click();
        updateTaskOrderButtons();
        showToast("Đã đưa việc ra sau.");
      }
    });

    document.getElementById("btn-edit-hero-title")?.addEventListener("click", () => {
      if (!appState) return;
      const rh = appState.settings.reset_hour ?? 5;
      const rm = appState.settings.reset_minute ?? 0;
      renderResetDial(rh * 60 + rm);
      updateHeroTitleUI();
      openModal("modal-settings");
      setTimeout(() => {
        const inp = document.getElementById("input-island-title");
        inp?.focus();
        inp?.select();
      }, 40);
    });

    bindGroupEditor();
    bindDragAndDrop();
    bindSectionDragAndDrop();
    bindAmbience();
    bindCustomBackgrounds();

    window.addEventListener("resize", () => {
      movePillGlider("filter-group", "nav-filter-glider", ".filter-pill.is-active", false);
      movePillGlider("server-region-group", "server-pill-glider", ".server-pill.is-active", false);
    });

    document.getElementById("btn-sound").addEventListener("click", () => {
      const on = window.PetitFX?.SFX.toggle();
      updateSoundButton();
      showToast(on ? "Đã bật âm thanh hiệu ứng." : "Đã tắt toàn bộ âm thanh hiệu ứng.");
    });

    const handleToggleIconHoverSfx = () => {
      const hoverOn = window.PetitFX?.SFX.toggleIconHover();
      updateSoundButton();
      showToast(hoverOn ? "Đã bật âm thanh khi rê chuột qua icon." : "Đã tắt âm thanh khi rê chuột qua icon.");
    };
    document.getElementById("btn-icon-sfx")?.addEventListener("click", handleToggleIconHoverSfx);
    document.getElementById("btn-settings-icon-sfx")?.addEventListener("click", handleToggleIconHoverSfx);

    document.getElementById("btn-sync").addEventListener("click", () => {
      updateSyncUI();
      openModal("modal-sync");
    });

    document.getElementById("btn-sync-create").addEventListener("click", async () => {
      const code = generateSyncCode();
      saveSyncCodeLocal(code);
      updateSyncUI(isHttp() ? "Đang tạo…" : "Chỉ lưu máy");
      if (!isHttp()) {
        showToast("Đã tạo mã đồng bộ trên thiết bị này.");
        return;
      }
      try {
        const res = await pushToCloud(code);
        if (res.unconfigured) {
          updateSyncUI("Chưa nối Redis");
          showToast("Cần nối Upstash Redis trong Vercel Storage để lưu trực tuyến.");
        } else {
          showToast(`Đã tạo mã đồng bộ ${code}.`);
        }
      } catch (_) {
        updateSyncUI("Lỗi đồng bộ");
        showToast("Chưa lưu được lên mạng, hãy bấm Đồng bộ ngay để thử lại.");
      }
    });

    document.getElementById("form-sync-join").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("input-sync-code");
      const code = normalizeSyncCode(input.value);
      if (!code) {
        showToast("Mã đồng bộ cần đúng định dạng PP-A7K9-M2X4.");
        input.focus();
        return;
      }
      const joining = code !== syncCode;
      saveSyncCodeLocal(code);
      input.value = "";
      updateSyncUI(isHttp() ? "Đang đồng bộ…" : "Chỉ lưu máy");
      if (!isHttp()) {
        showToast(`Đã lưu mã ${code} trên máy.`);
        return;
      }
      const res = await pullFromCloud(code, joining ? () => true : isRemoteNewer, showToast);
      if (res.ok) {
        showToast(res.existed ? `Đã đồng bộ tiến độ từ mã ${code}.` : `Đã kết nối mã mới ${code}.`);
      }
    });

    document.getElementById("btn-sync-copy-code").addEventListener("click", async () => {
      if (!syncCode) return;
      try { await navigator.clipboard.writeText(syncCode); showToast("Đã sao chép mã đồng bộ."); }
      catch (_) { showToast(`Mã của bạn: ${syncCode}`); }
    });

    document.getElementById("btn-sync-copy-link").addEventListener("click", async () => {
      if (!syncCode) return;
      const base = isHttp() ? `${location.origin}${location.pathname}` : location.href.split("?")[0];
      const link = `${base}?sync=${encodeURIComponent(syncCode)}`;
      try { await navigator.clipboard.writeText(link); showToast("Đã sao chép liên kết đồng bộ."); }
      catch (_) { showToast("Không sao chép tự động được, hãy sao chép mã thủ công."); }
    });

    document.getElementById("btn-sync-now").addEventListener("click", async () => {
      if (!syncCode) return;
      if (!isHttp()) {
        showToast("Đồng bộ trực tuyến hoạt động khi chạy qua máy chủ web hoặc Vercel.");
        return;
      }
      updateSyncUI("Đang đồng bộ…");
      const res = await pullFromCloud(syncCode, isRemoteNewer, showToast);
      if (res.ok) showToast("Đã đồng bộ dữ liệu mới nhất.");
    });

    document.getElementById("btn-sync-unlink").addEventListener("click", () => {
      saveSyncCodeLocal("");
      updateSyncUI();
      showToast("Đã ngắt đồng bộ trên thiết bị này.");
    });

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `petit-planet-daily-${appState.current_game_day}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Đã tải tệp sao lưu JSON.");
    });

    document.getElementById("btn-import-json").addEventListener("click", () => document.getElementById("input-import-file").click());
    document.getElementById("input-import-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = migrateState(JSON.parse(String(reader.result)));
          appState = imported;
          ensureDailyReset(appState);
          persistState();
          renderFullList(true);
          closeModal("modal-settings");
          showToast("Đã khôi phục dữ liệu từ tệp sao lưu.");
        } catch (_) {
          showToast("Tệp JSON không đúng định dạng sao lưu.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("cadence-pills").addEventListener("click", (e) => {
      const pill = e.target.closest(".cadence-pill");
      if (!pill) return;
      setCadenceUI(pill.dataset.cadence);
      window.PetitFX?.SFX.click();
    });

    const resetRestoreConfirm = () => {
      clearTimeout(restoreConfirmTimer);
      restoreConfirmTimer = null;
      const btn = document.getElementById("btn-restore-defaults");
      if (!btn) return;
      btn.classList.remove("is-confirm");
      btn.textContent = "Khôi phục gốc";
    };
    document.getElementById("btn-restore-defaults").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      if (!btn.classList.contains("is-confirm")) {
        btn.classList.add("is-confirm");
        btn.textContent = "Bấm lại để khôi phục";
        clearTimeout(restoreConfirmTimer);
        restoreConfirmTimer = setTimeout(resetRestoreConfirm, 3500);
        return;
      }
      resetRestoreConfirm();
      const fresh = createDefaultState();
      const customTasks = appState.tasks.filter((t) => t.custom);
      const customGroups = appState.groups.filter((g) => g.custom);
      appState.groups = [...fresh.groups, ...customGroups];
      appState.tasks = [...fresh.tasks, ...customTasks];
      appState.neighbors = fresh.neighbors;
      persistState();
      renderFullList(true);
      closeModal("modal-settings");
      showToast("Đã khôi phục danh sách 4 chặng mặc định.");
    });

    document.getElementById("btn-whats-new").addEventListener("click", () => {
      closeModal("modal-settings");
      openWhatsNew(false);
    });
    document.getElementById("btn-whats-new-ok").addEventListener("click", () => {
      try { localStorage.setItem(RELEASE_KEY, APP_RELEASE); } catch (_) {}
      window.PetitFX?.SFX.check();
      closeModal("modal-whats-new");
    });

    document.getElementById("btn-add-task").addEventListener("click", () => openTaskModal(null));

    document.getElementById("btn-delete-task").addEventListener("click", () => {
      if (!editingTaskId) return;
      const btn = document.getElementById("btn-delete-task");
      if (btn.classList.contains("is-confirm")) {
        handleDeleteTask(editingTaskId);
        return;
      }
      btn.classList.add("is-confirm");
      const span = btn.querySelector("span");
      if (span) span.textContent = "Xác nhận xóa";
      clearTimeout(deleteConfirmTimer);
      deleteConfirmTimer = setTimeout(resetDeleteConfirm, 3000);
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      if (!appState) return;
      const rh = appState.settings.reset_hour ?? 5;
      const rm = appState.settings.reset_minute ?? 0;
      renderResetDial(rh * 60 + rm);
      openModal("modal-settings");
    });

    document.getElementById("btn-reset-day").addEventListener("click", () => openModal("modal-reset"));
    document.getElementById("btn-confirm-reset").addEventListener("click", () => {
      appState.tasks.forEach((t) => { t.completed = false; t.progress = 0; });
      if (appState.footprints) appState.footprints.laps = 0;
      if (appState.neighbors) {
        Object.values(appState.neighbors).forEach((nb) => {
          nb.chat = false;
          nb.gift = false;
        });
      }
      closeModal("modal-reset");
      renderFullList(true);
      showToast("Đã đặt lại tiến độ hôm nay.");
      persistState();
    });

    document.getElementById("fp-max-minus").addEventListener("click", () => {
      setFootprintsMaxLaps(ensureFootprintsState().max_laps - 1);
    });
    document.getElementById("fp-max-plus").addEventListener("click", () => {
      setFootprintsMaxLaps(ensureFootprintsState().max_laps + 1);
    });
    const fpMaxInput = document.getElementById("fp-max-input");
    fpMaxInput.addEventListener("change", () => setFootprintsMaxLaps(fpMaxInput.value));
    fpMaxInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        setFootprintsMaxLaps(fpMaxInput.value);
        fpMaxInput.blur();
      }
    });

    document.getElementById("form-add-task").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("input-title").value.trim();
      const note = document.getElementById("input-note").value.trim();
      const targetRaw = parseInt(document.getElementById("input-target").value, 10);
      const target = Number.isFinite(targetRaw) && targetRaw > 0 ? targetRaw : null;
      const unit = document.getElementById("input-unit").value.trim() || null;
      const priority = document.getElementById("input-priority").checked;
      if (!title) {
        document.getElementById("input-title").focus();
        return;
      }
      const icon = document.getElementById("task-icon-picker").dataset.selected;
      const tone = document.getElementById("task-tones").dataset.selected;
      const group = appState.groups.some(({ id }) => id === selectedNewGroup) ? selectedNewGroup : appState.groups[0].id;

      if (editingTaskId) {
        const task = appState.tasks.find((x) => x.id === editingTaskId);
        if (task) {
          task.title = title;
          task.note = note;
          task.group = group;
          task.icon = icon;
          task.iconEdited = true;
          task.tone = tone;
          task.priority = priority;
          task.cadence = selectedCadence;
          task.target = target;
          task.unit = unit;
          task.edited = true;
          task.hidden = false;
          if (target) {
            task.progress = Math.min(task.progress || 0, target);
            task.completed = task.progress >= target;
          } else {
            task.progress = 0;
          }
        }
        editingTaskId = null;
        resetDeleteConfirm();
        updateLocalStreak(appState);
        closeModal("modal-add");
        window.PetitFX?.SFX.check();
        renderFullList(true);
        showToast("Đã lưu thay đổi.");
        persistState();
        return;
      }

      appState.tasks.push({
        id: `custom_${Date.now()}`,
        title,
        note,
        group,
        icon,
        iconEdited: true,
        tone,
        priority,
        cadence: selectedCadence,
        completed: false,
        progress: 0,
        target,
        unit,
        hidden: false,
        custom: true,
        edited: true,
      });
      closeModal("modal-add");
      window.PetitFX?.SFX.check();
      renderFullList(true);
      showToast("Đã thêm việc mới.");
      persistState();
    });

    document.getElementById("form-settings").addEventListener("submit", (e) => {
      e.preventDefault();
      const prevMins = (appState.settings.reset_hour ?? 5) * 60 + (appState.settings.reset_minute ?? 0);
      const nextTitle = (document.getElementById("input-island-title")?.value || "").trim().slice(0, 64);
      appState.settings.island_title = nextTitle;
      if (pendingResetMinutes !== prevMins || appState.settings.server_region === "custom") {
        appState.settings.reset_hour = Math.floor(pendingResetMinutes / 60);
        appState.settings.reset_minute = pendingResetMinutes % 60;
        appState.settings.server_region = "custom";
      }
      ensureDailyReset(appState);
      persistState();
      updateHeroTitleUI();
      updateServerRegionUI(true);
      updateTimers();
      closeModal("modal-settings");
      window.PetitFX?.SFX.check();
      showToast("Đã lưu cài đặt sổ tay.");
    });

    document.querySelectorAll("[data-close]").forEach((btn) =>
      btn.addEventListener("click", () => closeModal(btn.dataset.close))
    );
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) =>
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      })
    );

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".nb-theme-popover, .nb-theme-trigger, .nb-order-popover, .nb-serial-btn")) {
        closeAllCardPopovers();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.querySelector(".neighbor-card.is-picking-theme, .neighbor-card.is-picking-order")) {
        closeAllCardPopovers();
      }
      const modal = document.querySelector(".modal-backdrop:not([hidden])");
      if (modal) {
        if (e.key === "Escape") closeModal(modal.id);
        if (e.key === "Tab") {
          const controls = [...modal.querySelectorAll("button, input, [tabindex='0']")]
            .filter((control) => !control.disabled && control.getClientRects().length);
          if (!controls.length) return;
          const first = controls[0];
          const last = controls.at(-1);
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "1") { activeFilter = "all"; renderFullList(true); }
      else if (e.key === "2") { activeFilter = "todo"; renderFullList(true); }
      else if (e.key === "3") { activeFilter = "neighbors"; renderFullList(true); }
      else if (e.key === "4") { activeFilter = "priority"; renderFullList(true); }
      else if (e.key === "5") { activeFilter = "weekly"; renderFullList(true); }
      else if (e.key.toLowerCase() === "n") { e.preventDefault(); openTaskModal(null); }
    });
  }

  function init() {
    if (isHttp() && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").then((reg) => reg.update()).catch(() => {});
    }
    if (hasGsap()) {
      if (hasFlip()) gsap.registerPlugin(Flip);
      if (hasScrollTrigger()) gsap.registerPlugin(ScrollTrigger);
    }
    window.PetitFX?.CanvasFX.init();
    bindResetDial();

    try {
      appState = loadLocal();
    } catch (error) {
      console.error("Unable to load checklist", { error });
      appState = createDefaultState();
    }

    buildFootprintsTrack();
    bindEvents();

    const savedCollapsed = localStorage.getItem(COLLAPSED_KEY);
    if (savedCollapsed !== null) {
      try { collapsedGroups = new Set(JSON.parse(savedCollapsed)); } catch (_) {}
    }
    try { syncCode = normalizeSyncCode(localStorage.getItem(SYNC_CODE_KEY) || ""); } catch (_) { syncCode = ""; }

    const params = new URLSearchParams(location.search);
    const urlSync = normalizeSyncCode(params.get("sync") || "");
    const joiningFromLink = urlSync && urlSync !== syncCode;
    if (urlSync) {
      saveSyncCodeLocal(urlSync);
      history.replaceState({}, "", location.pathname);
    }

    updateAmbienceUI();
    updateSoundButton();
    updateSyncUI();
    renderFullList(false);
    refreshIcons();
    updateRealtimeClockAndSky(false);

    requestAnimationFrame(() => {
      movePillGlider("filter-group", "nav-filter-glider", ".filter-pill.is-active", false);
      movePillGlider("server-region-group", "server-pill-glider", ".server-pill.is-active", false);
      playEntranceChoreography();
    });

    let seenRelease = "";
    try { seenRelease = localStorage.getItem(RELEASE_KEY) || ""; } catch (_) {}
    if (seenRelease !== APP_RELEASE) {
      setTimeout(() => {
        if (!document.querySelector(".modal-backdrop:not([hidden])")) {
          openWhatsNew(true);
        }
      }, 480);
    }

    if (syncCode && isHttp()) {
      pullFromCloud(syncCode, joiningFromLink ? () => true : isRemoteNewer, urlSync ? showToast : console.warn).then((res) => {
        if (!res.ok && ensureDailyReset(appState)) {
          writeLocal(appState);
          renderFullList(false);
        }
        if (urlSync && res.ok) showToast(`Đã tự động đồng bộ mã ${syncCode}.`);
      });
    } else if (ensureDailyReset(appState)) {
      saveLocal(appState);
      renderFullList(false);
    }

    setInterval(() => {
      updateRealtimeClockAndSky(false);
      updateTimers();
      if (ensureDailyReset(appState)) {
        persistState();
        renderFullList(true);
        showToast("Đã bước sang ngày mới, danh sách vừa tự làm mới.");
      }
    }, 30000);
  }

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", () => {
    refreshIcons();
    movePillGlider("filter-group", "nav-filter-glider", ".filter-pill.is-active", false);
    movePillGlider("server-region-group", "server-pill-glider", ".server-pill.is-active", false);
  });
})();
