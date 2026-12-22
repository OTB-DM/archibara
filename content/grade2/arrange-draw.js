// «Расстановки по правилам»: рисунки темы. Пустая клетка — '', искомое число — '?', закрытая клетка лабиринта — '#'.
// tools/arrange-tasks.mjs решает задачи по готовому рисунку: читает data-cell, data-node, data-line, data-part и места клеток.
// Надпись на экране шириной 320 не мельче 10 точек: ширина рисунка — не больше 18 размеров шрифта.

const MARKS = { '?': 'вопросительный знак', '': 'пусто', '#': 'закрыто', '−': 'минус', '+': 'плюс', '🐭': 'мышка', '🧀': 'сыр', '🔵': 'фишка', '⭐': 'звёздочка' };
const say = v => MARKS[v] ?? String(v);
const TONE = '#1f7a6d';
const svg = (w, h, kind, label, body) =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w + 40}px;display:block;margin:12px auto 0" data-${kind} role="img" aria-label="${label}"><g fill="currentColor" text-anchor="middle">${body}</g></svg>`;
const paint = v => (v === '?' ? 'fill="#f2b632" fill-opacity=".45"' : v === '#' ? 'fill="currentColor" fill-opacity=".7"' : `fill="${TONE}" fill-opacity="${v === '' ? '.08' : '.2'}"`);
const text = (x, y, size, v, data = '') => `<text${data && ` ${data}`} x="${x}" y="${y}" font-size="${size}" font-weight="700">${v}</text>`;

const ROWS = ['первый ряд', 'второй ряд', 'третий ряд', 'четвёртый ряд'];
const S = 42; // сторона клетки
const field = (rows, kind, title, over = '', under = '') => {
  const W = rows[0].length * S + 6;
  const body = rows
    .map((r, i) =>
      r
        .map((v, j) => `<rect x="${3 + j * S}" y="${3 + i * S}" width="${S}" height="${S}" ${paint(v)} stroke="currentColor" stroke-width="1.5"/>${text(3 + j * S + S / 2, 3 + i * S + S / 2 + 7, 20, v === '#' ? '' : v, `data-cell="${i} ${j}${v === '#' ? ' #' : ''}"`)}`)
        .join(''),
    )
    .join('');
  return svg(W, rows.length * S + 6, kind, `${title}: ${rows.map((r, i) => `${ROWS[i]} — ${r.map(say).join(', ')}`).join('; ')}.`, under + body + over);
};

/** Квадрат с числами. boxes — толстые линии делят его на четыре квадратика; diagonals — две пунктирные линии из угла в угол. */
export function square(rows, { boxes = false, diagonals = false } = {}) {
  const [a, m, b] = [3, 3 + (rows.length * S) / 2, 3 + rows.length * S];
  const thick = boxes ? `<path data-boxes d="M${m} ${a}V${b}M${a} ${m}H${b}M${a} ${a}H${b}V${b}H${a}z" fill="none" stroke="currentColor" stroke-width="5"/>` : '';
  // пунктир прерывается посередине клетки, чтобы не зачёркивать число
  const marks = rows.flatMap((_, i) => [[a + i * S, 1], [b - i * S, -1]].flatMap(([x, d]) => [`M${x} ${a + i * S}l${d * 12} 12`, `M${x + d * S} ${a + (i + 1) * S}l${d * -12} -12`]));
  const dashed = diagonals ? `<path data-diagonals d="${marks.join('')}" fill="none" stroke="#c0453f" stroke-width="3"/>` : '';
  const title = `Квадрат${boxes ? ', разделён на четыре квадратика' : ''}${diagonals ? ', проведены две линии из угла в угол' : ''}`;
  return field(rows, 'square', title, thick, dashed);
}

/** Лабиринт: '#' — закрытая клетка, 🐭 — старт, 🧀 — цель; в примере вместо них числа ходов. */
export const maze = rows => field(rows, 'maze', 'Лабиринт');

/** Поле 3 на 3 с фишкой 🔵 и целью ⭐; стрелка — пример хода буквой «Г»: две клетки вниз и одна вправо. */
export function hops(rows) {
  const c = k => 3 + k * S + S / 2;
  const arrow = `<path data-hop d="M${c(0)} ${c(0) + 15}V${c(2)}H${c(1) - 3}m-8 -7l8 7l-8 7" fill="none" stroke="#c0453f" stroke-width="3"/>`;
  return field(rows, 'hops', 'Поле, стрелка от фишки идёт на две клетки вниз и на одну вправо', arrow);
}

/** Полоска с клетками от 0 до last: лягушка на from, флажок над to. */
export function strip(last, from, to) {
  const C = 21;
  const x = i => 3 + i * C;
  const cells = Array.from({ length: last + 1 }, (_, i) => `<rect x="${x(i)}" y="27" width="${C}" height="28" ${paint(i === to ? '?' : i === from ? 0 : '')} stroke="currentColor" stroke-width="1.5"/>${text(x(i) + C / 2, 46.5, 15, i, 'data-cell')}`);
  const marks = text(x(from) + C / 2, 20, 17, '🐸', 'data-from') + text(x(to) + C / 2, 20, 17, '🚩', 'data-to');
  return svg((last + 1) * C + 6, 58, 'strip', `Полоска с клетками от 0 до ${last}: лягушка на клетке ${from}, флажок на клетке ${to}.`, cells.join('') + marks);
}

