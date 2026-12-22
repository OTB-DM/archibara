// «Взгляд и пространство»: рисунки. Каждый строится из короткого описания; пересчёт (tools/space-tasks.mjs) читает
// готовый SVG, а не это описание. Рисунок входит в условие: после выкладки он, как и числа задачи, не меняется.
// Все координаты — готовые числа, без transform, pattern и id: на странице бывает несколько рисунков сразу.
// Ширина — не больше 246: на экране 320 точек в пузыре условия 190, и клетка выходит не меньше 16 точек, надпись — 10.

import { esc } from '../../js/util.js';

const INK = '#3b4a54';
const M = 4; // поля рисунка
/** Заливка клеток: «#» — закрашенная, «.» — белая, «?» — дырка в узоре: серая клетка со знаком вопроса. Пробел — клетки нет. */
const FILL = { '#': '#8fd3a8', '.': '#fff', '?': '#c3ccd3' };
const MIRROR = '#c0392b';

export const r1 = n => Math.round(n * 10) / 10;
export const svg = (w, h, label, body) =>
  `<svg viewBox="0 0 ${r1(w)} ${r1(h)}" width="100%" style="max-width:${Math.ceil(w)}px;display:block;margin:12px auto 0" role="img" aria-label="${esc(label)}">${body}</svg>`;
export const text = (x, y, s, size = 18) =>
  `<text x="${r1(x)}" y="${r1(y)}" fill="${INK}" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-size="${size}" font-weight="700" text-anchor="middle" dominant-baseline="central">${s}</text>`;
export const line = (d, color = INK, width = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
export const rowsOf = s => s.split('/');

// ------------------------------------------------------------------ части рисунка: { w, h, body(x, y), l }

/** Фигура или узор на клетках. mirror: 'mid' — линия посередине, 'right' и 'bottom' — зеркало рядом с фигурой. */
export function cells(rows, s, { l, mirror = '' } = {}) {
  const w = Math.max(...rows.map(r => r.length)) * s;
  const h = rows.length * s;
  const body = (x, y) => {
    let out = '';
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (FILL[c]) out += `<rect x="${r1(x + i * s)}" y="${r1(y + j * s)}" width="${s}" height="${s}" fill="${FILL[c]}" stroke="${INK}" stroke-width="1.5"/>`;
        if (c === '?') out += text(x + (i + 0.5) * s, y + (j + 0.5) * s, c, 17);
      }),
    );
    if (mirror.includes('mid')) out += line(`M${r1(x + w / 2)} ${r1(y - 7)}V${r1(y + h + 7)}`, MIRROR, 4);
    if (mirror.includes('right')) out += line(`M${r1(x + w + 8)} ${r1(y - 4)}V${r1(y + h + 4)}`, MIRROR, 4);
    if (mirror.includes('bottom')) out += line(`M${r1(x - 4)} ${r1(y + h + 8)}H${r1(x + w + 4)}`, MIRROR, 4);
    return out;
  };
  return { w, h, body, l, pad: mirror ? 8 : 0 };
}

