(() => {
  const { ICON_LIST, TONE_LIST, renderIcon, renderControl } = window.PetitIcons;
  const ICON_KEYS = new Set(ICON_LIST.map(({ key }) => key));
  const TONE_KEYS = new Set(TONE_LIST.map(({ key }) => key));
  const DEFAULT_GROUPS = [
    { id: "core", label: "Cốt lõi hằng ngày", icon: "sprout", custom: false },
    { id: "stars", label: "Dấu Chân & Sao", icon: "sparkles", custom: false },
    { id: "shops", label: "Cửa hàng & Chuyến đi", icon: "store", custom: false },
    { id: "chill", label: "Thư giãn & Cộng đồng", icon: "teacup", custom: false },
  ];

  const TASK_EMBLEMS = {
    neighbors: { icon: "gift", tone: "peach" },
    memo_tasks: { icon: "checklist", tone: "sky" },
    farm_flowers: { icon: "flower", tone: "leaf" },
    snowfall_event: { icon: "snowflake", tone: "sky" },
    gather_resources: { icon: "tree", tone: "leaf" },
    daily_footprints: { icon: "footprints", tone: "gold" },
    shooting_drifting_stars: { icon: "shooting_star", tone: "lavender" },
    glenns_goods: { icon: "store", tone: "peach" },
    loomix_anchors: { icon: "anchor", tone: "gold" },
    starsea_voyage: { icon: "boat", tone: "sky" },
    visit_planets_shop: { icon: "planet", tone: "lavender" },
    star_notes: { icon: "mail", tone: "peach" },
    decorate_home: { icon: "house", tone: "leaf" },
    stardash_orders: { icon: "package", tone: "gold" },
    minicorner_blueprints: { icon: "compass", tone: "sky" },
    galactic_bazaar: { icon: "ferris_wheel", tone: "lavender" },
    omni_gallery: { icon: "landmark", tone: "peach" },
  };

  const GRIP_ICON = `<svg viewBox="0 0 16 16" class="ico-sm" fill="currentColor" stroke="none" aria-hidden="true">
    ${[3, 8, 13].map((y) => `<circle cx="5" cy="${y}" r="1.25"/><circle cx="11" cy="${y}" r="1.25"/>`).join("")}
  </svg>`;

  const RING_CIRCUMFERENCE = 2 * Math.PI * 26;
  const STORAGE_KEY = "petit_planet_daily_web_v1";
  const SYNC_CODE_KEY = "petit_planet_sync_code_v1";

  let appState = null;
  let activeFilter = "all";
  let selectedNewGroup = "";
  let editingGroupId = null;
  let collapsedGroups = new Set();
  const COLLAPSED_KEY = "pp_collapsed_groups";
  const WINTER_KEY = "pp_christmas_enabled";
  const THEME_KEY = "pp_theme";
  const PAGE_BG_KEY = "pp_custom_page_bg";
  const HERO_BG_KEY = "pp_custom_hero_bg";
  const RELEASE_KEY = "pp_seen_release";
  const APP_RELEASE = "2026.12.21";
  const WHATS_NEW_ITEMS = [
    { icon: "xmas_tree", tone: "snow", title: "Giao diện Tối, Giáng Sinh & Đổi ảnh nền", desc: "Thêm Dark Theme, tuyết tinh thể 3 lớp, đèn lễ hội và tự chọn ảnh nền trang + ảnh thẻ Hero trong Cài đặt." },
    { icon: "music", tone: "peach", title: "5 bài nhạc nền & trình phát nhanh", desc: "Bấm nút nốt nhạc ngay trên thẻ Hero để chọn bài, chuyển bài và kéo âm lượng trực tiếp." },
    { icon: "sparkles", tone: "gold", title: "Kéo thả mượt cả thẻ lẫn mục lớn", desc: "Nắm kéo đổi vị trí việc, chuyển sang mục khác hoặc xếp lại thứ tự các mục lớn cực trực quan." },
    { icon: "palette", tone: "lavender", title: "47 icon flat, mục riêng & Chu kỳ Tuần", desc: "Tự tạo mục lớn, chọn icon và màu huy hiệu, hỗ trợ việc Hằng tuần tự reset sáng Thứ Hai." },
    { icon: "footprints", tone: "leaf", title: "Thanh Dấu Chân cố định, Hoàn tác & PWA", desc: "Tự đặt 1–20 vòng Dấu Chân, thêm mốc 18:00 đổi sinh vật, Undo 5 giây khi lỡ xóa và cài như app." },
  ];
  let toastTimer = null;

  let syncCode = "";
  let cloudSyncTimer = null;
  let cloudUpload = Promise.resolve();
  const modalTriggers = new Map();
  let pendingResetMinutes = 300; // 05:00 default
  let editingTaskId = null;
  let deleteConfirmTimer = null;
  let restoreConfirmTimer = null;
  let selectedCadence = "daily";
  let suppressCardClickUntil = 0;
  let suppressSectionClickUntil = 0;

  const hasGsap = () => typeof window.gsap !== "undefined";
  const hasFlip = () => typeof window.Flip !== "undefined";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHttp = () => location.protocol === "http:" || location.protocol === "https:";

  function refreshIcons() {
    document.querySelectorAll("[data-ui-icon]").forEach((placeholder) => {
      const template = document.createElement("template");
      template.innerHTML = renderControl(placeholder.dataset.uiIcon, placeholder.className);
      const svg = template.content.firstElementChild;
      if (placeholder.id) svg.id = placeholder.id;
      if (placeholder.hidden) svg.setAttribute("hidden", "");
      placeholder.replaceWith(svg);
    });
  }

  function spawnFloatLabel(x, y, text) {
    if (reducedMotion()) return;
    const layer = document.getElementById("fx-layer");
    if (!layer) return;
    const el = document.createElement("div");
    el.className = "fx-float-text";
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y - 8}px`;
    layer.appendChild(el);
    if (hasGsap()) {
      gsap.fromTo(
        el,
        { xPercent: -50, y: 0, scale: 0.65, autoAlpha: 0 },
        {
          y: -44, scale: 1, autoAlpha: 1, duration: 0.48, ease: "back.out(1.8)",
          onComplete: () => gsap.to(el, { y: -62, autoAlpha: 0, duration: 0.25, ease: "power2.in", onComplete: () => el.remove() }),
        }
      );
    } else { setTimeout(() => el.remove(), 700); }
  }

  function attachMagneticTilt(card) {
    if (reducedMotion() || !hasGsap() || window.matchMedia("(pointer: coarse)").matches) return;
    const rotX = gsap.quickTo(card, "rotationX", { duration: 0.26, ease: "power2.out" });
    const rotY = gsap.quickTo(card, "rotationY", { duration: 0.26, ease: "power2.out" });
    const liftY = gsap.quickTo(card, "y", { duration: 0.22, ease: "power2.out" });

    card.addEventListener("pointermove", (e) => {
      if (card.closest(".is-reordering") || e.target.closest(".task-grip")) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${Math.round(px * 100)}%`);
      card.style.setProperty("--my", `${Math.round(py * 100)}%`);
      rotX((0.5 - py) * 5.5);
      rotY((px - 0.5) * 5.5);
      liftY(-2.5);
    });
    card.addEventListener("pointerleave", () => { rotX(0); rotY(0); liftY(0); });
  }

  function moveFilterSlider(animate = true) {
    const group = document.getElementById("filter-group");
    const slider = document.getElementById("filter-slider");
    const active = group?.querySelector(".filter-pill.is-active");
    if (!group || !slider || !active) return;
    const gRect = group.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    const x = aRect.left - gRect.left - 4;
    const width = aRect.width;
    if (hasGsap() && animate && !reducedMotion()) {
      gsap.to(slider, { x, width, duration: 0.36, ease: "back.out(1.5)" });
    } else {
      slider.style.transform = `translateX(${x}px)`;
      slider.style.width = `${width}px`;
    }
  }

  // ===== Realtime Auto Sky Theme & Astrolabe Live Clock =====
  function getRealtimePhase(now) {
    const h = now.getHours();
    if (h >= 5 && h < 9)   return { key: "dawn",   label: "Bình minh",    icon: "sunrise" };
    if (h >= 9 && h < 17)  return { key: "day",    label: "Ban ngày",     icon: "sun" };
    if (h >= 17 && h < 20) return { key: "sunset", label: "Hoàng hôn",    icon: "sunset" };
    return { key: "night", label: "Đêm ngân hà", icon: "moon" };
  }

  let lastPhaseKey = "";
  function updateRealtimeSky(now) {
    const phase = getRealtimePhase(now);
    if (phase.key === lastPhaseKey) return;
    lastPhaseKey = phase.key;

    const hero = document.getElementById("hero-banner");
    hero.classList.remove("sky-dawn", "sky-day", "sky-sunset", "sky-night");
    hero.classList.add(`sky-${phase.key}`);

    document.body.classList.remove("phase-dawn", "phase-day", "phase-sunset", "phase-night");
    document.body.classList.add(`phase-${phase.key}`);

    const labelWrap = document.getElementById("live-sky-label");
    if (labelWrap) {
      labelWrap.innerHTML = `<i data-ui-icon="${phase.icon}" class="ico-xs"></i><span>${phase.label}</span>`;
      refreshIcons();
    }
  }

  function updateRealtimeClockAndSky() {
    updateRealtimeSky(new Date());
  }

  // ===== Draggable 24-Hour Reset Clock Dial in Settings =====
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
      // Snap to 15-minute increments when dragging
      const rawMins = Math.round((angle / (Math.PI * 2)) * 1440 / 15) * 15;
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
      if (Number.isFinite(hh) && Number.isFinite(mm)) {
        renderResetDial(hh * 60 + mm);
      }
    });
  }

  // ===== State & Persistence =====
  function getGameDayString(date, resetHour, resetMinute = 0) {
    const d = new Date(date.getTime());
    const curMins = d.getHours() * 60 + d.getMinutes();
    const rstMins = resetHour * 60 + resetMinute;
    if (curMins < rstMins) d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function createDefaultState() {
    return {
      version: 6,
      groups: DEFAULT_GROUPS.map((group) => ({ ...group })),
      updated_at: Date.now(),
      current_game_day: getGameDayString(new Date(), 5, 0),
      streak_days: 0,
      last_completed_day: null,
      settings: { reset_hour: 5, reset_minute: 0 },
      footprints: { laps: 0, max_laps: 9 },
      tasks: [
        { id: "neighbors", title: "Trò chuyện & tặng quà Hàng Xóm", note: "Tăng Độ Thân Thiết, mở Quà Kỷ Niệm.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "memo_tasks", title: "Làm nhiệm vụ Sổ Ghi Chú", note: "Trả nhiệm vụ lấy kinh nghiệm, mở cốt truyện.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "farm_flowers", title: "Chăm vườn & Lai Tạo Hoa", note: "Thu hoạch bán lấy Xu, tưới hoa lai màu.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "snowfall_event", title: "Nhiệm vụ Mùa Tuyết Phủ", note: "Gom Archiboo Suối Tuyết đổi Quà Kỷ Niệm.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "gather_resources", title: "Gom nguyên liệu quanh đảo", note: "Câu cá, bắt côn trùng, hái hoa chế đồ.", group: "core", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "shooting_drifting_stars", title: "Vợt Sao Băng & Sao Trôi", note: "Nhặt lấy công thức và đồ nội thất.", group: "stars", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "glenns_goods", title: "Tiệm Của Glenn & Chợ Xanh", note: "Đổi hàng 05:00 · Chợ Xanh đổi giá 12:00, 20:00.", group: "shops", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "loomix_anchors", title: "Mua Mỏ Neo Sao (Loomix)", note: "Chừa 500 Dấu Chân gom đủ 3 mỏ neo.", group: "shops", priority: true, completed: false, progress: 0, target: 3, unit: "mỏ neo", custom: false },
        { id: "starsea_voyage", title: "Ra khơi Du Hành Biển Sao", note: "Ghé Đảo Sao kiếm nguyên liệu hiếm, gặp Hàng Xóm.", group: "shops", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "visit_planets_shop", title: "Ghé Tiệm Glenn nhà khác", note: "Mua tối đa 5 món mỗi ngày ở hành tinh khác.", group: "shops", priority: false, completed: false, progress: 0, target: 5, unit: "món", custom: false },
        { id: "star_notes", title: "Đọc & gửi Thư Sao", note: "Trao đổi thư theo giới hạn ngày.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "decorate_home", title: "Trang trí nhà & hành tinh", note: "Tăng điểm Đánh Giá Nhà nhận thưởng.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "stardash_orders", title: "Chạy Đơn Hàng Sao", note: "Giao đơn kiếm Xu mỗi ngày.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "minicorner_blueprints", title: "Xem Bản Vẽ ở Góc Phố Nhỏ", note: "Lướt bản vẽ mới tăng cấp sáng tạo.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "galactic_bazaar", title: "Chơi Chợ Phiên Ngân Hà", note: "Gom Thạch Chợ Phiên đổi quà tại Điểm Đổi.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "omni_gallery", title: "Góp tặng Vạn Tượng Hội Quán", note: "Nộp sinh vật cho Mors lấy Phiếu Vạn Tượng.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
      ],
    };
  }

  function migrateState(state) {
    if (!state || !Array.isArray(state.tasks)) throw new TypeError("Danh sách việc không hợp lệ.");
    const groups = state.groups === undefined ? DEFAULT_GROUPS : state.groups;
    const validId = (id) => typeof id === "string" && /^[a-z0-9_-]+$/i.test(id);
    if (!Array.isArray(groups) || groups.length === 0 || groups.some((group) =>
      !group || !validId(group.id) || typeof group.label !== "string" || !group.label.trim() ||
      !ICON_KEYS.has(group.icon) || typeof group.custom !== "boolean"
    ) || new Set(groups.map(({ id }) => id)).size !== groups.length) {
      throw new TypeError("Danh sách mục lớn không hợp lệ.");
    }
    const groupIds = new Set(groups.map(({ id }) => id));
    const defaults = new Map(createDefaultState().tasks.map((task) => [task.id, task]));
    const legacyFp = state.tasks.find((t) => t && t.id === "daily_footprints");
    const maxLapsRaw = Number(state.footprints?.max_laps ?? legacyFp?.target ?? 9);
    const max_laps = Math.min(20, Math.max(1, Number.isFinite(maxLapsRaw) ? Math.round(maxLapsRaw) : 9));
    const lapsRaw = Number(state.footprints?.laps ?? legacyFp?.progress ?? 0);
    const laps = Math.min(max_laps, Math.max(0, Number.isFinite(lapsRaw) ? Math.round(lapsRaw) : 0));

    const tasks = state.tasks.filter((task) => task?.id !== "daily_footprints").map((task) => {
      if (!task || !validId(task.id) || typeof task.title !== "string" || typeof task.group !== "string") {
        throw new TypeError("Việc cần có mã, tên và mục lớn hợp lệ.");
      }
      const original = defaults.get(task.id);
      const copy = { ...task };
      if (!task.custom && !task.edited && original) {
        copy.title = original.title;
        copy.note = original.note;
      }
      if (!groupIds.has(copy.group)) copy.group = groups[0].id;
      return copy;
    });
    if (new Set(tasks.map(({ id }) => id)).size !== tasks.length) throw new TypeError("Mã việc bị trùng.");
    return {
      ...state,
      version: 7,
      settings: { reset_hour: 5, reset_minute: 0, ...state.settings },
      footprints: { laps, max_laps },
      groups: groups.map(({ id, label, icon, custom }) => ({ id, label, icon, custom })),
      tasks,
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

  function getGameWeekString(gameDayStr) {
    const d = new Date(`${gameDayStr}T00:00:00`);
    const day = d.getDay(); // 0=Sun..6=Sat
    const diffToMon = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diffToMon);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function ensureDailyReset(st) {
    const today = getGameDayString(new Date(), st.settings.reset_hour ?? 5, st.settings.reset_minute ?? 0);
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
    if (dayChanged && st.footprints) st.footprints.laps = 0;
    st.current_game_day = today;
    st.current_game_week = thisWeek;
    return true;
  }

  function updateLocalStreak(st) {
    const prio = st.tasks.filter((x) => x.priority && x.cadence !== "weekly");
    if (prio.length > 0 && prio.every((x) => x.completed) && st.last_completed_day !== st.current_game_day) {
      st.streak_days = (st.streak_days || 0) + 1;
      st.last_completed_day = st.current_game_day;
      window.PetitFX?.CanvasFX.celebration();
      window.PetitFX?.SFX.celebrate();
      showToast(`Xong hết mục ưu tiên rồi! Chuỗi hiện tại: ${st.streak_days} ngày.`);
    }
  }

  // ===== Sync Code + Upstash Redis Cloud Sync (Zero OAuth!) =====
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
      if (btn) btn.classList.add("is-synced");
      if (btnLabel) btnLabel.textContent = "Đã đồng bộ";
      if (viewOff) viewOff.hidden = true;
      if (viewOn) viewOn.hidden = false;
      if (codeDisplay) codeDisplay.textContent = syncCode;
      if (badge) {
        badge.textContent = statusText || "Đã kết nối";
        badge.classList.add("is-connected");
      }
    } else {
      if (btn) btn.classList.remove("is-synced");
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
        console.warn("Retrying sync request", { method: options.method, attempt, error });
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
      console.warn("Retrying sync request", { method: options.method, attempt, status: response.status });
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
      if (data.ok !== true) throw new TypeError("Sync upload did not acknowledge the saved checklist.");
      updateSyncUI("Đã lưu lên mạng");
      return { ok: true };
    });
    cloudUpload = upload.catch(() => {}); // The caller handles the rejection. Keep the queue open.
    return upload;
  }

  async function pullFromCloud(code, selectState, reportFailure) {
    try {
      const data = await syncRequest(`/api/sync?code=${encodeURIComponent(code)}`, { method: "GET" });
      if (code !== syncCode) return { ok: false };
      if (data.configured === false) {
        reportFailure("Cần kết nối Upstash Redis trong Vercel Storage để đồng bộ.");
        updateSyncUI("Chưa nối Redis");
        return { ok: false };
      }
      if (typeof data.exists !== "boolean") throw new TypeError("Sync response is missing the checklist status.");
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
    } catch (error) {
      console.error("Unable to sync checklist", { error });
      if (code === syncCode) {
        updateSyncUI("Lỗi đồng bộ");
        reportFailure("Chưa đồng bộ được. Hãy thử lại.");
      }
      return { ok: false };
    }
  }

  const isRemoteNewer = (remote) => (remote.updated_at || 0) > (appState.updated_at || 0);

  function scheduleCloudUpload() {
    if (!syncCode || !isHttp()) return;
    const code = syncCode;
    updateSyncUI("Đang lưu...");
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      cloudSyncTimer = null;
      try { await pushToCloud(code); } catch (error) {
        console.error("Unable to save checklist", { error });
        if (code === syncCode) updateSyncUI("Lỗi đồng bộ");
      }
    }, 400);
  }

  // ===== Fixed Customizable Daily Footprints Track =====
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
      const r = evt?.currentTarget?.getBoundingClientRect();
      if (r) {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        window.PetitFX?.CanvasFX.burst(cx, cy, { count: fp.laps === fp.max_laps ? 26 : 12 });
        spawnFloatLabel(cx, cy, lapReward(fp.laps));
      }
      if (fp.laps === fp.max_laps) {
        window.PetitFX?.SFX.celebrate();
        window.PetitFX?.CanvasFX.celebration();
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    updateFootprintsTrackUI();
    persistState();
  }

  let renderedFpMax = 0;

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
      btn.title = `Vòng ${lap}: +${reward} Dấu Chân${lap === 1 ? " + 25 Mầm Luca" : ""}`;
      btn.innerHTML = `<span class="fp-dot">${lap}</span><span class="fp-node-reward">+${reward}</span>`;
      btn.addEventListener("click", (e) => handleFootprintsLapClick(lap, e));
      wrap.appendChild(btn);
    }
  }

  function updateFootprintsTrackUI() {
    const trackWrap = document.querySelector(".fp-inline-wrap");
    if (trackWrap) trackWrap.hidden = false;
    const { laps, max_laps } = ensureFootprintsState();
    if (renderedFpMax !== max_laps) buildFootprintsTrack();

    const inp = document.getElementById("fp-max-input");
    if (inp && document.activeElement !== inp) inp.value = String(max_laps);
    const total = calcFootprints(laps);
    const maxTotal = calcFootprints(max_laps);
    document.getElementById("fp-track-score").textContent = `${total.toLocaleString("vi-VN")} / ${maxTotal.toLocaleString("vi-VN")} Dấu Chân`;
    const bonus = document.getElementById("fp-track-bonus");
    bonus.textContent = laps >= 1 ? "Đã nhận +25 Mầm Luca" : "+25 Mầm Luca ở vòng 1";
    bonus.classList.toggle("is-claimed", laps >= 1);
    const fillPct = max_laps <= 1 ? (laps >= 1 ? 100 : 0) : (laps <= 1 ? (laps === 1 ? 6 : 0) : ((laps - 1) / (max_laps - 1)) * 100);
    document.getElementById("fp-rail-fill").style.width = `${fillPct}%`;
    document.querySelectorAll(".fp-node").forEach((node) => {
      node.classList.toggle("is-reached", parseInt(node.dataset.lap, 10) <= laps);
    });
  }

  // ===== Timers & Toast =====
  function formatCountdown(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${String(h).padStart(2, "0")}g ${String(m).padStart(2, "0")}p`;
  }

  function getMarketSlotInfo(now) {
    const h = now.getHours();
    if (h >= 12 && h < 20) return { label: "Đang mở giá 12:00" };
    if (h >= 20) return { label: "Đang mở giá 20:00" };
    return { label: "Chờ đợt giá 12:00" };
  }

  function updateTimers() {
    if (!appState) return;
    const now = new Date();
    const rh = appState.settings.reset_hour ?? 5;
    const rm = appState.settings.reset_minute ?? 0;

    const nextReset = new Date(now.getTime());
    nextReset.setHours(rh, rm, 0, 0);
    if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
    document.getElementById("reset-label").textContent =
      `Ngày mới (${String(rh).padStart(2, "0")}:${String(rm).padStart(2, "0")})`;
    document.getElementById("reset-countdown").textContent = formatCountdown(nextReset - now);

    const noon = new Date(now.getTime()); noon.setHours(12, 0, 0, 0);
    const evening = new Date(now.getTime()); evening.setHours(20, 0, 0, 0);
    let nextMarket, marketSlot;
    if (now < noon) { nextMarket = noon; marketSlot = "12:00"; }
    else if (now < evening) { nextMarket = evening; marketSlot = "20:00"; }
    else { nextMarket = new Date(noon.getTime()); nextMarket.setDate(nextMarket.getDate() + 1); marketSlot = "12:00"; }
    document.getElementById("market-label").textContent = `Chợ Xanh (${marketSlot})`;
    document.getElementById("market-countdown").textContent = formatCountdown(nextMarket - now);

    // 06:00 & 18:00 creature shift (fish, bugs, beachcombing)
    const morningShift = new Date(now.getTime()); morningShift.setHours(6, 0, 0, 0);
    const duskShift = new Date(now.getTime()); duskShift.setHours(18, 0, 0, 0);
    let nextShift, shiftSlot;
    if (now < morningShift) { nextShift = morningShift; shiftSlot = "06:00"; }
    else if (now < duskShift) { nextShift = duskShift; shiftSlot = "18:00"; }
    else { nextShift = new Date(morningShift.getTime()); nextShift.setDate(nextShift.getDate() + 1); shiftSlot = "06:00"; }
    const crLabel = document.getElementById("creature-label");
    const crCd = document.getElementById("creature-countdown");
    if (crLabel) crLabel.textContent = `Sinh vật (${shiftSlot})`;
    if (crCd) crCd.textContent = formatCountdown(nextShift - now);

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
      gsap.fromTo(el, { y: 18, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.28, ease: "back.out(1.8)" });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (hasGsap() && !reducedMotion()) {
        gsap.to(el, { y: 12, autoAlpha: 0, duration: 0.2, onComplete: () => { el.hidden = true; if (actBtn) actBtn.hidden = true; } });
      } else { el.hidden = true; if (actBtn) actBtn.hidden = true; }
    }, action ? 5200 : 2800);
  }

  // ===== Summary & In-Place Patching =====
  function updateSummaryUI(animateBump = false) {
    if (!appState) return;
    document.getElementById("streak-text").textContent = `Chuỗi ${appState.streak_days} ngày`;
    const streakPill = document.getElementById("streak-pill");
    if (streakPill) streakPill.classList.toggle("is-lit", appState.streak_days > 0);

    const total = appState.tasks.length;
    const done = appState.tasks.filter((t) => t.completed).length;
    const prioAll = appState.tasks.filter((t) => t.priority);
    const prioDone = prioAll.filter((t) => t.completed).length;
    const ratio = total > 0 ? done / total : 0;
    const pct = Math.round(ratio * 100);

    const countEl = document.getElementById("progress-count");
    countEl.textContent = `${done} / ${total} việc`;
    document.getElementById("progress-pct").textContent = `${pct}%`;

    const arc = document.getElementById("progress-ring-arc");
    if (arc) {
      const targetOffset = RING_CIRCUMFERENCE * (1 - ratio);
      if (hasGsap() && !reducedMotion()) {
        gsap.to(arc, { strokeDashoffset: targetOffset, duration: 0.48, ease: "power2.out" });
      } else {
        arc.setAttribute("stroke-dashoffset", String(targetOffset));
      }
    }
    if (animateBump && hasGsap() && !reducedMotion()) {
      gsap.fromTo(countEl, { scale: 1.15 }, { scale: 1, duration: 0.3, ease: "back.out(2)" });
    }

    document.getElementById("priority-summary").textContent =
      prioAll.length > 0 && prioDone === prioAll.length
        ? `Ưu tiên: ${prioDone} / ${prioAll.length} (đã giữ chuỗi)`
        : `Ưu tiên: ${prioDone} / ${prioAll.length} việc`;

    document.getElementById("count-all").textContent = String(total);
    document.getElementById("count-todo").textContent = String(total - done);
    document.getElementById("count-priority").textContent = String(prioAll.length);
    const countWeekly = document.getElementById("count-weekly");
    if (countWeekly) countWeekly.textContent = String(appState.tasks.filter((t) => t.cadence === "weekly").length);

    document.querySelectorAll(".filter-pill").forEach((btn) => {
      const isActive = btn.dataset.filter === activeFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    moveFilterSlider(animateBump);
    updateFootprintsTrackUI();

    appState.groups.forEach((g) => {
      const badge = document.querySelector(`.section-badge[data-group="${g.id}"]`);
      if (!badge) return;
      const allInGroup = appState.tasks.filter((t) => t.group === g.id);
      const doneInGroup = allInGroup.filter((t) => t.completed).length;
      const wasComplete = badge.classList.contains("is-complete");
      const nowComplete = doneInGroup === allInGroup.length && allInGroup.length > 0;
      badge.textContent = `${doneInGroup}/${allInGroup.length}`;
      badge.classList.toggle("is-complete", nowComplete);
      if (!wasComplete && nowComplete && hasGsap() && !reducedMotion()) {
        gsap.fromTo(badge, { scale: 1.35 }, { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.4)" });
      }
    });
  }

  function patchCardInPlace(task, animatePop = false) {
    const card = document.querySelector(`.task-card[data-id="${task.id}"]`);
    if (!card) return false;
    card.classList.toggle("is-done", task.completed);
    card.querySelector(".task-check").setAttribute("aria-pressed", String(task.completed));

    if (animatePop && hasGsap() && !reducedMotion()) {
      const checkBtn = card.querySelector(".task-check");
      gsap.fromTo(card, { scale: 0.98 }, { scale: 1, duration: 0.36, ease: "elastic.out(1, 0.45)" });
      if (checkBtn) gsap.fromTo(checkBtn, { scale: 0.7, rotation: -20 }, { scale: 1, rotation: 0, duration: 0.42, ease: "elastic.out(1, 0.4)" });
    }

    const stepVal = card.querySelector(".stepper-value");
    if (stepVal && task.target) {
      stepVal.textContent = `${task.progress}/${task.target}`;
      if (hasGsap() && !reducedMotion()) gsap.fromTo(stepVal, { scale: 1.3 }, { scale: 1, duration: 0.28, ease: "back.out(2)" });
    }

    if (task.id === "daily_footprints") {
      const chip = card.querySelector(".reward-chip");
      if (chip) {
        const fp = calcFootprints(task.progress);
        chip.classList.toggle("is-done", task.progress >= 9);
        chip.textContent = task.progress >= 1 ? `${fp.toLocaleString("vi-VN")} / 2.300 Dấu Chân (+25 Mầm Luca)` : `0 / 2.300 Dấu Chân`;
      }
    }

    const starBtn = card.querySelector(".star-btn");
    if (starBtn) {
      starBtn.classList.toggle("is-starred", task.priority);
      starBtn.title = task.priority ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên";
      starBtn.setAttribute("aria-label", starBtn.title);
      if (hasGsap() && !reducedMotion()) gsap.fromTo(starBtn, { rotation: -25, scale: 1.3 }, { rotation: 0, scale: 1, duration: 0.4, ease: "elastic.out(1, 0.45)" });
    }
    return true;
  }

  function renderFullList(useFlip = false) {
    if (!appState) return;
    const flipState = useFlip && hasFlip() && !reducedMotion() ? Flip.getState(".task-card, .task-section") : null;
    updateSummaryUI(useFlip);

    const visibleTasks = appState.tasks.filter((t) => {
      if (activeFilter === "todo") return !t.completed;
      if (activeFilter === "priority") return t.priority;
      if (activeFilter === "weekly") return t.cadence === "weekly";
      return true;
    });

    const container = document.getElementById("checklist-container");
    container.innerHTML = "";

    if (activeFilter !== "all" && visibleTasks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const rh = String(appState.settings.reset_hour ?? 5).padStart(2, "0");
      const rm = String(appState.settings.reset_minute ?? 0).padStart(2, "0");
      empty.innerHTML = activeFilter === "todo" && appState.tasks.length > 0
        ? `<h3>Hôm nay xong hết rồi</h3><p>Đợi tới ${rh}:${rm} là danh sách tự làm mới cho ngày tiếp theo.</p><button class="gameta-btn gameta-btn-gold" type="button" id="empty-show-all">Xem lại danh sách</button>`
        : `<h3>Mục này đang trống</h3><p>Thêm việc riêng hoặc quay lại danh sách đầy đủ.</p><button class="gameta-btn gameta-btn-gold" type="button" id="empty-show-all">Xem tất cả</button>`;
      container.appendChild(empty);
      if (hasGsap() && !reducedMotion()) gsap.from(empty, { y: 14, autoAlpha: 0, duration: 0.35, ease: "back.out(1.6)" });
      document.getElementById("empty-show-all")?.addEventListener("click", () => { activeFilter = "all"; renderFullList(true); });
    }

    const frag = document.createDocumentFragment();
    appState.groups.forEach((g) => {
      const groupTasks = visibleTasks.filter((t) => t.group === g.id);
      const allInGroup = appState.tasks.filter((t) => t.group === g.id);
      const doneInGroup = allInGroup.filter((t) => t.completed).length;

      const section = document.createElement("section");
      section.className = `task-section ${collapsedGroups.has(g.id) ? "is-collapsed" : ""}`;
      section.dataset.flipId = `sec-${g.id}`;
      section.dataset.group = g.id;

      const head = document.createElement("div");
      head.className = "section-header";
      head.innerHTML = `
        <h2 class="section-title-wrap">
            <span class="section-dot" aria-hidden="true"></span>
            <span class="section-icon-badge">${renderIcon(g.icon, "ico-md")}</span>
            <span class="section-title"></span>
        </h2>
        <button class="section-toggle" type="button" aria-expanded="${!collapsedGroups.has(g.id)}" aria-controls="tasks-${g.id}">
          <span class="section-right">
            <span class="section-badge ${doneInGroup === allInGroup.length && allInGroup.length > 0 ? "is-complete" : ""}" data-group="${g.id}">${doneInGroup}/${allInGroup.length}</span>
            <i data-ui-icon="chevron-down" class="section-chevron ico-sm"></i>
          </span>
        </button>
        <button class="icon-btn section-edit" type="button">
          <i data-ui-icon="pencil" class="ico-xs"></i>
        </button>
        <button class="icon-btn section-grip" type="button" aria-describedby="drag-help">
          ${GRIP_ICON}
        </button>
      `;
      head.querySelector(".section-title").textContent = g.label;
      const edit = head.querySelector(".section-edit");
      edit.setAttribute("aria-label", `Sửa mục ${g.label}`);
      edit.title = "Sửa mục";
      edit.addEventListener("click", () => openGroupModal(g.id));
      const secGrip = head.querySelector(".section-grip");
      secGrip.setAttribute("aria-label", `Di chuyển mục ${g.label}`);
      secGrip.title = "Kéo để đổi vị trí mục";
      const toggle = head.querySelector(".section-toggle");
      toggle.setAttribute("aria-label", g.label);
      toggle.addEventListener("click", () => {
        if (Date.now() < suppressSectionClickUntil) return;
        window.PetitFX?.SFX.click();
        const collapse = !collapsedGroups.has(g.id);
        if (collapse) collapsedGroups.add(g.id);
        else collapsedGroups.delete(g.id);
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
        section.classList.toggle("is-collapsed", collapse);
        toggle.setAttribute("aria-expanded", String(!collapse));
      });
      section.appendChild(head);

      const list = document.createElement("div");
      list.className = "task-list";
      list.id = `tasks-${g.id}`;
      if (!groupTasks.length) {
        const empty = document.createElement("p");
        empty.className = "section-drop-zone";
        empty.textContent = allInGroup.length ? "Không có việc khớp bộ lọc. Kéo thả việc vào đây." : "Chưa có việc nào. Kéo thả việc vào đây.";
        list.appendChild(empty);
      }

      groupTasks.forEach((task) => {
        const card = document.createElement("article");
        card.className = `task-card ${task.completed ? "is-done" : ""}`;
        card.dataset.id = task.id;
        card.dataset.flipId = `card-${task.id}`;
        card.addEventListener("click", (e) => {
          if (Date.now() < suppressCardClickUntil) return;
          if (e.target.closest(".task-controls")) return;
          handleToggle(task.id, e);
        });

        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "task-check";
        checkBtn.setAttribute("aria-label", `Đánh dấu ${task.title}`);
        checkBtn.setAttribute("aria-pressed", String(task.completed));
        checkBtn.innerHTML = `<i data-ui-icon="check" class="ico-xs"></i>`;

        const emblemCfg = getTaskEmblem(task);
        const emblem = document.createElement("span");
        emblem.className = `emblem-badge emblem-${emblemCfg.tone}`;
        emblem.setAttribute("aria-hidden", "true");
        emblem.innerHTML = renderIcon(emblemCfg.icon, "ico-md");

        const content = document.createElement("div");
        content.className = "task-content";

        const titleEl = document.createElement("span");
        titleEl.className = "task-title";
        titleEl.textContent = task.title;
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
          const meta = document.createElement("div");
          meta.className = "task-meta-pills";
          const chip = document.createElement("span");
          chip.id = "market-live-chip";
          chip.className = "reward-chip is-sky";
          chip.textContent = getMarketSlotInfo(new Date()).label;
          meta.appendChild(chip);
          content.appendChild(meta);
        }

        const controls = document.createElement("div");
        controls.className = "task-controls";

        if (task.target) {
          const stepper = document.createElement("div");
          stepper.className = "stepper";
          const minusBtn = document.createElement("button");
          minusBtn.type = "button"; minusBtn.className = "stepper-btn"; minusBtn.textContent = "−";
          minusBtn.setAttribute("aria-label", `Giảm ${task.title}`);
          minusBtn.addEventListener("click", (e) => handleProgress(task.id, -1, e));

          const val = document.createElement("span");
          val.className = "stepper-value"; val.title = task.unit || ""; val.textContent = `${task.progress}/${task.target}`;

          const plusBtn = document.createElement("button");
          plusBtn.type = "button"; plusBtn.className = "stepper-btn"; plusBtn.textContent = "+";
          plusBtn.setAttribute("aria-label", `Tăng ${task.title}`);
          plusBtn.addEventListener("click", (e) => handleProgress(task.id, 1, e));

          stepper.append(minusBtn, val, plusBtn);
          controls.appendChild(stepper);
        }

        const starBtn = document.createElement("button");
        starBtn.type = "button";
        starBtn.className = `icon-btn star-btn ${task.priority ? "is-starred" : ""}`;
        starBtn.title = task.priority ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên";
        starBtn.setAttribute("aria-label", starBtn.title);
        starBtn.innerHTML = `<i data-ui-icon="star" class="ico-sm"></i>`;
        starBtn.addEventListener("click", () => handlePriority(task.id));
        controls.appendChild(starBtn);

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn is-edit";
        editBtn.title = "Sửa hoặc xóa việc";
        editBtn.setAttribute("aria-label", `Sửa ${task.title}`);
        editBtn.innerHTML = `<i data-ui-icon="pencil" class="ico-xs"></i>`;
        editBtn.addEventListener("click", () => openTaskModal(task.id));
        controls.appendChild(editBtn);
        const grip = document.createElement("button");
        grip.type = "button";
        grip.className = "icon-btn task-grip";
        grip.setAttribute("aria-label", `Di chuyển ${task.title}`);
        grip.setAttribute("aria-describedby", "drag-help");
        grip.title = "Kéo để di chuyển";
        grip.innerHTML = GRIP_ICON;
        controls.appendChild(grip);

        card.append(checkBtn, emblem, content, controls);
        attachMagneticTilt(card);
        list.appendChild(card);
      });

      section.appendChild(list);
      frag.appendChild(section);
    });

    container.appendChild(frag);
    refreshIcons();
    updateTimers();

    if (flipState) {
      Flip.from(flipState, {
        duration: 0.4,
        ease: "power3.inOut",
        stagger: 0.016,
        onEnter: (els) => gsap.fromTo(els, { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.28, ease: "back.out(1.6)" }),
      });
    }
  }

  function playEntranceTimeline() {
    if (!hasGsap() || reducedMotion()) return;
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".hero-banner", { y: -12, autoAlpha: 0, duration: 0.4 })
      .from(".shelf-block", { y: 12, autoAlpha: 0, duration: 0.34, stagger: 0.06, clearProps: "transform" }, "-=0.22")
      .from(".task-section", { y: 12, autoAlpha: 0, duration: 0.34, stagger: 0.06, clearProps: "transform" }, "-=0.2");
  }

  // ===== Actions =====
  function handleToggle(id, evt) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    if (t.target) {
      if (t.completed && t.progress < t.target) t.progress = t.target;
      else if (!t.completed && t.progress >= t.target) t.progress = 0;
    }
    if (t.completed) {
      window.PetitFX?.SFX.check();
      if (evt) { window.PetitFX?.CanvasFX.burst(evt.clientX, evt.clientY, 22); spawnFloatLabel(evt.clientX, evt.clientY, "Xong!"); }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    updateLocalStreak(appState);
    if (activeFilter === "todo") renderFullList(true);
    else { patchCardInPlace(t, true); updateSummaryUI(true); }
    persistState();
  }

  function handleProgress(id, delta, evt) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    const prev = t.progress;
    const wasDone = t.completed;
    const cap = t.id === "daily_footprints" ? 12 : (t.target || 99);
    t.progress = Math.max(0, Math.min(cap, t.progress + delta));
    if (t.progress === prev) return;
    if (t.target) t.completed = t.progress >= t.target;
    if (delta > 0) {
      window.PetitFX?.SFX.step(t.progress);
      if (evt) {
        const label = t.id === "daily_footprints" ? lapReward(t.progress) : `+1 ${t.unit || ""}`.trim();
        spawnFloatLabel(evt.clientX, evt.clientY, label);
        window.PetitFX?.CanvasFX.burst(evt.clientX, evt.clientY, !wasDone && t.completed ? 28 : 14);
      }
    } else {
      window.PetitFX?.SFX.uncheck();
    }
    updateLocalStreak(appState);
    if (activeFilter === "todo" && t.completed) renderFullList(true);
    else { patchCardInPlace(t, !wasDone && t.completed); updateSummaryUI(true); }
    persistState();
  }

  function handlePriority(id) {
    const t = appState.tasks.find((x) => x.id === id);
    if (!t) return;
    t.priority = !t.priority;
    window.PetitFX?.SFX.click();
    updateLocalStreak(appState);
    if (activeFilter === "priority") renderFullList(true);
    else { patchCardInPlace(t); updateSummaryUI(); }
    persistState();
  }

  function getTaskEmblem(task) {
    const preset = Object.hasOwn(TASK_EMBLEMS, task?.id) ? TASK_EMBLEMS[task.id] : { icon: "bookmark", tone: "gold" };
    return {
      icon: ICON_KEYS.has(task?.icon) ? task.icon : preset.icon,
      tone: TONE_KEYS.has(task?.tone) ? task.tone : preset.tone,
    };
  }

  function selectPickerOption(picker, key) {
    const option = picker.querySelector(`[data-choice="${key}"]`);
    picker.dataset.selected = key;
    picker.querySelectorAll("[data-choice]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button === option));
    });
    const selection = picker.querySelector("output");
    if (selection) selection.value = option.getAttribute("aria-label");
  }

  function bindPicker(picker) {
    picker.addEventListener("click", (e) => {
      const option = e.target.closest("[data-choice]");
      if (option) selectPickerOption(picker, option.dataset.choice);
    });
  }

  function buildPickers() {
    const template = document.getElementById("icon-picker-template");
    for (const id of ["task-icon-picker", "group-icon-picker"]) {
      const picker = document.getElementById(id);
      picker.append(template.content.cloneNode(true));
      picker.querySelector(".icon-options").innerHTML = ICON_LIST.map(({ key, label }) =>
        `<button type="button" class="icon-choice" data-choice="${key}" aria-label="${label}" title="${label}">${renderIcon(key, "picker-icon")}</button>`
      ).join("");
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
    const selected = options.querySelector('[aria-pressed="true"]');
    options.scrollTop = selected.offsetTop - options.clientHeight / 2 + selected.offsetHeight / 2;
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
    val.innerHTML = `${renderIcon(current.icon, "ico-sm")}<span></span>`;
    val.querySelector("span").textContent = current.label;
  }

  function renderGroupPills() {
    const menu = document.getElementById("group-pills");
    updateGroupDropdownValue();
    menu.replaceChildren(...appState.groups.map((group) => {
      const selected = group.id === selectedNewGroup;
      const opt = document.createElement("button");
      opt.type = "button";
      opt.role = "option";
      opt.dataset.group = group.id;
      opt.className = "pp-select-option";
      opt.setAttribute("aria-selected", String(selected));
      const main = document.createElement("span");
      main.className = "pp-select-option-main";
      main.innerHTML = renderIcon(group.icon, "ico-sm");
      const label = document.createElement("span");
      label.textContent = group.label;
      main.appendChild(label);
      opt.appendChild(main);
      if (selected) {
        const chk = document.createElement("span");
        chk.className = "pp-select-check";
        chk.innerHTML = `<i data-ui-icon="check" class="ico-xs"></i>`;
        opt.appendChild(chk);
      }
      return opt;
    }));
    setGroupDropdownOpen(false);
    refreshIcons();
  }

  function openGroupModal(id) {
    const group = appState.groups.find((item) => item.id === id);
    editingGroupId = id;
    document.getElementById("modal-group-title").textContent = group ? "Sửa mục" : "Thêm mục mới";
    document.getElementById("btn-save-group").textContent = group ? "Lưu thay đổi" : "Lưu mục";
    const input = document.getElementById("input-group-label");
    input.value = group?.label ?? "";
    const remove = document.getElementById("btn-delete-group");
    const message = document.getElementById("group-delete-message");
    const lastGroup = Boolean(group) && appState.groups.length === 1;
    remove.hidden = !group;
    remove.disabled = lastGroup;
    remove.classList.remove("is-confirm");
    remove.textContent = "Xóa mục";
    message.hidden = !lastGroup;
    message.textContent = lastGroup ? "Cần giữ lại ít nhất một mục." : "";
    selectPickerOption(document.getElementById("group-icon-picker"), group?.icon ?? "sprout");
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
      window.PetitFX.SFX.click();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#group-dropdown")) setGroupDropdownOpen(false);
    });
    document.getElementById("btn-add-group").addEventListener("click", () => openGroupModal(null));
    document.getElementById("form-group").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("input-group-label");
      const label = input.value.trim();
      if (!label) {
        input.value = "";
        input.reportValidity();
        return;
      }
      const icon = document.getElementById("group-icon-picker").dataset.selected;
      if (editingGroupId) {
        appState.groups = appState.groups.map((group) => group.id === editingGroupId ? { ...group, label, icon } : group);
      } else {
        appState.groups = [...appState.groups, { id: `group_${crypto.randomUUID()}`, label, icon, custom: true }];
      }
      closeModal("modal-group");
      persistState();
      renderFullList(true);
    });
    document.getElementById("btn-delete-group").addEventListener("click", (e) => {
      const remaining = appState.groups.filter(({ id }) => id !== editingGroupId);
      if (!editingGroupId || remaining.length === 0 || remaining.length === appState.groups.length) return;
      const button = e.currentTarget;
      const destination = remaining[0];
      if (!button.classList.contains("is-confirm")) {
        const message = document.getElementById("group-delete-message");
        const count = appState.tasks.filter(({ group }) => group === editingGroupId).length;
        message.textContent = count ? `${count} việc sẽ chuyển sang mục “${destination.label}”.` : "Mục trống này sẽ bị xóa.";
        message.hidden = false;
        button.classList.add("is-confirm");
        button.textContent = "Xác nhận xóa mục";
        return;
      }
      const snapshot = {
        groups: appState.groups.map((g) => ({ ...g })),
        tasks: appState.tasks.map((t) => ({ ...t })),
      };
      appState.tasks = appState.tasks.map((task) => task.group === editingGroupId ? { ...task, group: destination.id } : task);
      appState.groups = remaining;
      collapsedGroups.delete(editingGroupId);
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
      closeModal("modal-group");
      persistState();
      renderFullList(true);
      showToast("Đã xóa mục.", {
        label: "Hoàn tác",
        onClick: () => {
          appState.groups = snapshot.groups;
          appState.tasks = snapshot.tasks;
          persistState();
          renderFullList(true);
          showToast("Đã khôi phục mục vừa xóa.");
        },
      });
    });
  }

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

  function findSectionDropTarget(y, sourceSection) {
    const sections = [...document.querySelectorAll("#checklist-container > .task-section")].filter((s) => s !== sourceSection);
    if (!sections.length) return null;
    for (const sec of sections) {
      const r = sec.getBoundingClientRect();
      if (y <= r.top + r.height / 2) {
        return { section: sec, group: sec.dataset.group, before: true };
      }
    }
    const last = sections[sections.length - 1];
    return { section: last, group: last.dataset.group, before: false };
  }

  function bindSectionDragAndDrop() {
    const container = document.getElementById("checklist-container");
    let sdrag = null;
    let shint = null;
    let scrollFrame = 0;

    function showSectionHint(next) {
      if (shint?.section === next?.section && shint?.before === next?.before) return;
      shint?.section?.removeAttribute("data-section-drop");
      shint = next;
      if (!shint) return;
      shint.section.dataset.sectionDrop = shint.before ? "before" : "after";
    }

    function scrollOnSectionDrag() {
      if (!sdrag?.active) return;
      const margin = 76;
      let speed = 0;
      if (sdrag.y < margin) speed = Math.max((sdrag.y - margin) / 5, -16);
      else if (sdrag.y > window.innerHeight - margin) speed = Math.min((sdrag.y - (window.innerHeight - margin)) / 5, 16);
      if (speed) {
        window.scrollBy(0, speed);
        showSectionHint(findSectionDropTarget(sdrag.y, sdrag.section));
      }
      scrollFrame = requestAnimationFrame(scrollOnSectionDrag);
    }

    function clearSectionDrag() {
      if (!sdrag) return;
      showSectionHint(null);
      cancelAnimationFrame(scrollFrame);
      sdrag.section.classList.remove("is-section-dragging");
      if (sdrag.ghost) sdrag.ghost.remove();
      container.classList.remove("is-reordering-sections");
      document.body.classList.remove("is-dragging-card");
      const { captureEl, pointer } = sdrag;
      sdrag = null;
      if (captureEl && captureEl.hasPointerCapture?.(pointer)) captureEl.releasePointerCapture(pointer);
    }

    function positionSectionGhost(d) {
      if (!d?.ghost) return;
      d.ghost.style.transform = `translate3d(${d.x - d.offsetX}px, ${d.y - d.offsetY}px, 0) scale(1.02) rotate(-0.8deg)`;
    }

    function buildSectionGhost(section, width) {
      const g = appState.groups.find((item) => item.id === section.dataset.group);
      const badge = section.querySelector(".section-badge")?.textContent || "0/0";
      const ghost = document.createElement("div");
      ghost.className = "section-drag-ghost";
      ghost.style.width = `${Math.min(width, 460)}px`;
      ghost.innerHTML = `
        <span class="section-dot" aria-hidden="true"></span>
        <span class="section-icon-badge">${renderIcon(g?.icon || "sparkles", "ico-md")}</span>
        <span class="section-ghost-title"></span>
        <span class="section-ghost-pill">Đang xếp mục</span>
        <span class="section-badge">${badge}</span>
      `;
      ghost.querySelector(".section-ghost-title").textContent = g?.label || "";
      return ghost;
    }

    container.addEventListener("pointerdown", (e) => {
      if (sdrag || !e.isPrimary || e.button !== 0) return;
      const grip = e.target.closest(".section-grip");
      const header = e.target.closest(".section-header");
      if (!header) return;
      if (e.target.closest(".section-edit")) return;
      if (e.pointerType === "touch" && !grip) return;
      const section = header.closest(".task-section");
      if (!section || appState.groups.length < 2) return;

      const hRect = header.getBoundingClientRect();
      const captureEl = grip || header;
      sdrag = {
        captureEl,
        section,
        groupId: section.dataset.group,
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        offsetX: Math.min(Math.max(e.clientX - hRect.left, 36), Math.min(hRect.width, 460) - 36),
        offsetY: Math.min(Math.max(e.clientY - hRect.top, 18), 38),
        width: hRect.width,
        threshold: grip ? 5 : 9,
        ghost: null,
        active: false,
      };
      if (grip) captureEl.setPointerCapture(e.pointerId);
    });

    container.addEventListener("pointermove", (e) => {
      if (!sdrag || sdrag.pointer !== e.pointerId) return;
      if (!sdrag.active) {
        if (Math.hypot(e.clientX - sdrag.startX, e.clientY - sdrag.startY) < sdrag.threshold) return;
        sdrag.active = true;
        if (!sdrag.captureEl.hasPointerCapture?.(e.pointerId)) {
          try { sdrag.captureEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
        const ghost = buildSectionGhost(sdrag.section, sdrag.width);
        document.body.appendChild(ghost);
        sdrag.ghost = ghost;
        sdrag.section.classList.add("is-section-dragging");
        container.classList.add("is-reordering-sections");
        document.body.classList.add("is-dragging-card");
        window.PetitFX?.SFX.click();
        scrollFrame = requestAnimationFrame(scrollOnSectionDrag);
      }
      sdrag.x = e.clientX;
      sdrag.y = e.clientY;
      positionSectionGhost(sdrag);
      showSectionHint(findSectionDropTarget(sdrag.y, sdrag.section));
    });

    container.addEventListener("pointerup", (e) => {
      if (!sdrag || sdrag.pointer !== e.pointerId) return;
      const wasActive = sdrag.active;
      const target = wasActive ? findSectionDropTarget(e.clientY, sdrag.section) : null;
      const groupId = sdrag.groupId;
      clearSectionDrag();
      if (wasActive) suppressSectionClickUntil = Date.now() + 220;
      if (target) {
        const moved = moveGroup(groupId, target.group, target.before);
        if (moved) {
          window.PetitFX?.SFX.step(4);
          const landed = container.querySelector(`.task-section[data-group="${groupId}"]`);
          if (landed) {
            const r = landed.getBoundingClientRect();
            window.PetitFX?.CanvasFX.burst(r.left + r.width * 0.3, r.top + 28, { count: 14 });
            window.PetitFX?.CanvasFX.burst(r.left + r.width * 0.7, r.top + 28, { count: 14 });
            if (hasGsap() && !reducedMotion()) {
              gsap.fromTo(landed, { scale: 0.985 }, { scale: 1, duration: 0.42, ease: "back.out(1.7)" });
            }
          }
          showToast("Đã đổi vị trí mục lớn.");
        }
      }
    });

    const cancelSectionDrag = (e) => {
      if (sdrag?.pointer === e.pointerId) clearSectionDrag();
    };
    container.addEventListener("pointercancel", cancelSectionDrag);
    container.addEventListener("lostpointercapture", cancelSectionDrag);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") clearSectionDrag();
    });
    container.addEventListener("keydown", (e) => {
      const grip = e.target.closest(".section-grip");
      if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      const sec = grip.closest(".task-section");
      const id = sec.dataset.group;
      const idx = appState.groups.findIndex((g) => g.id === id);
      const nextIdx = e.key === "ArrowUp" ? idx - 1 : idx + 1;
      const neighbor = appState.groups[nextIdx];
      if (!neighbor) return;
      if (moveGroup(id, neighbor.id, e.key === "ArrowUp")) {
        window.PetitFX?.SFX.step(4);
        container.querySelector(`.task-section[data-group="${id}"] .section-grip`)?.focus();
        showToast("Đã đổi vị trí mục lớn.");
      }
    });
  }

  function moveTask(id, destination) {
    const task = appState.tasks.find((item) => item.id === id);
    if (!task || !appState.groups.some(({ id }) => id === destination.group)) return false;
    const tasks = appState.tasks.filter((item) => item !== task);
    let index = destination.anchor ? tasks.findIndex((item) => item.id === destination.anchor) : -1;
    if (index >= 0) {
      if (!destination.before) index++;
    } else {
      index = tasks.findLastIndex(({ group }) => group === destination.group);
      index = index < 0 ? tasks.length : index + 1;
    }
    const moved = { ...task, group: destination.group };
    tasks.splice(index, 0, moved);
    const previousOrder = appState.tasks.filter(({ group }) => group === task.group);
    const nextOrder = tasks.filter(({ group }) => group === task.group);
    if (task.group === moved.group && previousOrder.every((item, i) => item.id === nextOrder[i].id)) return false;
    appState.tasks = tasks;
    persistState();
    renderFullList(true);
    return true;
  }

  function findDropTarget(x, y, source) {
    const element = document.elementFromPoint(x, y);
    const section = element?.closest(".task-section");
    if (!section) return null;
    const card = element.closest(".task-card");
    if (card === source) return null;
    if (!card) return { section, card: null, group: section.dataset.group, anchor: null, before: false };
    const rect = card.getBoundingClientRect();
    const columns = getComputedStyle(card.parentElement).gridTemplateColumns.split(" ").length;
    const before = columns > 1 ? x < rect.left + rect.width / 2 : y < rect.top + rect.height / 2;
    return { section, card, group: section.dataset.group, anchor: card.dataset.id, before };
  }

  function bindDragAndDrop() {
    const container = document.getElementById("checklist-container");
    let drag = null;
    let hint = null;
    let scrollFrame = 0;

    function showTarget(next) {
      if (hint?.card === next?.card && hint?.section === next?.section && hint?.before === next?.before) return;
      hint?.card?.removeAttribute("data-drop-edge");
      hint?.section.classList.remove("is-drop-target", "is-drop-append");
      hint = next;
      if (!hint) return;
      hint.section.classList.toggle("is-drop-target", hint.section !== drag.card.closest(".task-section"));
      hint.section.classList.toggle("is-drop-append", !hint.card);
      if (hint.card) hint.card.dataset.dropEdge = hint.before ? "before" : "after";
    }

    function scrollOnDrag() {
      if (!drag?.active) return;
      const margin = 72;
      let speed = 0;
      if (drag.y < margin) speed = Math.max((drag.y - margin) / 5, -14);
      else if (drag.y > window.innerHeight - margin) speed = Math.min((drag.y - (window.innerHeight - margin)) / 5, 14);
      if (speed) {
        window.scrollBy(0, speed);
        showTarget(findDropTarget(drag.x, drag.y, drag.card));
      }
      scrollFrame = requestAnimationFrame(scrollOnDrag);
    }

    function clearDrag() {
      if (!drag) return;
      showTarget(null);
      cancelAnimationFrame(scrollFrame);
      drag.card.classList.remove("is-dragging");
      if (drag.ghost) drag.ghost.remove();
      container.classList.remove("is-reordering");
      document.body.classList.remove("is-dragging-card");
      const { captureEl, pointer } = drag;
      drag = null;
      if (captureEl && captureEl.hasPointerCapture?.(pointer)) captureEl.releasePointerCapture(pointer);
    }

    function positionGhost(d) {
      if (!d?.ghost) return;
      d.ghost.style.transform = `translate3d(${d.x - d.offsetX}px, ${d.y - d.offsetY}px, 0) scale(1.03) rotate(1deg)`;
    }

    container.addEventListener("pointerdown", (e) => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      const grip = e.target.closest(".task-grip");
      const card = e.target.closest(".task-card");
      if (!card) return;
      // On touch, require grabbing the grip handle so vertical page scrolling stays natural.
      if (e.pointerType === "touch" && !grip) return;
      // On desktop mouse, allow dragging from anywhere on the card except action buttons/checkbox.
      if (!grip && e.target.closest("button, input, a")) return;

      const rect = card.getBoundingClientRect();
      const captureEl = grip || card;
      drag = {
        captureEl,
        card,
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        threshold: grip ? 5 : 9,
        ghost: null,
        active: false,
      };
      if (grip) captureEl.setPointerCapture(e.pointerId);
    });
    container.addEventListener("pointermove", (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (!drag.active) {
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < drag.threshold) return;
        drag.active = true;
        if (!drag.captureEl.hasPointerCapture?.(e.pointerId)) {
          try { drag.captureEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
        const ghost = drag.card.cloneNode(true);
        ghost.classList.remove("is-dragging");
        ghost.classList.add("drag-ghost");
        ghost.style.width = `${drag.width}px`;
        ghost.style.height = `${drag.height}px`;
        document.body.appendChild(ghost);
        drag.ghost = ghost;
        drag.card.classList.add("is-dragging");
        container.classList.add("is-reordering");
        document.body.classList.add("is-dragging-card");
        scrollFrame = requestAnimationFrame(scrollOnDrag);
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      positionGhost(drag);
      showTarget(findDropTarget(drag.x, drag.y, drag.card));
    });
    container.addEventListener("pointerup", (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      const wasActive = drag.active;
      const target = wasActive ? findDropTarget(e.clientX, e.clientY, drag.card) : null;
      const id = drag.card.dataset.id;
      const dropX = e.clientX;
      const dropY = e.clientY;
      clearDrag();
      if (wasActive) suppressCardClickUntil = Date.now() + 180;
      if (target) {
        if (collapsedGroups.delete(target.group)) {
          localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
        }
        const didMove = moveTask(id, target);
        if (didMove) {
          window.PetitFX?.SFX.click();
          window.PetitFX?.CanvasFX.burst(dropX, dropY, { count: 14 });
          const landed = container.querySelector(`.task-card[data-id="${id}"]`);
          if (landed && hasGsap() && !reducedMotion()) {
            gsap.fromTo(landed, { scale: 0.94 }, { scale: 1, duration: 0.38, ease: "back.out(1.8)" });
          }
        }
      }
    });
    const cancelPointerDrag = (e) => {
      if (drag?.pointer === e.pointerId) clearDrag();
    };
    container.addEventListener("pointercancel", cancelPointerDrag);
    container.addEventListener("lostpointercapture", cancelPointerDrag);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") clearDrag();
    });
    container.addEventListener("keydown", (e) => {
      const grip = e.target.closest(".task-grip");
      if (!grip || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const card = grip.closest(".task-card");
      const id = card.dataset.id;
      const section = card.closest(".task-section");
      const group = section.dataset.group;
      const before = e.key === "ArrowUp";
      const sibling = before ? card.previousElementSibling : card.nextElementSibling;
      const groupIndex = appState.groups.findIndex((item) => item.id === group);
      const nextGroup = appState.groups[groupIndex + (e.key === "ArrowLeft" ? -1 : 1)];
      let moved = false;
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        if (sibling) moved = moveTask(id, { group, anchor: sibling.dataset.id, before });
      } else if (nextGroup) {
        if (collapsedGroups.delete(nextGroup.id)) localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedGroups]));
        moved = moveTask(id, { group: nextGroup.id, anchor: null, before: false });
      }
      if (moved) {
        container.querySelector(`[data-id="${id}"] .task-grip`).focus();
        showToast("Đã di chuyển việc.");
      }
    });
  }

  // ===== Custom Page & Hero Background Images =====
  function compressImageFile(file, maxWidth, quality = 0.9) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("read failed"));
      reader.onload = () => {
        const rawUrl = String(reader.result);
        const img = new Image();
        img.onerror = () => reject(new Error("decode failed"));
        img.onload = () => {
          // Keep small crisp images untouched without lossy re-encoding
          if (img.naturalWidth <= maxWidth && file.size <= 550 * 1024) {
            resolve(rawUrl);
            return;
          }
          const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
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
          resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function applyBgLayer(layerId, imgId, dataUrl, softMinWidth) {
    const layer = document.getElementById(layerId);
    const img = document.getElementById(imgId);
    if (!layer || !img) return;
    if (!dataUrl) {
      layer.hidden = true;
      img.removeAttribute("src");
      img.classList.remove("is-soft-upscale");
      return;
    }
    img.onload = () => {
      // Gently smooth small upscaled images so they fill edge-to-edge without blocky pixelation
      const needsSoft = img.naturalWidth > 0 && img.naturalWidth < softMinWidth;
      img.classList.toggle("is-soft-upscale", needsSoft);
    };
    if (img.getAttribute("src") !== dataUrl) img.src = dataUrl;
    else if (img.complete) img.classList.toggle("is-soft-upscale", img.naturalWidth > 0 && img.naturalWidth < softMinWidth);
    layer.hidden = false;
  }

  function applyCustomBackgrounds() {
    let pageBg = "";
    let heroBg = "";
    try {
      pageBg = localStorage.getItem(PAGE_BG_KEY) || "";
      heroBg = localStorage.getItem(HERO_BG_KEY) || "";
    } catch (_) {}

    document.body.classList.toggle("has-custom-bg", Boolean(pageBg));
    applyBgLayer("page-bg-layer", "page-bg-img", pageBg, 960);

    const hero = document.getElementById("hero-banner");
    if (hero) hero.classList.toggle("has-custom-hero-bg", Boolean(heroBg));
    applyBgLayer("hero-bg-layer", "hero-bg-img", heroBg, 720);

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
    if (hStatus) hStatus.textContent = heroBg ? "Đang dùng ảnh riêng" : "Tự đổi theo giờ thực";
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
          const dataUrl = await compressImageFile(file, maxW, 0.9);
          localStorage.setItem(storageKey, dataUrl);
          applyCustomBackgrounds();
          window.PetitFX?.SFX.check();
          showToast(`Đã cập nhật ${label}.`);
        } catch (_) {
          showToast("Ảnh quá lớn hoặc không đọc được, thử ảnh khác nhé.");
        }
      });
      document.getElementById(clearId)?.addEventListener("click", () => {
        try { localStorage.removeItem(storageKey); } catch (_) {}
        applyCustomBackgrounds();
        window.PetitFX?.SFX.click();
        showToast(`Đã gỡ ${label}.`);
      });
    };
    wire("btn-pick-page-bg", "input-page-bg", "btn-clear-page-bg", PAGE_BG_KEY, 1920, "ảnh nền trang");
    wire("btn-pick-hero-bg", "input-hero-bg", "btn-clear-hero-bg", HERO_BG_KEY, 1600, "ảnh thẻ Hero");
  }

  function updateThemeUI() {
    const dark = document.documentElement.dataset.theme === "dark";
    const btn = document.getElementById("btn-theme");
    const iconWrap = document.getElementById("theme-icon");
    if (btn) {
      btn.setAttribute("aria-pressed", String(dark));
      btn.title = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
    }
    if (iconWrap) {
      iconWrap.innerHTML = renderIcon(dark ? "sun" : "moon", "ico-md");
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#161513" : "#1574b0");
    applyCustomBackgrounds();
  }

  function setMusicPopoverOpen(open) {
    const pop = document.getElementById("music-popover");
    const btn = document.getElementById("btn-music");
    if (!pop || !btn) return;
    if (open) {
      const r = btn.getBoundingClientRect();
      pop.style.top = `${Math.round(r.bottom + 8)}px`;
      const rightOffset = Math.max(12, Math.round(window.innerWidth - r.right));
      pop.style.right = `${rightOffset}px`;
    }
    pop.hidden = !open;
  }

  function updateAmbienceUI() {
    updateThemeUI();
    const { BGM, CanvasFX } = window.PetitFX;
    const winterEnabled = localStorage.getItem(WINTER_KEY) !== "false";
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
    if (nowTag) nowTag.textContent = playing ? `♪ ${track.title}` : track.title;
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
    listEl.replaceChildren(...tracks.map((t) => {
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
          showToast(`♪ Đang phát: ${picked.title}`);
        } catch (_) {
          showToast("Chưa phát được bài này, thử lại nhé.");
        }
      });
      return btn;
    }));
  }

  function renderBgmTrackList() {
    buildTrackListInto(document.getElementById("bgm-track-list"));
    buildTrackListInto(document.getElementById("pop-track-list"));
  }

  function renderWhatsNew() {
    const list = document.getElementById("wn-list");
    if (!list) return;
    list.replaceChildren(...WHATS_NEW_ITEMS.map((item) => {
      const row = document.createElement("div");
      row.className = "wn-item";
      row.innerHTML = `
        <span class="emblem-badge emblem-${item.tone}" aria-hidden="true">${renderIcon(item.icon, "ico-md")}</span>
        <div class="wn-item-body">
          <span class="wn-item-title"></span>
          <p class="wn-item-desc"></p>
        </div>
      `;
      row.querySelector(".wn-item-title").textContent = item.title;
      row.querySelector(".wn-item-desc").textContent = item.desc;
      return row;
    }));
  }

  function openWhatsNew(markSeenOnClose = true) {
    renderWhatsNew();
    if (markSeenOnClose) {
      try { localStorage.setItem(RELEASE_KEY, APP_RELEASE); } catch (_) {}
    }
    openModal("modal-whats-new");
  }

  function bindAmbience() {
    document.getElementById("winter-icon").innerHTML = renderIcon("snowflake", "ico-md");
    document.getElementById("music-icon").innerHTML = renderIcon("music", "ico-md");
    document.getElementById("winter-lights").innerHTML = "<span></span>".repeat(16);
    renderBgmTrackList();
    window.PetitFX?.BGM?.onChange(updateAmbienceUI);
    document.getElementById("btn-theme").addEventListener("click", () => {
      const nextDark = document.documentElement.dataset.theme !== "dark";
      if (nextDark) document.documentElement.dataset.theme = "dark";
      else delete document.documentElement.dataset.theme;
      try { localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light"); } catch (_) {}
      updateThemeUI();
      window.PetitFX?.SFX.click();
    });
    document.getElementById("btn-winter").addEventListener("click", (e) => {
      localStorage.setItem(WINTER_KEY, String(e.currentTarget.getAttribute("aria-pressed") !== "true"));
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
        if (on) showToast(`♪ Đang phát: ${window.PetitFX.BGM.getCurrentTrack().title}`);
      } catch (error) {
        console.error("Unable to start background music", { error });
        showToast("Chưa phát được nhạc nền. Hãy thử bật lại.");
      } finally {
        button.disabled = false;
      }
    });
    const doNextTrack = async () => {
      try {
        const next = await window.PetitFX.BGM.nextTrack();
        updateAmbienceUI();
        showToast(`♪ Đang phát: ${next.title}`);
      } catch (_) {
        showToast("Chưa chuyển được bài nhạc.");
      }
    };
    document.getElementById("btn-music-next").addEventListener("click", doNextTrack);
    document.getElementById("btn-pop-next").addEventListener("click", doNextTrack);
    const onVolChange = (e) => {
      const value = Number(e.currentTarget.value);
      window.PetitFX.BGM.setVolume(value / 100);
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
      selectedNewGroup = appState.groups.find(({ id }) => id === "chill")?.id ?? appState.groups[0].id;
      setCadenceUI(activeFilter === "weekly" ? "weekly" : "daily");
    }

    renderGroupPills();
    const { icon, tone } = getTaskEmblem(task);
    selectPickerOption(document.getElementById("task-icon-picker"), icon);
    selectPickerOption(document.getElementById("task-tones"), tone);
    openModal("modal-add");
    document.getElementById("input-title").focus();
    revealPickedIcon("task-icon-picker");
  }

  function handleDeleteTask(id) {
    const idx = appState.tasks.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const removed = { ...appState.tasks[idx] };
    appState.tasks = appState.tasks.filter((x) => x.id !== id);
    editingTaskId = null;
    resetDeleteConfirm();
    updateLocalStreak(appState);
    closeModal("modal-add");
    renderFullList(true);
    updateSummaryUI();
    persistState();
    showToast("Đã xóa việc.", {
      label: "Hoàn tác",
      onClick: () => {
        const list = appState.tasks.slice();
        list.splice(Math.min(idx, list.length), 0, removed);
        appState.tasks = list;
        persistState();
        renderFullList(true);
        showToast("Đã khôi phục việc vừa xóa.");
      },
    });
  }

  function openModal(id) {
    const backdrop = document.getElementById(id);
    const card = backdrop.querySelector(".modal-card");
    modalTriggers.set(id, document.activeElement);
    document.getElementById("app").inert = true;
    backdrop.hidden = false;
    card.scrollTop = 0;
    card.querySelector("button").focus({ preventScroll: true });
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.18, clearProps: "visibility" });
      gsap.fromTo(card, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.24, clearProps: "transform,visibility" });
    }
  }

  function closeModal(id) {
    if (id === "modal-add") {
      editingTaskId = null;
      resetDeleteConfirm();
    }
    const backdrop = document.getElementById(id);
    const card = backdrop.querySelector(".modal-card");
    const finish = () => {
      backdrop.hidden = true;
      backdrop.style.removeProperty("opacity");
      card.style.removeProperty("opacity");
      card.style.removeProperty("transform");
      document.getElementById("app").inert = false;
      const trigger = modalTriggers.get(id);
      modalTriggers.delete(id);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      else document.getElementById(id === "modal-group" ? "btn-add-group" : "btn-add-task").focus({ preventScroll: true });
    };
    if (hasGsap() && !reducedMotion()) {
      gsap.to(card, { y: 10, opacity: 0, duration: 0.16, overwrite: true, ease: "power2.in" });
      gsap.to(backdrop, { opacity: 0, duration: 0.18, overwrite: true, onComplete: finish });
    } else finish();
  }

  function updateSoundButton() {
    const on = window.PetitFX ? window.PetitFX.SFX.isEnabled() : true;
    document.getElementById("btn-sound").setAttribute("aria-pressed", String(on));
    document.getElementById("icon-sound-on").toggleAttribute("hidden", !on);
    document.getElementById("icon-sound-off").toggleAttribute("hidden", on);
  }

  function bindEvents() {
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeFilter === btn.dataset.filter) return;
        activeFilter = btn.dataset.filter;
        window.PetitFX?.SFX.click();
        renderFullList(true);
      });
    });

    bindGroupEditor();
    bindDragAndDrop();
    bindSectionDragAndDrop();
    bindAmbience();
    bindCustomBackgrounds();

    document.getElementById("btn-sound").addEventListener("click", () => {
      const on = window.PetitFX?.SFX.toggle();
      updateSoundButton();
      showToast(on ? "Đã bật âm thanh hiệu ứng." : "Đã tắt âm thanh hiệu ứng.");
    });

    document.getElementById("btn-sync").addEventListener("click", () => {
      updateSyncUI();
      openModal("modal-sync");
    });

    document.getElementById("btn-sync-create").addEventListener("click", async () => {
      const code = generateSyncCode();
      saveSyncCodeLocal(code);
      updateSyncUI(isHttp() ? "Đang tạo..." : "Chỉ lưu máy");
      if (!isHttp()) {
        showToast("Đã tạo mã! Khi triển khai lên Vercel có Upstash Redis, mã này sẽ tự đồng bộ.");
        return;
      }
      try {
        const res = await pushToCloud(code);
        if (res.unconfigured) {
          updateSyncUI("Chưa nối Redis");
          showToast("Đã tạo mã! Cần nối Upstash Redis trong Vercel Storage để lưu trực tuyến.");
        } else {
          showToast(`Đã tạo mã đồng bộ ${code}.`);
        }
      } catch (_) {
        updateSyncUI("Lỗi đồng bộ");
        showToast("Chưa lưu được lên mạng, thử bấm Đồng bộ ngay để thử lại.");
      }
    });

    document.getElementById("form-sync-join").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("input-sync-code");
      const code = normalizeSyncCode(input.value);
      if (!code) {
        showToast("Mã không hợp lệ (ví dụ đúng: PP-A7K9-M2X4).");
        input.focus();
        return;
      }
      const joining = code !== syncCode;
      saveSyncCodeLocal(code);
      input.value = "";
      updateSyncUI(isHttp() ? "Đang đồng bộ..." : "Chỉ lưu máy");
      if (!isHttp()) {
        showToast(`Đã gắn mã ${code}. Triển khai trên Vercel để đồng bộ trực tuyến.`);
        return;
      }
      const res = await pullFromCloud(code, joining ? () => true : isRemoteNewer, showToast);
      if (res.ok) {
        showToast(res.existed ? `Đã đồng bộ dữ liệu từ mã ${code}.` : `Đã kết nối mã mới ${code}.`);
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
      catch (_) { showToast("Không sao chép được, hãy sao chép mã thủ công."); }
    });

    document.getElementById("btn-sync-now").addEventListener("click", async () => {
      if (!syncCode) return;
      if (!isHttp()) {
        showToast("Đồng bộ trực tuyến chỉ hoạt động khi đã triển khai lên Vercel.");
        return;
      }
      updateSyncUI("Đang đồng bộ...");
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
      a.href = url; a.download = `petit-planet-daily-${appState.current_game_day}.json`; a.click();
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
          showToast("Đã nạp lại dữ liệu sao lưu.");
        } catch (_) { showToast("Tệp sao lưu không đọc được."); }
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
      persistState();
      renderFullList(true);
      closeModal("modal-settings");
      showToast("Đã khôi phục danh sách việc mặc định (giữ lại việc tự tạo).");
    });

    document.getElementById("btn-whats-new").addEventListener("click", () => {
      closeModal("modal-settings");
      openWhatsNew(false);
    });
    document.getElementById("btn-whats-new-ok").addEventListener("click", (e) => {
      try { localStorage.setItem(RELEASE_KEY, APP_RELEASE); } catch (_) {}
      const r = e.currentTarget.getBoundingClientRect();
      window.PetitFX?.SFX.check();
      window.PetitFX?.CanvasFX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 18 });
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
      if (span) span.textContent = "Bấm lại để xóa";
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
      if (e.key === "Enter") { e.preventDefault(); setFootprintsMaxLaps(fpMaxInput.value); fpMaxInput.blur(); }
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
        document.getElementById("input-title").value = "";
        document.getElementById("input-title").reportValidity();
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
          task.tone = tone;
          task.priority = priority;
          task.cadence = selectedCadence;
          task.target = target;
          task.unit = unit;
          task.edited = true;
          if (target) {
            const cap = task.id === "daily_footprints" ? Math.max(12, target) : target;
            task.progress = Math.min(task.progress || 0, cap);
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
        updateSummaryUI();
        showToast("Đã cập nhật việc.");
        persistState();
        return;
      }

      appState.tasks.push({ id: `custom_${Date.now()}`, title, note, group, icon, tone, priority, cadence: selectedCadence, completed: false, progress: 0, target, unit, custom: true, edited: true });
      closeModal("modal-add");
      window.PetitFX?.SFX.check();
      renderFullList(true);
      showToast("Đã thêm việc mới.");
      persistState();
    });

    document.getElementById("form-settings").addEventListener("submit", (e) => {
      e.preventDefault();
      appState.settings.reset_hour = Math.floor(pendingResetMinutes / 60);
      appState.settings.reset_minute = pendingResetMinutes % 60;
      ensureDailyReset(appState);
      persistState();
      updateTimers();
      closeModal("modal-settings");
      showToast(`Đã đặt giờ bắt đầu ngày mới: ${String(appState.settings.reset_hour).padStart(2, "0")}:${String(appState.settings.reset_minute).padStart(2, "0")}.`);
    });

    document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(backdrop.id); }));
    window.addEventListener("resize", () => moveFilterSlider(false));

    document.addEventListener("keydown", (e) => {
      const modal = document.querySelector(".modal-backdrop:not([hidden])");
      if (modal) {
        if (e.key === "Escape") closeModal(modal.id);
        if (e.key === "Tab") {
          const controls = [...modal.querySelectorAll("button, input, [tabindex='0']")]
            .filter((control) => !control.disabled && control.getClientRects().length);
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
      else if (e.key === "3") { activeFilter = "priority"; renderFullList(true); }
      else if (e.key === "4") { activeFilter = "weekly"; renderFullList(true); }
      else if (e.key.toLowerCase() === "n") { e.preventDefault(); document.getElementById("btn-add-task").click(); }
    });
  }

  function init() {
    if (isHttp() && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
    if (hasGsap() && hasFlip()) gsap.registerPlugin(Flip);
    window.PetitFX?.CanvasFX.init();
    buildFootprintsTrack();
    bindResetDial();

    try {
      appState = loadLocal();
    } catch (error) {
      console.error("Unable to load checklist", { error });
      showToast("Không mở được danh sách đã lưu. Dữ liệu gốc vẫn được giữ.");
      return;
    }
    bindEvents();
    const savedCollapsed = localStorage.getItem(COLLAPSED_KEY);
    if (savedCollapsed !== null) collapsedGroups = new Set(JSON.parse(savedCollapsed));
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
    updateRealtimeClockAndSky();
    requestAnimationFrame(() => moveFilterSlider(false));
    playEntranceTimeline();

    try {
      if (localStorage.getItem(RELEASE_KEY) !== APP_RELEASE) {
        setTimeout(() => openWhatsNew(true), 420);
      }
    } catch (_) {}

    if (syncCode && isHttp()) {
      pullFromCloud(syncCode, joiningFromLink ? () => true : isRemoteNewer, urlSync ? showToast : console.warn).then((res) => {
        if (!res.ok && ensureDailyReset(appState)) {
          writeLocal(appState);
          renderFullList(false);
        }
        if (urlSync && res.ok) showToast(`Đã tự động đồng bộ mã ${syncCode}.`);
      });
    } else {
      if (ensureDailyReset(appState)) {
        saveLocal(appState);
        renderFullList(false);
      }
      if (urlSync) showToast(`Đã nhận mã ${urlSync}.`);
    }

    setInterval(() => {
      updateRealtimeClockAndSky();
      updateTimers();
      if (ensureDailyReset(appState)) {
        persistState();
        renderFullList(true);
        showToast("Danh sách đã làm mới cho ngày tiếp theo.");
      }
    }, 30000);
  }

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", refreshIcons);
})();