/** Ряд мест: names — кто стоит, seats — номера мест под ними. */
export function places(names, seats) {
  const W = 56;
  const body = names.map((v, i) => `<rect x="${3 + i * W}" y="4" width="${W - 4}" height="32" rx="7" ${paint(v)} stroke="currentColor" stroke-width="2"/>${text(3 + i * W + W / 2 - 2, 26, 16, v)}${text(3 + i * W + W / 2 - 2, 54, 15, seats[i])}`).join('');
  return svg(names.length * W + 2, 60, 'places', `Места: ${names.map((v, i) => `${seats[i]} — ${say(v)}`).join(', ')}.`, body);
}

/** Таблица с минусами: heads — столбцы, rows — [имя, знаки…]. */
export function table(heads, rows) {
  const [N, W, H] = [88, 46, 30];
  const x = j => 3 + N + j * W;
  const top = heads.map((h, j) => text(x(j) + W / 2, 22, 15, h)).join('');
  const body = rows
    .map(([name, ...marks], i) => {
      const y = 32 + i * H;
      return (
        text(3 + N / 2, y + 20, 15, name) +
        marks.map((v, j) => `<rect x="${x(j)}" y="${y}" width="${W}" height="${H}" ${paint(v === '+' ? '?' : '')} stroke="currentColor" stroke-width="1.5"/>${text(x(j) + W / 2, y + 22, 20, v)}`).join('')
      );
    })
    .join('');
  return svg(N + heads.length * W + 6, 36 + rows.length * H, 'table', `Таблица: ${rows.map(([name, ...marks]) => `${name}: ${marks.map((v, j) => `${heads[j]} — ${say(v)}`).join(', ')}`).join('; ')}.`, top + body);
}

const R = 20;
/** Кружки и линии: nodes — [x, y, надпись, цвет], lines — номера кружков, которые лежат на одной линии. */
export function scheme(w, h, nodes, lines) {
  const cut = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const p = (from, to) => `${Number((from[0] + ((to[0] - from[0]) * R) / d).toFixed(1))} ${Number((from[1] + ((to[1] - from[1]) * R) / d).toFixed(1))}`;
    return `M${p(a, b)}L${p(b, a)}`;
  };
  const links = lines.map(l => `<path data-line d="${l.slice(1).map((n, i) => cut(nodes[l[i]], nodes[n])).join('')}" fill="none" stroke="currentColor" stroke-width="2.5"/>`).join('');
  const dots = nodes.map(([x, y, v, color]) => `<circle cx="${x}" cy="${y}" r="${R}" ${color ? `fill="${color}" fill-opacity=".45"` : paint(v)} stroke="currentColor" stroke-width="2"/>${text(x, y + 7, 20, v, 'data-node')}`).join('');
  return svg(w, h, 'scheme', `Кружки. На одной линии: ${lines.map(l => l.map(i => say(nodes[i][2])).join(', ')).join('; ')}.`, links + dots);
}

/** Треугольник: шесть чисел по кругу, начиная с верхнего угла: угол, сторона, угол, сторона, угол, сторона. */
export function triangle(v) {
  const at = [[110, 23], [153, 93], [196, 163], [110, 163], [24, 163], [67, 93]];
  return scheme(220, 186, at.map((p, i) => [...p, v[i]]), [[0, 1, 2], [2, 3, 4], [4, 5, 0]]);
}

/** Крест: середина, слева, справа, сверху, снизу. */
export function cross([c, l, r, t, b]) {
  return scheme(190, 170, [[95, 85, c], [23, 85, l], [167, 85, r], [95, 23, t], [95, 147, b]], [[1, 0, 2], [3, 0, 4]]);
}

/** Три линии через общий кружок: середина и шесть кружков по кругу. */
export function star([c, ...v]) {
  const at = [[60, 23], [150, 23], [187, 100], [150, 177], [60, 177], [23, 100]];
  return scheme(210, 200, [[105, 100, c], ...at.map((p, i) => [...p, v[i]])], [[1, 0, 4], [2, 0, 5], [6, 0, 3]]);
}

/** Круг, а вокруг него кольцо из n частей. paints — буквы красок на частях: сначала середина, потом кольцо. */
export function ring(n, paints = []) {
  const COLORS = { К: '#d64545', С: '#3f6fb5', З: '#3f9b57', Ж: '#f2b632' };
  const [c, r, q] = [100, 40, 92];
  const p = (rad, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return `${(c + rad * Math.cos(a)).toFixed(1)} ${(c + rad * Math.sin(a)).toFixed(1)}`;
  };
  const fill = v => (v ? `fill="${COLORS[v]}" fill-opacity=".5"` : `fill="${TONE}" fill-opacity=".12"`);
  const parts = Array.from({ length: n }, (_, i) => `<path data-part d="M${p(r, i)}L${p(q, i)}A${q} ${q} 0 0 1 ${p(q, i + 1)}L${p(r, i + 1)}A${r} ${r} 0 0 0 ${p(r, i)}z" ${fill(paints[i + 1])} stroke="currentColor" stroke-width="2.5"/>`).join('');
  const letters = paints
    .map((v, i) => {
      if (!i) return text(c, c + 7, 20, v);
      const [x, y] = p(66, i - 0.5).split(' ').map(Number);
      return text(x, y + 7, 20, v);
    })
    .join('');
  const label = `Круг, вокруг него кольцо, частей в кольце: ${n}.${paints.length ? ` Краски: в середине ${paints[0]}, по кольцу ${paints.slice(1).join(', ')}.` : ''}`;
  return svg(200, 200, 'ring', label, `<circle data-middle cx="${c}" cy="${c}" r="${r}" ${fill(paints[0])} stroke="currentColor" stroke-width="2.5"/>${parts}${letters}`);
}