/** Знак в центре (x, y): круг, кольцо, квадрат, плюс, уголок-треугольник, стрелка. s — сторона места под знак. */
function mark(c, x, y, s) {
  const p = list => `<polygon points="${list.map(([a, b]) => `${r1(x + a * s)},${r1(y + b * s)}`).join(' ')}" fill="${INK}"/>`;
  if (c === '●') return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(s * 0.3)}" fill="${INK}"/>`;
  if (c === '○') return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(s * 0.27)}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  if (c === '■') return `<rect x="${r1(x - s * 0.27)}" y="${r1(y - s * 0.27)}" width="${r1(s * 0.54)}" height="${r1(s * 0.54)}" fill="${INK}"/>`;
  if (c === '+') return line(`M${r1(x - s * 0.3)} ${r1(y)}H${r1(x + s * 0.3)}M${r1(x)} ${r1(y - s * 0.3)}V${r1(y + s * 0.3)}`, INK, 3.5);
  const corner = { '◣': [[-1, -1], [-1, 1], [1, 1]], '◢': [[1, -1], [1, 1], [-1, 1]] }[c];
  if (corner) return p(corner.map(v => v.map(n => n * 0.3)));
  const turn = { '→': ([a, b]) => [a, b], '↓': ([a, b]) => [-b, a], '←': ([a, b]) => [-a, -b], '↑': ([a, b]) => [b, -a] }[c];
  return turn ? p([[0.36, 0], [0.04, -0.27], [0.04, -0.09], [-0.36, -0.09], [-0.36, 0.09], [0.04, 0.09], [0.04, 0.27]].map(turn)) : '';
}
/** Карточка со знаками. form: 'card' — одна карточка, 'rows' — каждый ряд на своей плашке, 'round' — пуговица, 'table' — клетки. */
export function card(rows, s, { l, form = 'card' } = {}) {
  const gap = form === 'rows' ? 4 : 0;
  const pad = form === 'round' ? s * 0.42 : 0;
  const w = rows[0].length * s + 2 * pad;
  const h = rows.length * s + (rows.length - 1) * gap + 2 * pad;
  const plate = (x, y, a, b) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(a)}" height="${r1(b)}" rx="6" fill="#fff8e6" stroke="${INK}" stroke-width="2"/>`;
  const body = (x, y) => {
    let out = '';
    if (form === 'round') out += `<circle cx="${r1(x + w / 2)}" cy="${r1(y + h / 2)}" r="${r1(w / 2)}" fill="#fff8e6" stroke="${INK}" stroke-width="2"/>`;
    else if (form === 'rows') out += rows.map((_, j) => plate(x, y + j * (s + gap), w, s)).join('');
    else out += plate(x, y, w, h);
    if (form === 'table') {
      let d = '';
      for (let i = 1; i < rows[0].length; i++) d += `M${r1(x + i * s)} ${r1(y)}V${r1(y + h)}`;
      for (let j = 1; j < rows.length; j++) d += `M${r1(x)} ${r1(y + j * s)}H${r1(x + w)}`;
      out += line(d, '#cbbf9f', 1);
    }
    rows.forEach((row, j) => [...row].forEach((c, i) => (out += mark(c, x + pad + (i + 0.5) * s, y + pad + (j + 0.5) * s + j * gap, s))));
    return out;
  };
  return { w, h, body, l, pad: 0 };
}

/** Части рисунка друг под другом: blocks — [{ items, cols }]. Буква стоит над своей фигурой, между блоками — тонкая линия. */
export function board(label, blocks, gap = 16) {
  const L = 24; // место под букву
  const size = blocks.map(({ items, cols }) => {
    const cw = Math.max(...items.map(i => i.w + 2 * i.pad));
    const n = Math.min(cols, items.length);
    return { cw, w: n * cw + (n - 1) * gap };
  });
  const W = Math.max(...size.map(b => b.w)) + 2 * M;
  let y = M;
  let out = '';
  blocks.forEach(({ items, cols }, k) => {
    const { cw } = size[k];
    if (k) {
      out += line(`M${M} ${r1(y + 6)}H${r1(W - M)}`, '#d5dbe0', 1);
      y += 12;
    }
    for (let i = 0; i < items.length; i += cols) {
      const row = items.slice(i, i + cols);
      const left = (W - row.length * cw - (row.length - 1) * gap) / 2;
      const top = row.some(x => x.l) ? L : 0;
      const pad = Math.max(...row.map(x => x.pad));
      row.forEach((it, j) => {
        const x = left + j * (cw + gap) + (cw - it.w) / 2;
        out += `<g>${it.l ? text(x + it.w / 2, y + L / 2, it.l) : ''}${it.body(x, y + top + pad)}</g>`;
      });
      y += top + 2 * pad + Math.max(...row.map(x => x.h)) + 8;
    }
  });
  return svg(W, y - 8 + M, label, out);
}

