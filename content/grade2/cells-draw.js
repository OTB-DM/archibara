// «Клетки и фигуры»: рисунки. Каждый строится из одного описания; пересчёт (tools/cells-tasks.mjs) читает готовый SVG,
// а не это описание. Рисунок входит в условие: после выкладки он, как и числа задачи, не меняется.
// В ряд — не больше 9 клеток вместе с промежутками: на экране 320 точек сторона клетки тогда не меньше 18.

import { esc } from '../../js/util.js';

export const S = 40; // сторона клетки
const M = 4; // поля рисунка
const INK = '#3b4a54';
/** Заливка клеток: «#» — закрашено, «o» — закрашено темнее, «x» — закрыто, «.» — белая клетка. */
export const FILL = { '#': '#8fd3a8', o: '#2f7d4f', x: '#c98b5a', '.': '#fff' };
/** Цвета линий: пути А, Б, В и линия разреза. */
export const LINES = ['#d1495b', '#2463c4', '#8a5a00'];
/** Грани кубиков: верх, левая и правая. */
export const CUBE = { top: '#ffe6a0', left: '#f4b942', right: '#c98412' };
/** Кубики: шаг по x и y на экране и высота кубика (ровно две ступеньки по y — так рисунок изометрический). */
export const ISO = { dx: 32, dy: 18, ox: 100, oy: 112 };

const r1 = n => Math.round(n * 10) / 10;
const svg = (w, h, label, body, data = '') =>
  `<svg viewBox="0 0 ${r1(w)} ${r1(h)}" width="100%" style="max-width:${Math.ceil(w)}px;display:block;margin:12px auto 0"${data} role="img" aria-label="${esc(label)}">${body}</svg>`;
const text = (x, y, s, size = 18, fill = INK) =>
  `<text x="${r1(x)}" y="${r1(y)}" fill="${fill}" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-size="${size}" font-weight="700" text-anchor="middle" dominant-baseline="central">${s}</text>`;

/** Половинка клетки: буква — где у закрашенного треугольника прямой угол. a — слева внизу, b — справа внизу,
 *  c — слева вверху, d — справа вверху. */
const HALF = { a: [[0, 0], [1, 1], [0, 1]], b: [[1, 0], [1, 1], [0, 1]], c: [[0, 0], [1, 0], [0, 1]], d: [[0, 0], [1, 0], [1, 1]] };
const FULL = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Фигура: rows — строки; пробел — клетки нет. numbers — номера в закрашенных клетках по порядку чтения. */
function shape(rows, ox, oy, { numbers = false } = {}) {
  const at = (x, y) => [ox + x * S, oy + y * S];
  let cells = '';
  let labels = '';
  let no = 0;
  const border = new Map();
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ' ') return;
      const [px, py] = at(x, y);
      cells += `<rect x="${px}" y="${py}" width="${S}" height="${S}" fill="${FILL[HALF[ch] ? '.' : ch]}" stroke="${ch === 'x' ? FILL.x : INK}" stroke-width="1.5"/>`;
      if (HALF[ch]) cells += `<polygon points="${HALF[ch].map(([dx, dy]) => at(x + dx, y + dy).join(',')).join(' ')}" fill="${FILL['#']}"/>`;
      if (ch === '.') return;
      if (numbers) labels += text(px + S / 2, py + S / 2 + 1, ++no);
      const corners = HALF[ch] ?? FULL;
      corners.forEach(([dx, dy], i) => {
        const [ex, ey] = corners[(i + 1) % corners.length];
        const ends = [at(x + dx, y + dy), at(x + ex, y + ey)].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        const key = ends.join('|');
        border.set(key, border.has(key) ? null : ends);
      });
    }),
  );
  const outline = [...border.values()].filter(Boolean).map(([p, q]) => `M${p.join(' ')}L${q.join(' ')}`).join('');
  return cells + `<path d="${outline}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` + labels;
}

const size = rows => [Math.max(...rows.map(r => r.length)), rows.length];

/** Одна фигура. what — что нарисовано, словами; в подписи нет чисел, чтобы она не называла ответ. */
export function field(rows, what, opts = {}) {
  const [w, h] = size(rows);
  return svg(w * S + 2 * M, h * S + 2 * M, `Рисунок: ${what}.`, shape(rows, M, M, opts));
}

/** План постройки — вид сверху: в клетке число кубиков в столбике, пустая клетка — столбика нет. */
export function plan(heights, what) {
  const rows = heights.map(r => '.'.repeat(r.length));
  const nums = heights.flatMap((r, y) => r.map((h, x) => (h ? text(M + x * S + S / 2, M + y * S + S / 2 + 1, h, 22) : ''))).join('');
  return svg(rows[0].length * S + 2 * M, rows.length * S + 2 * M, `Рисунок: ${what}.`, shape(rows, M, M) + nums);
}

/**
 * Несколько фигур: items — [{ rows, label?, cut?, numbers? }]. Фигура без подписи стоит на своей строке, фигуры
 * с подписью — в ряд, пока вместе с промежутками помещаются 9 клеток. cut — линия разреза: узлы сетки от угла фигуры.
 */
