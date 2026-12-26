(() => {
  // Jiggicons-powered animated spring icon catalog + legacy key compatibility map.
  // Every catalog icon renders a genuine <jigg-icon> element from jiggicons@0.1.3 (80 free spring-rigged icons).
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

  const ICON_MAP = new Map(CATALOG.map(([key, label, jigg]) => [key, { label, jigg }]));

  const ICON_LIST = Object.freeze(
    CATALOG.map(([key, label]) => Object.freeze({ key, label }))
  );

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

  function sizeFromClass(cls) {
    if (cls.includes("ico-xs")) return 15;
    if (cls.includes("ico-sm")) return 17;
    if (cls.includes("ico-md")) return 19;
    if (cls.includes("picker-icon")) return 22;
    return 22;
  }

  function renderIcon(key, className = "") {
    const entry = ICON_MAP.get(key);
    if (!entry) throw new RangeError(`Unknown Petit icon: ${key}`);
    const classes = String(className).replace(/[^\w -]/g, "");
    const sz = sizeFromClass(classes);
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
    if (ICON_MAP.has(key)) {
      return renderIcon(key, classes);
    }
    throw new RangeError(`Unknown Petit control icon: ${key}`);
  }

  window.PetitIcons = Object.freeze({ renderIcon, ICON_LIST, TONE_LIST, renderControl });
})();
