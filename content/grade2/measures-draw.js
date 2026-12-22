// «Время, деньги и меры»: рисунки — часы, монеты, лист календаря, ленты внахлёст. Пересчёт (tools/measures-tasks.mjs)
// читает готовый SVG: время — по углам стрелок. Рисунок входит в условие и после выкладки не меняется.
// Ширина — не больше 246, без transform и id: правила те же, что в space-draw.js.
// Числа на рисунке проверка считает словами условия (предел 50), поэтому на маленьких часах их только четыре.

import { board, line, r1, svg, text } from './space-draw.js';

const INK = '#3b4a54';
const LONG = '#2463c4'; // минутная стрелка
const at = (cx, cy, r, deg) => [r1(cx + r * Math.sin((deg * Math.PI) / 180)), r1(cy - r * Math.cos((deg * Math.PI) / 180))];

/**
 * Часы. time — [часы, минуты] или null: циферблат без стрелок. face: 'all' — все двенадцать чисел, 'four' — 12, 3, 6 и 9,
 * 'star' — без чисел, вместо двенадцати звёздочка. twins — стрелки одной длины и толщины, какая часовая, не видно.
 */
export function clock(time, { R = 82, face = 'all', twins = false, l } = {}) {
  const body = (x, y) => {
    const [cx, cy] = [x + R, y + R];
    const big = R > 60;
    let out = `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${R - 2}" fill="#fffdf5" stroke="${INK}" stroke-width="4"/>`;
    for (let i = 0; i < 12; i++) {
      const a = at(cx, cy, R - 5, i * 30);
      const b = at(cx, cy, R - (face === 'star' ? 17 : big ? (i % 3 ? 10 : 12) : 9), i * 30);
      if (!(face === 'star' && !i)) out += line(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, INK, face === 'star' ? 4 : 2.5);
      const n = i || 12;
      const [tx, ty] = at(cx, cy, R * (big ? 0.74 : 0.68), i * 30);
      if (face === 'all' || (face === 'four' && i % 3 === 0)) out += text(tx, ty, n, big ? 18 : 14);
    }
    if (face === 'star') {
      const [sx, sy] = [cx, cy - R + 15];
      const pts = Array.from({ length: 10 }, (_, i) => at(sx, sy, i % 2 ? 4 : 10, i * 36).join(','));
      out += `<polygon points="${pts.join(' ')}" fill="#e08a00"/>`;
    }
    if (time) {
      const [h, m] = time; // стрелки кончаются перед числами: число под стрелкой не прочесть
      const hand = (r, deg, color, width) => {
        const [px, py] = at(cx, cy, r, deg);
        return `<path d="M${r1(cx)} ${r1(cy)}L${px} ${py}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
      };
      const [short, long] = [(h % 12) * 30 + m / 2, m * 6];
      const minute = hand(R * (face === 'star' ? 0.72 : big ? 0.61 : 0.54), long, LONG, big ? 4 : 3);
      if (twins) out += hand(R * 0.58, short, INK, 5) + hand(R * 0.58, long, INK, 5);
      else out += big ? hand(R * 0.4, short, INK, 7) + minute : minute + hand(R * 0.37, short, INK, 7.5); // на маленьких часах короткая сверху: иначе её не видно
      out += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${big ? 5 : 4}" fill="${INK}"/>`;
    }
    return out;
  };
  return { w: 2 * R, h: 2 * R, body, l, pad: 0 };
}
export const clockPic = (label, time, how) => board(label, [{ items: [clock(time, how)], cols: 1 }]);
/** Несколько маленьких часов под буквами. */
export const clocks = (label, times) => board(label, [{ items: times.map((t, i) => clock(t, { R: 44, face: 'four', l: 'АБВГ'[i] })), cols: 2 }], 24);

const COIN = { 1: [17, '#dfe5ea', '#8b98a3'], 2: [19, '#dfe5ea', '#8b98a3'], 5: [21, '#dfe5ea', '#8b98a3'], 10: [22, '#ffd866', '#b98300'] };
/** Монеты в рублях: rows — ряды номиналов. На монете только число: сумму ребёнок считает сам. */
export function coins(label, rows) {
  const S = 46;
  const one = n => ({
    w: S,
    h: S,
    pad: 0,
    body: (x, y) => {
      const [r, fill, edge] = COIN[n];
      const [cx, cy] = [x + S / 2, y + S / 2];
      return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="2.5"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r - 4}" fill="none" stroke="${edge}" stroke-width="1"/>${text(cx, cy, n, 19)}`;
    },
  });
  const items = rows.map(row => row.map(one));
  // ряды без черты между ними: board ставит черту только между блоками, поэтому ряды — одна сетка
  return board(label, [{ items: items.flat(), cols: rows[0].length }], 2);
}

/** Начало месяца на оборванном листе: first — столбец первого числа (0 — понедельник), видна только первая неделя. */
export function tornMonth(label, first) {
  const s = 33;
  const W = 7 * s;
  const [x0, y0] = [4, 4];
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const H = 82;
  let edge = '';
  for (let i = 13; i >= 0; i--) edge += `L${r1(x0 + (i * W) / 14)} ${y0 + H + (i % 2 ? 10 : i % 4 ? -2 : 3)}`;
  let out = `<path d="M${x0} ${y0}H${x0 + W}V${y0 + H}${edge}Z" fill="#fffdf5" stroke="${INK}" stroke-width="2"/><rect x="${x0}" y="${y0}" width="${W}" height="32" fill="#f3c1b8" stroke="${INK}" stroke-width="2"/>`;
  days.forEach((d, i) => (out += text(x0 + (i + 0.5) * s, y0 + 17, d, 15)));
  for (let i = first; i < 7; i++) out += text(x0 + (i + 0.5) * s, y0 + 54, i - first + 1, 19);
  return svg(W + 8, H + 20, label, out);
}

/** Ленты, склеенные в одну: конец каждой следующей лежит на конце предыдущей, места склейки заштрихованы. */
export function tapes(label, n) {
  const [w, h, over] = [92, 30, 18];
  const fills = ['#8fd3a8', '#ffe6a0', '#bcd4f5'];
  let out = '';
  for (let i = 0; i < n; i++) out += `<rect x="${4 + i * (w - over)}" y="6" width="${w}" height="${h}" fill="${fills[i % 3]}" stroke="${INK}" stroke-width="2"/>`;
  for (let i = 1; i < n; i++) {
    const x = 4 + i * (w - over);
    out += line(`M${x} 18L${x + 12} 6M${x} 30L${x + over} 12M${x + 6} 36L${x + over} 24`, INK, 1.5);
    out += `<path d="M${x + over} 7V35" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>`; // конец нижней ленты
  }
  return svg(n * w - (n - 1) * over + 8, h + 12, label, out);
}
