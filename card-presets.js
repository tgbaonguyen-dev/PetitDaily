(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const repeat = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join("");
  const round = (value) => Number(value.toFixed(3));
  const point = (radius, turn) => {
    const angle = (turn - 0.25) * TAU;
    return [round(radius * Math.cos(angle)), round(radius * Math.sin(angle))];
  };
  const polar = (radius, turn) => point(radius, turn).join(" ");
  const polygon = (count, outer, inner, phase) => {
    const vertices = Array.from({ length: count * 2 }, (_, index) =>
      polar(index % 2 === 0 ? outer : inner, phase + index / (count * 2)));
    return `M ${vertices.join(" L ")} Z`;
  };
  const path = (d, attributes) => `<path d="${d}" ${attributes}/>`;
  const circle = (x, y, r, attributes) => `<circle cx="${x}" cy="${y}" r="${r}" ${attributes}/>`;
  const group = (attributes, content) => `<g ${attributes}>${content}</g>`;
  const move = (x, y, content) => group(`transform="translate(${x} ${y})"`, content);
  const radial = (count, draw) => repeat(count, (index) =>
    group(`transform="rotate(${round(index * 360 / count)})"`, draw(index)));
  const mirror = (content) => content + group('transform="scale(-1 1)"', content);
  const svg = (name, viewBox, content, attributes) =>
    `<svg class="${name}" viewBox="${viewBox}" aria-hidden="true" ${attributes}>${content}</svg>`;

  const line = 'class="cp-stroke" fill="none" stroke="currentColor"';
  const ink = 'class="cp-fill" fill="currentColor"';
  const gold = 'class="cp-gold-stroke" fill="none" stroke="var(--cp-gold, currentColor)"';
  const goldInk = 'class="cp-gold-fill" fill="var(--cp-gold, currentColor)"';
  const ring = 'class="nb-mandala-ring-outer cp-stroke" fill="none" stroke="currentColor"';
  const fine = 'class="nb-mandala-ring-fine cp-stroke" fill="none" stroke="currentColor"';
  const detail = 'class="nb-crown-detail cp-gold-stroke" fill="none" stroke="currentColor"';
  const crownOuter = 'class="nb-crown-outer cp-gold-fill cp-gold-stroke" fill="var(--cp-gold-fill, #ecd7a4)" stroke="var(--cp-gold, #c79c3b)"';
  const crownInner = 'class="nb-crown-inner cp-fill" fill="var(--cp-crown-inner, #fffaf0)"';
  const diamond = (width, height) => `M 0 ${-height} L ${width} 0 L 0 ${height} L ${-width} 0 Z`;
  const crescent = 'M 2 -5 A 5.5 5.5 0 1 0 4 4 A 4.8 4.8 0 0 1 2 -5 Z';
  const drop = 'M 0 -6 C 1 -3 4 0 4 2 A 4 4 0 0 1 -4 2 C -4 0 -1 -3 0 -6 Z';
  const petal = 'M 0 0 C -5 -2 -6 -6 -3 -9 L 0 -7 L 3 -9 C 6 -6 5 -2 0 0 Z';
  const leaf = 'M 0 1 C -5 -2 -5 -6 0 -9 C 5 -6 5 -2 0 1 Z M 0 -6 V 2';
  const feather = 'M -5 4 Q -1 -6 6 -5 Q 4 2 -5 4 L 3 -3 M -1 1 L 3 0';
  const flame = 'M -2 5 C -8 1 0 -1 -1 -6 C 5 -4 2 -1 4 0 C 8 4 1 8 -2 5 Z M 0 5 Q -2 3 1 0 Q 4 4 0 5';
  const bolt = 'M 1 -6 L -4 1 H -1 L -2 6 L 4 -2 H 1 Z';
  const star = polygon(4, 5, 1.6, 0);

  const crystal = (size) => group(`transform="scale(${size})"`, radial(6, () =>
    path('M 0 1 V -6 M -2.3 -4 L 0 -2 L 2.3 -4', line)));
  const blossom = (size) => group(`transform="scale(${size})"`, radial(5, () => path(petal, line)));
  const sun = (size) => group(`transform="scale(${size})"`, circle(0, 0, 2.7, line) +
    radial(8, () => path('M 0 -3.8 V -6', line)));
  const orbit = (rx, ry, angle, attributes) =>
    `<ellipse rx="${rx}" ry="${ry}" transform="rotate(${angle})" ${attributes}/>`;

  function crown(silhouette, facet, engraving, accents) {
    return svg("nb-star-crown-svg", "0 0 64 64", move(32, 32,
      path(silhouette, crownOuter) + path(facet, crownInner) +
      path(engraving, detail) + accents), 'stroke-linejoin="round"');
  }

  function rim(count, style) {
    return radial(count, (index) => {
      const bead = circle(0, -56, 0.85, index % 2 ? ink : goldInk);
      return {
        ice: path('M -6 -53 L 0 -58 L 6 -53 M -2 -53 L 0 -55 L 2 -53', fine) + bead,
        fire: path('M -7 -51 Q -6 -57 0 -58 Q 6 -57 7 -51 M -4 -52 Q 0 -57 4 -52', ring),
        fret: path('M -6 -52 V -57 H 5 V -52 H -3 V -55 H 2', ring),
        vine: path('M -7 -53 C -5 -58 4 -58 4 -54 C 4 -51 -1 -51 -1 -54 Q 0 -56 2 -55', gold),
        rope: path('M -5 -54 Q -1 -59 4 -54 M -2 -53 Q 1 -57 6 -55', ring) + bead,
        wing: path('M -7 -53 Q 0 -59 7 -53 M -4 -53 Q 0 -57 4 -53 M 0 -57 V -54', fine),
        deco: path('M -5 -52 L -3 -56 M 0 -52 V -58 M 5 -52 L 3 -56', gold),
        bell: path('M -2.5 -53 Q -2 -57 0 -57 Q 2 -57 2.5 -53 Z', ring) + circle(0, -52, 0.7, goldInk),
        degree: path('M -4 -55 L -4.2 -57 M 0 -54 V -58 M 4 -55 L 4.2 -57', ring),
        prism: move(0, -55, path(diamond(2.4, 3), gold)),
        pearl: bead + path('M -4 -54 Q 0 -58 4 -54', fine),
        lace: path('M -6 -53 Q -3 -58 0 -55 Q 3 -58 6 -53 M 0 -58 V -52', fine) + bead
      }[style];
    });
  }

  function wheel(count, plate, tracery, icon, rimStyle, discRadius) {
    const medallions = radial(count, (index) => move(0, -40,
      circle(0, 0, discRadius, 'class="nb-rosette-disc cp-disc" fill="var(--cp-disc, #fff)" fill-opacity=".32" stroke="currentColor" stroke-width=".8"') +
      circle(0, 0, discRadius - 1.5, fine) +
      group('class="nb-rosette-star cp-fill" stroke-width=".8"', icon(index))));
    return svg("nb-mandala-svg", "0 0 128 128", move(64, 64,
      path(plate, 'class="nb-mandala-plate cp-plate" fill="currentColor" fill-opacity=".09"') +
      circle(0, 0, 52, ring) + circle(0, 0, 49, fine) +
      rim(count * 2, rimStyle) + radial(count, () => path(tracery, ring)) +
      circle(0, 0, 27.5, fine) +
      circle(0, 0, 25, 'class="nb-mandala-core cp-core" fill="var(--cp-core, currentColor)" fill-opacity=".09" stroke="currentColor" stroke-width=".85"') +
      medallions), 'stroke-linejoin="round" stroke-linecap="round"');
  }

  function seal(art) {
    return svg("nb-mandala-inner-svg", "0 0 96 96", move(48, 48, art),
      'fill="none" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"');
  }

  const hexagram = (radius) =>
    path(polygon(3, radius, radius / 2, 0), line) + path(polygon(3, radius, radius / 2, 0.5), gold);
  const compass = (count, outer, inner) =>
    path(polygon(count, outer, inner, 0), line) +
    radial(count, () => path(`M 0 ${-outer} L 0 -12 L ${round(inner * 0.19)} ${-inner}`, gold));
  const beads = (count, radius) => radial(count, () => circle(0, -radius, 1.1, ink));

  function lancet(width, rise, sill) {
    return `M ${-width} ${sill} V -12 Q ${-width} ${-rise * 0.61} 0 ${-rise} Q ${width} ${-rise * 0.61} ${width} -12 V ${sill}`;
  }

  function facade(architecture, ornament, accents) {
    return svg("nb-gothic-svg", "0 0 180 130",
      group('fill="none" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"',
        move(90, 108, architecture) + ornament) +
      group('fill="currentColor" opacity="0.45"', accents), 'preserveAspectRatio="none"');
  }
  const bays = (spacing, center, side) =>
    path(center, "") + mirror(move(spacing, 7, path(side, "")));
  const masonry = 'M -88 12 H 88 M -84 16 H 84 M -73 20 H 73';
  const lights = (positions, shape) => positions.map(([x, y]) => move(x, y, path(shape, ""))).join("");

  function toDataUri(svgString) {
    return `url("data:image/svg+xml,${encodeURIComponent(svgString).replace(/'/g, "%27")}")`;
  }

  function frieze(pattern, stroke) {
    return toDataUri(`<svg xmlns='http://www.w3.org/2000/svg' width='10' height='20' viewBox='0 0 10 20'><g fill='none' stroke='${stroke}' stroke-width='.65' stroke-linecap='round' stroke-linejoin='round'><path d='${pattern}'/></g></svg>`);
  }

  function divider(wing, center) {
    return svg("nb-divider-svg", "0 0 120 12", move(60, 6,
      mirror(path(wing, line)) + center), 'stroke-width=".7" stroke-linecap="round"');
  }

  function preset(key, label, colors, burstTheme, crownSvg, mandalaOuterSvg, mandalaInnerSvg,
    backdropSvg, pattern, dividerSvg) {
    return Object.freeze({
      key,
      label,
      swatch: `linear-gradient(145deg, ${colors.join(", ")})`,
      burstTheme,
      crownSvg,
      mandalaOuterSvg,
      mandalaInnerSvg,
      backdropSvg,
      friezeUri: frieze(pattern, "rgba(124,147,182,0.55)"),
      friezeUriDark: frieze(pattern, "rgba(226,202,148,0.46)"),
      dividerSvg
    });
  }

  const cryo = preset("cryo", "Băng Tuyết", ["#eafcff", "#8bc9ed", "#4a68ab"], "cryo",
    crown(polygon(6, 29, 9, 0), polygon(6, 23, 5, 0),
      'M 0 -28 V 28 M -24 -14 L 24 14 M 24 -14 L -24 14',
      radial(6, () => move(0, -13, path(diamond(3, 6), detail))) + crystal(0.85)),
    wheel(8, polygon(16, 55, 52, 0),
      'M -10 -25 L -13 -37 L 0 -51 L 13 -37 L 10 -25 M -12 -33 L 0 -46 L 12 -33 M -7 -25 L 0 -30 L 7 -25',
      () => crystal(1), "ice", 8.2),
    seal(hexagram(41) + hexagram(23) + radial(6, () => move(0, -31, path(diamond(3, 8), line)))),
    facade(bays(51, lancet(27, 84, 12) + lancet(21, 73, 12) +
      'M 0 -61 V 12 M -20 -22 Q -11 -42 0 -22 Q 11 -42 20 -22',
      lancet(15, 50, 5) + lancet(10, 40, 5)) + path(masonry, "") +
      move(0, -51, crystal(1.45)), "", lights([[18, 43], [52, 25], [128, 25], [162, 43]], star)),
    'M 5 0 V 2 L 8 7 L 5 12 L 2 7 L 5 2 M 5 4 V 10 M 5 12 L 7 15 L 5 19 L 3 15 Z M 5 19 V 20',
    divider('M 6 0 H 53 M 10 0 L 18 -4 L 26 0 L 18 4 Z M 28 0 L 34 -2 L 40 0', crystal(0.8)));

  const pyro = preset("pyro", "Hỏa Đào", ["#fff1c1", "#f78558", "#a73251"], "pyro",
    crown('M 0 28 C -16 23 -28 16 -29 0 Q -18 10 -13 3 Q -25 -8 -18 -17 Q -13 -5 -8 -10 Q -7 -22 2 -30 Q 0 -19 10 -12 Q 15 -8 15 1 Q 24 -1 27 -12 Q 34 10 17 21 Z',
      'M 0 20 Q -17 14 -15 6 Q -6 12 -6 4 Q -12 -7 1 -20 Q -1 -11 7 -5 Q 14 1 8 9 Q 17 8 21 1 Q 21 15 0 20 Z',
      'M 0 24 Q -11 13 1 -3 Q 8 5 3 14 M -26 6 Q -21 17 -11 18 M 26 4 Q 21 17 11 19',
      path(diamond(3, 5), goldInk)),
    wheel(8, 'M 0 -55 Q 13 -55 20 -49 Q 37 -53 42 -39 Q 55 -34 51 -19 Q 62 0 51 19 Q 55 34 42 39 Q 37 53 20 49 Q 0 62 -20 49 Q -37 53 -42 39 Q -55 34 -51 19 Q -62 0 -51 -19 Q -55 -34 -42 -39 Q -37 -53 -20 -49 Q -13 -55 0 -55 Z',
      'M 0 -26 C -19 -25 -20 -40 -6 -44 Q 0 -46 0 -51 C 5 -44 19 -39 14 -32 Q 10 -26 0 -26 Z M -8 -31 Q 0 -27 8 -31',
      () => path(flame, line), "fire", 8),
    seal(compass(8, 42, 23) + circle(0, 0, 18, line) +
      radial(8, () => path('M 5 -24 Q 20 -34 12 -37 Q 17 -30 5 -28', gold))),
    facade(path('M -84 -14 Q -60 -14 -50 -30 Q -44 -20 -32 -33 Q -10 -36 0 -76 Q 10 -36 32 -33 Q 44 -20 50 -30 Q 60 -14 84 -14 L 72 -9 H -72 Z M -67 -9 V 13 M 67 -9 V 13 M -52 -9 V 13 M 52 -9 V 13' +
      lancet(28, 32, 13) + lancet(21, 24, 13) + masonry, ""),
      move(90, 52, mirror(move(58, 0, path('M 0 -10 V -4 M -5 -4 H 5 L 7 1 L 4 7 H -4 L -7 1 Z M -2 8 V 12 M 2 8 V 12', "")))),
      lights([[36, 73], [65, 46], [113, 45], [149, 29]], diamond(1.5, 3))),
    'M 5 0 C 1 4 2 8 5 8 Q 9 8 7 4 Q 10 8 7 12 Q 4 14 5 20 M 5 8 Q 3 5 6 3 M 1 15 Q 4 14 3 11 M 8 17 L 9 15',
    divider('M 6 0 Q 20 -6 28 0 Q 39 4 52 -2 Q 48 4 36 4 M 13 0 Q 20 3 22 1', path(flame, gold)));

  const geo = preset("geo", "Hoàng Kim", ["#fff1bb", "#d6a048", "#805832"], "geo",
    crown('M 0 -31 L 7 -17 H 16 L 24 -9 V 8 L 16 17 H 7 L 0 30 L -7 17 H -16 L -24 8 V -9 L -16 -17 H -7 Z',
      'M -13 -12 H 13 L 19 -6 V 6 L 13 12 H -13 L -19 6 V -6 Z',
      'M 0 -28 L 4 -18 L 0 -14 L -4 -18 Z M 0 14 L 4 18 L 0 26 L -4 18 Z M -13 -8 H 13 V 8 H -13 Z M -7 -4 H 7 V 4 H -7 Z', ""),
    wheel(8, polygon(8, 55, 50.81, 0.0625),
      'M -10 -26 L -16 -36 L -12 -48 H 12 L 16 -36 L 10 -26 M -13 -31 H 13 M -11 -47 L 0 -50 L 11 -47',
      () => path('M -5 -5 H 5 V 5 H -5 Z M -2 -2 H 2 V 2 H -2 Z', line), "fret", 8.5),
    seal(path(polygon(4, 41, 28.99, 0), line) + path(polygon(4, 41, 28.99, 0.125), gold) +
      path(polygon(4, 22, 15.56, 0.125), line) + radial(8, () => move(0, -26, path(diamond(2.9, 5), gold)))),
    facade(path(masonry + ' M -74 12 V -41 H -51 V 12 M -69 12 V -36 H -56 V 12 M 74 12 V -41 H 51 V 12 M 69 12 V -36 H 56 V 12 M -43 12 V -34 L 0 -72 L 43 -34 V 12 M -36 12 V -30 L 0 -61 L 36 -30 V 12', "") +
      repeat(3, (i) => move(0, -41 + i * 17, mirror(move(9, 0,
        path(diamond(9, 9), "") + move(18, 0, path(diamond(9, 9), "")))))), "",
      lights([[28, 60], [152, 60], [90, 22]], diamond(2, 4))),
    'M 2 0 V 8 H 8 V 2 H 4 V 6 H 6 V 4 M 8 20 V 12 H 2 V 18 H 6 V 14 H 4 V 16 M 2 8 L 8 12',
    divider('M 6 0 H 12 V -3 H 25 V 3 H 16 V -1 H 21 M 26 0 H 54', path(diamond(4, 4), gold)));

  const dendro = preset("dendro", "Ngọc Lục", ["#f1fac3", "#86c66e", "#287b68"], "dendro",
    crown('M 0 27 Q -22 21 -29 0 Q -19 -2 -12 3 Q -25 -13 -18 -23 Q -7 -23 -4 -11 Q -8 -23 0 -30 Q 8 -23 4 -11 Q 7 -23 18 -23 Q 25 -13 12 3 Q 19 -2 29 0 Q 22 21 0 27 Z',
      'M 0 21 Q -18 14 -22 4 Q -10 5 -4 14 Q -16 0 -15 -17 Q -5 -13 0 10 Q 5 -13 15 -17 Q 16 0 4 14 Q 10 5 22 4 Q 18 14 0 21 Z',
      'M 0 23 V -25 M 0 18 Q -6 6 -15 -15 M 0 18 Q 6 6 15 -15 M 0 20 L -22 5 M 0 20 L 22 5', ""),
    wheel(10, polygon(20, 55, 52, 0),
      'M 0 -26 C -16 -27 -15 -42 -8 -46 Q -3 -50 0 -52 Q 3 -50 8 -46 C 15 -42 16 -27 0 -26 Z M -8 -28 Q -14 -34 -8 -37 M 8 -28 Q 14 -34 8 -37',
      () => path('M 0 5 C -10 -1 -5 -7 0 -3 C 5 -7 10 -1 0 5 Z M 0 4 V -2', line), "vine", 7),
    seal(circle(0, 0, 40, line) + circle(0, 0, 19, gold) +
      radial(6, () => circle(0, -19, 19, line)) + beads(12, 39)),
    facade(bays(53,
      'M -29 12 V -16 C -29 -34 -7 -35 0 -77 C 7 -35 29 -34 29 -16 V 12 M -21 12 V -16 Q -22 -28 0 -57 Q 22 -28 21 -16 V 12 M 0 -49 V 12',
      'M -18 5 V -17 Q -18 -27 0 -45 Q 18 -27 18 -17 V 5 M -13 5 V -14 Q -13 -25 0 -34 Q 13 -25 13 -14 V 5') + path(masonry, ""),
      move(90, 66, mirror(move(23, 0, path('M 0 37 Q -13 24 -5 12 Q 4 3 7 15 Q 8 24 3 23 M 0 29 Q 14 21 12 16', "")))),
      lights([[23, 44], [47, 37], [133, 37], [157, 44]], star)),
    'M 5 0 C 0 4 10 7 5 10 S 0 16 5 20 M 3 4 Q 0 5 1 9 Q 5 8 4 6 M 6 13 Q 10 11 9 8 Q 5 10 5 12 M 5 18 Q 9 18 9 15',
    divider('M 6 1 C 17 -6 21 5 34 0 S 48 -3 54 1 M 17 0 Q 20 -5 25 -4 Q 24 0 21 1 M 31 1 Q 36 5 42 3', path(leaf, gold)));

  const electro = preset("electro", "Tử Lôi", ["#f4dcff", "#a27adf", "#59439b"], "electro",
    crown('M -28 -27 L -15 -16 L -19 -12 L -12 -3 Q 0 -29 12 -3 L 19 -12 L 15 -16 L 28 -27 L 25 -7 L 21 -9 L 16 5 Q 18 17 0 28 Q -18 17 -16 5 L -21 -9 L -25 -7 Z',
      'M 0 -13 Q 15 -5 12 8 Q 10 17 0 22 Q -10 17 -12 8 Q -15 -5 0 -13 Z',
      'M -27 -24 L -21 -12 L -15 -4 M 27 -24 L 21 -12 L 15 -4 M -11 7 Q 0 25 11 7', move(0, 4, path(bolt, goldInk))),
    wheel(8, polygon(16, 55, 53.5, 0),
      'M 0 -26 C -19 -28 -18 -43 -7 -48 C 8 -55 19 -42 11 -34 C 6 -29 0 -32 2 -37 Q 9 -35 7 -40 M -11 -28 Q -18 -30 -16 -35',
      () => path(diamond(5.8, 6.5), gold) + path(bolt, ink), "rope", 8.1),
    seal(compass(8, 42, 16) + circle(0, 0, 23, gold) +
      radial(8, () => path('M -4 -30 L -9 -23 H -4 L -8 -17', line))),
    facade(path('M -78 -68 Q -52 -60 0 -62 Q 52 -60 78 -68 L 74 -59 Q 0 -47 -74 -59 Z M -62 -44 H 62 V -39 H -62 Z M -51 -56 L -56 12 H -46 L -42 -55 M 51 -56 L 56 12 H 46 L 42 -55 M -7 -54 H 7 V -44 H -7 Z' + masonry, ""),
      repeat(2, (row) => repeat(7, (index) => move(17 + index * 23 + row * 6, 92 + row * 12,
        path('M -10 0 A 10 10 0 0 1 10 0 M -7 0 A 7 7 0 0 1 7 0 M -4 0 A 4 4 0 0 1 4 0', "")))),
      lights([[25, 62], [91, 31], [155, 62]], diamond(1.7, 3))),
    'M 5 0 L 8 5 L 5 10 L 2 5 Z M 6 2 L 4 5 H 6 L 4 8 M 5 10 L 8 15 L 5 20 L 2 15 Z M 6 12 L 4 15 H 6 L 4 18',
    divider('M 7 0 H 15 L 18 -3 L 23 3 L 28 0 H 39 L 43 -2 L 46 0 H 54', path(bolt, gold)));

  const anemo = preset("anemo", "Phong Cầm", ["#dcfff2", "#79d4c2", "#4592a7"], "anemo",
    crown('M 0 26 Q -11 20 -18 15 Q -28 6 -31 -15 Q -20 -5 -11 -7 Q -8 -18 0 -26 Q 8 -18 11 -7 Q 20 -5 31 -15 Q 28 6 18 15 Q 11 20 0 26 Z',
      'M 0 17 Q -16 14 -25 -5 Q -14 1 -7 -1 Q -8 -10 0 -19 Q 8 -10 7 -1 Q 14 1 25 -5 Q 16 14 0 17 Z',
      'M -26 -7 Q -18 5 -9 6 M -22 4 Q -16 11 -8 12 M 26 -7 Q 18 5 9 6 M 22 4 Q 16 11 8 12',
      radial(4, () => path('M 0 1 Q -7 -3 0 -10 Q 7 -3 0 1 Z', detail))),
    wheel(8, polygon(24, 55, 53, 0.015),
      'M 0 -26 C -6 -32 -21 -33 -14 -46 Q -9 -52 8 -50 C 16 -49 19 -38 6 -34 Q 3 -33 0 -26 M -9 -33 Q -15 -41 -5 -46',
      () => path('M -6 0 H 1 C 7 0 6 -7 2 -5 Q 0 -4 2 -3 M -5 2 H 4 Q 8 3 5 5 M -3 -2 H 0', line), "wing", 8.4),
    seal(compass(4, 42, 15) + circle(0, 0, 25, line) +
      radial(4, () => path('M 0 -39 C 13 -31 15 -21 7 -18 Q 2 -16 3 -11', gold))),
    facade(bays(55, lancet(24, 82, 12) + lancet(17, 70, 12) +
      'M 0 -35 V 12 M -17 -11 Q -8 -35 0 -11 Q 8 -35 17 -11',
      lancet(14, 51, 5) + lancet(8, 40, 5)) + path(masonry, "") +
      move(0, -49, circle(0, 0, 12, "") + radial(4, () => path('M 0 0 Q -6 -5 0 -10 Q 6 -5 0 0', ""))),
      move(90, 49, mirror(move(65, 0, path(feather, "")))),
      lights([[18, 28], [62, 53], [118, 53], [162, 28]], star)),
    'M 2 0 Q 4 6 8 9 Q 7 2 2 0 M 3 2 L 7 8 M 8 10 Q 6 16 2 19 Q 3 12 8 10 M 7 13 L 3 18',
    divider('M 6 0 Q 18 -4 24 0 T 54 0 M 14 1 Q 26 6 34 1 M 31 0 Q 42 -5 48 -3', path(feather, gold)));

  const hydro = preset("hydro", "Thủy Triều", ["#e3fbff", "#70bce3", "#3156a5"], "cryo",
    crown('M -25 17 L -30 0 L -22 6 Q -28 -11 -14 -12 Q -5 -11 -5 -1 Q -12 -5 -12 3 Q -11 10 -4 9 Q -10 -8 0 -29 Q 10 -8 4 9 Q 11 10 12 3 Q 12 -5 5 -1 Q 5 -11 14 -12 Q 28 -11 22 6 L 30 0 L 25 17 L 12 23 H -12 Z',
      'M -20 16 L 0 12 L 20 16 L 11 20 H -11 Z M 0 -20 Q 6 -8 0 5 Q -6 -8 0 -20 Z',
      'M -25 15 H 25 M -17 12 Q -23 2 -19 -4 M 17 12 Q 23 2 19 -4', move(0, 13, path(drop, gold))),
    wheel(8, polygon(24, 55, 52.6, 0),
      'M -13 -26 V -32 H -16 V -42 H -12 Q -8 -51 0 -51 Q 8 -51 12 -42 H 16 V -32 H 13 V -26 M -9 -27 V -31 M 9 -27 V -31',
      () => path(drop, line) + circle(0, 2, 1.35, goldInk), "deco", 8.2),
    seal(path(polygon(48, 41, 38, 0), gold) + circle(0, 0, 35, line) +
      compass(8, 34, 11) + circle(0, 0, 18, gold)),
    facade(path(masonry, "") + bays(53,
      'M -34 12 V -41 H -30 V -52 H -24 V -63 H -16 V -72 H 16 V -63 H 24 V -52 H 30 V -41 H 34 V 12 M -23 12 V -41 A 23 23 0 0 1 23 -41 V 12 M -13 12 Q -13 -23 0 -38 Q 13 -23 13 12 M 0 -48 V 12',
      'M -16 5 V -24 A 16 16 0 0 1 16 -24 V 5 M -13 -17 H 13 M -13 -18 L 0 -31 L 13 -18 M 0 -31 V -18 M -6 -26 L -3 -18 M 6 -26 L 3 -18'),
      move(90, 99, path('M -22 0 Q -15 10 0 10 Q 15 10 22 0 Z M -29 13 H 29', "")),
      lights([[21, 73], [89, 23], [159, 73]], diamond(1.8, 4))),
    'M 1 8 Q 0 1 5 1 Q 10 1 9 8 Z M 5 2 V 8 M 2 3 L 4 8 M 8 3 L 6 8 M 1 18 Q 0 11 5 11 Q 10 11 9 18 Z M 5 12 V 18 M 2 13 L 4 18 M 8 13 L 6 18',
    divider('M 6 0 H 42 L 46 -2 H 54 M 13 2 H 38 M 20 4 H 34 M 8 -1 L 14 -4 H 25', path(drop, gold)));

  const sakura = preset("sakura", "Anh Đào", ["#fff0f5", "#e99dba", "#a55c8e"], "electro",
    crown('M 0 10 Q -17 5 -30 16 L -23 18 L -28 25 Q -14 24 0 18 Q 14 24 28 25 L 23 18 L 30 16 Q 17 5 0 10 Z',
      'M -24 19 Q -13 13 0 13 Q 13 13 24 19 Q 12 17 0 17 Q -12 17 -24 19 Z',
      'M -24 21 Q -13 17 0 15 Q 13 17 24 21',
      move(0, -4, radial(5, () => group('transform="scale(2.45)"',
        path(petal, crownOuter) + path('M 0 -1 Q -3 -4 -2 -7 L 0 -5 L 2 -7 Q 3 -4 0 -1 Z', crownInner))) +
        circle(0, 0, 3, goldInk))),
    wheel(8, polygon(32, 55, 53, 0),
      'M 0 -26 Q -12 -26 -14 -34 Q -19 -42 -11 -46 Q -6 -51 0 -48 Q 6 -51 11 -46 Q 19 -42 14 -34 Q 12 -26 0 -26 Z M -11 -29 Q -16 -26 -18 -31 M 11 -29 Q 16 -26 18 -31',
      () => blossom(0.62), "bell", 8),
    seal(radial(5, () => path('M 0 0 C -16 -12 -20 -26 -9 -39 L 0 -33 L 9 -39 C 20 -26 16 -12 0 0 Z', line)) +
      path(polygon(5, 34, 16, 0), gold) + circle(0, 0, 18, line)),
    facade(path(masonry, "") + bays(54,
      'M -36 12 V -46 H 36 V 12 M -30 12 V -40 H 30 V 12 M -20 -40 V 12 M -10 -40 V 12 M 0 -40 V 12 M 10 -40 V 12 M 20 -40 V 12 M -30 -28 H 30 M -30 -16 H 30 M -30 -4 H 30 M -43 -46 Q 0 -50 0 -65 Q 0 -50 43 -46',
      'M -13 5 V -30 H 13 V 5 M -7 -30 V 5 M 0 -30 V 5 M 7 -30 V 5 M -13 -18 H 13 M -13 -7 H 13'), "",
      [[25, 57, -38], [50, 32, 60], [130, 38, -49], [158, 77, 32]].map(([x, y, angle]) =>
        move(x, y, group(`transform="rotate(${angle}) scale(.56)"`, path(petal, "")))).join("")),
    'M 5 10 Q 0 8 1 4 L 3 5 L 4 2 Q 7 4 5 10 Q 10 8 9 4 L 7 5 L 6 2 Q 3 4 5 10 M 5 20 Q 0 18 1 14 L 3 15 L 4 12 Q 7 14 5 20 Q 10 18 9 14 L 7 15 L 6 12 Q 3 14 5 20 M 5 0 V 2 M 5 10 V 12',
    divider('M 7 0 Q 14 -4 22 0 Q 30 4 39 0 T 54 0 M 18 -1 Q 22 -5 27 -4 Q 26 -1 22 0', blossom(0.59)));

  const abyss = preset("abyss", "Ngân Hà", ["#ced7ff", "#7379ce", "#302b5b"], "abyss",
    crown('M 0 -29 L 7 -14 Q 17 -15 25 -25 Q 29 -4 16 8 Q 11 13 7 13 L 0 28 L -7 13 Q -11 13 -16 8 Q -29 -4 -25 -25 Q -17 -15 -7 -14 Z',
      'M 0 -19 L 10 0 L 0 19 L -10 0 Z M -22 -15 Q -24 -1 -13 5 Q -18 -3 -22 -15 Z M 22 -15 Q 24 -1 13 5 Q 18 -3 22 -15 Z',
      'M 0 -27 V -20 M 0 20 V 26 M -8 0 Q 0 -9 8 0 Q 0 9 -8 0 Z', circle(0, 0, 2.6, goldInk)),
    wheel(12, polygon(12, 55, 53.1, 0),
      'M -8 -26 L -10 -34 L -7 -47 L 0 -51 L 7 -47 L 10 -34 L 8 -26 M -9 -32 L 9 -32',
      (index) => orbit(6, 2.25, index * 15 - 30, line) + circle(0, 0, 2, ink) +
        circle(...point(4.6, index / 12), .75, goldInk), "degree", 6.5),
    seal(hexagram(41) + orbit(31, 18, -35, gold) + orbit(31, 18, 35, gold) +
      path('M -19 0 Q 0 -19 19 0 Q 0 19 -19 0 Z', line) + circle(0, 0, 6, gold) + beads(12, 40)),
    facade(path(masonry, "") + bays(53, lancet(31, 85, 12) + lancet(24, 72, 12) +
      'M -22 -13 Q 0 -54 22 -13 Q 0 18 -22 -13 Z',
      'M -13 5 L -7 -26 L 0 -62 L 7 -26 L 13 5 M -5 5 L 0 -40 L 5 5'),
      path('M 8 44 L 39 24 M 133 42 L 163 19 M 11 70 L 28 61 M 149 81 L 174 66', ""),
      lights([[39, 24], [162, 19], [28, 61], [174, 66], [90, 94]], star)),
    'M 2 0 L 7 4 L 4 10 L 8 15 L 2 20 M 5 4 H 9 M 7 2 V 6 M 2 10 H 6 M 4 8 V 12 M 6 15 H 10 M 8 13 V 17',
    divider('M 6 0 L 19 -3 L 31 2 L 44 -1 L 54 0 M 17 -3 H 21 M 19 -5 V -1 M 29 2 H 33 M 31 0 V 4', path(star, gold)));

  const celestia = preset("celestia", "Thiên Lý", ["#fffae9", "#ddd0aa", "#aba2cb"], "celestia",
    crown(polygon(12, 30, 15, 0),
      polygon(12, 23, 12, 0),
      'M -25 -4 Q -14 0 -7 9 Q -17 9 -24 3 M 25 -4 Q 14 0 7 9 Q 17 9 24 3',
      radial(3, () => path('M 0 11 C -14 7 -12 -8 0 -17 C 12 -8 14 7 0 11 Z', detail)) +
        path(diamond(3, 5), goldInk)),
    wheel(12, polygon(24, 55, 52.5, 0),
      'M 0 -26 Q -12 -29 -11 -36 Q -16 -43 -8 -46 Q -5 -46 -5 -48 Q 0 -55 5 -48 Q 5 -46 8 -46 Q 16 -43 11 -36 Q 12 -29 0 -26 Z M -8 -28 Q -13 -34 -9 -39 M 8 -28 Q 13 -34 9 -39',
      () => path(diamond(4.2, 5.5), gold) + path(polygon(4, 3, 0.95, 0), ink), "prism", 6.5),
    seal(radial(3, () => circle(0, -13, 28, line)) + circle(0, 0, 21, gold) +
      radial(12, () => move(0, -34, path(diamond(1.6, 3.7), gold)))),
    facade(bays(55, lancet(29, 79, 12) + lancet(22, 70, 12) +
      'M -21 -10 Q -8 -31 0 -10 Q 8 -31 21 -10 M 0 -24 V 12 M -36 12 H 36',
      'M -11 5 V -39 H 11 V 5 M -15 -39 H 15 V -44 H -15 Z M -15 5 H 15 M -7 -38 V 5 M 7 -38 V 5 M -13 10 H 13 M -8 14 H 8') +
      move(0, -43, circle(0, 0, 12, "") + radial(6, () => path('M 0 0 Q -7 -4 0 -11 Q 7 -4 0 0', ""))), "",
      lights([[20, 39], [55, 26], [125, 26], [160, 39]], diamond(2, 5))),
    'M 5 0 L 8 5 L 5 10 L 2 5 Z M 5 2 V 8 M 3 5 H 7 M 5 10 L 8 15 L 5 20 L 2 15 Z M 5 12 V 18 M 3 15 H 7',
    divider('M 6 0 H 13 L 19 -3 L 25 0 L 19 3 L 13 0 M 25 0 Q 35 -5 44 0 H 54 M 29 1 Q 35 5 43 1', path(diamond(4, 5), gold)));

  const solaris = preset("solaris", "Nhật Vũ", ["#fff7c8", "#efba59", "#b76b36"], "geo",
    crown(polygon(12, 29, 12, 0), polygon(12, 22, 10, 0),
      'M 0 -27 V 27 M -27 0 H 27',
      circle(0, 0, 12, crownOuter) + circle(0, 0, 8, crownInner) + sun(0.96) +
        radial(6, () => move(0, -19, path(diamond(1.7, 4), detail)))),
    wheel(8, polygon(32, 55, 53.5, 0),
      'M -10 -25 L -10 -30 L -17 -39 L -11 -39 L -12 -47 L -5 -43 L 0 -51 L 5 -43 L 12 -47 L 11 -39 L 17 -39 L 10 -30 L 10 -25',
      () => sun(1), "pearl", 8.1),
    seal(compass(16, 42, 23) + orbit(37, 18, 25, gold) + orbit(37, 18, -25, gold) + circle(0, 0, 18, line)),
    facade(path(masonry, "") + bays(53,
      'M -34 12 V -47 A 34 34 0 0 1 34 -47 V 12 M -26 12 V -46 A 26 26 0 0 1 26 -46 V 12 M -21 12 V -46 A 21 21 0 0 1 21 -46 V 12 M -39 -46 H -22 M 22 -46 H 39',
      'M -16 5 V -31 A 16 16 0 0 1 16 -31 V 5 M -10 5 V -31 A 10 10 0 0 1 10 -31 V 5') +
      path('M -85 -45 H -42 M 42 -45 H 85 M -78 -49 H -47 M 47 -49 H 78', "") +
      move(0, -44, sun(2.35)), "", lights([[24, 50], [58, 30], [122, 30], [156, 50]], diamond(2, 4))),
    'M 5 0 V 3 M 5 17 V 20 M 3 10 A 2 2 0 1 0 7 10 A 2 2 0 1 0 3 10 Z M 5 5 V 7 M 5 13 V 15 M 0 10 H 2 M 8 10 H 10 M 1 6 L 3 8 M 9 6 L 7 8 M 1 14 L 3 12 M 9 14 L 7 12',
    divider('M 7 0 H 18 L 23 -3 L 28 0 L 23 3 L 18 0 M 29 0 H 53 M 35 -2 H 48 M 35 2 H 48', sun(0.75)));

  function moonPhase(index) {
    if (index === 0 || index === 4) {
      return circle(0, 0, 4.7, index === 0 ? line : ink);
    }
    if (index === 2 || index === 6) {
      const sweep = index === 2 ? 1 : 0;
      return circle(0, 0, 4.7, line) + path(`M 0 -4.7 A 4.7 4.7 0 0 ${sweep} 0 4.7 Z`, ink);
    }
    const sweep = index < 4 ? 1 : 0;
    const curve = index === 1 || index === 7 ? sweep : 1 - sweep;
    return circle(0, 0, 4.7, line) +
      path(`M 0 -4.7 A 4.7 4.7 0 0 ${sweep} 0 4.7 A 2.5 4.7 0 0 ${curve} 0 -4.7 Z`, ink);
  }

  const lunar = preset("lunar", "Nguyệt Cung", ["#f1f8ff", "#b2c6ea", "#697cae"], "celestia",
    crown('M -26 -12 Q -14 0 -7 -5 Q -3 -11 0 -26 Q 3 -11 7 -5 Q 14 0 26 -12 Q 27 10 10 16 L 0 24 L -10 16 Q -27 10 -26 -12 Z',
      'M -22 -5 Q -15 6 -6 3 Q -5 11 -13 10 Q -22 7 -22 -5 Z M 22 -5 Q 15 6 6 3 Q 5 11 13 10 Q 22 7 22 -5 Z M 0 -17 Q -1 -5 7 1 Q -6 4 -6 -3 Q -4 -9 0 -17 Z',
      'M -20 9 Q -12 19 0 14 Q 12 19 20 9 M 0 17 V 24', move(0, 26, path(diamond(2.8, 4.5), crownOuter))),
    wheel(8, polygon(32, 55, 52, 0),
      'M 0 -26 Q -15 -25 -16 -37 Q -15 -47 0 -51 Q 15 -47 16 -37 Q 15 -25 0 -26 Z M -11 -28 Q -17 -28 -18 -34 M 11 -28 Q 17 -28 18 -34',
      moonPhase, "lace", 8.3),
    seal(compass(8, 42, 19) + circle(0, 0, 29, line) +
      radial(8, () => move(0, -34, group('transform="rotate(-25) scale(.61)"', path(crescent, gold)))) +
      circle(0, 0, 18, gold)),
    facade(bays(52, lancet(28, 89, 12) + lancet(21, 77, 12) +
      'M 0 -73 V -41 M -14 -22 V 12 M 14 -22 V 12 M -21 -20 Q -14 -36 -7 -20 M 7 -20 Q 14 -36 21 -20',
      lancet(17, 54, 5) + lancet(11, 43, 5) + 'M 0 -41 V -19 M -9 -13 L 0 -20 L 9 -13 L 0 -5 Z') + path(masonry, "") +
      move(0, -37, path(diamond(7, 10), "") + path(star, "") + path('M 0 10 V 24', "")),
      move(90, 40, mirror(move(73, 0, path('M 0 -9 V 8 M -4 13 L 0 8 L 4 13 L 0 18 Z', "")))),
      lights([[17, 53], [38, 94], [90, 101], [142, 94], [163, 53]], star)),
    'M 5 0 V 2 M 7 2 A 4 4 0 1 0 8 8 A 4 4 0 0 1 7 2 Z M 5 12 L 6 15 L 9 16 L 6 17 L 5 20 L 4 17 L 1 16 L 4 15 Z',
    divider('M 7 0 Q 17 -5 26 0 Q 36 4 47 0 H 54 M 12 0 Q 16 3 21 2 M 33 0 L 37 -3 L 41 0 L 37 3 Z', path(crescent, gold)));

  const PRESETS = Object.freeze([
    cryo, pyro, geo, dendro, electro, anemo, hydro, sakura, abyss, celestia, solaris, lunar
  ]);
  const PRESET_MAP = new Map(PRESETS.map((entry) => [entry.key, entry]));
  const getPreset = (key) => PRESET_MAP.get(key) || PRESET_MAP.get("cryo");

  window.PetitCardPresets = Object.freeze({ PRESETS, PRESET_MAP, getPreset });
})();