const LETTERS = [...'АБВГДЕ'];
/** Образец сверху (можно без него), ниже фигуры под буквами. Строки фигур — через «/». */
export function shapes(label, list, { sample, s = 24, cols = 2, mirror, letters = LETTERS, parts = [] } = {}) {
  const blocks = [];
  if (sample) blocks.push({ items: [cells(rowsOf(sample), s, { mirror })], cols: 1 });
  if (parts.length) blocks.push({ items: parts.map(p => cells(rowsOf(p), s)), cols: parts.length });
  if (list.length) blocks.push({ items: list.map((g, i) => cells(rowsOf(g), s, { l: letters[i] })), cols });
  return board(label, blocks);
}
/** То же для карточек со знаками. */
export function cards(label, list, { samples = [], s = 26, form, cols = 2 } = {}) {
  const blocks = [];
  if (samples.length) blocks.push({ items: samples.map(g => card(rowsOf(g), s, { form })), cols: samples.length });
  if (list.length) blocks.push({ items: list.map((g, i) => card(rowsOf(g), s, { form, l: LETTERS[i] })), cols });
  return board(label, blocks);
}

// ------------------------------------------------------------------ варежки, полоски, стена

/** Варежки: [сторона большого пальца — «п» или «л», узор — «п» полоски, «т» точки, «к» клетка, «з» звёзды]. */
export function mittens(label, list) {
  const W = 50;
  const H = 62;
  const one = ([side, kind]) => ({
    w: W,
    h: H - 4,
    pad: 0,
    body: (x, y) => {
      const f = v => r1(side === 'п' ? x + v : x + W - v);
      const v = n => r1(y + n);
      let mk = '';
      if (kind === 'п') mk = [20, 28, 36].map(n => line(`M${f(5)} ${v(n)}H${f(33)}`, INK, 3.5)).join('');
      if (kind === 'т') mk = [[12, 18], [26, 18], [19, 28], [12, 38], [26, 38]].map(([a, b]) => `<circle cx="${f(a)}" cy="${v(b)}" r="3.6" fill="${INK}"/>`).join('');
      if (kind === 'к') mk = line(`M${f(14)} ${v(6)}V${v(44)}M${f(24)} ${v(6)}V${v(44)}M${f(5)} ${v(20)}H${f(33)}M${f(5)} ${v(32)}H${f(33)}`);
      if (kind === 'з')
        mk = [17, 35]
          .map(cy => {
            const pts = Array.from({ length: 10 }, (_, n) => {
              const a = (n * Math.PI) / 5 - Math.PI / 2;
              const R = n % 2 ? 3 : 7;
              return `${r1(f(19) + R * Math.cos(a))},${r1(y + cy + R * Math.sin(a))}`;
            });
            return `<polygon points="${pts.join(' ')}" fill="${INK}"/>`;
          })
          .join('');
      const glove = `M${f(4)} ${v(46)}V${v(16)}Q${f(4)} ${v(2)} ${f(19)} ${v(2)}Q${f(34)} ${v(2)} ${f(34)} ${v(16)}V${v(26)}Q${f(40)} ${v(18)} ${f(45)} ${v(22)}Q${f(49)} ${v(27)} ${f(34)} ${v(42)}V${v(46)}Z`;
      return `<path d="${glove}" fill="#f7e3b5" stroke="${INK}" stroke-width="2"/>${mk}<rect x="${Math.min(f(3), f(35))}" y="${v(46)}" width="32" height="12" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    },
  });
  return board(label, [{ items: list.map(one), cols: 4 }], 6);
}

/** Лист бумаги, из-под которого торчат концы полосок: номера мест слева, справа, сверху и снизу. Самих полосок на рисунке нет. */
export function covered(label, { left, right, top, bottom }) {
  const [x0, y0, W, H, len] = [40, 40, 150, 150, 32];
  const X = i => x0 + i * 30;
  const Y = i => y0 + i * 25;
  const end = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f4b942" stroke="${INK}" stroke-width="1.5"/>`;
  const out = [
    ...left.map(i => end(x0 - len, Y(i) - 6, len, 12)),
    ...right.map(i => end(x0 + W, Y(i) - 6, len, 12)),
    ...top.map(i => end(X(i) - 6, y0 - len, 12, len)),
    ...bottom.map(i => end(X(i) - 6, y0 + H, 12, len)),
    `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#eef2f5" stroke="${INK}" stroke-width="2.5"/>`,
  ];
  return svg(230, 230, label, out.join(''));
}

/** Полоска из n клеток с номерами, посередине зеркало, над клеткой bug — жук. */
export function mirrorStrip(label, n, bug) {
  const s = 20;
  let out = '';
  for (let i = 1; i <= n; i++) out += `<rect x="${3 + (i - 1) * s}" y="24" width="${s}" height="28" fill="#fff" stroke="${INK}" stroke-width="1"/>${text(3 + (i - 0.5) * s, 38, i, 14)}`;
  return svg(n * s + 6, 60, label, `${out}${line(`M${3 + (n / 2) * s} 6V58`, MIRROR, 4)}${text(3 + (bug - 0.5) * s, 12, '🐞', 15)}`);
}

/** Кирпичная стена: в строках «#» — половинка места, где кирпича нет. Кладка со сдвигом: в чётных рядах по краям половинки. */
export function wall(label, holes) {
  const s = 26;
  const h = 22;
  const W = holes[0].length;
  let out = `<rect x="3" y="3" width="${W * s}" height="${holes.length * h}" fill="#f4f6f8" stroke="${INK}" stroke-width="2"/>`;
  holes.forEach((row, y) => {
    for (let x = 0; x < W; ) {
      const n = y % 2 && (x === 0 || x === W - 1) ? 1 : 2;
      if (row[x] !== '#') out += `<rect x="${3 + x * s}" y="${3 + y * h}" width="${n * s}" height="${h}" fill="#e0a27f" stroke="${INK}" stroke-width="2"/>`;
      x += n;
    }
  });
  return svg(W * s + 6, holes.length * h + 6, label, out);
}

// ------------------------------------------------------------------ листы, кольца, верёвки

const SHEET = { А: '#ffe6a0', Б: '#8fd3a8', В: '#bcd4f5', Г: '#f3c1b8', Д: '#d9c6ee' };
/** Штриховка листа — обычные линии от края до края: у каждого листа своя, чтобы отличать не только по цвету. */
function hatch(l, x, y, a) {
  const step = 10;
  const d = [];
  for (let t = step; t < a; t += step) {
    if (l === 'Б') d.push(`M${x} ${y + t}H${x + a}`);
    if (l === 'В') d.push(`M${x + t} ${y}V${y + a}`);
    if (l === 'Г') d.push(`M${x + t} ${y}L${x} ${y + t}`, `M${x + a} ${y + t}L${x + t} ${y + a}`);
    if (l === 'Д') d.push(`M${x + t} ${y}L${x + a} ${y + a - t}`, `M${x} ${y + t}L${x + a - t} ${y + a}`);
  }
  if (l === 'Г') d.push(`M${x + a} ${y}L${x} ${y + a}`);
  if (l === 'Д') d.push(`M${x} ${y}L${x + a} ${y + a}`);
  return d.length ? `<path d="${d.join('')}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity="0.35"/>` : '';
}
/** Фигура, сложенная из деталей: в строках — номер детали. Только для разборов. */
export function tiled(label, rows, s = 26) {
  let out = '';
  rowsOf(rows).forEach((row, y) =>
    [...row].forEach((c, x) => {
      const fill = [SHEET.А, SHEET.Б, SHEET.В, SHEET.Г][c - 1];
      if (fill) out += `<rect x="${M + x * s}" y="${M + y * s}" width="${s}" height="${s}" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>${text(M + (x + 0.5) * s, M + (y + 0.5) * s, c, 14)}`;
    }),
  );
  return svg(rowsOf(rows)[0].length * s + 2 * M, rowsOf(rows).length * s + 2 * M, label, out);
}
/** Квадратные листы n × n клеток: pos — { буква: [x, y] }, order — снизу вверх. Буква — в видимой части своего листа. */
export function sheets(label, pos, order, n = 3) {
  const s = 30;
  const W = Math.max(...Object.values(pos).map(p => p[0])) + n;
  const H = Math.max(...Object.values(pos).map(p => p[1])) + n;
  const top = new Map();
  let out = '';
  for (const l of order) {
    const [x, y] = pos[l];
    const [px, py] = [M + x * s, M + y * s];
    out += `<rect x="${px}" y="${py}" width="${n * s}" height="${n * s}" fill="${SHEET[l]}"/>${hatch(l, px, py, n * s)}<rect x="${px}" y="${py}" width="${n * s}" height="${n * s}" fill="none" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) top.set(`${x + i},${y + j}`, l);
  }
  for (const l of order) {
    const seen = [...top].filter(([, v]) => v === l).map(([k]) => k.split(',').map(Number));
    const mid = [0, 1].map(k => seen.reduce((a, c) => a + c[k], 0) / seen.length);
    const far = c => Math.hypot(c[0] - mid[0], c[1] - mid[1]);
    const [x, y] = seen.sort((a, b) => far(a) - far(b) || a[1] - b[1] || a[0] - b[0])[0];
    out += text(M + (x + 0.5) * s, M + (y + 0.5) * s, l, 20);
  }
  return svg(W * s + 2 * M, H * s + 2 * M, label, out);
}

const RING = ['#c0392b', '#2463c4', '#8a5a00', '#1f7a6d', '#8a4fa3', '#3b4a54'];
/**
 * Верёвочные кольца: list — { буква: [x, y, радиус] }; cross — ['АБ', 'АБ']: пара и кто сверху в двух местах, где кольца
 * пересекаются (сначала верхнее место). Нижнее кольцо у перекрёстка разорвано. tag — где буква: 'above' — над кольцом,
 * { буква: угол } — в кружке на самом кольце.
 */
export function rings(label, W, H, list, cross, { width = 6, gap = 7, tag = 'above', size = 16 } = {}) {
  const gaps = {};
  for (const [pair, over] of cross) {
    const [a, b] = pair;
    const [x, y, R] = list[a];
    const [u, v, Q] = list[b];
    const d = Math.hypot(u - x, v - y);
    const t = (d * d + R * R - Q * Q) / (2 * d);
    const h = Math.sqrt(R * R - t * t);
    const [ex, ey] = [(u - x) / d, (v - y) / d];
    const at = [[x + ex * t - ey * h, y + ey * t + ex * h], [x + ex * t + ey * h, y + ey * t - ex * h]].sort((p, q) => p[1] - q[1]);
    [...over].forEach((up, i) => {
      const down = up === a ? b : a;
      (gaps[down] ??= []).push(Math.atan2(at[i][1] - list[down][1], at[i][0] - list[down][0]));
    });
  }
  let out = '';
  Object.entries(list).forEach(([l, [x, y, R]], i) => {
    const cut = (gaps[l] ?? []).map(a => (a + 2 * Math.PI) % (2 * Math.PI)).sort((p, q) => p - q);
    const P = a => `${r1(x + R * Math.cos(a))} ${r1(y + R * Math.sin(a))}`;
    const e = gap / R;
    const arcs = cut.map((a, k) => {
      const [s, f] = [a + e, (cut[k + 1] ?? cut[0] + 2 * Math.PI) - e];
      return `M${P(s)}A${R} ${R} 0 ${f - s > Math.PI ? 1 : 0} 1 ${P(f)}`;
    });
    const whole = `M${P(0)}A${R} ${R} 0 1 1 ${P(Math.PI)}A${R} ${R} 0 1 1 ${P(0)}`;
    out += line(arcs.join('') || whole, RING[i], width);
  });
  for (const [l, [x, y, R]] of Object.entries(list)) {
    if (tag === 'above') {
      out += text(x, y - R - 11, l, size);
      continue;
    }
    const a = (tag[l] * Math.PI) / 180;
    const [px, py] = [x + R * Math.cos(a), y + R * Math.sin(a)];
    out += `<circle cx="${r1(px)}" cy="${r1(py)}" r="11" fill="#fff" stroke="${INK}" stroke-width="1.5"/>${text(px, py, l, size)}`;
  }
  return svg(W, H, label, out);
}

/** Петля с тремя перекрёстками: точки линии и места, где она встречает сама себя, по порядку от начала верёвки. */
let loop = null;
function loopLine() {
  if (loop) return loop;
  const at = t => [Math.sin(t) + 2 * Math.sin(2 * t), 2 * Math.cos(2 * t) - Math.cos(t)];
  const [a, b] = [Math.PI + 0.5, 3 * Math.PI - 0.5];
  const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const pts = [];
  for (let i = 0; i < 12; i++) pts.push(mix([1.1, 4.1], at(a), i / 12));
  for (let i = 0; i <= 150; i++) pts.push(at(a + ((b - a) * i) / 150));
  for (let i = 1; i <= 12; i++) pts.push(mix(at(b), [-1.1, 4.1], i / 12));
  const cross = [];
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = i + 2; j < pts.length - 1; j++) {
      const [p, q, u, v] = [pts[i], pts[i + 1], pts[j], pts[j + 1]];
      const den = (q[0] - p[0]) * (v[1] - u[1]) - (q[1] - p[1]) * (v[0] - u[0]);
      if (!den) continue;
      const t = ((u[0] - p[0]) * (v[1] - u[1]) - (u[1] - p[1]) * (v[0] - u[0])) / den;
      const s = ((u[0] - p[0]) * (q[1] - p[1]) - (u[1] - p[1]) * (q[0] - p[0])) / den;
      if (t >= 0 && t < 1 && s >= 0 && s < 1) cross.push({ i, j, p: mix(p, q, t) });
    }
  return (loop = { pts, cross: cross.sort((p, q) => p.i - q.i) });
}
/** Верёвки одной формы: в строке — «в» или «н»: проходит ли верёвка перекрёсток в первый раз сверху или снизу. */
export function ropes(label, list) {
  const k = 17;
  const [w, h] = [5.7 * k, 6.9 * k];
  const { pts, cross } = loopLine();
  let out = '';
  list.forEach((over, n) => {
    const ox = M + w / 2 + (n % 2) * (w + 10);
    const oy = M + 2.7 * k + Math.floor(n / 2) * (h + 8);
    const cut = cross.map((c, i) => ({ i: over[i] === 'в' ? c.j : c.i, p: c.p }));
    let d = '';
    let on = false;
    pts.forEach((p, i) => {
      const hidden = cut.some(c => Math.abs(i - c.i) < 20 && Math.hypot(p[0] - c.p[0], p[1] - c.p[1]) * k < 9);
      if (!hidden) d += `${on ? 'L' : 'M'}${r1(ox + p[0] * k)} ${r1(oy + p[1] * k)}`;
      on = !hidden;
    });
    out += `<g>${line(d, '#8a5a00', 6)}${text(ox, oy + 3.75 * k, LETTERS[n], 20)}</g>`;
  });
  return svg(2 * w + 18, 2 * h + 14, label, out);
}
