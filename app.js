(() => {
  const GROUPS = [
    { key: "core", label: "Cốt lõi hằng ngày", icon: "sprout" },
    { key: "stars", label: "Dấu Chân & Sao", icon: "sparkles" },
    { key: "shops", label: "Cửa hàng & Chuyến đi", icon: "store" },
    { key: "chill", label: "Thư giãn & Cộng đồng", icon: "coffee" },
  ];

  // Crisp Lucide vector icons per task (zero system emojis!)
  const TASK_EMBLEMS = {
    neighbors: { icon: "gift", tone: "emblem-peach" },
    memo_tasks: { icon: "clipboard-list", tone: "emblem-sky" },
    farm_flowers: { icon: "flower-2", tone: "emblem-leaf" },
    snowfall_event: { icon: "snowflake", tone: "emblem-sky" },
    gather_resources: { icon: "trees", tone: "emblem-leaf" },
    daily_footprints: { icon: "footprints", tone: "emblem-gold" },
    shooting_drifting_stars: { icon: "sparkle", tone: "emblem-lilac" },
    glenns_goods: { icon: "store", tone: "emblem-peach" },
    loomix_anchors: { icon: "anchor", tone: "emblem-gold" },
    starsea_voyage: { icon: "sailboat", tone: "emblem-sky" },
    visit_planets_shop: { icon: "globe", tone: "emblem-lilac" },
    star_notes: { icon: "mail", tone: "emblem-peach" },
    decorate_home: { icon: "home", tone: "emblem-leaf" },
    stardash_orders: { icon: "package", tone: "emblem-gold" },
    minicorner_blueprints: { icon: "compass", tone: "emblem-sky" },
    galactic_bazaar: { icon: "ferris-wheel", tone: "emblem-lilac" },
    omni_gallery: { icon: "landmark", tone: "emblem-peach" },
  };

  const FP_LAP_REWARDS = [400, 400, 400, 400, 200, 200, 100, 100, 100];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 26;
  const STORAGE_KEY = "petit_planet_daily_web_v1";
  const SYNC_CODE_KEY = "petit_planet_sync_code_v1";

  let appState = null;
  let activeFilter = "all";
  let selectedNewGroup = "chill";
  let collapsedGroups = new Set();
  let toastTimer = null;

  let syncCode = "";
  let cloudSyncTimer = null;
  let pendingResetMinutes = 300; // 05:00 default
  let editingTaskId = null;
  let deleteConfirmTimer = null;

  const hasGsap = () => typeof window.gsap !== "undefined";
  const hasFlip = () => typeof window.Flip !== "undefined";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHttp = () => location.protocol === "http:" || location.protocol === "https:";

  function refreshIcons() {
    if (window.lucide && window.lucide.createIcons) {
      window.lucide.createIcons();
    }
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
      labelWrap.innerHTML = `<i data-lucide="${phase.icon}" class="ico-xs"></i><span>${phase.label}</span>`;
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
      version: 5,
      updated_at: Date.now(),
      current_game_day: getGameDayString(new Date(), 5, 0),
      streak_days: 0,
      last_completed_day: null,
      settings: { reset_hour: 5, reset_minute: 0 },
      tasks: [
        { id: "neighbors", title: "Trò chuyện & tặng quà Hàng Xóm", note: "Tăng Độ Thân Thiết, mở Quà Kỷ Niệm.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "memo_tasks", title: "Làm nhiệm vụ Sổ Ghi Chú", note: "Trả nhiệm vụ lấy kinh nghiệm, mở cốt truyện.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "farm_flowers", title: "Chăm vườn & Lai Tạo Hoa", note: "Thu hoạch bán lấy Xu, tưới hoa lai màu.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "snowfall_event", title: "Nhiệm vụ Mùa Tuyết Phủ", note: "Gom Archiboo Suối Tuyết đổi Quà Kỷ Niệm.", group: "core", priority: true, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "gather_resources", title: "Gom nguyên liệu quanh đảo", note: "Câu cá, bắt côn trùng, hái hoa chế đồ.", group: "core", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
        { id: "daily_footprints", title: "Cày Dấu Chân Hàng Ngày", note: "9 vòng tối ưu: 2.300 Dấu Chân + 25 Mầm Luca.", group: "stars", priority: true, completed: false, progress: 0, target: 9, unit: "vòng", custom: false },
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
        { id: "omni_gallery", title: "Góp tặng Vạn Tượng Hội Quán", note: "Nộp sinh vật cho Mors lấy Voucher Vạn Tượng.", group: "chill", priority: false, completed: false, progress: 0, target: null, unit: null, custom: false },
      ],
    };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const st = JSON.parse(raw);
        if (!st.settings) st.settings = { reset_hour: 5, reset_minute: 0 };
        if (typeof st.settings.reset_minute !== "number") st.settings.reset_minute = 0;
        const freshDefaults = createDefaultState().tasks;
        const map = new Map(freshDefaults.map((t) => [t.id, t]));
        st.tasks = st.tasks.map((t) => (!t.custom && !t.edited && map.has(t.id) ? { ...t, title: map.get(t.id).title, note: map.get(t.id).note } : t));
        return st;
      }
    } catch (_) {}
    const fresh = createDefaultState();
    saveLocal(fresh);
    return fresh;
  }

  function saveLocal(st) {
    st.updated_at = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function persistState() {
    saveLocal(appState);
    scheduleCloudUpload();
  }

  function ensureDailyReset(st) {
    const today = getGameDayString(new Date(), st.settings.reset_hour ?? 5, st.settings.reset_minute ?? 0);
    if (st.current_game_day === today) return false;
    if (st.last_completed_day) {
      const prev = new Date(`${st.last_completed_day}T00:00:00`);
      const curr = new Date(`${today}T00:00:00`);
      if (Math.round((curr - prev) / 86400000) > 1) st.streak_days = 0;
    }
    st.tasks.forEach((t) => { t.completed = false; t.progress = 0; });
    st.current_game_day = today;
    saveLocal(st);
    return true;
  }

  function updateLocalStreak(st) {
    const prio = st.tasks.filter((x) => x.priority);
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

  async function pushToCloud(code = syncCode) {
    if (!code || !isHttp()) return { ok: false, offline: !isHttp() };
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, state: appState }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 503 && data.configured === false) {
      return { ok: false, unconfigured: true };
    }
    if (!res.ok) throw new Error(data.error || "push failed");
    updateSyncUI("Đã lưu cloud");
    return { ok: true };
  }

  async function pullFromCloud(code = syncCode, { silent = false } = {}) {
    if (!code || !isHttp()) return { ok: false, offline: !isHttp() };
    try {
      const res = await fetch(`/api/sync?code=${encodeURIComponent(code)}`);
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data.configured === false) {
        if (!silent) showToast("Cần nối Upstash Redis trong Vercel Storage để bật đồng bộ cloud.");
        updateSyncUI("Chưa nối Redis");
        return { ok: false, unconfigured: true };
      }
      if (!res.ok) throw new Error(data.error || "sync failed");

      const remote = data.state;
      if (remote && Array.isArray(remote.tasks) && (remote.updated_at || 0) > (appState.updated_at || 0)) {
        const freshDefaults = createDefaultState().tasks;
        const map = new Map(freshDefaults.map((t) => [t.id, t]));
        remote.tasks = remote.tasks.map((t) => (!t.custom && !t.edited && map.has(t.id) ? { ...t, title: map.get(t.id).title, note: map.get(t.id).note } : t));
        appState = remote;
        ensureDailyReset(appState);
        saveLocal(appState);
        renderFullList();
      } else {
        await pushToCloud(code);
      }
      updateSyncUI("Đã lưu cloud");
      return { ok: true, existed: Boolean(data.exists) };
    } catch (_) {
      updateSyncUI("Lỗi đồng bộ");
      if (!silent) showToast("Chưa đồng bộ được, thử lại sau nhé.");
      return { ok: false };
    }
  }

  function scheduleCloudUpload() {
    if (!syncCode || !isHttp()) return;
    updateSyncUI("Đang lưu...");
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      try { await pushToCloud(syncCode); } catch (_) { updateSyncUI("Lỗi đồng bộ"); }
    }, 900);
  }

  // ===== 9-Lap Footprints Track =====
  function calcFootprints(laps) {
    let total = 0;
    for (let i = 1; i <= laps; i++) {
      if (i <= 4) total += 400;
      else if (i <= 6) total += 200;
      else if (i <= 9) total += 100;
      else total += 20;
    }
    return total;
  }

  function lapReward(lap) {
    if (lap === 1) return "+400 Dấu Chân + 25 Mầm Luca";
    if (lap <= 4) return "+400 Dấu Chân";
    if (lap <= 6) return "+200 Dấu Chân";
    if (lap <= 9) return "+100 Dấu Chân";
    return "+20 Dấu Chân";
  }

  function buildFootprintsTrack() {
    const wrap = document.getElementById("fp-nodes");
    if (!wrap) return;
    wrap.innerHTML = "";
    FP_LAP_REWARDS.forEach((reward, idx) => {
      const lap = idx + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `fp-node ${lap === 9 ? "is-final" : ""}`;
      btn.dataset.lap = String(lap);
      btn.title = `Vòng ${lap}: +${reward} Dấu Chân${lap === 1 ? " + 25 Mầm Luca" : ""}`;
      btn.innerHTML = `<span class="fp-dot">${lap}</span><span class="fp-node-reward">+${reward}</span>`;
      btn.addEventListener("click", (e) => {
        const fpTask = appState?.tasks.find((t) => t.id === "daily_footprints");
        if (!fpTask) return;
        const nextLap = fpTask.progress === lap ? lap - 1 : lap;
        const delta = nextLap - fpTask.progress;
        if (delta !== 0) handleProgress("daily_footprints", delta, e);
      });
      wrap.appendChild(btn);
    });
  }

  function updateFootprintsTrackUI() {
    const trackWrap = document.querySelector(".fp-inline-wrap");
    const fpTask = appState?.tasks.find((t) => t.id === "daily_footprints");
    if (!fpTask) {
      if (trackWrap) trackWrap.hidden = true;
      return;
    }
    if (trackWrap) trackWrap.hidden = false;
    const laps = Math.min(fpTask.progress, 9);
    const total = calcFootprints(fpTask.progress);
    document.getElementById("fp-track-score").textContent = `${total.toLocaleString("vi-VN")} / 2.300 Dấu Chân`;
    const bonus = document.getElementById("fp-track-bonus");
    bonus.textContent = laps >= 1 ? "Đã nhận +25 Mầm Luca" : "+25 Mầm Luca ở vòng 1";
    bonus.classList.toggle("is-claimed", laps >= 1);
    const fillPct = laps <= 1 ? (laps === 1 ? 6 : 0) : ((laps - 1) / 8) * 100;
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
      `Reset ngày mới (${String(rh).padStart(2, "0")}:${String(rm).padStart(2, "0")})`;
    document.getElementById("reset-countdown").textContent = formatCountdown(nextReset - now);

    const noon = new Date(now.getTime()); noon.setHours(12, 0, 0, 0);
    const evening = new Date(now.getTime()); evening.setHours(20, 0, 0, 0);
    let nextMarket, marketSlot;
    if (now < noon) { nextMarket = noon; marketSlot = "12:00"; }
    else if (now < evening) { nextMarket = evening; marketSlot = "20:00"; }
    else { nextMarket = new Date(noon.getTime()); nextMarket.setDate(nextMarket.getDate() + 1); marketSlot = "12:00"; }
    document.getElementById("market-label").textContent = `Chợ Xanh (${marketSlot})`;
    document.getElementById("market-countdown").textContent = formatCountdown(nextMarket - now);

    const marketChip = document.getElementById("market-live-chip");
    if (marketChip) marketChip.textContent = getMarketSlotInfo(now).label;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    document.getElementById("toast-message").textContent = msg;
    el.hidden = false;
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(el, { y: 18, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.28, ease: "back.out(1.8)" });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (hasGsap() && !reducedMotion()) {
        gsap.to(el, { y: 12, autoAlpha: 0, duration: 0.2, onComplete: () => { el.hidden = true; } });
      } else { el.hidden = true; }
    }, 2800);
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

    document.querySelectorAll(".filter-pill").forEach((btn) => {
      const isActive = btn.dataset.filter === activeFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    moveFilterSlider(animateBump);
    updateFootprintsTrackUI();

    GROUPS.forEach((g) => {
      const badge = document.querySelector(`.section-badge[data-group="${g.key}"]`);
      if (!badge) return;
      const allInGroup = appState.tasks.filter((t) => t.group === g.key);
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
      return true;
    });

    const container = document.getElementById("checklist-container");
    container.innerHTML = "";

    if (visibleTasks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const rh = String(appState.settings.reset_hour ?? 5).padStart(2, "0");
      const rm = String(appState.settings.reset_minute ?? 0).padStart(2, "0");
      empty.innerHTML = activeFilter === "todo" && appState.tasks.length > 0
        ? `<h3>Hôm nay xong hết rồi</h3><p>Đợi tới ${rh}:${rm} là danh sách tự làm mới cho ngày tiếp theo.</p><button class="game-pill-btn game-pill-gold" type="button" id="empty-show-all">Xem lại danh sách</button>`
        : `<h3>Mục này đang trống</h3><p>Thêm việc riêng hoặc quay lại danh sách đầy đủ.</p><button class="game-pill-btn game-pill-gold" type="button" id="empty-show-all">Xem tất cả</button>`;
      container.appendChild(empty);
      if (hasGsap() && !reducedMotion()) gsap.from(empty, { y: 14, autoAlpha: 0, duration: 0.35, ease: "back.out(1.6)" });
      document.getElementById("empty-show-all")?.addEventListener("click", () => { activeFilter = "all"; renderFullList(true); });
      updateTimers();
      return;
    }

    const frag = document.createDocumentFragment();
    GROUPS.forEach((g) => {
      const groupTasks = visibleTasks.filter((t) => t.group === g.key);
      if (groupTasks.length === 0) return;
      const allInGroup = appState.tasks.filter((t) => t.group === g.key);
      const doneInGroup = allInGroup.filter((t) => t.completed).length;

      const section = document.createElement("section");
      section.className = `task-section ${collapsedGroups.has(g.key) ? "is-collapsed" : ""}`;
      section.dataset.flipId = `sec-${g.key}`;

      const head = document.createElement("div");
      head.className = "section-header";
      head.innerHTML = `
        <div class="section-title-wrap">
          <span class="section-dot" aria-hidden="true"></span>
          <span class="section-icon-badge" aria-hidden="true"><i data-lucide="${g.icon}" class="ico-sm"></i></span>
          <h2 class="section-title">${g.label}</h2>
        </div>
        <div class="section-right">
          <span class="section-badge ${doneInGroup === allInGroup.length && allInGroup.length > 0 ? "is-complete" : ""}" data-group="${g.key}">${doneInGroup}/${allInGroup.length}</span>
          <i data-lucide="chevron-down" class="section-chevron ico-sm"></i>
        </div>
      `;
      head.addEventListener("click", () => {
        window.PetitFX?.SFX.click();
        if (collapsedGroups.has(g.key)) collapsedGroups.delete(g.key);
        else collapsedGroups.add(g.key);
        section.classList.toggle("is-collapsed", collapsedGroups.has(g.key));
        if (!collapsedGroups.has(g.key) && hasGsap() && !reducedMotion()) {
          gsap.from(section.querySelectorAll(".task-card"), { y: 10, autoAlpha: 0, duration: 0.28, stagger: 0.025, ease: "power2.out", clearProps: "transform" });
        }
      });
      section.appendChild(head);

      const list = document.createElement("div");
      list.className = "task-list";

      groupTasks.forEach((task) => {
        const card = document.createElement("article");
        card.className = `task-card ${task.completed ? "is-done" : ""}`;
        card.dataset.id = task.id;
        card.dataset.flipId = `card-${task.id}`;
        card.addEventListener("click", (e) => {
          if (e.target.closest(".task-controls")) return;
          handleToggle(task.id, e);
        });

        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "task-check";
        checkBtn.setAttribute("aria-label", `Đánh dấu ${task.title}`);
        checkBtn.innerHTML = `<i data-lucide="check" class="ico-xs"></i>`;

        const emblemCfg = TASK_EMBLEMS[task.id] || { icon: "bookmark", tone: "emblem-gold" };
        const emblem = document.createElement("span");
        emblem.className = `emblem-badge ${emblemCfg.tone}`;
        emblem.setAttribute("aria-hidden", "true");
        emblem.innerHTML = `<i data-lucide="${emblemCfg.icon}" class="ico-sm"></i>`;

        const content = document.createElement("div");
        content.className = "task-content";

        const titleEl = document.createElement("span");
        titleEl.className = "task-title";
        titleEl.textContent = task.title;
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
        starBtn.innerHTML = `<i data-lucide="star" class="ico-sm"></i>`;
        starBtn.addEventListener("click", () => handlePriority(task.id));
        controls.appendChild(starBtn);

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn is-edit";
        editBtn.title = "Sửa hoặc xóa việc";
        editBtn.setAttribute("aria-label", `Sửa ${task.title}`);
        editBtn.innerHTML = `<i data-lucide="pencil" class="ico-xs"></i>`;
        editBtn.addEventListener("click", () => openTaskModal(task.id));
        controls.appendChild(editBtn);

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

  function resetDeleteConfirm() {
    clearTimeout(deleteConfirmTimer);
    deleteConfirmTimer = null;
    const btn = document.getElementById("btn-delete-task");
    if (!btn) return;
    btn.classList.remove("is-confirm");
    const span = btn.querySelector("span");
    if (span) span.textContent = "Xóa việc";
  }

  function openTaskModal(taskId = null) {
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
      selectedNewGroup = task.group || "chill";
    } else {
      editingTaskId = null;
      modalTitle.textContent = "Thêm việc mới";
      saveBtn.textContent = "Lưu việc";
      delBtn.hidden = true;
      selectedNewGroup = "chill";
    }

    document.querySelectorAll("#group-pills .group-pill").forEach((p) => p.classList.toggle("is-active", p.dataset.group === selectedNewGroup));
    openModal("modal-add");
    document.getElementById("input-title").focus();
  }

  function handleDeleteTask(id) {
    const before = appState.tasks.length;
    appState.tasks = appState.tasks.filter((x) => x.id !== id);
    if (appState.tasks.length === before) return;
    editingTaskId = null;
    resetDeleteConfirm();
    updateLocalStreak(appState);
    closeModal("modal-add");
    renderFullList(true);
    updateSummaryUI();
    showToast("Đã xóa việc.");
    persistState();
  }

  function openModal(id) {
    const backdrop = document.getElementById(id);
    const card = backdrop.querySelector(".modal-card");
    backdrop.hidden = false;
    if (hasGsap() && !reducedMotion()) {
      gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18 });
      gsap.fromTo(card, { y: 18, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.34, ease: "back.out(1.65)" });
    }
  }

  function closeModal(id) {
    if (id === "modal-add") {
      editingTaskId = null;
      resetDeleteConfirm();
    }
    const backdrop = document.getElementById(id);
    const card = backdrop.querySelector(".modal-card");
    if (hasGsap() && !reducedMotion()) {
      gsap.to(card, { y: 10, scale: 0.95, autoAlpha: 0, duration: 0.16, ease: "power2.in" });
      gsap.to(backdrop, { autoAlpha: 0, duration: 0.18, onComplete: () => { backdrop.hidden = true; } });
    } else { backdrop.hidden = true; }
  }

  function updateSoundButton() {
    const on = window.PetitFX ? window.PetitFX.SFX.isEnabled() : true;
    document.getElementById("icon-sound-on").hidden = !on;
    document.getElementById("icon-sound-off").hidden = on;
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

    document.querySelectorAll("#group-pills .group-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        selectedNewGroup = pill.dataset.group;
        document.querySelectorAll("#group-pills .group-pill").forEach((p) => p.classList.toggle("is-active", p === pill));
        window.PetitFX?.SFX.click();
      });
    });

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
        showToast("Đã tạo mã! Khi deploy lên Vercel có Upstash Redis, mã này sẽ tự đồng bộ.");
        return;
      }
      try {
        const res = await pushToCloud(code);
        if (res.unconfigured) {
          updateSyncUI("Chưa nối Redis");
          showToast("Đã tạo mã! Cần nối Upstash Redis trong Vercel Storage để lưu cloud.");
        } else {
          showToast(`Đã tạo mã đồng bộ ${code}.`);
        }
      } catch (_) {
        updateSyncUI("Lỗi đồng bộ");
        showToast("Chưa lưu được lên cloud, thử bấm Đồng bộ ngay lại nhé.");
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
      saveSyncCodeLocal(code);
      input.value = "";
      updateSyncUI(isHttp() ? "Đang đồng bộ..." : "Chỉ lưu máy");
      if (!isHttp()) {
        showToast(`Đã gắn mã ${code}. Deploy lên Vercel để đồng bộ cloud.`);
        return;
      }
      const res = await pullFromCloud(code);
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
      try { await navigator.clipboard.writeText(link); showToast("Đã sao chép link đồng bộ."); }
      catch (_) { showToast("Không sao chép được, hãy copy mã thủ công."); }
    });

    document.getElementById("btn-sync-now").addEventListener("click", async () => {
      if (!syncCode) return;
      if (!isHttp()) {
        showToast("Đồng bộ cloud chỉ hoạt động khi đã deploy lên Vercel.");
        return;
      }
      updateSyncUI("Đang đồng bộ...");
      const res = await pullFromCloud(syncCode);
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
      showToast("Đã tải file sao lưu JSON.");
    });

    document.getElementById("btn-import-json").addEventListener("click", () => document.getElementById("input-import-file").click());
    document.getElementById("input-import-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!imported || !Array.isArray(imported.tasks)) throw new Error("invalid");
          appState = imported;
          ensureDailyReset(appState);
          persistState();
          renderFullList(true);
          closeModal("modal-settings");
          showToast("Đã nạp lại dữ liệu sao lưu.");
        } catch (_) { showToast("File sao lưu không đọc được."); }
      };
      reader.readAsText(file);
      e.target.value = "";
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
      closeModal("modal-reset");
      renderFullList(true);
      showToast("Đã đặt lại tiến độ hôm nay.");
      persistState();
    });

    document.getElementById("form-add-task").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("input-title").value.trim();
      const note = document.getElementById("input-note").value.trim();
      const targetRaw = parseInt(document.getElementById("input-target").value, 10);
      const target = Number.isFinite(targetRaw) && targetRaw > 0 ? targetRaw : null;
      const unit = document.getElementById("input-unit").value.trim() || null;
      const priority = document.getElementById("input-priority").checked;
      if (!title) return;

      if (editingTaskId) {
        const task = appState.tasks.find((x) => x.id === editingTaskId);
        if (task) {
          task.title = title;
          task.note = note;
          task.group = selectedNewGroup || task.group || "chill";
          task.priority = priority;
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

      appState.tasks.push({ id: `custom_${Date.now()}`, title, note, group: selectedNewGroup || "chill", priority, completed: false, progress: 0, target, unit, custom: true, edited: true });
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
      showToast(`Đã đặt giờ reset mới: ${String(appState.settings.reset_hour).padStart(2, "0")}:${String(appState.settings.reset_minute).padStart(2, "0")}.`);
    });

    document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(backdrop.id); }));
    window.addEventListener("resize", () => moveFilterSlider(false));

    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "Escape") { document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => closeModal(m.id)); return; }
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "1") { activeFilter = "all"; renderFullList(true); }
      else if (e.key === "2") { activeFilter = "todo"; renderFullList(true); }
      else if (e.key === "3") { activeFilter = "priority"; renderFullList(true); }
      else if (e.key.toLowerCase() === "n") { e.preventDefault(); document.getElementById("btn-add-task").click(); }
    });
  }

  function init() {
    if (hasGsap() && hasFlip()) gsap.registerPlugin(Flip);
    window.PetitFX?.CanvasFX.init();
    buildFootprintsTrack();
    bindResetDial();
    bindEvents();

    appState = loadLocal();
    ensureDailyReset(appState);
    try { syncCode = normalizeSyncCode(localStorage.getItem(SYNC_CODE_KEY) || ""); } catch (_) { syncCode = ""; }

    const params = new URLSearchParams(location.search);
    const urlSync = normalizeSyncCode(params.get("sync") || "");
    if (urlSync) {
      saveSyncCodeLocal(urlSync);
      history.replaceState({}, "", location.pathname);
    }

    updateSoundButton();
    updateSyncUI();
    renderFullList(false);
    refreshIcons();
    updateRealtimeClockAndSky();
    requestAnimationFrame(() => moveFilterSlider(false));
    playEntranceTimeline();

    if (syncCode && isHttp()) {
      pullFromCloud(syncCode, { silent: !urlSync }).then((res) => {
        if (urlSync && res.ok) showToast(`Đã tự động đồng bộ mã ${syncCode}.`);
      });
    } else if (urlSync) {
      showToast(`Đã nhận mã ${urlSync}.`);
    }

    setInterval(() => {
      updateRealtimeClockAndSky();
      updateTimers();
      if (ensureDailyReset(appState)) {
        renderFullList(true);
        showToast("Đến giờ reset ngày mới, danh sách đã tự làm mới.");
      }
    }, 30000);
  }

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", refreshIcons);
})();
