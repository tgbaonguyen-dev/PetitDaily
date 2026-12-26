(() => {
  // Petit Planet Illustrated Sticker Catalog (16 bespoke die-cut pastel SVGs + 25 official task stickers + 6 island mascots)
  // alongside 57 spring-animated Jiggicons + user-uploaded custom sticker data URLs.
  const STICKER_ENTRIES = [
    // 16 Brand-new bespoke Petit Planet pastel die-cut stickers
    ["sticker:teapot",       "Ấm trà mây",         "assets/stickers/teapot.svg"],
    ["sticker:fishing",      "Cần câu sao",        "assets/stickers/fishing.svg"],
    ["sticker:bugnet",       "Vợt bắt bướm",       "assets/stickers/bugnet.svg"],
    ["sticker:chest",        "Rương kho báu",      "assets/stickers/chest.svg"],
    ["sticker:musicbox",     "Hộp nhạc trăng",     "assets/stickers/musicbox.svg"],
    ["sticker:crystal",      "Cụm pha lê",         "assets/stickers/crystal.svg"],
    ["sticker:windmill",     "Cối xay gió đảo",    "assets/stickers/windmill.svg"],
    ["sticker:mailbox",      "Hòm thư đảo",        "assets/stickers/mailbox.svg"],
    ["sticker:flowerbasket", "Giỏ hoa sương",      "assets/stickers/flowerbasket.svg"],
    ["sticker:telescope",    "Kính viễn vọng",     "assets/stickers/telescope.svg"],
    ["sticker:campfire",     "Lửa trại ấm",        "assets/stickers/campfire.svg"],
    ["sticker:camera",       "Máy ảnh kỷ niệm",    "assets/stickers/camera.svg"],
    ["sticker:wishjar",      "Lọ sao ước nguyện",  "assets/stickers/wishjar.svg"],
    ["sticker:airship",      "Khinh khí cầu",      "assets/stickers/airship.svg"],
    ["sticker:shortcake",    "Bánh kem dâu",       "assets/stickers/shortcake.svg"],
    ["sticker:catpaw",       "Đệm chân mèo",       "assets/stickers/catpaw.svg"],

    // 25 Illustrated Petit Planet task & stage medallion stickers
    ["sticker:phone",        "Sổ tay điện thoại",  "assets/tasks/phone.webp"],
    ["sticker:list",         "Phiếu ghi chép",     "assets/tasks/list.webp"],
    ["sticker:planet",       "Hành tinh nhỏ",      "assets/tasks/planet.webp"],
    ["sticker:planet_build", "Xây dựng đảo",       "assets/tasks/planet_build.webp"],
    ["sticker:nb",           "Huy hiệu Hàng Xóm",  "assets/tasks/nb.webp"],
    ["sticker:time",         "Đèn lồng trăng sao", "assets/tasks/time.webp"],
    ["sticker:star",         "Sao băng đôi",       "assets/tasks/star.webp"],
    ["sticker:luca",         "Mầm cây Luca",       "assets/tasks/luca.webp"],
    ["sticker:anchor",       "Mỏ neo sao",         "assets/tasks/anchor.webp"],
    ["sticker:foot",         "Dấu chân ngày",      "assets/tasks/foot.webp"],
    ["sticker:event",        "Quà lễ hội",         "assets/tasks/event.webp"],
    ["sticker:dash",         "Đơn hàng sao",       "assets/tasks/dash.webp"],
    ["sticker:water",        "Bình tưới mầm",      "assets/tasks/water.webp"],
    ["sticker:wood",         "Gỗ & khoáng sản",    "assets/tasks/wood.webp"],
    ["sticker:snow",         "Người tuyết nhỏ",    "assets/tasks/snow.webp"],
    ["sticker:memo",         "Sổ ghi chú đảo",     "assets/tasks/memo.webp"],
    ["sticker:hat",          "Hộp mũ kỷ niệm",     "assets/tasks/hat.webp"],
    ["sticker:games",        "Trò chơi Hàng Xóm",  "assets/tasks/games.webp"],
    ["sticker:wheel",        "Vòng quay mũ",       "assets/tasks/wheel.webp"],
    ["sticker:sail",         "Thuyền Biển Sao",    "assets/tasks/sail.webp"],
    ["sticker:cook",         "Bếp nấu ăn",         "assets/tasks/cook.webp"],
    ["sticker:jelly",        "Thạch sao biển",     "assets/tasks/jelly.webp"],
    ["sticker:light",        " Đèn sao sáng",      "assets/tasks/light.webp"],
    ["sticker:note",         "Giai điệu đảo",      "assets/tasks/note.webp"],
    ["sticker:quiz",         "Đố vui Học Viện",    "assets/tasks/quiz.webp"],

    // 6 Beloved Island Mascot & Resident Stickers
    ["sticker:glenn",        "Tiệm của Glenn",     "assets/neighbors/glenn.webp"],
    ["sticker:yunguo",       "Gấu trúc đỏ Yunguo", "assets/neighbors/yunguo.webp"],
    ["sticker:isaki",        "Cáo nhỏ Isaki",      "assets/neighbors/isaki.webp"],
    ["sticker:dorjelang",    "Thợ mũ Dorjelang",   "assets/neighbors/dorjelang.webp"],
    ["sticker:nerina",       "Ca sĩ Nerina",       "assets/neighbors/nerina.webp"],
    ["sticker:medowlyn",     "Cừu mây Medowlyn",   "assets/neighbors/medowlyn.webp"],
  ];

  const CATALOG = [
    ["sprout",       "Mầm lá",           "leaf"],
    ["flower",       "Hoa xuân",         "fan"],
    ["tree",         "Lửa trại đảo",     "campfire"],
    ["planet",       "Hành tinh",        "earth"],
    ["star",         "Ngôi sao",         "star"],
    ["shooting_star","Tên lửa sao",      "rocket"],
    ["moon",         "Trăng đêm",        "weather-moon"],
    ["sun",          "Ánh sáng",         "lightbulb"],
    ["cloud",        "Địa cầu",          "globe"],
    ["gift",         "Hộp quà",          "gift"],
    ["heart",        "Trái tim",         "heart"],
    ["mail",         "Phong thư",        "mail"],
    ["book",         "Sổ tay",           "book"],
    ["house",        "Ngôi nhà",         "home"],
    ["store",        "Xe hàng chợ",      "cart"],
    ["anchor",       "Mỏ neo",           "anchor"],
    ["boat",         "Thuyền buồm",      "sailboat"],
    ["compass",      "Bản đồ đảo",       "map"],
    ["fish",         "Giọt sương",       "drop"],
    ["bug",          "Côn trùng",        "bug"],
    ["watering_can", "Ô che mưa",        "umbrella"],
    ["basket",       "Món ngon",         "food"],
    ["cookie",       "Kem ngọt",         "ice-cream"],
    ["teacup",       "Bãi biển",         "beach"],
    ["cake",         "Bóng bay",         "balloon"],
    ["palette",      "Bảng màu",         "palette"],
    ["camera",       "Máy ảnh",          "camera"],
    ["music",        "Giai điệu",        "music-note-2"],
    ["trophy",       "Cúp vàng",         "trophy"],
    ["crown",        "Kim cương",        "diamond"],
    ["gem",          "Pha lê",           "diamond"],
    ["bell",         "Chuông gió",       "bell"],
    ["paw",          "Xương cún",        "bone"],
    ["calendar",     "Lịch ngày",        "calendar"],
    ["checklist",    "Phiếu nhiệm vụ",   "receipt"],
    ["snowflake",    "Cối xay gió",      "windmill"],
    ["xmas_tree",    "Pháo giấy",        "confetti"],
    ["snowman",      "Tinh linh",        "ghost"],
    ["candy_cane",   "Dù lượn",          "parachute"],
    ["stocking",     "Giường êm",        "bed"],
    ["holly",        "Lông vũ",          "feather"],
    ["sparkles",     "Pháo lấp lánh",    "confetti"],
    ["footprints",   "Ghim hành trình",  "pin"],
    ["package",      "Khối kiện hàng",   "cube"],
    ["ferris_wheel", "Chong chóng",      "windmill"],
    ["landmark",     "Hội quán",         "building"],
    ["bookmark",     "Thẻ đánh dấu",     "bookmark"],
    ["rocket",       "Du hành",          "rocket"],
    ["bot",          "Robot nhỏ",        "bot"],
    ["glasses",      "Kính mát",         "glasses"],
    ["scooter",      "Xe dạo đảo",       "scooter"],
    ["flashlight",   "Đèn pin",          "flashlight"],
    ["puzzle",       "Mảnh ghép",        "puzzle-piece"],
    ["handshake",    "Kết giao",         "handshake"],
    ["broom",        "Dọn đảo",          "broom"],
    ["phone",        "Điện thoại",       "phone"],
  ];

  const STICKER_MAP = new Map(STICKER_ENTRIES.map(([key, label, src]) => [key, { label: label.trim(), src }]));
  const SRC_TO_STICKER_KEY = new Map(STICKER_ENTRIES.map(([key, , src]) => [src, key]));
  const ICON_MAP = new Map(CATALOG.map(([key, label, jigg]) => [key, { label, jigg }]));

  const STICKER_LIST = Object.freeze(
    STICKER_ENTRIES.map(([key, label, src]) => Object.freeze({ key, label: label.trim(), src, kind: "sticker" }))
  );

  const JIGG_LIST = Object.freeze(
    CATALOG.map(([key, label]) => Object.freeze({ key, label, kind: "jigg" }))
  );

  const ICON_LIST = Object.freeze([...STICKER_LIST, ...JIGG_LIST]);

  const TONE_LIST = Object.freeze([
    { key: "gold", label: "Vàng mật" },
    { key: "leaf", label: "Xanh lá" },
    { key: "sky", label: "Xanh trời" },
    { key: "peach", label: "Cam đào" },
    { key: "lavender", label: "Tím oải hương" },
    { key: "berry", label: "Hồng quả mọng" },
    { key: "mint", label: "Xanh bạc hà" },
    { key: "snow", label: "Trắng tuyết" },
  ].map(Object.freeze));

  function isCustomImageIcon(key) {
    return typeof key === "string" && /^data:image\/(webp|png|jpeg|gif|svg\+xml);base64,/i.test(key) && key.length <= 96000;
  }

  function isValidIconKey(key) {
    return typeof key === "string" && (STICKER_MAP.has(key) || ICON_MAP.has(key) || isCustomImageIcon(key));
  }

  function getStickerSrc(key) {
    if (STICKER_MAP.has(key)) return STICKER_MAP.get(key).src;
    if (isCustomImageIcon(key)) return key;
    return null;
  }

  function findStickerKeyBySrc(src) {
    return SRC_TO_STICKER_KEY.get(src) || null;
  }

  function sizeFromClass(cls) {
    if (cls.includes("ico-xs")) return 15;
    if (cls.includes("ico-sm")) return 18;
    if (cls.includes("ico-md")) return 22;
    if (cls.includes("ico-stage")) return 44;
    if (cls.includes("ico-task")) return 40;
    if (cls.includes("picker-sticker")) return 28;
    if (cls.includes("picker-icon")) return 22;
    return 22;
  }

  function escapeAttr(val) {
    return String(val).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  function renderIcon(key, className = "") {
    const classes = String(className).replace(/[^\w -]/g, "");
    const sz = sizeFromClass(classes);
    const stickerSrc = getStickerSrc(key);
    if (stickerSrc) {
      return `<img class="petit-sticker-ico ${classes}" src="${escapeAttr(stickerSrc)}" alt="" width="${sz}" height="${sz}" decoding="async" />`;
    }
    const entry = ICON_MAP.get(key) || ICON_MAP.get("sparkles");
    return `<jigg-icon class="petit-icon ${classes}" name="${entry.jigg}" variant="duotone" size="${sz}" animate="hover"></jigg-icon>`;
  }

  // Jiggicons-backed UI control map (uses free spring-animated Jiggicons + spatial sound on direct triggers).
  const JIGG_CONTROLS = {
    chat:         { name: "message",      variant: "duotone", sound: true },
    gift_box:     { name: "gift",         variant: "duotone", sound: true },
    palette:      { name: "palette",      variant: "duotone", sound: true },
    star:         { name: "star",         variant: "duotone", sound: true },
    sparkles:     { name: "confetti",     variant: "duotone", sound: true },
    cloud:        { name: "globe",        variant: "duotone", sound: false },
    settings:     { name: "key",          variant: "duotone", sound: false },
    sliders:      { name: "toggle-left",  variant: "duotone", sound: false },
    pencil:       { name: "feather",      variant: "duotone", sound: false },
    "trash-2":    { name: "eraser",       variant: "duotone", sound: true },
    copy:         { name: "receipt",      variant: "duotone", sound: true },
    link:         { name: "magnet",       variant: "duotone", sound: true },
    "volume-2":   { name: "megaphone",    variant: "duotone", sound: false },
    "volume-x":   { name: "bell",         variant: "outline", sound: false },
    bell_hover:   { name: "bell",         variant: "duotone", sound: false },
    "skip-forward": { name: "headphones", variant: "duotone", sound: true },
    heart_line:   { name: "heart",        variant: "duotone", sound: true },
    info:         { name: "lightbulb",    variant: "duotone", sound: false },
    users:        { name: "handshake",    variant: "duotone", sound: false },
    sunrise:      { name: "flash",        variant: "duotone", sound: false },
    sunset:       { name: "campfire",     variant: "duotone", sound: false },
    sun:          { name: "lightbulb",    variant: "duotone", sound: false },
    moon:         { name: "weather-moon", variant: "duotone", sound: false },
    saved:        { name: "saved",        variant: "solid",   sound: false },
  };

  // Micro geometric primitives not present as standalone icons in the 80 free Jiggicons set.
  const PRIMITIVE_STROKES = {
    check:          "m5 12.5 4.2 4.2L19 7",
    "chevron-down": "m6 9 6 6 6-6",
    "arrow-up":     "m18 15-6-6-6 6",
    "arrow-down":   "m6 9 6 6 6-6",
    plus:           "M12 5v14M5 12h14",
    "rotate-ccw":   "M3 5v6h6m-6 0a9 9 0 1 1 2 7",
    x:              "m6 6 12 12M18 6 6 18",
  };

  function renderControl(key, className = "") {
    const classes = String(className).replace(/[^\w -]/g, "");
    const sz = sizeFromClass(classes);
    if (Object.hasOwn(JIGG_CONTROLS, key)) {
      const cfg = JIGG_CONTROLS[key];
      const snd = cfg.sound ? " sound" : "";
      return `<jigg-icon class="${classes}" name="${cfg.name}" variant="${cfg.variant}" size="${sz}" animate="hover"${snd}></jigg-icon>`;
    }
    if (Object.hasOwn(PRIMITIVE_STROKES, key)) {
      return `<svg class="${classes}" viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${PRIMITIVE_STROKES[key]}"/></svg>`;
    }
    if (isValidIconKey(key)) {
      return renderIcon(key, classes);
    }
    throw new RangeError(`Unknown Petit control icon: ${key}`);
  }

  window.PetitIcons = Object.freeze({
    renderIcon,
    ICON_LIST,
    STICKER_LIST,
    JIGG_LIST,
    TONE_LIST,
    renderControl,
    isValidIconKey,
    isCustomImageIcon,
    getStickerSrc,
    findStickerKeyBySrc,
  });
})();
