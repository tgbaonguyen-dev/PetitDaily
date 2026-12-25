(() => {
  // Layer flat fills over a shared outline so the icons read at badge size.
  const gold = "#f0c865", leaf = "#9ec886", sky = "#a6d6ee", peach = "#efb394";
  const lavender = "#c7b3e5", berry = "#df929e", mint = "#a8d8c1", snow = "#fffdf5";
  const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
  const circle = (fill, cx, cy, r) => `<circle fill="${fill}" cx="${cx}" cy="${cy}" r="${r}"/>`;
  const line = (d) => path("none", d);
  const star = "M12 2.7l2.7 5.7 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.3l6.3-.9Z";
  const footprints = path(peach, "M6 3C3 4 3 8 5 11c2 2 5 0 4-2L8 4Q7 2 6 3Z M15 10c-2 3-3 5-1 7s5 0 6-3c2-4-2-7-5-4Z")
    + circle(peach, 8, 15, 2) + circle(peach, 14, 21, 1.6);

  const icons = {
    sprout: ["Mầm cây", path(leaf, "M12 13C5 13 3 10 3 6c6 0 9 2 9 7ZM12 11c0-6 3-8 9-8 0 5-3 8-9 8Z") + line("M12 20v-9m-5 9h10")],
    flower: ["Bông hoa", path(berry, "M12 5C8-1 4 5 7 8 0 8 2 15 7 15c-3 5 3 8 5 4 3 4 8 1 5-4 5 0 7-7 0-7 3-3-1-9-5-3Z") + circle(gold, 12, 12, 3)],
    tree: ["Cây xanh", path(peach, "M10 12h4v9h-4z") + path(leaf, "M6 9a6 6 0 0 1 12 0c5 3 2 8-2 8H8C3 17 2 12 6 9Z")],
    planet: ["Hành tinh", circle(lavender, 12, 12, 7) + path(gold, "M5 10c-3 2-4 4-3 5 1 2 6 2 12 0s9-5 8-7c-.5-1-2-1-4-1l1 2c-3 3-9 5-14 5l1-2Z")],
    star: ["Ngôi sao", path(gold, star)],
    shooting_star: ["Sao băng", path(gold, "M16 2l1.7 3.5 3.8.6-2.7 2.6.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.6 3.8-.6z") + line("M3 17l7-7m-4 11 6-6M3 12l4-4")],
    moon: ["Trăng khuyết", path(gold, "M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11Z") + line("M17 3v6m-3-3h6")],
    sun: ["Mặt trời", circle(gold, 12, 12, 5) + line("M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2")],
    cloud: ["Đám mây", path(sky, "M6 18a4 4 0 1 1 .5-8 5.5 5.5 0 0 1 10.7 1 3.6 3.6 0 1 1 .5 7Z")],
    gift: ["Hộp quà", path(peach, "M5 11h14v10H5z") + path(berry, "M3 7h18v5H3z") + line("M12 7v14m0-14c-8 0-7-7-3-4l3 4c8 0 7-7 3-4Z")],
    heart: ["Trái tim", path(berry, "M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5Z")],
    mail: ["Phong thư", path(snow, "M3 6h18v12H3z") + path(peach, "m3 6 9 8 9-8Z") + line("m4 17 5-5m11 5-5-5")],
    book: ["Quyển sách", path(lavender, "M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1Z") + line("M12 6v14M6 9l3 1m6 0 3-1")],
    house: ["Ngôi nhà", path(snow, "M5 11h14v10H5z") + path(peach, "m2 12 10-9 10 9Z") + path(sky, "M10 15h4v6h-4z")],
    store: ["Cửa tiệm", path(snow, "M5 10h14v11H5z") + path(peach, "M4 4h16l2 7H2z") + line("M7 4l-1 7m6-7v7m5-7 1 7M9 21v-6h6v6")],
    anchor: ["Mỏ neo", circle(gold, 12, 5, 2.5) + line("M12 8v13M7 11h10M3 14c0 9 18 9 18 0M3 14l4 2m14-2-4 2")],
    boat: ["Thuyền buồm", path(snow, "M12 3v11H5Zm3 5 4 6h-4z") + path(sky, "M3 16h18l-4 5H7Z")],
    compass: ["La bàn", circle(snow, 12, 12, 9) + path(berry, "m16 7-2 7-6 3 2-7Z") + line("m10 10 4 4")],
    fish: ["Cá nhỏ", path(sky, "M15 10c-4-7-9-4-13 2 4 6 9 9 13 2l6 3V7Z") + circle("currentColor", 7, 11, .6)],
    bug: ["Bọ rùa", path(berry, "M6 12c0-8 12-8 12 0v2a6 6 0 0 1-12 0Z") + line("M12 7v13M8 7 6 4m10 3 2-3M6 11H3m3 5H3m15-5h3m-3 5h3")],
    watering_can: ["Bình tưới", path(sky, "M6 10h10v9H6zM6 13l-4-3v3l4 5Z") + line("M16 11c8-3 8 8 0 6M9 10V7h4v3")],
    basket: ["Giỏ mây", path(gold, "M3 11h18l-3 9H6z") + line("m7 11 4-7m6 7-4-7M9 14v3m3-3v3m3-3v3")],
    cookie: ["Bánh quy", path(peach, "M15 4a9 9 0 1 0 6 10c-4 0-5-3-4-5-2 0-3-2-2-5Z") + circle("currentColor", 8, 9, .65) + circle("currentColor", 13, 15, .65) + circle("currentColor", 7, 15, .65)],
    teacup: ["Tách trà", path(mint, "M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z") + line("M17 10h2a2.5 2.5 0 0 1 0 5h-2M3 21h16M8 6q2-2 0-4m5 4q2-2 0-4")],
    cake: ["Bánh kem", path(peach, "M4 12h16v8H4z") + path(snow, "M4 12q4-5 8-3 4-2 8 3v3q-3 3-5 0-3 3-6 0-3 3-5 0Z") + line("M12 9V4M2 20h20")],
    palette: ["Bảng màu", path(peach, "M12 3a9 9 0 0 0 0 18c4 0 1-3 3-4 1-1 6 0 6-5 0-5-4-9-9-9Z") + circle(berry, 7, 11, 1) + circle(sky, 11, 7, 1) + circle(leaf, 16, 8, 1)],
    camera: ["Máy ảnh", path(lavender, "M3 7h5l2-3h4l2 3h5v13H3z") + circle(snow, 12, 13, 4) + line("M17 9h2")],
    music: ["Nốt nhạc", path(lavender, "M9 15V5l11-2v12h-2V7l-7 1v9H9Z") + circle(lavender, 8, 17.5, 3) + circle(lavender, 17, 15.5, 3)],
    trophy: ["Cúp", path(gold, "M7 4h10v7a5 5 0 0 1-10 0Z") + line("M7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-5 0h10")],
    crown: ["Vương miện", path(gold, "M3 7l5 4 4-7 4 7 5-4-2 12H5z") + line("M5 16h14")],
    gem: ["Đá quý", path(sky, "M6 5h12l4 6-10 10L2 11Z") + line("M2 11h20M9 5l-2 6 5 10 5-10-2-6")],
    bell: ["Chuông", path(gold, "M5 17l2-4v-3a5 5 0 0 1 10 0v3l2 4Z") + line("M12 3v2m-2 14a2 2 0 0 0 4 0")],
    paw: ["Dấu chân thú", path(peach, "M6 17c0-2 4-6 6-6s6 4 6 6-3 3-6 2c-3 1-6 0-6-2Z") + circle(peach, 4.5, 10, 1.7) + circle(peach, 9, 6.5, 1.7) + circle(peach, 15, 6.5, 1.7) + circle(peach, 19.5, 10, 1.7)],
    calendar: ["Lịch", path(snow, "M4 5h16v15H4z") + path(berry, "M4 5h16v5H4z") + line("M8 3v4m8-4v4m-8 7h3m3 0h2m-8 3h3")],
    checklist: ["Danh sách việc", path(snow, "M5 4h14v17H5z") + path(sky, "M9 3h6v4H9z") + line("m8 12 1 1 2-2m3 1h2m-8 5 1 1 2-2m3 1h2")],
    snowflake: ["Hoa tuyết", line("M12 2v20M3.4 7l17.2 10m0-10L3.4 17M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.4L7 5m13 9-4 .4 1 4.6m3-9-4-.4L17 5M4 14l4 .4L7 19")],
    xmas_tree: ["Cây thông Noel", path(peach, "M10 18h4v4h-4z") + path(leaf, "m12 2 5 7h-2l5 5h-3l5 5H2l5-5H4l5-5H7Z") + circle(berry, 10, 11, 1) + circle(gold, 14, 15, 1)],
    snowman: ["Người tuyết", circle(snow, 12, 16, 6) + circle(snow, 12, 8, 4) + path(lavender, "M8 5h8l-1-3H9Z") + path(berry, "M8 11h8v2h-3v4h-2v-4H8Z") + line("M10 8h.1m4 0h.1")],
    candy_cane: ["Kẹo gậy", path(snow, "M6 20V8a6 6 0 0 1 12 0v2h-4V8a2 2 0 0 0-4 0v12Z") + path(berry, "M6 16l4-2v3l-4 2Zm0-6 4-2v3l-4 2Zm5-8 2 3 3 1 1-2Z")],
    stocking: ["Tất Giáng Sinh", path(berry, "M11 5h8v11q0 5-5 5H7q-4 0-4-3 0-3 4-4l4-1Z") + path(snow, "M10 3h10v5H10Z")],
    holly: ["Cành ô rô", path(leaf, "M11 15Q3 15 3 5l4 2 2-3 2 4 3-1 1 6q-1-8 7-9l-1 4 1 2-3 3 1 2q-5 3-9 0Z") + circle(berry, 11, 16, 2.2) + circle(berry, 15, 17, 2.2) + circle(berry, 12, 20, 2)],
    sparkles: ["Ánh lấp lánh", path(gold, "M10 3l2.4 5.6L18 11l-5.6 2.4L10 19l-2.4-5.6L2 11l5.6-2.4Z") + line("M19 2v6m-3-3h6m-3 11v6m-3-3h6")],
    footprints: ["Dấu Chân", footprints],
    package: ["Kiện hàng", path(peach, "m3 7 9-4 9 4v10l-9 4-9-4Z") + line("m3 7 9 4 9-4m-9 4v10M8 5l9 4v5")],
    ferris_wheel: ["Vòng đu quay", circle(lavender, 12, 10, 7) + line("m7 21 5-11 5 11M5 21h14M5 10h14m-7-7v14") + circle(gold, 12, 10, 2)],
    landmark: ["Hội quán", path(peach, "m3 9 9-6 9 6ZM3 19h18v2H3z") + line("M6 9v10m6-10v10m6-10v10")],
    bookmark: ["Thẻ đánh dấu", path(gold, "M6 3h12v18l-6-4-6 4Z")],
  };

  const ICON_LIST = Object.freeze(Object.entries(icons).map(([key, [label]]) => Object.freeze({ key, label })));
  const TONE_LIST = Object.freeze([
    { key: "gold", label: "Vàng mật" }, { key: "leaf", label: "Xanh lá" },
    { key: "sky", label: "Xanh trời" }, { key: "peach", label: "Cam đào" },
    { key: "lavender", label: "Tím oải hương" }, { key: "berry", label: "Hồng quả mọng" },
    { key: "mint", label: "Xanh bạc hà" }, { key: "snow", label: "Trắng tuyết" },
  ].map(Object.freeze));

  function renderIcon(key, className) {
    if (!Object.hasOwn(icons, key)) throw new RangeError(`Unknown Petit icon: ${key}`);
    const classes = className.replace(/[^\w -]/g, "");
    return `<svg class="petit-icon ${classes}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${icons[key][1]}</svg>`;
  }

  const controls = {
    chat: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z",
    check: "m5 12 4 4L19 6",
    "chevron-down": "m6 9 6 6 6-6",
    cloud: "M20 16a4 4 0 0 0-1-7h-2A6 6 0 1 0 6 17h13z",
    copy: "M8 8h13v13H8zM16 8V3H3v13h5",
    gift_box: "M20 12v8H4v-8M2 7h20v5H2zM12 20V7m0 0H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z",
    heart_line: "M12 20.5 4.6 13A5 5 0 0 1 12 6.4 5 5 0 0 1 19.4 13Z",
    info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-12.5h.01M11 12h1v4h1",
    link: "m10 13 4-4m-5 6-2 2a3 3 0 1 1-4-4l4-4a3 3 0 0 1 4 0m2 0 2-2a3 3 0 1 1 4 4l-4 4a3 3 0 0 1-4 0",
    plus: "M12 5v14M5 12h14",
    pencil: "m4 16-1 5 5-1L21 7l-4-4Zm10-10 4 4",
    "rotate-ccw": "M3 5v6h6m-6 0a9 9 0 1 1 2 7",
    settings: "M10 3h4l.7 3 2 .9L20 6l2 3.5-2.2 2v1l2.2 2L20 18l-3.3-.9-2 .9-.7 3h-4l-.7-3-2-.9L4 18l-2-3.5 2.2-2v-1L2 9.5 4 6l3.3.9 2-.9z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
    "skip-forward": "m5 4 10 8-10 8V4Zm14 1v14",
    sliders: "M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-8 2v4",
    star,
    "trash-2": "M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m16 0v-2a4 4 0 0 0-3-3.87M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7.87a4 4 0 0 1 0 7.75",
    sunrise: "M3 18h18M5 14h2m10 0h2M12 8v2m-5 4a5 5 0 0 1 10 0m-7-9 2-2 2 2",
    sunset: "M3 18h18M5 14h2m10 0h2M12 8v2m-5 4a5 5 0 0 1 10 0m-7-11 2 2 2-2",
    "volume-2": "M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
    "volume-x": "M3 9h4l5-4v14l-5-4H3zm13 0 5 6m0-6-5 6",
    x: "m6 6 12 12M18 6 6 18",
  };

  function renderControl(key, className) {
    const drawing = Object.hasOwn(controls, key) ? line(controls[key]) : icons[key]?.[1];
    if (!drawing) throw new RangeError(`Unknown Petit control icon: ${key}`);
    return `<svg class="${className.replace(/[^\w -]/g, "")}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
  }

  window.PetitIcons = Object.freeze({ renderIcon, ICON_LIST, TONE_LIST, renderControl });
})();