export function gallery(items, what) {
  const placed = [];
  let [x, y, tall, wide] = [0, 0, 0, 0];
  const down = () => {
    y += tall;
    [x, tall] = [0, 0];
  };
  for (const it of items) {
    const [w, h] = size(it.rows);
    if (x && (!it.label || x + w > 9)) down();
    const top = it.label ? 0.8 : 0;
    placed.push({ ...it, x, y: y + top, w });
    wide = Math.max(wide, x + w);
    x += w + 1;
    tall = Math.max(tall, h + top + 0.4);
    if (!it.label) down();
  }
  down();
  const body = placed
    .map(it => {
      const [ox, oy] = [M + it.x * S, M + it.y * S];
      const cut = it.cut ? `<path d="M${it.cut.map(([a, b]) => `${ox + a * S} ${oy + b * S}`).join('L')}" fill="none" stroke="${LINES[0]}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` : '';
      const head = it.label ? text(ox + (it.w * S) / 2, oy - 0.4 * S, it.label, 22) : '';
      return `<g>${head}${shape(it.rows, ox, oy, it)}${cut}</g>`;
    })
    .join('');
  return svg(wide * S + 2 * M, (y - 0.4) * S + 2 * M, `Рисунок: ${what}.`, body);
}

/** Ломаные по линиям сетки w × h: lines — [[узлы]]; буква пути — слева от его начала. */
export function tracks(w, h, lines, what) {
  const [ox, oy] = [M + 0.8 * S, M + 0.3 * S];
  const at = ([x, y]) => `${ox + x * S} ${oy + y * S}`;
  let net = '';
  for (let x = 0; x <= w; x++) net += `M${at([x, 0])}L${at([x, h])}`;
  for (let y = 0; y <= h; y++) net += `M${at([0, y])}L${at([w, y])}`;
  const body = lines
    .map(
      (pts, i) =>
        `<path d="M${pts.map(at).join('L')}" fill="none" stroke="${LINES[i]}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` +
        text(M + 0.35 * S, oy + pts[0][1] * S, 'АБВ'[i], 22, LINES[i]),
    )
    .join('');
  return svg((w + 0.8) * S + 2 * M + 4, (h + 0.6) * S + 2 * M, `Рисунок: ${what}.`, `<path d="${net}" fill="none" stroke="#c3ccd2" stroke-width="1.5"/>${body}`);
}

/** Треугольник, из верхней вершины которого к основанию проведены ещё n отрезков. */
export function fan(n, what) {
  const [top, left, base, width] = [12, 12, 172, 280];
  const apex = left + width * 0.42;
  const lines = Array.from({ length: n + 2 }, (_, i) => `M${r1(apex)} ${top}L${r1(left + (width * i) / (n + 1))} ${base}`).join('');
  return svg(width + 24, base + 12, `Рисунок: ${what}.`, `<path d="${lines}M${left} ${base}L${left + width} ${base}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
}

/** Лесенка: столбики не растут к зрителю — ни вправо вниз, ни влево вниз. Только такие рисунки читаются однозначно. */
export const isStairs = hs => hs.every((row, y) => row.every((h, x) => h >= (row[x + 1] ?? 0) && h >= (hs[y + 1]?.[x] ?? 0)));

/**
 * Постройка из кубиков на основании не больше 3 × 3, столбики не выше 3. heights[y][x] — высота столбика; дальний угол —
 * [0][0], x растёт вправо вниз, y — влево вниз. Холст один для всех построек: угол [0][0] на земле всегда в одной точке.
 * Рисуются грани, к которым не приставлен другой кубик; у лесенки все они видны.
 */
export function cubes(heights, what) {
  if (!isStairs(heights) || heights.length > 3 || heights.some(r => r.length > 3 || r.some(h => h > 3))) throw new Error('cubes: не лесенка или больше 3 × 3 × 3');
  const { dx, dy, ox, oy } = ISO;
  const p = (x, y, z) => `${ox + (x - y) * dx},${oy + (x + y - 2 * z) * dy}`;
  const has = (x, y, z) => z < (heights[y]?.[x] ?? 0);
  let body = '';
  const face = (fill, pts) => (body += `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);
  heights.forEach((row, y) =>
    row.forEach((h, x) => {
      for (let z = 0; z < h; z++) {
        if (!has(x, y, z + 1)) face(CUBE.top, [p(x, y, z + 1), p(x + 1, y, z + 1), p(x + 1, y + 1, z + 1), p(x, y + 1, z + 1)]);
        if (!has(x, y + 1, z)) face(CUBE.left, [p(x, y + 1, z), p(x + 1, y + 1, z), p(x + 1, y + 1, z + 1), p(x, y + 1, z + 1)]);
        if (!has(x + 1, y, z)) face(CUBE.right, [p(x + 1, y, z), p(x + 1, y + 1, z), p(x + 1, y + 1, z + 1), p(x + 1, y, z + 1)]);
      }
    }),
  );
  return svg(2 * ox, oy + 6 * dy + M, `Рисунок: ${what}.`, body);
}
