(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const rnd = (v) => Number(v.toFixed(2));
  const pt = (cx, cy, r, deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [rnd(cx + r * Math.cos(rad)), rnd(cy + r * Math.sin(rad))];
  };
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");

  // True 3D 4-facet beveled Genshin Primogem / Starglitter Star (4 light/shade planes per ray!)
  function beveledStar(cx, cy, rLong, rShort, rWaist, colors, points = 4, rotDeg = 0) {
    const [lit, mid, deep, rimGold] = colors;
    const step = 360 / points;
    let facets = "";
    for (let i = 0; i < points; i++) {
      const a = rotDeg + i * step;
      const rTip = i % 2 === 0 ? rLong : rShort;
      const [tx, ty] = pt(cx, cy, rTip, a);
      const [lx, ly] = pt(cx, cy, rWaist, a - step / 2);
      const [rx, ry] = pt(cx, cy, rWaist, a + step / 2);
      const cLeft = i % 2 === 0 ? lit : mid;
      const cRight = i % 2 === 0 ? deep : rimGold;
      facets += `<polygon points="${cx},${cy} ${lx},${ly} ${tx},${ty}" fill="${cLeft}"/>`;
      facets += `<polygon points="${cx},${cy} ${tx},${ty} ${rx},${ry}" fill="${cRight}"/>`;
    }
    const outlinePts = [];
    for (let i = 0; i < points; i++) {
      const a = rotDeg + i * step;
      const rTip = i % 2 === 0 ? rLong : rShort;
      outlinePts.push(pt(cx, cy, rTip, a).join(","));
      outlinePts.push(pt(cx, cy, rWaist, a + step / 2).join(","));
    }
    return `<g class="cp-gem-star">${facets}<polygon points="${outlinePts.join(" ")}" fill="none" stroke="${rimGold}" stroke-width="0.65" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${rnd(rWaist * 0.42)}" fill="#ffffff" fill-opacity="0.85"/></g>`;
  }

  // Faceted lozenge / diamond crystal
  function beveledDiamond(cx, cy, rx, ry, colors, rotDeg = 0) {
    const [lit, mid, deep, rimGold] = colors;
    return `<g transform="translate(${cx} ${cy}) rotate(${rotDeg})">
      <polygon points="0,${-ry} ${-rx},0 0,0" fill="${lit}"/>
      <polygon points="0,${-ry} ${rx},0 0,0" fill="${mid}"/>
      <polygon points="0,${ry} ${rx},0 0,0" fill="${deep}"/>
      <polygon points="0,${ry} ${-rx},0 0,0" fill="${mid}" fill-opacity="0.82"/>
      <polygon points="0,${-ry} ${rx},0 0,${ry} ${-rx},0" fill="none" stroke="${rimGold}" stroke-width="0.65"/>
    </g>`;
  }

  function scallopedPlatePath(cx, cy, lobes, rOuter, rInner) {
    let d = "";
    const step = 360 / lobes;
    for (let i = 0; i < lobes; i++) {
      const a1 = i * step;
      const aMid = a1 + step / 2;
      const a2 = a1 + step;
      const [x1, y1] = pt(cx, cy, rInner, a1);
      const [xm, ym] = pt(cx, cy, rOuter, aMid);
      const [x2, y2] = pt(cx, cy, rInner, a2);
      d += (i === 0 ? `M ${x1} ${y1}` : "") + ` Q ${xm} ${ym} ${x2} ${y2}`;
    }
    return d + " Z";
  }

  function toDataUri(svgString) {
    return `url("data:image/svg+xml,${encodeURIComponent(svgString).replace(/'/g, "%27")}")`;
  }

  function buildFrieze(pattern, c1, c2, gold) {
    return toDataUri(
      `<svg xmlns='http://www.w3.org/2000/svg' width='10' height='22' viewBox='0 0 10 22'>` +
      `<g fill='none' stroke-linecap='round' stroke-linejoin='round'>${pattern(c1, c2, gold)}</g></svg>`
    );
  }

  // Airy Celestial Astrolabe Arc & Multi-Faceted Jewel Crest (viewBox="0 0 120 44")
  // Curves gracefully ABOVE the Rose-Window rim (y=4..32), leaving >20px open air above chibi heads!
  function buildCelestialCrest(id, pal, motifFn) {
    const { c1, c2, c3, gold, goldLight, facet } = pal;
    return `<svg class="nb-star-crown-svg" viewBox="0 0 120 44" aria-hidden="true">
      <defs>
        <linearGradient id="cg-${id}-arc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${c2}" stop-opacity="0.15"/>
          <stop offset="28%" stop-color="${gold}" stop-opacity="0.85"/>
          <stop offset="50%" stop-color="${c1}" stop-opacity="0.95"/>
          <stop offset="72%" stop-color="${gold}" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0.15"/>
        </linearGradient>
        <radialGradient id="cg-${id}-halo" cx="50%" cy="38%" r="50%">
          <stop offset="0%" stop-color="${c1}" stop-opacity="0.32"/>
          <stop offset="55%" stop-color="${c2}" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="${goldLight}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="17" rx="38" ry="15" fill="url(#cg-${id}-halo)"/>
      <path d="M 12 36 Q 34 15 60 15 Q 86 15 108 36" fill="none" stroke="url(#cg-${id}-arc)" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M 20 38 Q 39 20 60 20 Q 81 20 100 38" fill="none" stroke="${gold}" stroke-opacity="0.52" stroke-width="0.75" stroke-dasharray="2.2 2.8" stroke-linecap="round"/>
      ${motifFn({ c1, c2, c3, gold, goldLight, facet })}
      ${beveledDiamond(25, 27, 2.5, 4.2, [facet, c2, c3, gold], -26)}
      ${beveledDiamond(95, 27, 2.5, 4.2, [facet, c2, c3, gold], 26)}
      <circle cx="15" cy="34" r="1.35" fill="${c1}" opacity="0.85"/>
      <circle cx="105" cy="34" r="1.35" fill="${c1}" opacity="0.85"/>
      <circle cx="37" cy="20" r="1.25" fill="${gold}" opacity="0.9"/>
      <circle cx="83" cy="20" r="1.25" fill="${gold}" opacity="0.9"/>
    </svg>`;
  }

  // Multi-Color Sacred Rose-Window Mandala (viewBox="0 0 128 128")
  function buildMandalaOuter(id, pal, cfg) {
    const { c1, c2, c3, gold, goldLight, facet } = pal;
    const { count = 8, lobes = 16, traceryFn, iconFn, rimFn } = cfg;
    const medallions = repeat(count, (i) => {
      const deg = (i * 360) / count;
      const [mx, my] = pt(64, 64, 40.5, deg);
      const accentA = i % 2 === 0 ? c1 : c2;
      const accentB = i % 2 === 0 ? c2 : c3;
      return `<g transform="translate(${mx} ${my})">
        <circle r="8.2" class="nb-rosette-disc" stroke="${i % 2 === 0 ? gold : accentA}" stroke-width="0.95"/>
        <circle r="6.5" fill="${accentA}" fill-opacity="0.13" stroke="${accentB}" stroke-opacity="0.45" stroke-width="0.6"/>
        <g transform="rotate(${deg})">${iconFn(i, accentA, accentB, gold, facet)}</g>
      </g>`;
    });

    const betweenGems = repeat(count, (i) => {
      const deg = ((i + 0.5) * 360) / count;
      const [gx, gy] = pt(64, 64, 51.5, deg);
      return beveledDiamond(gx, gy, 1.9, 3.1, [facet, i % 2 ? c1 : c2, c3, gold], deg);
    });

    return `<svg class="nb-mandala-svg" viewBox="0 0 128 128" aria-hidden="true">
      <defs>
        <radialGradient id="mg-${id}-plate" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${facet}" stop-opacity="0.15"/>
          <stop offset="52%" stop-color="${c1}" stop-opacity="0.18"/>
          <stop offset="84%" stop-color="${c2}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${goldLight}" stop-opacity="0.28"/>
        </radialGradient>
        <linearGradient id="mg-${id}-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="50%" stop-color="${gold}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <path d="${scallopedPlatePath(64, 64, lobes, 56.5, 52.5)}" fill="url(#mg-${id}-plate)" stroke="url(#mg-${id}-ring)" stroke-opacity="0.45" stroke-width="0.8"/>
      <circle cx="64" cy="64" r="52" fill="none" stroke="url(#mg-${id}-ring)" stroke-width="1.15" opacity="0.78"/>
      <circle cx="64" cy="64" r="48.8" fill="none" stroke="${c2}" stroke-width="0.7" stroke-dasharray="2.4 3.2" opacity="0.58"/>
      ${rimFn ? rimFn(c1, c2, gold) : ""}
      ${repeat(count, (i) => `<g transform="translate(64 64) rotate(${rnd((i * 360) / count)})">${traceryFn(c1, c2, gold)}</g>`)}
      <circle cx="64" cy="64" r="28" fill="none" stroke="${gold}" stroke-width="0.95" opacity="0.72"/>
      <circle cx="64" cy="64" r="25" class="nb-mandala-core" stroke="${c1}" stroke-opacity="0.45" stroke-width="0.9"/>
      ${medallions}
      ${betweenGems}
    </svg>`;
  }

  function buildMandalaInner(id, pal, innerFn) {
    return `<svg class="nb-mandala-inner-svg" viewBox="0 0 96 96" aria-hidden="true">
      <g transform="translate(48 48)" fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${innerFn(pal)}
      </g>
    </svg>`;
  }

  function buildBackdrop(id, pal, archFn) {
    const { c1, c2, gold } = pal;
    return `<svg class="nb-gothic-svg" viewBox="0 0 180 130" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="bg-${id}-arch" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}" stop-opacity="0.42"/>
          <stop offset="50%" stop-color="#ffffff" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0.45"/>
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#bg-${id}-arch)" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        ${archFn(c1, c2, gold)}
      </g>
    </svg>`;
  }

  function buildDivider(pal, wingPath) {
    const { c1, c2, c3, gold, facet } = pal;
    return `<svg class="nb-divider-svg" viewBox="0 0 120 14" aria-hidden="true">
      <g transform="translate(60 7)" fill="none" stroke-linecap="round">
        <path d="${wingPath}" stroke="${c1}" stroke-opacity="0.65" stroke-width="0.85"/>
        <g transform="scale(-1 1)"><path d="${wingPath}" stroke="${c2}" stroke-opacity="0.65" stroke-width="0.85"/></g>
        <circle cx="-20" cy="0" r="1.2" fill="${gold}" opacity="0.85"/>
        <circle cx="20" cy="0" r="1.2" fill="${gold}" opacity="0.85"/>
        ${beveledStar(0, 0, 5.4, 3.2, 1.5, [facet, c1, c2 || c3, gold], 4, 0)}
      </g>
    </svg>`;
  }

  // Reusable architectural lower arches (clean pure SVG elements, zero nested quotes)
  const gothicTriple = (c1, c2, gold) => `
    <path d="M 14 124 V 58 Q 14 28 36 16 Q 58 28 58 58 V 124"/>
    <path d="M 60 124 V 46 Q 60 14 90 3 Q 120 14 120 46 V 124"/>
    <path d="M 122 124 V 58 Q 122 28 144 16 Q 166 28 166 58 V 124"/>
    <path d="M 67 124 V 52 Q 67 24 90 13 Q 113 24 113 52 V 124" stroke="${gold}" stroke-opacity="0.32" stroke-width="0.7"/>
    <circle cx="36" cy="36" r="4.5" stroke="${c1}" stroke-opacity="0.38"/>
    <circle cx="90" cy="25" r="6" stroke="${gold}" stroke-opacity="0.42"/>
    <circle cx="144" cy="36" r="4.5" stroke="${c2}" stroke-opacity="0.38"/>
  `;

  const ogeeLotusArches = (c1, c2, gold) => `
    <path d="M 12 124 V 66 C 12 44 28 40 36 22 C 44 40 60 44 60 66 V 124"/>
    <path d="M 60 124 V 54 C 60 28 80 24 90 4 C 100 24 120 28 120 54 V 124"/>
    <path d="M 120 124 V 66 C 120 44 136 40 144 22 C 152 40 168 44 168 66 V 124"/>
    <path d="M 74 44 Q 90 26 106 44 Q 90 54 74 44 Z" stroke="${gold}" stroke-opacity="0.36"/>
    <circle cx="36" cy="44" r="3" fill="${c1}" fill-opacity="0.22" stroke="none"/>
    <circle cx="144" cy="44" r="3" fill="${c2}" fill-opacity="0.22" stroke="none"/>
  `;

  const artDecoFountain = (c1, c2, gold) => `
    <path d="M 16 124 V 62 A 20 20 0 0 1 56 62 V 124"/>
    <path d="M 62 124 V 44 A 28 28 0 0 1 118 44 V 124"/>
    <path d="M 124 124 V 62 A 20 20 0 0 1 164 62 V 124"/>
    <path d="M 70 124 V 46 A 20 20 0 0 1 110 46 V 124" stroke="${gold}" stroke-opacity="0.34" stroke-width="0.7"/>
    <path d="M 90 16 V 44 M 76 22 L 90 44 L 104 22" stroke="${c1}" stroke-opacity="0.36"/>
    <circle cx="36" cy="36" r="2.2" fill="${c2}" fill-opacity="0.28" stroke="none"/>
    <circle cx="144" cy="36" r="2.2" fill="${c1}" fill-opacity="0.28" stroke="none"/>
  `;

  const toriiSeigaiha = (c1, c2, gold) => `
    <path d="M 22 22 Q 90 34 158 22 L 152 31 Q 90 41 28 31 Z"/>
    <path d="M 34 45 H 146 M 46 33 L 40 124 M 134 33 L 140 124 M 90 32 V 45"/>
    <path d="M 10 112 A 16 16 0 0 1 42 112 A 16 16 0 0 1 74 112 A 16 16 0 0 1 106 112 A 16 16 0 0 1 138 112 A 16 16 0 0 1 170 112" stroke="${c2}" stroke-opacity="0.38"/>
    <circle cx="90" cy="64" r="7" stroke="${gold}" stroke-opacity="0.36"/>
  `;

  const pavilionLattice = (c1, c2, gold) => `
    <path d="M 14 40 Q 52 36 90 10 Q 128 36 166 40"/>
    <path d="M 28 40 V 124 M 62 28 V 124 M 118 28 V 124 M 152 40 V 124"/>
    <path d="M 90 36 L 104 52 L 90 68 L 76 52 Z" stroke="${gold}" stroke-opacity="0.4"/>
    <path d="M 45 56 L 53 66 L 45 76 L 37 66 Z" stroke="${c1}" stroke-opacity="0.35"/>
    <path d="M 135 56 L 143 66 L 135 76 L 127 66 Z" stroke="${c2}" stroke-opacity="0.35"/>
  `;

  const astralObservatory = (c1, c2, gold) => `
    <path d="M 18 124 L 38 30 L 58 124 M 56 124 Q 90 6 124 124 M 122 124 L 142 30 L 162 124"/>
    <ellipse cx="90" cy="56" rx="36" ry="13" transform="rotate(-14 90 56)" stroke="${gold}" stroke-opacity="0.4"/>
    <ellipse cx="90" cy="56" rx="36" ry="13" transform="rotate(14 90 56)" stroke="${c1}" stroke-opacity="0.36"/>
    <circle cx="38" cy="22" r="2.2" fill="${gold}" fill-opacity="0.45" stroke="none"/>
    <circle cx="142" cy="22" r="2.2" fill="${c2}" fill-opacity="0.45" stroke="none"/>
  `;

  function makePreset(def) {
    const { key, label, swatchCols, burstTheme, pal, crestMotif, wheelCfg, innerFn, archFn, friezeFn, wingPath } = def;
    return Object.freeze({
      key,
      label,
      swatch: `linear-gradient(135deg, ${swatchCols.join(", ")})`,
      burstTheme,
      crownSvg: buildCelestialCrest(key, pal, crestMotif),
      mandalaOuterSvg: buildMandalaOuter(key, pal, wheelCfg),
      mandalaInnerSvg: buildMandalaInner(key, pal, innerFn),
      backdropSvg: buildBackdrop(key, pal, archFn),
      friezeUri: buildFrieze(friezeFn, pal.c1, pal.c2, pal.gold),
      friezeUriDark: buildFrieze(friezeFn, pal.goldLight, pal.c1, pal.goldLight),
      dividerSvg: buildDivider(pal, wingPath),
    });
  }

  const flakeIcon = (_, a, b, gold) =>
    repeat(6, (k) => `<g transform="rotate(${k * 60})"><path d="M 0 0 V -4.8 M -1.6 -3.2 L 0 -1.8 L 1.6 -3.2" fill="none" stroke="${k % 2 ? a : b}" stroke-width="0.8"/></g>`) +
    `<circle r="1.3" fill="${gold}"/>`;

  const starGemIcon = (i, a, b, gold, facet) =>
    beveledStar(0, 0, 5.2, 3.2, 1.5, [facet, a, b, gold], 4, i % 2 ? 45 : 0);

  const lotusIcon = (_, a, b, gold, facet) =>
    repeat(6, (k) => `<g transform="rotate(${k * 60})"><path d="M 0 0 Q -2 -3 0 -5.2 Q 2 -3 0 0 Z" fill="${k % 2 ? a : b}" fill-opacity="0.72"/></g>`) +
    beveledDiamond(0, 0, 1.7, 1.7, [facet, gold, a, gold], 0);

  const sakuraIcon = (_, a, b, gold) =>
    repeat(5, (k) => `<g transform="rotate(${k * 72})"><path d="M 0 -0.6 C -2.2 -1.8 -2.5 -4.4 -1.1 -5.3 L 0 -4.2 L 1.1 -5.3 C 2.5 -4.4 2.2 -1.8 0 -0.6 Z" fill="${k % 2 ? a : b}" fill-opacity="0.78"/></g>`) +
    `<circle r="1.25" fill="${gold}"/>`;

  const moonPhaseIcon = (i, a, b, gold, facet) => {
    if (i % 4 === 0) return beveledStar(0, 0, 5.0, 3.0, 1.4, [facet, gold, a, gold], 4, 0);
    const dir = i < 4 ? 1 : -1;
    return `<circle r="4.3" fill="${b}" fill-opacity="0.18" stroke="${gold}" stroke-width="0.65"/>` +
      `<path d="M 0 -4.2 A 4.2 4.2 0 1 ${dir > 0 ? 1 : 0} 0 4.2 A 2.4 4.2 0 1 ${dir > 0 ? 0 : 1} 0 -4.2 Z" fill="${a}" fill-opacity="0.82"/>`;
  };

  const planetIcon = (i, a, b, gold) =>
    `<ellipse rx="5.3" ry="1.9" transform="rotate(${i * 22 - 25})" fill="none" stroke="${gold}" stroke-width="0.75"/>` +
    `<circle r="2.3" fill="${i % 2 ? a : b}" fill-opacity="0.85"/><circle cx="3.5" cy="-2.2" r="0.8" fill="${gold}"/>`;

  const PRESETS = Object.freeze([
    // 1. CRYO — Glacier Cyan × Sapphire × Periwinkle × Silver-Gold
    makePreset({
      key: "cryo",
      label: "Băng Tuyết",
      swatchCols: ["#7dd3fc", "#3b82f6", "#a5b4fc"],
      burstTheme: "cryo",
      pal: { c1: "#0ea5e9", c2: "#6366f1", c3: "#1d4ed8", gold: "#c99b3b", goldLight: "#f3d896", facet: "#f0f9ff" },
      crestMotif: (p) =>
        `<path d="M 38 19 L 48 13 M 82 19 L 72 13" stroke="${p.c1}" stroke-width="0.9"/>` +
        beveledDiamond(44, 15, 2.3, 4.2, [p.facet, p.c1, p.c2, p.gold], -36) +
        beveledDiamond(76, 15, 2.3, 4.2, [p.facet, p.c1, p.c2, p.gold], 36) +
        beveledStar(60, 14, 12.5, 7.2, 3.1, [p.facet, p.c1, p.c2, p.gold], 6, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -8 -28 L 0 -48 L 8 -28" fill="none" stroke="${c1}" stroke-opacity="0.5" stroke-width="0.75"/><circle cx="0" cy="-54.2" r="1.05" fill="${g}"/>`,
        iconFn: flakeIcon,
      },
      innerFn: (p) =>
        repeat(6, (k) => `<g transform="rotate(${k * 60})"><path d="M 0 -17 L 5 -29 L 0 -39 L -5 -29 Z" stroke="${k % 2 ? p.c1 : p.gold}" stroke-width="0.8"/></g>`) +
        `<circle r="21" stroke="${p.c2}" stroke-opacity="0.6" stroke-width="0.8" stroke-dasharray="3 2.5"/>`,
      archFn: gothicTriple,
      friezeFn: (c1, c2, g) => `<path d='M 5 1 L 8 6 L 5 11 L 2 6 Z' stroke='${c1}' stroke-width='0.75' opacity='0.65'/><circle cx='5' cy='16.5' r='1.2' stroke='${c2}' stroke-width='0.75' opacity='0.6'/><circle cx='5' cy='6' r='0.7' fill='${g}'/>`,
      wingPath: "M 9 0 H 25 L 30 -3 L 35 0 H 54",
    }),

    // 2. PYRO — Ruby Rose × Sunset Amber × Imperial Gold
    makePreset({
      key: "pyro",
      label: "Hỏa Đào",
      swatchCols: ["#fda4af", "#f43f5e", "#f59e0b"],
      burstTheme: "pyro",
      pal: { c1: "#e11d48", c2: "#f97316", c3: "#be123c", gold: "#d97706", goldLight: "#fde68a", facet: "#fff1f2" },
      crestMotif: (p) =>
        `<path d="M 35 22 Q 46 8 54 14 M 85 22 Q 74 8 66 14" fill="none" stroke="${p.c2}" stroke-width="1"/>` +
        beveledDiamond(43, 15, 2.5, 4.6, [p.facet, p.c2, p.c1, p.gold], -30) +
        beveledDiamond(77, 15, 2.5, 4.6, [p.facet, p.c2, p.c1, p.gold], 30) +
        beveledStar(60, 14, 13, 7.5, 3.2, [p.facet, p.c2, p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -9 -28 Q 0 -46 9 -28" fill="none" stroke="${c2}" stroke-opacity="0.55" stroke-width="0.85"/><circle cx="0" cy="-54.5" r="1.1" fill="${c1}"/>`,
        iconFn: lotusIcon,
      },
      innerFn: (p) =>
        repeat(8, (k) => `<g transform="rotate(${k * 45})"><path d="M 0 -18 L 3.5 -30 L 0 -38 L -3.5 -30 Z" stroke="${k % 2 ? p.c1 : p.gold}" stroke-width="0.8"/></g>`) +
        `<circle r="22" stroke="${p.c2}" stroke-width="0.8"/>`,
      archFn: pavilionLattice,
      friezeFn: (c1, c2, g) => `<path d='M 5 1 Q 9 6 5 11 Q 1 6 5 1 Z' stroke='${c1}' stroke-width='0.75' opacity='0.65'/><path d='M 5 13 L 7.5 17 L 5 21 L 2.5 17 Z' stroke='${g}' stroke-width='0.75' opacity='0.7'/>`,
      wingPath: "M 9 0 Q 22 -4 32 0 T 54 0",
    }),

    // 3. GEO — Topaz Gold × Warm Amber × Jade Bronze × Ivory Crystal
    makePreset({
      key: "geo",
      label: "Hoàng Kim",
      swatchCols: ["#fde68a", "#f59e0b", "#b45309"],
      burstTheme: "geo",
      pal: { c1: "#d97706", c2: "#b45309", c3: "#92400e", gold: "#ca8a04", goldLight: "#fef08a", facet: "#fffbeb" },
      crestMotif: (p) =>
        `<rect x="52.5" y="6.5" width="15" height="15" transform="rotate(45 60 14)" fill="none" stroke="${p.gold}" stroke-width="0.95"/>` +
        beveledDiamond(42, 16, 2.6, 4.2, [p.facet, p.goldLight, p.c1, p.gold], -45) +
        beveledDiamond(78, 16, 2.6, 4.2, [p.facet, p.goldLight, p.c1, p.gold], 45) +
        beveledStar(60, 14, 12.5, 6.8, 3.0, [p.facet, "#fbbf24", p.c1, p.c2], 4, 0),
      wheelCfg: {
        count: 8, lobes: 8,
        traceryFn: (c1, _, g) => `<path d="M -7 -28 L -7 -45 L 0 -50 L 7 -45 L 7 -28" fill="none" stroke="${g}" stroke-opacity="0.52" stroke-width="0.8"/>`,
        iconFn: starGemIcon,
      },
      innerFn: (p) =>
        `<rect x="-25" y="-25" width="50" height="50" stroke="${p.gold}" stroke-width="0.85"/>` +
        `<rect x="-25" y="-25" width="50" height="50" transform="rotate(45)" stroke="${p.c1}" stroke-width="0.85"/>` +
        `<circle r="19" stroke="${p.c2}" stroke-width="0.8"/>`,
      archFn: pavilionLattice,
      friezeFn: (c1, _, g) => `<path d='M 2 1 H 8 V 8 H 3.5 V 4.5 H 6 M 8 12 H 2 V 19 H 6.5 V 15.5 H 4' stroke='${g}' stroke-width='0.72' opacity='0.72'/><circle cx='5' cy='10' r='0.7' fill='${c1}'/>`,
      wingPath: "M 9 0 H 20 V -2.5 H 29 V 2.5 H 36 V 0 H 54",
    }),

    // 4. DENDRO — Emerald Jade × Turquoise Teal × Sunlit Peridot × Gold
    makePreset({
      key: "dendro",
      label: "Ngọc Lục",
      swatchCols: ["#6ee7b7", "#10b981", "#84cc16"],
      burstTheme: "dendro",
      pal: { c1: "#059669", c2: "#0d9488", c3: "#65a30d", gold: "#c79a3b", goldLight: "#fde68a", facet: "#ecfdf5" },
      crestMotif: (p) =>
        `<path d="M 34 22 Q 46 11 54 15 M 86 22 Q 74 11 66 15" fill="none" stroke="${p.c2}" stroke-width="0.95"/>` +
        beveledDiamond(43, 16, 2.4, 4.4, [p.facet, "#34d399", p.c2, p.gold], -34) +
        beveledDiamond(77, 16, 2.4, 4.4, [p.facet, "#34d399", p.c2, p.gold], 34) +
        beveledStar(60, 14, 12.6, 7.2, 3.0, [p.facet, "#34d399", p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -8 -28 C -10 -40 -4 -47 0 -50 C 4 -47 10 -40 8 -28" fill="none" stroke="${c2}" stroke-opacity="0.52" stroke-width="0.8"/><circle cx="0" cy="-54.2" r="1.05" fill="${g}"/>`,
        iconFn: lotusIcon,
      },
      innerFn: (p) =>
        repeat(6, (k) => `<circle cx="0" cy="-16" r="16" transform="rotate(${k * 60})" stroke="${k % 2 ? p.c1 : p.c2}" stroke-opacity="0.65" stroke-width="0.75"/>`) +
        `<circle r="33" stroke="${p.gold}" stroke-width="0.85"/>`,
      archFn: ogeeLotusArches,
      friezeFn: (c1, c2, g) => `<path d='M 5 0 C 1 5 9 9 5 14 C 1 18 7 20 5 22' stroke='${c1}' stroke-width='0.75' opacity='0.65'/><circle cx='6.8' cy='7' r='1.1' fill='${c2}' opacity='0.65'/><circle cx='3.2' cy='15' r='1' fill='${g}' opacity='0.75'/>`,
      wingPath: "M 9 0 Q 20 -4.5 31 0 Q 42 4 54 0",
    }),

    // 5. ELECTRO — Royal Amethyst × Neon Orchid × Indigo × Champagne Gold
    makePreset({
      key: "electro",
      label: "Tử Lôi",
      swatchCols: ["#e879f9", "#8b5cf6", "#4f46e5"],
      burstTheme: "electro",
      pal: { c1: "#7c3aed", c2: "#d946ef", c3: "#4f46e5", gold: "#c89b3c", goldLight: "#f5d796", facet: "#faf5ff" },
      crestMotif: (p) =>
        `<circle cx="60" cy="14" r="10.5" fill="none" stroke="${p.gold}" stroke-width="0.85" stroke-dasharray="3 2"/>` +
        beveledDiamond(42, 16, 2.4, 4.5, [p.facet, p.c2, p.c1, p.gold], -35) +
        beveledDiamond(78, 16, 2.4, 4.5, [p.facet, p.c2, p.c1, p.gold], 35) +
        beveledStar(60, 14, 13.2, 6.6, 2.8, [p.facet, p.c2, p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -6 -28 L 0 -49 L 6 -28" fill="none" stroke="${c1}" stroke-opacity="0.52" stroke-width="0.8"/><circle cx="0" cy="-54.4" r="1.15" fill="${c2}"/>`,
        iconFn: starGemIcon,
      },
      innerFn: (p) =>
        repeat(8, (k) => `<g transform="rotate(${k * 45})"><path d="M 0 -19 L 4 -29 L 0 -39 L -4 -29 Z" stroke="${k % 2 ? p.c2 : p.gold}" stroke-width="0.8"/></g>`) +
        `<circle r="21" stroke="${p.c1}" stroke-width="0.85"/>`,
      archFn: toriiSeigaiha,
      friezeFn: (c1, c2, g) => `<path d='M 5 1 L 8.2 6 L 5 11 L 1.8 6 Z' stroke='${c1}' stroke-width='0.75' opacity='0.68'/><path d='M 5 13 L 7.5 17 L 5 21 L 2.5 17 Z' stroke='${c2}' stroke-width='0.72' opacity='0.62'/><circle cx='5' cy='6' r='0.8' fill='${g}'/>`,
      wingPath: "M 9 0 H 21 L 25 -3 L 30 3 L 34 0 H 54",
    }),

    // 6. ANEMO — Aquamarine Breeze × Sky Cerulean × Mint × Gold
    makePreset({
      key: "anemo",
      label: "Phong Cầm",
      swatchCols: ["#99f6e4", "#2dd4bf", "#38bdf8"],
      burstTheme: "anemo",
      pal: { c1: "#0d9488", c2: "#0284c7", c3: "#0f766e", gold: "#c89d42", goldLight: "#f4da9b", facet: "#f0fdfa" },
      crestMotif: (p) =>
        `<path d="M 28 24 Q 42 10 53 15 M 33 27 Q 44 16 53 18 M 92 24 Q 78 10 67 15 M 87 27 Q 76 16 67 18" fill="none" stroke="${p.c1}" stroke-width="0.95"/>` +
        beveledStar(60, 14, 12.6, 7.0, 2.9, [p.facet, "#2dd4bf", p.c2, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2) => `<path d="M -6 -28 Q -12 -41 0 -50 Q 8 -41 6 -28" fill="none" stroke="${c1}" stroke-opacity="0.5" stroke-width="0.8"/>`,
        iconFn: lotusIcon,
      },
      innerFn: (p) =>
        repeat(4, (k) => `<g transform="rotate(${k * 90})"><path d="M 0 -16 L 5 -32 L 0 -40 L -5 -32 Z" stroke="${p.gold}" stroke-width="0.85"/><path d="M 6 -20 Q 20 -26 26 -14" stroke="${p.c1}" stroke-width="0.8"/></g>`) +
        `<circle r="22" stroke="${p.c2}" stroke-width="0.8"/>`,
      archFn: gothicTriple,
      friezeFn: (c1, c2, g) => `<path d='M 2 3 Q 5 0 8 3 Q 5 8 2 11 Q 5 14 8 11' stroke='${c1}' stroke-width='0.75' opacity='0.65'/><circle cx='5' cy='17.5' r='1.1' fill='${g}' opacity='0.75'/>`,
      wingPath: "M 9 0 Q 22 -4 34 0 Q 44 3 54 -1",
    }),

    // 7. HYDRO — Fontaine Cobalt × Aqua Crystal × Periwinkle × Oratrice Gold
    makePreset({
      key: "hydro",
      label: "Thủy Triều",
      swatchCols: ["#67e8f9", "#3b82f6", "#818cf8"],
      burstTheme: "hydro",
      pal: { c1: "#2563eb", c2: "#0891b2", c3: "#4f46e5", gold: "#c79938", goldLight: "#f4d894", facet: "#eff6ff" },
      crestMotif: (p) =>
        `<path d="M 36 22 Q 46 9 53 16 M 84 22 Q 74 9 67 16" fill="none" stroke="${p.gold}" stroke-width="1"/>` +
        beveledDiamond(43, 17, 2.3, 4.1, [p.facet, "#38bdf8", p.c1, p.gold], -28) +
        beveledDiamond(77, 17, 2.3, 4.1, [p.facet, "#38bdf8", p.c1, p.gold], 28) +
        beveledStar(60, 14, 12.8, 7.2, 3.1, [p.facet, "#38bdf8", p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 24,
        traceryFn: (c1, c2, g) => `<path d="M -8 -28 V -42 Q 0 -51 8 -42 V -28" fill="none" stroke="${c2}" stroke-opacity="0.52" stroke-width="0.8"/><line x1="0" y1="-51" x2="0" y2="-56" stroke="${g}" stroke-width="0.9"/>`,
        iconFn: starGemIcon,
      },
      innerFn: (p) =>
        `<circle r="36" stroke="${p.gold}" stroke-width="0.85" stroke-dasharray="1.8 2.6"/>` +
        repeat(8, (k) => `<g transform="rotate(${k * 45})"><line x1="0" y1="-19" x2="0" y2="-35" stroke="${k % 2 ? p.c1 : p.c2}" stroke-width="0.8"/></g>`) +
        `<circle r="19" stroke="${p.c1}" stroke-width="0.9"/>`,
      archFn: artDecoFountain,
      friezeFn: (c1, c2, g) => `<path d='M 1.5 9 A 3.5 3.5 0 0 1 8.5 9 Z M 5 3 V 9' stroke='${c1}' stroke-width='0.72' opacity='0.65'/><circle cx='5' cy='15.5' r='1.4' stroke='${g}' stroke-width='0.75' opacity='0.72'/>`,
      wingPath: "M 9 0 H 36 L 41 -2.5 H 54",
    }),

    // 8. SAKURA — Cherry Rose × Peach Coral × Lilac Mist × Rose-Gold
    makePreset({
      key: "sakura",
      label: "Anh Đào",
      swatchCols: ["#fbcfe8", "#ec4899", "#c084fc"],
      burstTheme: "sakura",
      pal: { c1: "#db2777", c2: "#a855f7", c3: "#e11d48", gold: "#cc9744", goldLight: "#f6d9a0", facet: "#fdf2f8" },
      crestMotif: (p) =>
        beveledDiamond(42, 16, 2.4, 4.2, [p.facet, "#f472b6", p.c2, p.gold], -34) +
        beveledDiamond(78, 16, 2.4, 4.2, [p.facet, "#f472b6", p.c2, p.gold], 34) +
        beveledStar(60, 14, 12.6, 7.4, 3.1, [p.facet, "#f472b6", p.c2, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -8 -28 Q -11 -42 0 -49 Q 11 -42 8 -28" fill="none" stroke="${c1}" stroke-opacity="0.48" stroke-width="0.8"/><circle cx="0" cy="-54" r="1.05" fill="${g}"/>`,
        iconFn: sakuraIcon,
      },
      innerFn: (p) =>
        repeat(5, (k) => `<g transform="rotate(${k * 72})"><path d="M 0 -17 Q -8 -28 0 -37 Q 8 -28 0 -17 Z" stroke="${k % 2 ? p.c1 : p.c2}" stroke-width="0.8"/></g>`) +
        `<circle r="19" stroke="${p.gold}" stroke-width="0.85"/>`,
      archFn: ogeeLotusArches,
      friezeFn: (c1, c2, g) => `<circle cx='5' cy='5.5' r='2.4' stroke='${c1}' stroke-width='0.72' opacity='0.65'/><path d='M 5 12 L 7.4 16 L 5 20 L 2.6 16 Z' stroke='${c2}' stroke-width='0.72' opacity='0.6'/><circle cx='5' cy='5.5' r='0.7' fill='${g}'/>`,
      wingPath: "M 9 0 Q 19 -4 29 0 Q 39 4 54 0",
    }),

    // 9. ABYSS — Quantum Indigo × Nebula Cyan × Orchid × Starlight Gold (Mythic Dark Foil)
    makePreset({
      key: "abyss",
      label: "Ngân Hà",
      swatchCols: ["#312e81", "#818cf8", "#fbbf24"],
      burstTheme: "abyss",
      pal: { c1: "#818cf8", c2: "#38bdf8", c3: "#c084fc", gold: "#f3d285", goldLight: "#fde68a", facet: "#ffffff" },
      crestMotif: (p) =>
        `<ellipse cx="60" cy="14" rx="22" ry="6.5" fill="none" stroke="${p.c2}" stroke-opacity="0.7" stroke-width="0.85"/>` +
        beveledDiamond(38, 16, 2.4, 4.4, [p.facet, p.c2, p.c1, p.gold], -38) +
        beveledDiamond(82, 16, 2.4, 4.4, [p.facet, p.c2, p.c1, p.gold], 38) +
        beveledStar(60, 14, 13.4, 7.2, 3.0, [p.facet, p.goldLight, p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 10, lobes: 20,
        traceryFn: (c1, c2, g) => `<line x1="0" y1="-28" x2="0" y2="-49" stroke="${g}" stroke-opacity="0.45" stroke-width="0.75"/><circle cx="0" cy="-54.5" r="1" fill="${c2}"/>`,
        iconFn: planetIcon,
      },
      innerFn: (p) =>
        `<ellipse rx="35" ry="16" transform="rotate(30)" stroke="${p.gold}" stroke-width="0.8"/>` +
        `<ellipse rx="35" ry="16" transform="rotate(-30)" stroke="${p.c2}" stroke-width="0.8"/>` +
        repeat(8, (k) => `<g transform="rotate(${k * 45})"><circle cx="0" cy="-26" r="1.1" fill="${p.gold}"/></g>`),
      archFn: astralObservatory,
      friezeFn: (c1, c2, g) => `<path d='M 2.5 1 L 7.5 7 L 3 14 L 7.5 21' stroke='${c1}' stroke-width='0.72' opacity='0.7'/><circle cx='7.5' cy='7' r='1' fill='${g}'/><circle cx='3' cy='14' r='1' fill='${c2}'/>`,
      wingPath: "M 9 0 L 21 -2.5 L 33 2.5 L 45 -1 L 54 0",
    }),

    // 10. CELESTIA — Sky Cyan × Prismatic Rose × Opal Violet × Sovereign Gold
    makePreset({
      key: "celestia",
      label: "Thiên Lý",
      swatchCols: ["#7dd3fc", "#f472b6", "#fde68a"],
      burstTheme: "celestia",
      pal: { c1: "#3b82f6", c2: "#ec4899", c3: "#8b5cf6", gold: "#d99b26", goldLight: "#fde68a", facet: "#ffffff" },
      crestMotif: (p) =>
        `<circle cx="60" cy="14" r="11" fill="none" stroke="${p.gold}" stroke-width="0.9"/>` +
        beveledDiamond(40, 15, 2.6, 4.6, [p.facet, "#38bdf8", p.c2, p.gold], -35) +
        beveledDiamond(80, 15, 2.6, 4.6, [p.facet, "#f472b6", p.c1, p.gold], 35) +
        beveledStar(60, 14, 13.5, 7.8, 3.2, [p.facet, "#7dd3fc", "#f472b6", p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 24,
        traceryFn: (c1, c2, g) => `<path d="M -7 -28 Q 0 -48 7 -28" fill="none" stroke="${g}" stroke-opacity="0.55" stroke-width="0.8"/><circle cx="0" cy="-54.5" r="1.15" fill="${c2}"/>`,
        iconFn: starGemIcon,
      },
      innerFn: (p) =>
        repeat(3, (k) => `<circle cx="0" cy="-11" r="24" transform="rotate(${k * 120})" stroke="${k === 0 ? p.c1 : k === 1 ? p.c2 : p.gold}" stroke-opacity="0.7" stroke-width="0.85"/>`),
      archFn: gothicTriple,
      friezeFn: (c1, c2, g) => `<path d='M 5 1 L 8 5.5 L 5 10 L 2 5.5 Z' stroke='${c1}' stroke-width='0.75' opacity='0.68'/><path d='M 5 12 L 8 16.5 L 5 21 L 2 16.5 Z' stroke='${c2}' stroke-width='0.75' opacity='0.68'/><circle cx='5' cy='11' r='0.85' fill='${g}'/>`,
      wingPath: "M 9 0 H 22 L 27 -3 L 32 0 L 27 3 L 22 0 M 32 0 H 54",
    }),

    // 11. SOLARIS — Solar Orange × Dawn Rose × Radiant Gold
    makePreset({
      key: "solaris",
      label: "Nhật Vũ",
      swatchCols: ["#fde047", "#f97316", "#fb7185"],
      burstTheme: "solaris",
      pal: { c1: "#ea580c", c2: "#e11d48", c3: "#d97706", gold: "#ca8a04", goldLight: "#fef08a", facet: "#fffbeb" },
      crestMotif: (p) =>
        repeat(7, (k) => {
          const deg = (k - 3) * 22;
          const [x1, y1] = pt(60, 16, 11, deg);
          const [x2, y2] = pt(60, 16, k % 2 ? 16 : 19, deg);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${k % 2 ? p.c1 : p.gold}" stroke-width="1"/>`;
        }) +
        beveledStar(60, 14, 12.8, 7.6, 3.2, [p.facet, "#fbbf24", p.c1, p.c2], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, _, g) => `<line x1="0" y1="-28" x2="0" y2="-50" stroke="${g}" stroke-opacity="0.55" stroke-width="0.85"/><circle cx="0" cy="-54.4" r="1.15" fill="${c1}"/>`,
        iconFn: starGemIcon,
      },
      innerFn: (p) =>
        repeat(12, (k) => `<g transform="rotate(${k * 30})"><line x1="0" y1="-19" x2="0" y2="${k % 2 ? -33 : -38}" stroke="${k % 2 ? p.gold : p.c1}" stroke-width="0.85"/></g>`) +
        `<circle r="19" stroke="${p.c2}" stroke-width="0.85"/>`,
      archFn: artDecoFountain,
      friezeFn: (c1, c2, g) => `<circle cx='5' cy='6' r='2.3' stroke='${g}' stroke-width='0.78' opacity='0.75'/><path d='M 5 12 L 7.6 16.5 L 5 21 L 2.4 16.5 Z' stroke='${c1}' stroke-width='0.75' opacity='0.65'/>`,
      wingPath: "M 9 0 H 24 L 28 -3 L 32 0 H 54",
    }),

    // 12. LUNAR — Frostmoon Indigo × Glacier Cyan × Orchid × Moonlight Gold (Genshin Reference Homage!)
    makePreset({
      key: "lunar",
      label: "Nguyệt Cung",
      swatchCols: ["#c7d2fe", "#6366f1", "#38bdf8"],
      burstTheme: "lunar",
      pal: { c1: "#4f46e5", c2: "#0ea5e9", c3: "#9333ea", gold: "#c9a048", goldLight: "#f5dfa3", facet: "#f8fafc" },
      crestMotif: (p) =>
        `<path d="M 48 10 A 12 12 0 1 0 72 10 A 10 10 0 1 1 48 10 Z" fill="${p.goldLight}" fill-opacity="0.55" stroke="${p.gold}" stroke-width="0.85"/>` +
        beveledDiamond(41, 16, 2.4, 4.3, [p.facet, p.c2, p.c1, p.gold], -32) +
        beveledDiamond(79, 16, 2.4, 4.3, [p.facet, p.c2, p.c1, p.gold], 32) +
        beveledStar(60, 13, 13.2, 7.2, 3.0, [p.facet, "#bae6fd", p.c1, p.gold], 4, 0),
      wheelCfg: {
        count: 8, lobes: 16,
        traceryFn: (c1, c2, g) => `<path d="M -8 -28 Q 0 -47 8 -28" fill="none" stroke="${c1}" stroke-opacity="0.48" stroke-width="0.8"/><circle cx="0" cy="-54.2" r="1.05" fill="${c2}"/>`,
        iconFn: moonPhaseIcon,
      },
      innerFn: (p) =>
        repeat(8, (k) => `<g transform="rotate(${k * 45})"><line x1="0" y1="-19" x2="0" y2="-36" stroke="${k % 2 ? p.c2 : p.gold}" stroke-width="0.8"/><circle cx="0" cy="-38" r="1" fill="${p.c1}"/></g>`) +
        `<circle r="20" stroke="${p.gold}" stroke-width="0.85"/>`,
      archFn: gothicTriple,
      friezeFn: (c1, c2, g) => `<path d='M 6.5 2 A 3.5 3.5 0 1 0 6.5 9 A 2.6 3.5 0 1 1 6.5 2 Z' stroke='${c1}' stroke-width='0.75' opacity='0.68'/><path d='M 5 12.5 L 7.4 16.5 L 5 20.5 L 2.6 16.5 Z' stroke='${c2}' stroke-width='0.75' opacity='0.65'/>`,
      wingPath: "M 9 0 Q 21 -4.5 33 0 Q 43 3.5 54 0",
    }),
  ]);

  const PRESET_MAP = new Map(PRESETS.map((entry) => [entry.key, entry]));
  const getPreset = (key) => PRESET_MAP.get(key) || PRESET_MAP.get("cryo");

  window.PetitCardPresets = Object.freeze({ PRESETS, PRESET_MAP, getPreset });
})();
