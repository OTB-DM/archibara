// Шесть механизмов мастерской: рисунки, детали и движение. Грузится по требованию (js/workshop.js).
//
// Без зависимостей и без обращений к странице при загрузке: наружу отдаются строки SVG и числа.
//
// Как устроен механизм:
//   id, name, phrase   — имя и одна фраза для второклассника
//   box                — поле рисунка [x, y, ширина, высота], у всех 4:3
//   icon               — та часть поля, которую показывать на полке
//   period             — секунд на единицу фазы (один оборот, один взмах, один выстрел)
//   still              — фаза, в которой неподвижный рисунок понятнее всего
//   build              — фаза, в которой механизм собирают: рамки деталей посчитаны для неё
//   parts              — детали в порядке сборки: { id, name, frame } (frame — рамка для показа отдельно)
//   layers             — слои рисунка снизу вверх: { part | scene | back, m, svg }
//   pose(фаза, выбор)  — ВСЯ геометрия движения; из неё берут положение и рисунок, и tools/mechanisms-check.mjs
//   moves(поза)        — сдвиг, поворот и прозрачность подвижных групп: { имя: { x, y, r, cx, cy, o } }
//
// Рисунок целиком — это слои деталей и обстановки, и ничего больше; деталь отдельно — её же слои.
// Слои обстановки: scene — вода, тень, снаряд (when: 'all' — только у собранного механизма, 'some' — только у несобранного), back — задний план
// крупного вида. Имена градиентов и вырезов в строках пишутся как #~имя и получают приставку uid при отрисовке,
// поэтому на одной странице может быть сколько угодно механизмов.
//
// Свет везде слева сверху, дальняя сторона предметов сдвинута влево и вверх.

const TAU = Math.PI * 2;
const rad = d => (d * Math.PI) / 180;
const deg = r => (r * 180) / Math.PI;
const n1 = v => String(Math.round(v * 10) / 10 || 0);
const n2 = v => String(Math.round(v * 100) / 100 || 0);
const pt = (x, y) => `${n1(x)} ${n1(y)}`;
const line = pts => 'M' + pts.map(p => pt(p[0], p[1])).join('L');
const poly = pts => line(pts) + 'Z';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** Повернуть точку вокруг центра (градусы, по часовой стрелке на экране). */
export const turn = ([x, y], a, [cx, cy] = [0, 0]) => {
  const c = Math.cos(rad(a));
  const s = Math.sin(rad(a));
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
/** Куда попадёт точка рисунка после движения группы. */
export const place = (m, p) => {
  const [x, y] = turn(p, m.r ?? 0, [m.cx ?? 0, m.cy ?? 0]);
  return [x + (m.x ?? 0), y + (m.y ?? 0)];
};
/** Случайность с постоянным зерном: один и тот же рисунок при каждом запуске. */
const rng = seed => {
  let s = (seed * 7919) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// ---------- краски ----------
const INK = '#4e2811';
const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
const down = (...s) => `<linearGradient id="~" x1="0" y1="0" x2="0" y2="1">${stops(s)}</linearGradient>`;
const across = (...s) => `<linearGradient id="~" x1="0" y1="0" x2="1" y2="0">${stops(s)}</linearGradient>`;
const ball = (...s) => `<radialGradient id="~" cx=".35" cy=".28" r=".8">${stops(s)}</radialGradient>`;
const PAINT = {
  wood: down([0, '#dfa76b'], [0.25, '#c98a52'], [0.7, '#a5643a'], [1, '#7b4526']),
  woodL: down([0, '#f6d3a2'], [0.3, '#e3b07a'], [0.75, '#c48750'], [1, '#93592f']),
  woodD: down([0, '#b47a49'], [0.4, '#96592f'], [1, '#5f351b']),
  barrel: across([0, '#7b4526'], [0.28, '#cd8d56'], [0.62, '#a5643a'], [1, '#5f3319']),
  gold: down([0, '#ffe08a'], [0.5, '#e0a030'], [1, '#94590f']),
  goldB: ball([0, '#fff0b8'], [0.35, '#f0bd4e'], [1, '#8a500c']),
  iron: across([0, '#4d5468'], [0.35, '#aab3c6'], [1, '#3d4356']),
  ironD: down([0, '#aab3c6'], [0.35, '#767f95'], [1, '#3d4356']),
  ironB: ball([0, '#e4e9f3'], [0.4, '#929bb0'], [1, '#3d4356']),
  water: down([0, '#7cc6ff'], [1, '#2a62d0']),
  sky: down([0, '#63bdec'], [0.65, '#c5ebf5'], [1, '#eef9f4']),
  sand: down([0, '#f5dfab'], [1, '#d9ae69']),
  sea: ball([0, '#a5e0ff'], [0.45, '#3f92e6'], [1, '#123f94']),
  shade: `<radialGradient id="~" cx=".32" cy=".28" r=".85">${stops([[0.45, '#0a1f57', 0], [0.8, '#0a1f57', 0.35], [1, '#050f33', 0.75]])}</radialGradient>`,
  orange: ball([0, '#ffd27a'], [0.4, '#ff9d2b'], [1, '#d95f06']),
  stone: down([0, '#d3cddf'], [1, '#9a93ab']),
};

// ---------- дерево ----------
/** Волокна и сучки доски: два пути, светлый и тёмный. */
function grain(x, y, len, h, R, knots = 1) {
  let dark = '';
  let light = '';
  let knot = '';
  const n = Math.max(2, Math.round(h / 3.6));
  for (let i = 0; i < n; i++) {
    const yy = y + (h * (i + 0.75)) / (n + 0.5) + (R() - 0.5);
    let px = x + 2 + R() * len * 0.2;
    const end = x + len - 2 - R() * len * 0.2;
    let d = `M${pt(px, yy)}`;
    while (end - px > 5) {
      const st = Math.min(end - px, 16 + R() * 30);
      d += `q${n1(st / 2)} ${n1((R() - 0.5) * 2.2)} ${n1(st)} 0`;
      px += st;
      if (R() < 0.3 && end - px > 12) d += `M${pt((px += 6), yy)}`;
    }
    if (R() < 0.6) dark += d;
    else light += d;
  }
  if (len > 40 && h > 8)
    for (let i = 0; i < knots; i++) {
      const kx = x + len * (0.18 + 0.64 * R());
      const ky = y + h * (0.4 + 0.25 * R());
      const rx = 2.4 + R() * 1.4;
      knot += `<ellipse cx="${n1(kx)}" cy="${n1(ky)}" rx="${n1(rx + 2)}" ry="${n1(rx * 0.55 + 1.2)}" fill="#8a5028" opacity=".7"/><ellipse cx="${n1(kx)}" cy="${n1(ky)}" rx="${n1(rx)}" ry="${n1(rx * 0.5)}" fill="#5e3418"/>`;
    }
  return `<path d="${dark}" stroke="#5e341a" stroke-width=".9" opacity=".55"/><path d="${light}" stroke="#f2c794" stroke-width="1" opacity=".6"/>${knot}`;
}
/** Видимые боковые грани бруска: сечение pts, сдвинутое на глубину [dx, dy]. */
function sides(pts, [dx, dy], shades = ['#e9b981', '#b87c4a', '#6b3a1c'], stroke = INK) {
  let s = '';
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const nx = q[1] - p[1];
    const ny = p[0] - q[0];
    const len = Math.hypot(nx, ny);
    if (nx * dx + ny * dy <= 0.01 * len) return;
    const up = -ny / len;
    s += `<path d="${poly([p, q, [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]])}" fill="${shades[up > 0.5 ? 0 : up > -0.5 ? 1 : 2]}" stroke="${stroke}" stroke-width="1.2"/>`;
  });
  return s;
}
/** Брус от точки к точке. Вертикальные вести снизу вверх: светлая сторона окажется слева. */
function beam(x1, y1, x2, y2, w, { seed = 1, depth, knots = 1, fill = 'wood' } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const [nx, ny] = [(-Math.sin(a) * w) / 2, (Math.cos(a) * w) / 2];
  const box = [[x1 - nx, y1 - ny], [x2 - nx, y2 - ny], [x2 + nx, y2 + ny], [x1 + nx, y1 + ny]];
  return `${depth ? sides(box, depth) : ''}<g transform="translate(${pt(x1, y1)}) rotate(${n2(deg(a))})"><rect y="${n1(-w / 2)}" width="${n1(len)}" height="${n1(w)}" rx="1.5" fill="url(#~${fill})" stroke="${INK}" stroke-width="1.3"/>${grain(0, -w / 2, len, w, rng(seed), knots)}<path d="M2 ${n1(-w / 2 + 1.3)}H${n1(len - 2)}" stroke="#ffe6c0" stroke-width="1.1" opacity=".6"/></g>`;
}
const bolt = (x, y, r = 2.6, fill = 'ironB') =>
  `<circle cx="${n1(x + 0.6)}" cy="${n1(y + 0.9)}" r="${r}" fill="#2a140a" opacity=".45"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="url(#~${fill})" stroke="${fill == 'ironB' ? '#30364a' : '#6d3f08'}" stroke-width=".8"/>`;
/** Железная полоса поперёк бруса. */
const strap = (x, y, a, w, len, fill = 'ironD') =>
  `<g transform="translate(${pt(x, y)}) rotate(${n1(a)})"><rect x="${n1(-w / 2)}" y="${n1(-len / 2)}" width="${w}" height="${n1(len)}" rx="1" fill="url(#~${fill})" stroke="#30364a" stroke-width=".9"/>${bolt(0, -len / 2 + 3, 1.3)}${bolt(0, len / 2 - 3.4, 1.3)}</g>`;
/** Колесо: железная шина, обод из косяков, спицы и ступица; толщина видна слева. */
function wheel(x, y, r, { spokes = 6, from = 0 } = {}) {
  const loop = (q, w) => `M${n1(x - q)} ${y}a${n1(q)} ${n1(q)} 0 1 ${w} ${n1(2 * q)} 0a${n1(q)} ${n1(q)} 0 1 ${w} ${n1(-2 * q)} 0Z`;
  const ring = (a, b) => loop(a, 0) + loop(b, 1);
  const rays = (a, b, w, c) =>
    `<path d="${range(spokes, i => {
      const [p, q] = [turn([x + a, y], from + (i * 360) / spokes, [x, y]), turn([x + b, y], from + (i * 360) / spokes, [x, y])];
      return line([p, q]);
    }).join('')}" stroke="${c}" stroke-width="${w}"/>`;
  const [tyre, rimIn] = [r - 2.4, r - 6.2];
  return `<circle cx="${x - 5}" cy="${y - 3}" r="${r}" fill="#3a2010" stroke="#23140a"/><circle cx="${x}" cy="${y}" r="${n1(rimIn + 1)}" fill="#3f2311"/>${rays(2, rimIn + 1, 5, INK)}${rays(2, rimIn + 1, 3.2, '#d79a5e')}<path d="${ring(r, tyre)}" fill="url(#~ironD)" fill-rule="evenodd" stroke="#30364a" stroke-width=".8"/><path d="${ring(tyre, rimIn)}" fill="url(#~wood)" fill-rule="evenodd" stroke="${INK}" stroke-width=".9"/><path d="M${pt(...turn([x + r - 1.2, y], 190, [x, y]))}A${r - 1.2} ${r - 1.2} 0 0 1 ${pt(...turn([x + r - 1.2, y], 275, [x, y]))}" stroke="#e4e9f3" stroke-width="1.200" opacity=".8"/><circle cx="${x}" cy="${y}" r="4.800" fill="url(#~woodD)" stroke="${INK}"/>${bolt(x, y, 2.6)}`;
}
const shadow = (x, y, rx, ry = rx * 0.07) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="#1d1238" opacity=".2"/>`;

// ---------- верёвка ----------
// Пряди — косые штрихи через равный шаг, посчитанные вдоль верёвки: по ним видно, куда она идёт.
const ropeBase = (d, w) =>
  `<path d="${d}" stroke="#6a4a1f" stroke-width="${n1(w + 1.8)}"/><path d="${d}" stroke="#d6b574" stroke-width="${n1(w)}"/><path d="${d}" stroke="#f3dfae" stroke-width="${n1(w * 0.36)}"/>`;
/** at(u) → [x, y, касательная x, касательная y]; штрихи стоят в точках u = k·step. */
function strands(at, u0, u1, step, w) {
  let d = '';
  for (let k = Math.ceil(u0 / step - 1e-6); k * step <= u1 + 1e-6; k++) {
    const [x, y, tx, ty] = at(k * step);
    const h = w / 2 + 0.2;
    const s = step * 0.34;
    d += `M${pt(x - ty * h - tx * s, y + tx * h - ty * s)}L${pt(x + ty * h + tx * s, y - tx * h + ty * s)}`;
  }
  return `<path d="${d}" stroke="#87622a" stroke-width="1.2" stroke-linecap="butt"/>`;
}
function rope(x1, y1, x2, y2, { w = 4.4, step = 5, u0 = 0 } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [tx, ty] = [(x2 - x1) / len, (y2 - y1) / len];
  return `<g stroke-linecap="butt">${ropeBase(line([[x1, y1], [x2, y2]]), w)}${strands(u => [x1 + tx * (u - u0), y1 + ty * (u - u0), tx, ty], u0, u0 + len, step, w)}</g>`;
}

// ---------- Земля, апельсин ----------
// Берега по широте и долготе (градусы), проекция «вид с орбиты» на 25° в. д., 18° с. ш.
const COAST = [
  [-6, 36, 10, 37, 11, 33, 20, 31, 32, 31, 35, 28, 38, 19, 43, 12, 51, 12, 48, 5, 41, -2, 39, -7, 40, -15, 35, -20, 35, -24, 32, -28, 27, -34, 18, -34, 15, -27, 12, -17, 13, -10, 9, -1, 9, 4, 4, 6, -8, 4, -13, 9, -17, 15, -17, 21, -10, 29],
  [-9, 37, -9, 43, -2, 43, -1, 46, -4, 48, 2, 51, 8, 54, 10, 57, 12, 55, 20, 55, 24, 59, 30, 60, 22, 61, 25, 65, 17, 61, 16, 56, 11, 59, 5, 61, 12, 66, 20, 70, 28, 71, 40, 67, 60, 69, 72, 73, 90, 75, 110, 74, 140, 72, 140, 55, 122, 38, 120, 28, 110, 20, 105, 9, 100, 8, 95, 16, 90, 22, 80, 15, 77, 8, 73, 18, 67, 25, 57, 27, 50, 30, 52, 25, 57, 25, 59, 21, 52, 16, 43, 13, 39, 21, 35, 28, 35, 32, 36, 37, 27, 37, 27, 41, 41, 41, 37, 47, 31, 46, 28, 42, 23, 40, 23, 37, 19, 42, 13, 45, 16, 41, 16, 38, 11, 43, 4, 43, 0, 39, -5, 36],
  [49, -12, 50, -16, 47, -25, 44, -23, 44, -17],
  [-5, 50, 1, 51, -2, 56, -5, 58, -4, 54],
  [-52, 60, -42, 60, -22, 70, -20, 80, -55, 82, -60, 76],
];
function earth(cx, cy, r) {
  const [l0, f0] = [rad(25), rad(18)];
  const land = COAST.map(list => {
    const pts = [];
    for (let i = 0; i < list.length; i += 2) {
      const [l, f] = [rad(list[i]) - l0, rad(list[i + 1])];
      let x = Math.cos(f) * Math.sin(l);
      let y = Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l);
      if (Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l) < 0) [x, y] = [x / Math.hypot(x, y), y / Math.hypot(x, y)];
      pts.push([cx + x * r, cy - y * r]);
    }
    return poly(pts);
  }).join('');
  const at = (dx, dy) => pt(cx + dx * r, cy + dy * r);
  const sw = r / 40;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#~sea)"/><path d="${land}" fill="#6fae52" stroke="#e9d9a0" stroke-width="${n1(sw * 1.4)}"/><path d="M${at(-0.44, -0.2)}Q${at(-0.1, -0.42)} ${at(0.24, -0.2)}Q${at(-0.05, -0.02)} ${at(-0.44, -0.2)}Z" fill="#e8c77e" opacity=".85"/><path d="M${at(-0.95, -0.1)}Q${at(-0.7, -0.32)} ${at(-0.5, -0.2)}M${at(-0.62, 0.34)}Q${at(-0.3, 0.2)} ${at(-0.05, 0.36)}T${at(0.4, 0.42)}M${at(0.42, -0.04)}Q${at(0.62, -0.14)} ${at(0.86, 0.02)}M${at(-0.5, -0.72)}Q${at(-0.2, -0.86)} ${at(0.12, -0.76)}M${at(-0.3, 0.86)}Q${at(0, 0.78)} ${at(0.32, 0.84)}" stroke="#fff" stroke-width="${n1(sw * 3.4)}" opacity=".62"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#~shade)" stroke="#17347e" stroke-width="${n1(sw * 1.2)}"/><path d="M${at(-0.82, -0.22)}Q${at(-0.66, -0.72)} ${at(-0.18, -0.85)}" stroke="#fff" stroke-width="${n1(sw * 3)}" opacity=".7"/>`;
}
function orange(cx, cy, r) {
  const R = rng(5);
  const dots = range(16, () => {
    const [a, q] = [R() * TAU, Math.sqrt(R()) * r * 0.82];
    return `<circle cx="${n1(cx + Math.cos(a) * q)}" cy="${n1(cy + Math.sin(a) * q)}" r=".6"/>`;
  }).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#~orange)" stroke="#b34d05" stroke-width=".9"/><g fill="#b84e04" opacity=".55">${dots}</g><path d="M${pt(cx, cy - r + 1)}q-1-3 1-5" stroke="#6b4a20" stroke-width="1.8"/><path d="M${pt(cx + 1, cy - r - 2)}q5-7 13-4-4 8-13 4Z" fill="#7fab45" stroke="#4d742a" stroke-width=".9"/><path d="M${pt(cx + 3, cy - r - 2.6)}l8-1.600" stroke="#c5df8b" stroke-width=".9"/><path d="M${pt(cx - r * 0.62, cy - r * 0.25)}q${n1(r * 0.12)}-${n1(r * 0.36)} ${n1(r * 0.42)}-${n1(r * 0.42)}" stroke="#fff" stroke-width="1.700" opacity=".75"/>`;
}

// ---------- задний план крупного вида ----------
const cloud = (x, y, k) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M0 12q2-9 13-8 4-11 17-8 12-7 21 4 13-1 14 12Z" fill="#fff" opacity=".85"/>`;
/** Берег: небо, море с островом, песок от высоты ground. */
function beach(w, h, sea, ground) {
  const k = w / 320;
  const R = rng(3);
  const dots = range(70, () => {
    const y = ground + 6 * k + R() * (h - ground);
    return `M${pt(R() * w, y)}h${n1(0.8 + R() * 1.6)}`;
  }).join('');
  return `<rect width="${w}" height="${h}" fill="url(#~sky)"/><circle cx="${n1(w * 0.86)}" cy="${n1(h * 0.13)}" r="${n1(15 * k)}" fill="#fff3bf"/>${cloud(w * 0.08, h * 0.08, 0.8 * k)}${cloud(w * 0.56, h * 0.05, 0.6 * k)}<path d="M0 ${sea}V${n1(sea - 14 * k)}Q${n1(w * 0.12)} ${n1(sea - 34 * k)} ${n1(w * 0.26)} ${n1(sea - 16 * k)}T${n1(w * 0.5)} ${sea}ZM${n1(w * 0.68)} ${sea}Q${n1(w * 0.86)} ${n1(sea - 24 * k)} ${w} ${n1(sea - 12 * k)}V${sea}Z" fill="#a9d6d6"/><rect y="${sea}" width="${w}" height="${n1(ground - sea + 14 * k)}" fill="url(#~water)" opacity=".85"/><path d="M${n1(w * 0.05)} ${n1(sea + 8 * k)}h${n1(24 * k)}M${n1(w * 0.36)} ${n1(sea + 13 * k)}h${n1(34 * k)}M${n1(w * 0.7)} ${n1(sea + 7 * k)}h${n1(28 * k)}" stroke="#e6f6ff" stroke-width="${n1(1.6 * k)}" opacity=".8"/><path d="M0 ${n1(ground + 6 * k)}Q${n1(w * 0.25)} ${n1(ground - 7 * k)} ${n1(w * 0.55)} ${ground}T${w} ${n1(ground - 3 * k)}V${h}H0Z" fill="url(#~sand)"/><path d="${dots}" stroke="#a87a3c" stroke-width="${n1(1.2 * k)}" opacity=".6"/><path d="M0 ${n1(ground + 24 * k)}Q${n1(w * 0.3)} ${n1(ground + 14 * k)} ${n1(w * 0.6)} ${n1(ground + 21 * k)}T${w} ${n1(ground + 18 * k)}" stroke="#c99a55" stroke-width="${n1(1.2 * k)}" opacity=".5"/>`;
}

// ==================== РЫЧАГ ====================
// Плечи считаются в шагах: у планеты один шаг от оси, у апельсина четыре. Шаги отмечены на балке гвоздиками.
export const LEVER = { pivot: [214, 150], step: 45, planetArm: 1, orangeArm: 4, thick: 13, planetR: 40, orangeR: 13, swing: 10.5 };
export function makeLever(g = LEVER) {
  const [ox, oy] = g.pivot;
  const planetX = ox + g.step * g.planetArm;
  const orangeX = ox - g.step * g.orangeArm;
  const top = oy - g.thick / 2;
  const planetC = [planetX, top - 7 - g.planetR];
  const orangeC = [orangeX, top - 6 - g.orangeR];
  const stone = (pts, c) => `<path d="${poly(pts)}" fill="${c}" stroke="#6c6581" stroke-width=".8"/>`;
  const R = rng(11);
  const [A, B, C, D, E, F, G, H, I, J, K, L] = [[198, 168], [231, 168], [243, 184], [262, 198], [276, 225], [148, 225], [164, 201], [186, 185], [207, 193], [225, 197], [192, 226], [238, 226]];
  const specks = range(60, () => `M${pt(168 + R() * 92, 190 + R() * 34)}h1`).join('');
  return {
    id: 'lever',
    name: 'Рычаг',
    phrase: 'Чем длиннее плечо, тем легче поднять тяжёлое.',
    box: [0, 0, 320, 240],
    icon: [2, 18, 304, 218],
    period: 4.5,
    still: 0.5,
    build: 0.25,
    geometry: g,
    parts: [
      { id: 'stone', name: 'Камень', frame: [141, 164, 148, 66] },
      { id: 'axis', name: 'Опора', frame: [187, 134, 53, 40] },
      { id: 'beam', name: 'Балка', frame: [5, 135, 282, 26] },
      { id: 'planet', name: 'Планета', frame: [215, 52, 88, 100] },
      { id: 'orange', name: 'Апельсин', frame: [13, 101, 42, 49] },
    ],
    layers: [
      { back: true, svg: beach(320, 240, 138, 190) },
      { scene: true, svg: shadow(212, 226, 92, 7) },
      {
        part: 'stone',
        svg: `${stone([A, H, I], '#e6e1ee')}${stone([H, G, F, K, I], '#c6bfd3')}${stone([A, B, J, I], '#d3cddf')}${stone([I, J, L, K], '#aea6be')}${stone([B, C, J], '#a29ab3')}${stone([C, D, E, L, J], '#837b97')}<path d="M${pt(...A)}L${pt(...I)}M${pt(...H)}L${pt(...I)}" stroke="#f7f4fb" stroke-width="1.100" opacity=".8"/><path d="M176 199l7 6-3 8 6 7M216 203l-5 7 7 6-2 7M247 199l-3 9 7 5" stroke="#5f586f" stroke-width="1.100" opacity=".8"/><path d="${specks}" stroke="#5f586f" stroke-width="1" opacity=".45"/><path d="M160 226q3-9 12-8 6-6 13 2l3 6ZM252 226q2-7 9-6 6-3 9 6Z" fill="#b8b0c7" stroke="#6c6581" stroke-width=".9"/><g stroke="#5f8a34" stroke-width="1.700"><path d="M150 226q-1-7-5-10M153 226q0-8 2-12M156 226q2-5 6-7M276 226q0-7 4-11M279 226q2-5 6-6M273 226q-1-5-4-7"/></g>`,
      },
      {
        // дальняя щека опоры — за балкой
        part: 'axis',
        svg: `<path d="M196 169l9-28h12l9 28Z" transform="translate(-5 -3)" fill="#3d4356" stroke="#262b3b"/>`,
      },
      {
        part: 'beam',
        m: 'beam',
        svg: `${beam(ox - g.step * g.orangeArm - 20, oy, ox + g.step * g.planetArm + 24, oy, g.thick, { seed: 4, depth: [-5, -4], knots: 3 })}${range(g.orangeArm + 1, i => (i ? bolt(ox - i * g.step, oy, 2.4, 'goldB') : '')).join('')}${range(g.planetArm + 1, i => (i ? bolt(ox + i * g.step, oy, 2.4, 'goldB') : '')).join('')}${strap(ox - g.step * g.orangeArm - 14, oy, 0, 6, g.thick + 1)}${strap(ox + g.step * g.planetArm + 18, oy, 0, 6, g.thick + 1)}`,
      },
      {
        part: 'axis',
        svg: `<path d="M192 170h44v-5h-44Z" fill="url(#~ironD)" stroke="#262b3b"/><path d="M${ox - 14} 166l8-25q6-6 12 0l8 25Z" fill="url(#~iron)" stroke="#262b3b"/><path d="M${ox - 10} 163l7-20" stroke="#e4e9f3" stroke-width="1.300" opacity=".7"/>${bolt(197, 167.5, 1.6)}${bolt(231, 167.5, 1.6)}${bolt(ox, oy, 5, 'goldB')}`,
      },
      {
        part: 'planet',
        m: 'beam',
        svg: `${earth(planetC[0], planetC[1], g.planetR)}<path d="M${planetX - 25} ${n1(top - 20)}q3 15 17 16h16q14-1 17-16 4 1 4 5-3 14-13 17v3h-32v-3q-10-3-13-17 0-4 4-5Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M${planetX - 24} ${n1(top - 15)}q4 13 16 14" stroke="#fff3c4" stroke-width="1.300" opacity=".8"/>${bolt(planetX, top - 2, 1.8, 'goldB')}`,
      },
      {
        part: 'orange',
        m: 'beam',
        svg: `${orange(orangeC[0], orangeC[1], g.orangeR)}<path d="M${orangeX - 14} ${n1(top - 13)}q2 12 14 12t14-12q3 1 3 3-2 9-10 11v2h-14v-2q-8-2-10-11 0-2 3-3Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M${orangeX - 13} ${n1(top - 9)}q3 7 9 8" stroke="#fff3c4" stroke-width="1.100" opacity=".8"/>`,
      },
    ],
    pose(t) {
      const angle = g.swing * Math.cos(TAU * t);
      return {
        angle, // положительный — планета внизу, апельсин наверху
        planet: turn([planetX, oy], angle, g.pivot),
        orange: turn([orangeX, oy], angle, g.pivot),
        planetC: turn(planetC, angle, g.pivot),
        orangeC: turn(orangeC, angle, g.pivot),
      };
    },
    moves: p => ({ beam: { r: p.angle, cx: ox, cy: oy } }),
  };
}

// ==================== БЛОКИ ====================
// Верёвка: кольцо на балке → вниз под подвижный блок → вверх через неподвижный → вниз к ручке.
// Блоки одного радиуса и стоят так, что все четыре куска верёвки отвесные.
export const PULLEYS = { r: 19, strands: 22, beamY: 40, fixed: [172, 68], low: 140, lift: 30, end: 102, hook: 31, stoneW: 62, stoneH: 35 };
export function makePulleys(g = PULLEYS) {
  const [fx, fy] = g.fixed;
  const mx = fx - 2 * g.r;
  const xs = [mx - g.r, mx + g.r, fx + g.r]; // закреплённый кусок, средний, свободный
  const step = (TAU * g.r) / g.strands;
  const half = Math.PI * g.r;
  // вещественная координата u вдоль верёвки от кольца на балке (в нижнем положении груза)
  const u1 = g.low - g.beamY;
  const u2 = u1 + half;
  const u3 = u2 + (g.low - fy);
  const u4 = u3 + half;
  const u5 = u4 + (g.end - fy);
  const at = {
    left: u => [xs[0], g.beamY + u, 0, 1],
    under: u => {
      const a = Math.PI - (u - u1) / g.r;
      return [mx + g.r * Math.cos(a), g.low + g.r * Math.sin(a), Math.sin(a), -Math.cos(a)];
    },
    mid: u => [xs[1], g.low - (u - u2), 0, -1],
    over: u => {
      const a = Math.PI + (u - u3) / g.r;
      return [fx + g.r * Math.cos(a), fy + g.r * Math.sin(a), -Math.sin(a), Math.cos(a)];
    },
    free: u => [xs[2], fy + (u - u4), 0, 1],
  };
  const W = 4.6;
  const seg = (x, y0, y1, f, a, b) => `<g stroke-linecap="butt">${ropeBase(`M${pt(x, y0)}V${n1(y1)}`, W)}${strands(f, a, b, step, W)}</g>`;
  const ring = (x, y, f, from) => `<g stroke-linecap="butt">${ropeBase(`M${pt(x - g.r, y)}a${g.r} ${g.r} 0 1 0 ${2 * g.r} 0a${g.r} ${g.r} 0 1 0 ${-2 * g.r} 0`, W)}${strands(f, from, from + TAU * g.r - 0.01, step, W)}</g>`;
  const cheek = (x, y) => `<circle cx="${x - 2.5}" cy="${y - 1.5}" r="${g.r + 4.5}" fill="#3a2010"/><circle cx="${x}" cy="${y}" r="${g.r + 4.5}" fill="#6b3a1c" stroke="#3a2010"/>`;
  const disc = (x, y, key) =>
    `<circle cx="${x}" cy="${y}" r="${g.r - 2.6}" fill="url(#~goldB)" stroke="#6d3f08"/><g @${key}><g fill="#5c3506">${range(5, i => {
      const [a, b] = turn([x + g.r * 0.52, y], i * 72 - 90, [x, y]);
      return `<circle cx="${n1(a)}" cy="${n1(b)}" r="3.500"/>`;
    }).join('')}</g><circle cx="${x}" cy="${y - g.r + 4.6}" r="1.300" fill="#fff6d0"/></g><path d="M${pt(...turn([x + g.r - 4.5, y], 195, [x, y]))}A${g.r - 4.5} ${g.r - 4.5} 0 0 1 ${pt(...turn([x + g.r - 4.5, y], 265, [x, y]))}" stroke="#fff6d0" stroke-width="1.600" opacity=".85"/>`;
  const plate = (x, y0, y1) => `<path d="M${x - 4.5} ${y0}h9V${y1}q-4.500 5-9 0Z" fill="url(#~iron)" stroke="#262b3b"/>`;
  const stoneY = g.low + g.hook + 19;
  const [sl, sr, sb] = [mx - g.stoneW / 2, mx + g.stoneW / 2, stoneY + g.stoneH];
  const R = rng(21);
  const chips = range(46, () => `M${pt(sl + 3 + R() * (g.stoneW - 6), stoneY + 3 + R() * (g.stoneH - 6))}l${n1(1 + R() * 2)} ${n1(1 + R())}`).join('');
  const D = [-9, -7];
  const base = (x, seed) => beam(x - 26, 226, x + 26, 226, 11, { seed, depth: D });
  return {
    id: 'pulleys',
    name: 'Блоки',
    phrase: 'Груз висит на двух кусках верёвки, поэтому тянуть вдвое легче.',
    box: [0, 0, 320, 240],
    icon: [2, 4, 302, 232],
    period: 5,
    still: 0.36,
    build: 0,
    geometry: { ...g, moving: [mx, g.low], xs, step, length: u5 },
    parts: [
      { id: 'frame', name: 'Рама', frame: [5, 10, 295, 226] },
      { id: 'top', name: 'Верхний блок', frame: [143, 38, 56, 57] },
      { id: 'load', name: 'Камень', frame: [89, 168, 80, 61] },
      { id: 'low', name: 'Нижний блок', frame: [105, 112, 56, 73] },
      { id: 'rope', name: 'Верёвка', frame: [107, 42, 105, 124] },
    ],
    clips: {
      // обрезы верёвки у точек касания; вырез ходит вместе с блоком, сама верёвка — по-своему
      aboveLow: `<rect x="0" y="-100" width="320" height="${100 + g.low}"/>`,
      belowLow: `<rect x="0" y="${g.low}" width="320" height="100"/>`,
      belowTop: `<rect x="0" y="${fy}" width="320" height="300"/>`,
      aboveTop: `<rect x="0" y="0" width="320" height="${fy}"/>`,
    },
    layers: [
      { back: true, svg: beach(320, 240, 142, 196) },
      { scene: true, svg: shadow(160, 231, 134, 7) },
      {
        part: 'frame',
        svg: `${base(44, 31)}${base(270, 32)}${beam(41, 217, 62, 30, 14, { seed: 33, depth: D, knots: 2 })}${beam(273, 217, 252, 30, 14, { seed: 34, depth: D, knots: 2 })}${beam(57, 100, 92, 34, 9, { seed: 35, depth: [-6, -4] })}${beam(222, 34, 257, 100, 9, { seed: 36, depth: [-6, -4] })}${beam(28, 30, 288, 30, 18, { seed: 37, depth: D, knots: 3 })}${strap(62, 30, 0, 9, 19)}${strap(252, 30, 0, 9, 19)}${bolt(50, 136, 2)}${bolt(264, 136, 2)}${bolt(58, 98, 2.2)}${bolt(256, 98, 2.2)}<path d="M${xs[0] - 7} 38h14v4h-14Z" fill="url(#~ironD)" stroke="#262b3b"/><circle cx="${xs[0]}" cy="46" r="4.200" stroke="#262b3b" stroke-width="4"/><circle cx="${xs[0]}" cy="46" r="4.200" stroke="#929bb0" stroke-width="2"/><path d="M${fx - 9} 38h18v4h-18Z" fill="url(#~ironD)" stroke="#262b3b"/>`,
      },
      { part: 'top', svg: cheek(fx, fy) },
      { part: 'low', m: 'low', svg: cheek(mx, g.low) },
      {
        part: 'rope',
        svg: `<g @low><g clip-path="url(#~aboveLow)"><g @hold>${seg(xs[0], g.beamY + 8, g.low + 60, at.left, 8, u1 + 60)}</g></g></g>
<g clip-path="url(#~belowTop)"><g @low><g clip-path="url(#~aboveLow)"><g @low>${seg(xs[1], g.low + 70, fy - 4, at.mid, u2 - 70, u3 + 4)}</g></g></g></g>
<g @low><g clip-path="url(#~belowLow)"><g @lowTurn>${ring(mx, g.low, at.under, u1)}</g></g></g>
<g clip-path="url(#~aboveTop)"><g @topTurn>${ring(fx, fy, at.over, u3)}</g></g>
<g clip-path="url(#~belowTop)"><g @free>${seg(xs[2], fy - 80, g.end, at.free, u4 - 80, u5)}<g transform="translate(${xs[2]} ${g.end})"><path d="M-3 0q-3 7 3 9 6-2 3-9Z" fill="#d6b574" stroke="#6a4a1f"/><path d="M-3 3l6 3M-2 6l5 1" stroke="#87622a" stroke-width="1.100"/>${beam(-17, 13, 17, 13, 7.5, { seed: 38, knots: 0 })}<path d="M-3.500 8v10M0 8v10M3.500 8v10" stroke="#6a4a1f" stroke-width="3.400"/><path d="M-3.500 8v10M0 8v10M3.500 8v10" stroke="#e2c587" stroke-width="2"/></g></g></g>
<path d="M${xs[0]} 47q-5 4-3 9 4 2 6 0 3-5-3-9Z" fill="#d6b574" stroke="#6a4a1f" stroke-width="1.100"/><path d="M${xs[0] - 3} 52l6 2M${xs[0] - 3} 55l5 2" stroke="#87622a" stroke-width="1.100"/>`,
      },
      { part: 'top', svg: `${disc(fx, fy, 'topTurn')}${plate(fx, 42, fy + 6)}${bolt(fx, fy, 3.6)}` },
      { part: 'low', m: 'low', svg: `${disc(mx, g.low, 'lowTurn')}${plate(mx, g.low - 6, g.low + 24)}${bolt(mx, g.low, 3.6)}<path d="M${mx} ${g.low + 25}v3q7 1 6 7-2 5-7 4-4-1-4-4" stroke="#262b3b" stroke-width="5"/><path d="M${mx} ${g.low + 25}v3q7 1 6 7-2 5-7 4-4-1-4-4" stroke="#929bb0" stroke-width="2.600"/>` },
      {
        part: 'load',
        m: 'low',
        svg: `${sides([[sl, stoneY], [sr, stoneY], [sr, sb], [sl, sb]], [-10, -7], ['#e9e5f1', '#c0b8ce', '#6c6581'], '#5f586f')}<path d="M${sl} ${stoneY}h${g.stoneW}v${g.stoneH}H${sl}Z" fill="url(#~stone)" stroke="#5f586f" stroke-width="1.300"/><path d="M${sr} ${stoneY + 6}l-5-3 2-3ZM${sl} ${sb - 7}l5 3-2 4Z" fill="#837b97"/><path d="${chips}" stroke="#5f586f" stroke-width="1" opacity=".45"/><path d="M${sl + 2} ${stoneY + 2}H${sr - 4}M${sl + 2} ${stoneY + 3}V${sb - 5}" stroke="#f7f4fb" stroke-width="1.200" opacity=".85"/><path d="M${sr - 18} ${stoneY}l-3 8 6 5-2 6" stroke="#5f586f"/>${[sl + 13, sr - 13].map(x => `${rope(x - 4.5, stoneY - 3, x, stoneY + 0.5, { w: 3.4, step: 4 })}${rope(x, stoneY + 0.5, x, sb, { w: 3.4, step: 4 })}`).join('')}${[sl + 8.5, sr - 17.5].map((x, i) => rope(x, stoneY - 3, mx + (i ? 1.5 : -1.5), g.low + g.hook + 7, { w: 3.4, step: 4 })).join('')}<circle cx="${mx}" cy="${g.low + g.hook + 6}" r="3.600" stroke="#262b3b" stroke-width="3.600"/><circle cx="${mx}" cy="${g.low + g.hook + 6}" r="3.600" stroke="#c3cad9" stroke-width="1.800"/>`,
      },
    ],
    pose(t) {
      const lift = (g.lift * (1 - Math.cos(TAU * t))) / 2; // груз поднялся на lift, верёвку вытянули на 2·lift
      const pull = 2 * lift;
      const y = g.low - lift;
      const end = g.end + pull;
      return {
        lift,
        pull,
        moving: [mx, y],
        end: [xs[2], end],
        lowTurn: deg(-lift / g.r), // катится по закреплённой верёвке, против часовой стрелки
        topTurn: deg(pull / g.r), // верёвка сматывается вправо и вниз, по часовой
        length: y - g.beamY + half + (y - fy) + half + (end - fy),
      };
    },
    moves: p => ({
      low: { y: -p.lift },
      hold: { y: p.lift }, // закреплённая верёвка стоит: сдвиг блока снят
      lowTurn: { r: p.lowTurn, cx: mx, cy: g.low },
      topTurn: { r: p.topTurn, cx: fx, cy: fy },
      free: { y: p.pull },
    }),
  };
}

// Зачем винт: внизу река, наверху берег с огородом. Пока винт не собран, грядки сухие, вода пошла — зеленеют.
const EDGE = 142; // край высокого берега
/** Даль: небо, поле на том берегу и его обрыв. Река течёт глубоко внизу. */
function canyon(g) {
  const R = rng(12);
  const strata = range(9, i => `M${n1(R() * 90)} ${n1(158 + (i % 3) * 9 + R() * 4)}h${n1(14 + R() * 22)}`).join('');
  return `<rect width="320" height="240" fill="url(#~sky)"/><circle cx="46" cy="32" r="15" fill="#fff3bf"/>${cloud(96, 22, 0.8)}${cloud(176, 10, 0.55)}<path d="M0 142V122Q40 100 84 118T170 116T250 112T320 120V150H0Z" fill="#a9d6b8"/><path d="M0 146V134Q50 126 110 133T230 131T320 134V180H0Z" fill="#c9c877"/><path d="M0 146Q60 141 ${EDGE + 20} 146V${g.water - 8}H0Z" fill="#c08a55"/><path d="M0 146Q60 141 ${EDGE + 20} 146v5Q60 146 0 151Z" fill="#8fae4e"/><path d="${strata}" stroke="#94632f" stroke-width="1.600" opacity=".6"/>`;
}
/** Река внизу и верх высокого берега, на котором стоят козлы, кадка и грядки. */
const riverBank = g =>
  `<path d="M0 ${g.water - 18}H${EDGE + 20}V${g.water + 8}H0Z" fill="#6ab8f7"/><path d="M8 ${g.water - 10}h26M70 ${g.water - 13}h20M100 ${g.water - 6}h18" stroke="#e6f6ff" stroke-width="1.500" opacity=".8"/><path d="M${EDGE + 14} 146Q230 140 320 145V${g.bank + 6}H${EDGE}Z" fill="#d9b06c"/><path d="M${EDGE + 14} 146Q230 140 320 145v5Q230 145 ${EDGE + 12} 152Z" fill="#b99250" opacity=".6"/>`;
/** Обрыв высокого берега: земля слоями, камни, трава по краю. */
function cliff(g) {
  const R = rng(21);
  const top = g.bank;
  const face = `M${EDGE - 3} ${top}Q230 ${top - 3} 320 ${top}V240H${EDGE - 14}L${EDGE - 9} ${top + 34}L${EDGE - 4} ${top + 18}Z`;
  const dark = range(16, () => `M${n1(EDGE + 6 + R() * 150)} ${n1(top + 14 + R() * 42)}h${n1(10 + R() * 22)}`).join('');
  const rocks = [[162, 26, 9], [214, 44, 11], [262, 24, 8], [301, 42, 10], [150, 50, 8]].map(([x, y, r]) => `<path d="M${x - r} ${top + y + 3}q1-${r} ${r}-${r}t${r} ${r}q-${r} 4-${2 * r} 0Z" fill="url(#~stone)" stroke="#7a6a5c" stroke-width="1"/>`).join('');
  const blades = range(34, i => `M${n1(EDGE + i * 5.4)} ${n1(top + 3)}l${n1((R() - 0.5) * 5)} ${n1(-4 - R() * 4)}`).join('');
  return `<path d="${face}" fill="#b27a45" stroke="#6b3f1e" stroke-width="1.300"/><path d="${dark}" stroke="#8a5729" stroke-width="1.800" opacity=".65"/>${rocks}<path d="M${EDGE - 4} ${top}Q230 ${top - 3} 320 ${top}v6q-9 5-17 0t-19 1-20 0-21 1-19 0-20 0-18 1-20-1-17 1Z" fill="#a9a34a" stroke="#6f6a26" stroke-width="1"/><path d="${blades}" stroke="#7d7a2c" stroke-width="1.400"/>`;
}
/** Грядки на высоком берегу: сухие или политые. */
function garden(g, green) {
  const R = rng(33);
  const y0 = g.bank + 4;
  const spots = range(8, i => [160 + i * 21.5, y0 + (i % 2), 1.35]);
  const beds = `<path d="M${EDGE + 6} ${y0 + 1}q4-6 14-5t150 0q8 0 8 5t-10 5h-152q-10 0-10-5Z" fill="${green ? '#6b3f1e' : '#c9a062'}" stroke="${green ? '#4a2a12' : '#94692f'}" stroke-width="1"/>`;
  const plant = ([x, y, k]) =>
    green
      ? `<path d="M${n1(x)} ${y}v${n1(-9 * k)}M${n1(x)} ${n1(y - 3 * k)}q${n1(-7 * k)} ${n1(-1 * k)} ${n1(-8 * k)} ${n1(-8 * k)}q${n1(7 * k)} 0 ${n1(8 * k)} ${n1(6 * k)}q${n1(1 * k)} ${n1(-7 * k)} ${n1(8 * k)} ${n1(-8 * k)}q${n1(-1 * k)} ${n1(8 * k)} ${n1(-8 * k)} ${n1(10 * k)}Z" fill="#4fa64a" stroke="#2c6e30" stroke-width="1"/>`
      : `<path d="M${n1(x)} ${y}q${n1((R() - 0.5) * 2)} ${n1(-7 * k)} ${n1(4 * k)} ${n1(-7 * k)}q${n1(3 * k)} 0 ${n1(3 * k)} ${n1(4 * k)}M${n1(x)} ${n1(y - 4 * k)}q${n1(-4 * k)} ${n1(-3 * k)} ${n1(-5 * k)} ${n1(2 * k)}" stroke="#a07a34" stroke-width="1.500"/>`;
  return beds + spots.map(plant).join('');
}

// ==================== ВИНТ ====================
// Ось наклонена, как советует Витрувий: на 5 долей длины 3 доли высоты. Рисунок ведётся в осях самого винта:
// x — вдоль оси вверх, y — поперёк (вниз-вправо). Мы чуть смотрим на верхний торец, поэтому круги — эллипсы
// со сжатием view. Точка на расстоянии q от оси под углом f: x = s − view·q·sin f, y = q·cos f;
// f = 0 — низ, 90° — ближняя к нам сторона, 180° — верх.
export const SCREW = { origin: [44, 218], tilt: deg(Math.asin(3 / 5)), len: 230, casing: 26, blade: 22.5, core: 7.5, pitch: 38, view: 0.42, hand: 1, crank: 23, crankAt: 254, grip: 24, water: 206, bank: 178, fill: 4.6 };
export function makeScrew(g = SCREW) {
  const k = g.view;
  const at = (s, f, q) => [s - k * q * Math.sin(f), q * Math.cos(f)];
  // Правый винт (hand = 1): уходя вверх по оси, нитка идёт против роста f.
  const helixF = s => Math.PI - (g.hand * TAU * s) / g.pitch;
  const helixS = f => (g.hand * (Math.PI - f) * g.pitch) / TAU;
  const world = p => {
    const [x, y] = turn(p, -g.tilt);
    return [x + g.origin[0], y + g.origin[1]];
  };
  const arc = (s, q, f0, f1, n = 14) => range(n + 1, i => at(s, f0 + ((f1 - f0) * i) / n, q));
  const band = (a, b, q) => poly([...arc(a, q, 0, Math.PI), ...arc(b, q, Math.PI, 0)]);
  const TK = 5;
  // ближняя и дальняя половины витка, начатого в точке s0
  const curve = (s0, q, f0, f1, shift = 0) => range(17, i => {
    const f = f0 + ((f1 - f0) * i) / 16;
    const [x, y] = at(s0 + helixS(f) + shift, f, q);
    return [x, y];
  });
  const [near0, near1] = g.hand > 0 ? [Math.PI, 0] : [0, Math.PI];
  const farTo = g.hand > 0 ? -Math.PI : TAU;
  const turns = range(Math.ceil(g.len / g.pitch) + 3, i => (i - 2) * g.pitch);
  const far = turns.map(s => {
    const [o, i] = [curve(s, g.blade, near1, farTo), curve(s, g.core, near1, farTo)];
    return `<path d="${poly([...o, ...i.reverse()])}" fill="#8f5d18" stroke="#5a3508" stroke-width=".9"/><path d="${line(o)}" stroke="#c98f35" stroke-width="2.200"/>`;
  }).join('');
  const near = turns.map(s => {
    const [o, i, b] = [curve(s, g.blade, near0, near1), curve(s, g.core, near0, near1), curve(s, g.blade, near0, near1, -TK)];
    return `<path d="${poly([...o, ...i.reverse()])}" fill="#c98a2c" stroke="#6d3f08" stroke-width=".8"/><path d="${poly([...o, ...b.reverse()])}" fill="url(#~gold)" stroke="#6d3f08" stroke-width=".9"/><path d="${line(o.slice(2, 9))}" stroke="#fff3c4" stroke-width="1.200"/>`;
  }).join('');
  // Вода лежит между витками: участок ближней стенки ниже горизонтали. up — высота точки над осью начала.
  const [st, ct] = [Math.sin(rad(g.tilt)), Math.cos(rad(g.tilt))];
  const up = ([x, y]) => x * st - y * ct;
  const cut = (pts, level) => {
    const out = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const [a, b] = [up(p) - level, up(q) - level];
      if (a <= 0) out.push(p);
      if (a * b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    });
    return out;
  };
  const pocket = s => cut([...curve(s, g.blade, near0, near1), ...curve(s + g.pitch, g.blade, near0, near1, -TK).reverse()], s * st + g.fill);
  const pools = turns.map(s => {
    const p = pocket(s);
    const top = p.filter(q => Math.abs(up(q) - (s * st + g.fill)) < 0.01);
    return `<path d="${poly(p)}" fill="url(#~water)" opacity=".88"/><path d="${line(top)}" stroke="#e6f6ff" stroke-width="1.800"/>`;
  }).join('');
  // труба: стенка с окном, сквозь которое виден винт
  const win = { a: 24, b: 200, lo: rad(30), hi: rad(146) };
  const hole = q => {
    const p = [...arc(win.a, q, win.lo, win.hi), ...arc(win.b, q, win.hi, win.lo)];
    return poly(p);
  };
  const body = `${line([...arc(0, g.casing, 0, Math.PI)])}L${pt(g.len, -g.casing)}A${n1(k * g.casing)} ${g.casing} 0 0 0 ${pt(g.len, g.casing)}Z`;
  const staves = (q, from, to, list) => list.map(d => line([at(from, rad(d), q), at(to, rad(d), q)])).join('');
  const R = rng(9);
  const fibres = range(26, () => {
    const f = rad(R() < 0.45 ? 4 + R() * 22 : 150 + R() * 26);
    const s = 8 + R() * (g.len - 40);
    return line([at(s, f, g.casing), at(s + 10 + R() * 20, f, g.casing)]);
  }).join('');
  const hoop = (s, w = 8) => `<path d="${band(s, s + w, g.casing + 0.8)}" fill="url(#~ironD)" stroke="#262b3b"/>${bolt(...at(s + w / 2, rad(40), g.casing), 1.5)}${bolt(...at(s + w / 2, rad(120), g.casing), 1.5)}`;
  const local = `translate(${g.origin[0]} ${g.origin[1]}) rotate(${n2(-g.tilt)})`;
  const lip = world([g.len, g.casing - 3]);
  const rim = range(24, i => [k * (g.casing - 2) * Math.cos((TAU * i) / 24), (g.casing - 2) * Math.sin((TAU * i) / 24)]);
  const mouth = cut(rim, -(g.casing - 2) * ct + 7).map(([x, y]) => [x + g.len, y]);
  const tub = [lip[0] + 26, 132];
  const saddle = world([166, g.casing + 3]);
  const hubW = world([g.crankAt, 0]);
  const legs = (dx, dy, seed) => `${beam(saddle[0] - 20 + dx, g.bank + 1 + dy, saddle[0] - 4 + dx, saddle[1] + 1 + dy, 10, { seed, depth: [-3, -2] })}${beam(saddle[0] + 24 + dx, g.bank + 1 + dy, saddle[0] + 6 + dx, saddle[1] + 1 + dy, 10, { seed: seed + 1, depth: [-3, -2] })}`;
  return {
    id: 'screw',
    name: 'Винт',
    phrase: 'Крутишь ручку, и вода из реки поднимается по виткам к огороду.',
    box: [0, 0, 320, 240],
    icon: [6, 14, 306, 226],
    period: 2.6,
    still: 0.12,
    build: 0.12,
    geometry: g,
    parts: [
      { id: 'trestle', name: 'Козлы', frame: [151, 122, 75, 62] },
      { id: 'tub', name: 'Кадка', frame: [223, 119, 90, 63] },
      { id: 'pipe', name: 'Труба', frame: [17, 50, 239, 190] },
      { id: 'screw', name: 'Винт', frame: [31, 64, 214, 168] },
      { id: 'crank', name: 'Ручка', frame: [219, 43, 46, 42] },
    ],
    clips: {
      inPipe: `<path d="${line(arc(2, g.blade + 0.6, 0, Math.PI))}L${pt(g.len - 6, -g.blade - 0.6)}A${n1(k * g.blade)} ${g.blade + 0.6} 0 0 0 ${pt(g.len - 6, g.blade + 0.6)}Z"/>`,
      stream: `<path d="M${pt(lip[0] - 2.5, lip[1] + 1)}L${pt(lip[0] + 4, lip[1] - 6)}C${pt(lip[0] + 14, lip[1] - 5)} ${pt(lip[0] + 25, lip[1] + 22)} ${pt(tub[0] + 2.5, tub[1] + 3)}H${n1(tub[0] - 7)}C${pt(tub[0] - 9, tub[1] - 26)} ${pt(lip[0] + 10, lip[1] + 14)} ${pt(lip[0] - 2.5, lip[1] + 4)}Z"/>`,
    },
    layers: [
      { back: true, svg: canyon(g) },
      {
        scene: true,
        svg: riverBank(g),
      },
      { part: 'trestle', svg: `${legs(-13, -11, 51)}${beam(saddle[0] - 27, g.bank - 22, saddle[0] + 6, g.bank - 22, 6, { seed: 55 })}${legs(0, 0, 53)}${beam(saddle[0] - 17, g.bank - 13, saddle[0] + 23, g.bank - 13, 6, { seed: 56 })}${bolt(saddle[0] - 14, g.bank - 13, 1.8)}${bolt(saddle[0] + 19, g.bank - 13, 1.8)}` },
      {
        part: 'pipe',
        svg: `<g transform="${local}"><path d="${body}" fill="#3a2010"/><path d="${staves(g.casing - 2, 6, g.len, [-20, -45, -70, -95, -120, -145])}" stroke="#6b3f20" stroke-width="1.200"/><ellipse cx="${g.len}" rx="${n1(k * g.casing)}" ry="${g.casing}" fill="#2a1509"/></g>`,
      },
      {
        part: 'screw',
        svg: `<g transform="${local}"><g clip-path="url(#~inPipe)"><g @flow>${far}</g></g><path d="M-4 -${g.core}H${g.crankAt - 12}V${g.core}H-4a${n1(k * g.core)} ${g.core} 0 0 1 0 -${2 * g.core}Z" fill="url(#~wood)" stroke="${INK}"/><path d="M6 -3.500H${g.len - 10}M20 2.500H${g.len - 30}" stroke="#5e341a" stroke-width=".9" opacity=".6"/><g clip-path="url(#~inPipe)"><g @flow>${near}</g></g></g>`,
      },
      { scene: true, when: 'all', svg: `<g transform="${local}"><g clip-path="url(#~inPipe)"><g @flow>${pools}</g></g></g>` },
      {
        part: 'pipe',
        svg: `<g transform="${local}"><path d="${body}${hole(g.casing)}" fill="url(#~wood)" fill-rule="evenodd" stroke="${INK}" stroke-width="1.300"/><path d="${staves(g.casing, 4, g.len - 2, [14, 163])}${staves(g.casing, 4, win.a, [50, 75, 100, 125])}${staves(g.casing, win.b, g.len - 2, [50, 75, 100, 125])}" stroke="${INK}" stroke-width="1.100" opacity=".8"/><path d="${fibres}" stroke="#f2c794" stroke-width=".9" opacity=".5"/><path d="${hole(g.casing)}" stroke="#5a3018" stroke-width="4.600"/><path d="${hole(g.casing)}" stroke="#e9b981" stroke-width="2.600"/>${hoop(8)}${hoop(161)}${hoop(g.len - 22)}<path d="M${pt(g.len, -g.casing)}A${n1(k * g.casing)} ${g.casing} 0 0 1 ${pt(g.len, g.casing)}A${n1(k * g.casing)} ${g.casing} 0 0 1 ${pt(g.len, -g.casing)}" stroke="${INK}" stroke-width="4.200"/><path d="M${pt(g.len, -g.casing)}A${n1(k * g.casing)} ${g.casing} 0 0 1 ${pt(g.len, g.casing)}A${n1(k * g.casing)} ${g.casing} 0 0 1 ${pt(g.len, -g.casing)}" stroke="#dba166" stroke-width="2.200"/></g>`,
      },
      {
        // передняя кромка воды: нижний конец трубы виден сквозь неё
        scene: true,
        svg: `<path d="M0 ${g.water + 3}Q30 ${g.water - 1} 60 ${g.water + 4}T${EDGE + 4} ${g.water + 3}L${EDGE + 6} 240H0Z" fill="url(#~water)" opacity=".72"/><path d="M0 ${g.water + 3}Q30 ${g.water - 1} 60 ${g.water + 4}T${EDGE - 6} ${g.water + 3}" stroke="#e6f6ff" stroke-width="1.800"/><path d="M12 ${g.water + 14}h18M92 ${g.water + 18}h22M40 ${g.water + 27}h16" stroke="#bfe4ff" stroke-width="1.500" opacity=".7"/>${cliff(g)}`,
      },
      {
        part: 'trestle',
        svg: `<g transform="translate(${pt(...saddle)}) rotate(${n2(-g.tilt)})"><rect x="-24" y="-3" width="48" height="10" rx="2" fill="url(#~wood)" stroke="${INK}" stroke-width="1.300"/>${grain(-24, -3, 48, 10, rng(57), 0)}</g>`,
      },
      {
        part: 'tub',
        svg: `${shadow(tub[0], g.bank - 3, 42, 4)}<path d="M${n1(tub[0] - 42)} ${tub[1]}q4 10 42 10t42-10l-5 36q-2 7-10 7h-54q-8 0-10-7Z" fill="url(#~barrel)" stroke="${INK}"/><path d="${[-28, -12, 6, 24].map(x => `M${n1(tub[0] + x)} ${tub[1] + 9}l${n1(-x * 0.1)} 33`).join('')}" stroke="${INK}" stroke-width="1.300"/><path d="${[-35, -20, -3, 15, 32].map((x, i) => `M${n1(tub[0] + x)} ${tub[1] + 13 + (i % 2) * 7}q2 5 0 11`).join('')}" stroke="#f2c794" stroke-width="1" opacity=".6"/><path d="M${n1(tub[0] - 40)} ${tub[1] + 13}q8 9 40 9t40-9l-1 7q-8 9-39 9t-39-9Z" fill="url(#~iron)" stroke="#262b3b"/>${bolt(tub[0] - 25, tub[1] + 24, 1.5)}${bolt(tub[0] + 25, tub[1] + 24, 1.5)}<ellipse cx="${n1(tub[0])}" cy="${tub[1]}" rx="42" ry="10" fill="#4a2814" stroke="${INK}"/><ellipse cx="${n1(tub[0])}" cy="${tub[1]}" rx="40.500" ry="9" stroke="#dba166" stroke-width="2.600"/>`,
      },
      {
        scene: true,
        when: 'all',
        svg: `<g transform="${local}"><path d="${poly(mouth)}" fill="#5fb2f7" stroke="#e6f6ff" stroke-width="1.300"/></g><ellipse cx="${n1(tub[0])}" cy="${tub[1] + 2}" rx="38" ry="7" fill="url(#~water)"/><g clip-path="url(#~stream)"><rect x="${n1(lip[0] - 8)}" y="${n1(lip[1] - 6)}" width="50" height="80" fill="#5fb2f7"/><g @fall><path d="${range(7, i => range(3, j => `M${pt(lip[0] + 7 + j * 7 + (i % 2) * 3, lip[1] - 38 + i * 16 + j * 9)}q${n1(3 - j)} 4 ${n1(4 - j)} 9`).join('')).join('')}" stroke="#e6f6ff" stroke-width="1.800" opacity=".9"/></g></g><g stroke="#e6f6ff" stroke-width="1.500"><ellipse cx="${n1(tub[0] - 1)}" cy="${tub[1] + 2}" rx="13" ry="3" @ripple1/><ellipse cx="${n1(tub[0] - 1)}" cy="${tub[1] + 2}" rx="24" ry="5" @ripple2/></g>`,
      },
      { scene: true, when: 'some', svg: garden(g, false) },
      { scene: true, when: 'all', svg: garden(g, true) },
      {
        part: 'crank',
        svg: `<g transform="${local}"><g @arm><path d="M${g.crankAt} -4.500h${g.crank - 1}q5 4.500 0 9h-${g.crank - 1}Z" fill="url(#~ironD)" stroke="#262b3b" stroke-width="1.200"/><path d="M${g.crankAt + 4} -2.200h${g.crank - 8}" stroke="#e4e9f3" stroke-width="1.100" opacity=".7"/></g><path d="M${g.crankAt - 12} -8.500h9a3.600 8.500 0 0 1 0 17h-9a3.600 8.500 0 0 1 0-17Z" fill="url(#~ironD)" stroke="#262b3b"/><ellipse cx="${g.crankAt - 2}" rx="4.600" ry="8.500" fill="url(#~ironB)" stroke="#262b3b"/><g @grip><g transform="translate(${g.crankAt} 0)"><path d="M-3 -2.500h9v5h-9Z" fill="url(#~ironD)" stroke="#262b3b"/><path d="M5 -4.500q${n1(g.grip / 2)} -2.500 ${g.grip - 3} 0a2 4.500 0 0 1 0 9q-${n1(g.grip / 2 - 1)} 2.500 -${g.grip - 3} 0a2 4.500 0 0 1 0-9Z" fill="url(#~wood)" stroke="${INK}" stroke-width="1.200"/><path d="M9 -2.500h${g.grip - 10}" stroke="#ffe6c0" stroke-width="1.200" opacity=".7"/></g></g></g>`,
      },
    ],
    pose(t) {
      const spin = TAU * t; // угол f любой точки винта растёт: ближняя к нам сторона идёт вверх
      const f = rad(60) + spin;
      const [hx, hy] = at(0, f, g.crank);
      return {
        spin,
        rise: (g.hand * g.pitch * spin) / TAU, // на столько вода поднялась вдоль оси
        crankF: f,
        handle: [hx, hy], // от оси ручки, в осях винта
        hub: hubW,
        lowEnd: world([0, 0]),
        highLip: lip,
        tub,
        pocket: { level: g.fill, points: pocket(0) },
        fall: t * 3,
      };
    },
    moves(p) {
      const frac = v => v - Math.floor(v);
      return {
        flow: { x: frac(p.rise / g.pitch) * g.pitch },
        arm: { r: deg(Math.atan2(p.handle[1], p.handle[0])), cx: g.crankAt, cy: 0 },
        grip: { x: p.handle[0], y: p.handle[1] },
        fall: { x: 0, y: frac(p.fall) * 32 },
        ripple1: { o: 1 - frac(p.fall) },
        ripple2: { o: 0.9 * (1 - Math.abs(2 * frac(p.fall) - 1)) },
      };
    },
    // для проверки: точка на нитке винта, повёрнутого на spin, и её место на рисунке
    helix: { at, world, up, spin: (s, spin, q = g.blade) => at(s, helixF(s) + spin, q), curve: (s0, q, f) => at(s0 + helixS(f), f, q) },
  };
}

// ==================== КАТАПУЛЬТА ====================
// Одноплечая машина на скрученном канате. Рычаг опущен воротом, канат тянет его вверх, мягкая перекладина
// останавливает. Мандарин летит с той скоростью и туда, куда двигалась чаша в этот миг: по касательной.
// Рычаг в заряженном положении лежит выше рамы, стойки перекладины стоят впереди каната: ничто не закрывает рычаг.
export const CATAPULT = {
  axis: [142, 204], depth: [-40, -25], arm: 114, cupLift: 13, thick: 12, rest: 12, stop: 50, barAt: 68, barR: 10, gravity: 720,
  winch: [46, 231], winchR: 7, hookAt: 95, land: [[272, 249], [320, 228], [364, 249]], hold: 0.5, wait: 0.7, reload: 1.7,
};
export function makeCatapult(g = CATAPULT) {
  const [qx, qy] = g.axis;
  const [dx, dy] = g.depth;
  const nearBy = ([x, y]) => [x - dx / 2, y - dy / 2]; // точка средней плоскости → ближняя рама
  // Рычаг нарисован лежащим влево вдоль −x от оси; elev — его подъём над горизонталью, градусы.
  const onArm = (along, lift, elev) => turn([qx - along, qy - lift], elev, g.axis);
  const cup0 = [g.arm, g.cupLift];
  const reach = Math.hypot(...cup0);
  const sweep = g.stop - g.rest;
  // Вылет: касательная к дуге чаши в точке остановки; скорость такая, чтобы попасть в точку land[power].
  const start = onArm(...cup0, g.stop);
  const [rx, ry] = [start[0] - qx, start[1] - qy];
  const dir = [-ry / reach, rx / reach];
  const shots = g.land.map(([x, y]) => {
    const [X, Y] = [x - start[0], y - start[1]];
    const v = Math.sqrt((g.gravity * X * X) / (2 * dir[0] * dir[0] * (Y - (X * dir[1]) / dir[0])));
    return { v, flight: X / (v * dir[0]), swing: ((Math.PI / 2) * rad(sweep) * reach) / v };
  });
  const period = Math.max(...shots.map(s => g.hold + s.swing + s.flight + g.wait + g.reload + 0.2));
  const bar = (() => {
    const lift = g.thick / 2 + g.barR; // подушка касается передней стороны рычага
    return onArm(g.barAt, lift, g.stop);
  })();
  const [bx, by] = nearBy(bar);
  const [nx, ny] = nearBy(g.axis);
  const [wx, wy] = nearBy(g.winch);
  const railY = ny + 19; // верх ближнего бруса; над ним горб с железным кольцом для каната
  const [railL, railR, railH] = [53, 250, 16];
  // дальняя рама темнее: рычаг и канат на ней не теряются
  const FAR = { fill: 'woodD', shades: ['#b98452', '#8a5530', '#4e2811'] };
  const rail = (ox, oy, seed, far) => {
    const top = [[railL, railY], [nx - 33, railY], [nx - 23, railY - 18], [nx - 11, railY - 38], [nx + 11, railY - 38], [nx + 23, railY - 18], [nx + 33, railY], [railR, railY]].map(([x, y]) => [x + ox, y + oy]);
    const all = [...top, [railR + ox, railY + railH + oy], [railL + ox, railY + railH + oy]];
    return `${sides(all, [-7, -4.4], far ? FAR.shades : undefined)}<path d="${poly(all)}" fill="url(#~${far ? FAR.fill : 'wood'})" stroke="${INK}" stroke-width="1.400"/>${grain(railL + 2 + ox, railY + oy, railR - railL - 4, railH, rng(seed), 2)}<path d="${line(top)}" transform="translate(0 1.500)" stroke="#ffe6c0" stroke-width="1.100" opacity="${far ? 0.25 : 0.6}"/>`;
  };
  // две наклонные ноги сходятся у перекладины: треугольник держит удар
  const post = (ox, oy, seed, far) =>
    [[railR - 12, 10], [206, 12]].map(([x, w], i) => beam(x + ox, railY + 4 + oy, bx + ox, by + 1 + oy, w, { seed: seed + i, depth: [-5, -3], fill: far ? FAR.fill : 'wood' })).join('');
  const [fx, fy] = [nx + dx, ny + dy];
  const skein = (() => {
    const len = Math.hypot(dx, dy);
    const [tx, ty] = [dx / len, dy / len];
    const r = 15;
    let marks = '';
    for (let i = -3; i * 5 < len + 4; i++) {
      const s = i * 5;
      const a = [nx + tx * s - ty * r, ny + ty * s + tx * r];
      const b = [nx + tx * (s + 13) + ty * r, ny + ty * (s + 13) - tx * r];
      marks += `M${pt(...a)}Q${pt((a[0] + b[0]) / 2 + tx * 5, (a[1] + b[1]) / 2 + ty * 5)} ${pt(...b)}`;
    }
    return { quad: [[nx - ty * r, ny + tx * r], [nx + ty * r, ny - tx * r], [fx + ty * r, fy - tx * r], [fx - ty * r, fy + tx * r]], marks };
  })();
  const washer = (x, y) =>
    `<circle cx="${n1(x)}" cy="${n1(y)}" r="16" fill="url(#~ironD)" stroke="#262b3b"/><circle cx="${n1(x)}" cy="${n1(y)}" r="11.500" fill="#4a2f12" stroke="#262b3b"/>${range(8, i => {
      const [a, b] = turn([x + 13.800, y], i * 45 + 22, [x, y]);
      return `<circle cx="${n1(a)}" cy="${n1(b)}" r="1.100" fill="#262b3b"/>`;
    }).join('')}<g transform="rotate(-24 ${n1(x)} ${n1(y)})">${[-7, -2.4, 2.4, 7].map(o => {
      const h = Math.sqrt(11 * 11 - o * o);
      return rope(x + o, y - h, x + o, y + h, { w: 3.6, step: 4 });
    }).join('')}<rect x="${n1(x - 13)}" y="${n1(y - 2.6)}" width="26" height="5.200" rx="1.500" fill="url(#~ironD)" stroke="#262b3b"/></g>`;
  const cupX = qx - g.arm;
  const deck = qy - g.thick / 2;
  const roll = range(7, i => {
    const t = (i + 0.5) / 7;
    return [bar[0] - dx / 2 + dx * t, bar[1] - dy / 2 + dy * t];
  });
  const wheels = [[108, railY + 20], [212, railY + 20]];
  const [goalX, goalY] = g.land[1];
  const ground = railY + 37;
  return {
    id: 'catapult',
    name: 'Катапульта',
    phrase: 'Скрученный канат раскручивается и бросает мандарин.',
    box: [0, 0, 380, 285],
    icon: [0, 98, 256, 184],
    period,
    still: 0,
    build: 0,
    choices: ['Слабо', 'Средне', 'Сильно'],
    results: ['Недолёт! А если сильнее?', 'Прямо в корзину!', 'Перелёт! Нужно чуть слабее.'],
    geometry: { ...g, start, dir, reach, bar, shots, period },
    parts: [
      { id: 'wheels', name: 'Колёса', frame: [42, 207, 87, 69] },
      { id: 'frame', name: 'Рама', frame: [2, 116, 252, 140] },
      { id: 'rope', name: 'Канат', frame: [110, 175, 72, 61] },
      { id: 'lever', name: 'Рычаг', frame: [18, 169, 137, 46] },
      { id: 'cup', name: 'Чаша', frame: [14, 154, 40, 38] },
      { id: 'winch', name: 'Лебёдка', frame: [25, 173, 60, 89] },
    ],
    clips: { aboveWinch: `<rect x="-40" y="0" width="300" height="${g.winch[1]}"/>`, skein: `<path d="${poly(skein.quad)}"/>` },
    layers: [
      { back: true, svg: beach(380, 285, 158, 226) },
      { back: true, svg: `${shadow(goalX, goalY + 28, 36, 5)}<g transform="translate(${goalX} ${goalY + 2})"><path d="M-26 0q3 27 8 27h36q5 0 8-27Z" fill="#c98a4b" stroke="${INK}"/><path d="M-24 9h48M-22 18h44M-14 1l2 25M-4 1l1 26M6 1v26M16 1l-3 25" stroke="#7b4526" stroke-width="1.500"/><ellipse rx="26" ry="6" fill="#5a3018" stroke="${INK}"/><ellipse rx="25" ry="5.200" stroke="#e9b981" stroke-width="2.200"/></g>` },
      { scene: true, svg: shadow(136, ground - 5, 122, 9) },
      { part: 'wheels', svg: `${wheels.map(([x, y], i) => wheel(x + dx, y + dy, 17, { from: 10 + i * 17 })).join('')}` },
      { part: 'frame', svg: `${rail(dx, dy, 61, true)}${post(dx, dy, 63, true)}` },
      { part: 'frame', svg: `<path d="${poly([[railR - 4, railY + 2], [railR, railY + 12], [railR + dx, railY + 12 + dy], [railR - 4 + dx, railY + 2 + dy]])}" fill="#7b4526" stroke="${INK}"/>` },
      {
        part: 'rope',
        svg: `<path d="${poly(skein.quad)}" fill="#dcb873" stroke="#5a3d16" stroke-width="1.500"/><g clip-path="url(#~skein)"><path d="${skein.marks}" stroke="#7a5522" stroke-width="2.200"/><path d="${skein.marks}" transform="translate(-1.900 -1)" stroke="#fbe9bd" stroke-width="1.300"/></g><path d="${poly(skein.quad)}" stroke="#5a3d16" stroke-width="1.500"/>`,
      },
      {
        part: 'frame',
        // перекладина из бруса, посередине обмотана мягкой подушкой
        svg: `${beam(roll[0][0] + dx * 1.02, roll[0][1] + dy * 1.02, roll[0][0] - dx * 0.02, roll[0][1] - dy * 0.02, 11, { seed: 66, knots: 0, depth: [-3, -2] })}${roll.slice(1, 6).reverse().map(([x, y]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${g.barR}" fill="#c4473a" stroke="#6b2018" stroke-width="1.100"/>`).join('')}<path d="${roll.slice(1, 6).map(([x, y]) => `M${pt(x - g.barR * 0.8, y - g.barR * 0.45)}A${g.barR} ${g.barR} 0 0 1 ${pt(x + g.barR * 0.35, y - g.barR * 0.92)}`).join('')}" stroke="#f5a89d" stroke-width="1.400"/>`,
      },
      {
        part: 'winch',
        svg: `<g clip-path="url(#~aboveWinch)"><g @line><g transform="translate(${pt(...onArm(g.hookAt, -g.thick / 2, 0))}) rotate(90)">${rope(0, 0, 130, 0, { w: 3.6, step: 4 })}</g></g></g>`,
      },
      {
        part: 'lever',
        m: 'arm',
        svg: `${beam(qx - g.arm - 8, qy, qx + 8, qy, g.thick, { seed: 67, knots: 2, fill: 'woodL' })}${strap(qx - 70, qy, 0, 6, g.thick + 1)}${strap(qx - 34, qy, 0, 6, g.thick + 1)}`,
      },
      {
        part: 'winch',
        m: 'arm',
        svg: `<path d="M${n1(qx - g.hookAt - 3)} ${n1(qy - 7)}h6v14h-6Z" fill="url(#~ironD)" stroke="#262b3b"/><circle cx="${n1(qx - g.hookAt)}" cy="${n1(qy + 8)}" r="2.600" stroke="#262b3b" stroke-width="2.600"/>`,
      },
      { part: 'cup', m: 'arm', svg: `<ellipse cx="${cupX}" cy="${deck - 12}" rx="16" ry="3.600" fill="#7a4a0c" stroke="#ffe08a" stroke-width="1.300"/>` },
      { scene: true, when: 'all', m: 'load', svg: `<g transform="translate(${pt(...onArm(...cup0, 0))})">${orange(0, 0, 9)}</g>` },
      {
        part: 'cup',
        m: 'arm',
        svg: `<path d="M${cupX - 5} ${deck - 1}h10v${g.thick + 2}h-10Z" fill="url(#~ironD)" stroke="#262b3b"/>${bolt(cupX, qy, 1.8)}<path d="M${cupX - 16} ${deck - 12}q16 7.200 32 0-1 13-11 14h-10q-10-1-11-14Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M${cupX - 16} ${deck - 11.4}q16 7.200 32 0" stroke="#fff3c4" stroke-width="1.300"/><path d="M${cupX - 12} ${deck - 5}q2 4 7 5" stroke="#fff3c4" stroke-width="1.500" opacity=".85"/>`,
      },
      {
        // витки каната на корне рычага ходят вместе с ним
        part: 'rope',
        m: 'arm',
        svg: [-17, -10.5, -4].map(o => rope(qx + o, qy - 8.5, qx + o + 4, qy + 8.5, { w: 5, step: 4.6 })).join(''),
      },
      {
        // барабан между брусьями: лебёдка опускает рычаг
        part: 'winch',
        svg: `${beam(wx + dx * 0.86, wy + dy * 0.86, wx, wy, 13, { seed: 68, knots: 0 })}${['#6a4a1f', '#f0d9a2'].map((c, j) => `<path d="${range(5, i => `M${pt(g.winch[0] + 6 - i * 3.6, g.winch[1] - 4.5 - i * 2.2)}l4.500 12.500`).join('')}" stroke="${c}" stroke-width="${j ? 2.2 : 3.8}"/>`).join('')}`,
      },
      { part: 'frame', svg: `${rail(0, 0, 62)}${post(0, 0, 64)}${bolt(bx, by, 5, 'goldB')}${bolt(railR - 13, railY + 7, 2.4)}${bolt(205, railY + 7, 2.4)}` },
      { part: 'rope', svg: washer(nx, ny) },
      {
        part: 'winch',
        svg: `<g @spokes>${[45, 135].map(a => `<g transform="rotate(${a} ${n1(wx)} ${n1(wy)})">${beam(wx - 19, wy, wx + 19, wy, 5.4, { seed: 70 + a, knots: 0, fill: 'woodL' })}</g>`).join('')}</g>${bolt(wx, wy, 6, 'goldB')}`,
      },
      { part: 'wheels', svg: wheels.map(([x, y], i) => wheel(x, y, 17, { from: 5 + i * 13 })).join('') },
      { scene: true, when: 'all', m: 'shot', svg: orange(0, 0, 9) },
      { back: true, svg: `<g transform="translate(${goalX} ${goalY + 2})"><path d="M-26 0q26 12 52 0-3 27-8 27h-36q-5 0-8-27Z" fill="#c98a4b" stroke="${INK}"/><path d="M-24 9q24 7 48 0M-22 18q22 6 44 0M-14 5l2 21M-4 6l1 21M6 6v21M16 5l-3 21" stroke="#7b4526" stroke-width="1.500"/><path d="M-25.500 .5q25.500 11 51 0" stroke="${INK}" stroke-width="4"/><path d="M-25.500 .5q25.500 11 51 0" stroke="#e9b981" stroke-width="2.200"/></g>` },
    ],
    /** t — фаза, power — 0, 1 или 2. */
    pose(t, power = 1) {
      const s = shots[power];
      const time = (t - Math.floor(t)) * period;
      const t0 = g.hold; // отпустили
      const t1 = t0 + s.swing; // рычаг ударил в перекладину — вылет
      const t2 = t1 + s.flight; // приземление
      const t3 = t2 + g.wait; // начали крутить ворот
      const t4 = t3 + g.reload;
      let elev = g.rest;
      if (time >= t0 && time < t1) elev = g.rest + sweep * (1 - Math.cos((Math.PI / 2) * ((time - t0) / s.swing)));
      else if (time >= t1 && time < t3) {
        const u = time - t1; // короткий отскок от подушки
        elev = g.stop - 5 * Math.abs(Math.sin(u * 15)) * Math.exp(-u * 7);
      } else if (time >= t3 && time < t4) elev = g.stop - sweep * (0.5 - Math.cos(Math.PI * ((time - t3) / g.reload)) / 2);
      const fly = clamp(time - t1, 0, s.flight);
      const flying = time >= t1 && time < t4;
      const cup = onArm(...cup0, elev);
      const shot = flying ? [start[0] + s.v * dir[0] * fly, start[1] + s.v * dir[1] * fly + (g.gravity * fly * fly) / 2] : cup;
      const hook = onArm(g.hookAt, -g.thick / 2, elev);
      const [hx, hy] = [g.winch[0] - hook[0], g.winch[1] - hook[1]];
      return {
        time, release: t1, landed: t2, power, elev, cup, shot, flying,
        head: onArm(g.arm, 0, elev),
        touch: onArm(g.barAt, g.thick / 2, elev), // место рычага, которое ложится на подушку
        fade: time < t3 ? 1 : clamp(1 - (time - t3) / 0.5, 0, 1),
        load: flying ? 0 : time >= t4 ? clamp((time - t4) / 0.15, 0, 1) : 1,
        hook,
        lineLen: Math.hypot(hx, hy),
        lineDir: deg(Math.atan2(hy, hx)),
        restLen: Math.hypot(...onArm(g.hookAt, -g.thick / 2, g.rest).map((v, i) => g.winch[i] - v)),
        roll: flying ? fly * 420 : 0,
      };
    },
    moves(p) {
      const h0 = onArm(g.hookAt, -g.thick / 2, 0);
      return {
        arm: { r: p.elev, cx: qx, cy: qy },
        load: { r: p.elev, cx: qx, cy: qy, o: p.load },
        shot: { x: p.shot[0], y: p.shot[1], r: p.roll, o: p.flying ? p.fade : 0 },
        line: { x: p.hook[0] - h0[0], y: p.hook[1] - h0[1], r: p.lineDir - 90, cx: h0[0], cy: h0[1] },
        spokes: { r: deg((p.lineLen - p.restLen) / g.winchR), cx: wx, cy: wy },
      };
    },
  };
}

// ==================== КОРАБЛЬ ====================
// Нос справа. Вода стоит на высоте water; корпус ниже неё обшит свинцом, как писали о «Сиракузии».
// Лопасть ходит по петле: назад — под водой, вперёд — над водой. Волны уходят назад с той же скоростью,
// с какой гребут вёсла, поэтому лопасть в воде почти стоит, а корабль едет.
export const SHIP = { water: 178, center: [158, 178], pitch: 1, heave: 1.2, oars: 11, firstPort: 82, portStep: 15, portY: 156, tipX: -7, tipY: 181.5, strokeX: 12, strokeY: 9.5, blade: 12 };
export function makeShip(g = SHIP) {
  const wave = (TAU * g.strokeX) / 2; // длина волны: за один гребок корабль проходит две
  const sheer = x => 139 - 29 * Math.abs((158 - x) / 130) ** 2.3;
  const HULL = 'M16 108C38 128 82 139 158 139S274 130 293 103L299 106C292 130 284 150 287 168L314 177V183L286 190C270 205 250 208 226 208H98C62 208 42 190 33 162 27 142 20 126 13 112Z';
  const along = (off, f, a = 20, b = 292) => line(range(25, i => {
    const x = a + ((b - a) * i) / 24;
    return [x, sheer(x) + off + (f ?? 0) * (208 - sheer(x))];
  }));
  const R = rng(17);
  const nails = range(44, i => {
    const x = 34 + i * 5.7;
    return `M${pt(x, sheer(x) + 8.500)}h.1`;
  }).join('');
  const fibres = range(40, () => {
    const x = 36 + R() * 220;
    const y = sheer(x) + 16 + R() * 26;
    return `M${pt(x, y)}q6 ${n1(R())} ${n1(9 + R() * 12)} 0`;
  }).join('');
  const crown = (x, y, w, h, seed) => {
    const top = y - h;
    const teeth = `M${x} ${y}V${top}h${n1(w / 5)}v5h${n1(w / 5)}v-5h${n1(w / 5)}v5h${n1(w / 5)}v-5h${n1(w / 5)}V${y}Z`;
    return `<path d="${teeth}" transform="translate(-5 -3)" fill="#7b4526" stroke="${INK}"/><path d="${teeth}" fill="url(#~barrel)" stroke="${INK}" stroke-width="1.200"/><path d="M${x} ${top + 9}h${w}M${x} ${n1(y - h * 0.38)}h${w}" stroke="${INK}" stroke-width="1.100"/><path d="M${x + w / 2 - 3} ${n1(y - h * 0.45)}v-7q3-4 6 0v7Z" fill="#2a1509" stroke="#e9b981" stroke-width=".9"/>${grain(x, top + 10, w, h - 12, rng(seed), 0)}`;
  };
  /** Парус: u — слева направо, v — сверху вниз; ветер дует с кормы и выгибает его к носу. */
  const sail = (x, top, foot, hw, bulge, stripes) => {
    const p = (u, v) => {
      const b = bulge * Math.sin(Math.PI * (0.12 + 0.8 * v));
      return [x - hw + 2 * hw * u + b * (0.75 + 0.45 * u), top + (foot - top) * v - 9 * Math.sin(Math.PI * u) * v * v - 3 * u];
    };
    const col = (u, n = 9) => range(n, i => p(u, i / (n - 1)));
    const row = (v, n = 9) => range(n, i => p(i / (n - 1), v));
    const panel = (a, b) => poly([...col(a), ...row(1).filter((_, i) => i / 8 > a && i / 8 < b), ...col(b).reverse(), ...row(0).filter((_, i) => i / 8 > a && i / 8 < b).reverse()]);
    return {
      p,
      svg: `<path d="${panel(0, 1)}" fill="url(#~sail)" stroke="#a98a5a" stroke-width="1.300"/>${stripes.map(([a, b]) => `<path d="${panel(a, b)}" fill="url(#~red)"/>`).join('')}<path d="${[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map(u => line(col(u))).join('')}" stroke="#8a6a3c" stroke-width=".8" opacity=".55"/><path d="${[0.2, 0.4, 0.6, 0.8].map(v => line(row(v))).join('')}" stroke="#8a6a3c" stroke-width=".8" opacity=".4"/><path d="${panel(0.8, 1)}" fill="#7a5a2b" opacity=".2"/><path d="${line(row(1))}" stroke="#d6b574" stroke-width="1.800"/>`,
    };
  };
  const main = sail(160, 34, 108, 33, 9, [[0.125, 0.25], [0.75, 0.875]]);
  const aft = sail(100, 58, 112, 22, 7, [[0.375, 0.625]]);
  const fore = sail(219, 58, 112, 22, 7, [[0.375, 0.625]]);
  const mast = (x, top, w) => `<path d="M${x - w / 2} ${n1(sheer(x) + 3)}L${n1(x - w / 2 + 1)} ${top}h${n1(w - 2)}L${n1(x + w / 2)} ${n1(sheer(x) + 3)}Z" fill="url(#~barrel)" stroke="${INK}" stroke-width="1.100"/><path d="${range(4, i => top + 22 + i * 24).filter(y => y < sheer(x)).map(y => `M${n1(x - w / 2)} ${n1(y)}h${n1(w)}`).join('')}" stroke="#d6b574" stroke-width="1.800"/>${bolt(x, top - 1.5, 2.6, 'goldB')}`;
  const yard = (x, y, hw) => beam(x - hw - 5, y + 1.5, x + hw + 5, y - 4, 4.6, { seed: x, knots: 0 });
  const cords = (list, w = 0.9) => `<path d="${list.map(([a, b]) => line([a, b])).join('')}" stroke="#6a4a1f" stroke-width="${w}"/>`;
  const oar = `<path d="M10 0H70" stroke="${INK}" stroke-width="3.800"/><path d="M10 0H70" stroke="#d79a5e" stroke-width="2.200"/><path d="M0 0q2-3.400 7-3.200t7 2v2.400q-2 1.800-7 2t-7-3.200Z" fill="#e0a56e" stroke="${INK}"/><path d="M2 0h11" stroke="#8a5028" stroke-width=".9"/>`;
  const ports = range(g.oars, i => g.firstPort + i * g.portStep);
  const waterLine = (y, a) => {
    let d = `M${n1(-2 * wave)} ${y}`;
    for (let x = -2 * wave; x < 320 + wave; x += wave) d += `q${n2(wave / 4)} ${-a} ${n2(wave / 2)} 0t${n2(wave / 2)} 0`;
    return d;
  };
  return {
    id: 'ship',
    name: 'Корабль',
    phrase: 'Вода держит огромный корабль, а вёсла толкают его вперёд.',
    box: [0, 0, 320, 240],
    icon: [0, 0, 320, 236],
    period: 2.8,
    still: 0.2,
    build: 0.2,
    geometry: { ...g, wave, sheer, ports, keel: 208 },
    parts: [
      { id: 'hull', name: 'Корпус', frame: [2, 61, 317, 153] },
      { id: 'towers', name: 'Башни', frame: [36, 87, 40, 53] },
      { id: 'masts', name: 'Мачты', frame: [15, 15, 284, 133] },
      { id: 'sails', name: 'Паруса', frame: [69, 5, 185, 138] },
      { id: 'rudder', name: 'Руль', frame: [15, 114, 56, 92] },
      { id: 'oars', name: 'Вёсла', frame: [72, 153, 62, 43] },
    ],
    clips: {
      hull: `<path d="${HULL}"/>`,
      dry: `<rect x="0" y="0" width="320" height="${g.water}"/>`,
      outside: `<rect x="0" y="${g.portY}" width="320" height="90"/>`,
    },
    layers: [
      {
        back: true,
        svg: `<rect width="320" height="240" fill="url(#~sky)"/><circle cx="286" cy="28" r="15" fill="#fff3bf"/>${cloud(8, 20, 0.9)}${cloud(196, 10, 0.6)}<path d="M0 152V138Q26 118 52 134T104 152ZM238 152Q270 126 320 138V152Z" fill="#a9d6d6"/><g fill="#fbf4e4" stroke="#cdbfa6" stroke-width=".7"><path d="M22 128h18l-9-6ZM24 129h2.500v9H24ZM30 129h2.500v9H30ZM36 129h2.500v9H36Z"/></g><rect y="152" width="320" height="88" fill="url(#~water)" opacity=".75"/>`,
      },
      { scene: true, svg: `<path d="M0 ${g.water - 3}H320V240H0Z" fill="url(#~water)" opacity=".85"/>` },
      { part: 'masts', m: 'ship', svg: `${cords([[[101, 48], [18, 108]], [[160, 24], [58, 128]], [[160, 24], [262, 126]], [[219, 48], [294, 102]], [[160, 26], [128, 138]], [[160, 26], [192, 138]], [[101, 50], [82, 134]], [[219, 50], [240, 132]]])}${mast(101, 48, 6)}${mast(219, 48, 6)}${mast(160, 22, 8)}` },
      {
        part: 'sails',
        m: 'ship',
        svg: `${[aft, fore, main].map(s => s.svg).join('')}<g transform="translate(168 72)"><g stroke="#94590f" stroke-width="2">${range(12, i => { const [a, b] = [turn([12, 0], i * 30), turn([15.5, 0], i * 30)]; return `<path d="${line([a, b])}"/>`; }).join('')}</g><circle r="10" fill="url(#~goldB)" stroke="#94590f"/></g>${yard(101, 57, 22)}${yard(220, 57, 22)}${yard(161, 33, 33)}${cords([[[162, 24], [126, 35]], [[162, 24], [196, 30]], [[102, 50], [77, 59]], [[102, 50], [125, 55]], [[220, 50], [196, 59]], [[220, 50], [244, 55]], [main.p(0, 1), [118, 137]], [main.p(1, 1), [208, 137]], [aft.p(0, 1), [72, 132]], [aft.p(1, 1), [132, 138]], [fore.p(0, 1), [190, 138]], [fore.p(1, 1), [248, 129]]])}<g @flag><path d="M160 11q9-5 17 0t18-1l-7 6 6 6q-9 3-17 0t-17 0Z" fill="#6c4cf1" stroke="#4a31bf"/><path d="M160 8v15" stroke="${INK}" stroke-width="2"/></g>`,
      },
      { part: 'towers', m: 'ship', svg: `${crown(44, 134, 26, 40, 81)}${crown(242, 134, 26, 40, 82)}` },
      {
        part: 'hull',
        m: 'ship',
        svg: `<g transform="translate(16 110)"><path d="M8-2C5-14 12-23 27-24 18-17 17-10 20-3Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M3 0C-5-16 2-31 20-36 11-26 9-13 15-2Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M-3 3C-17-15-11-39 11-45 0-33-2-16 8 0Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M-5-6Q-10-24 2-36M4-10Q1-22 12-31" stroke="#fff3c4" stroke-width="1.200" opacity=".8"/></g><path d="M288 106Q300 88 296 74 306 78 305 92 304 100 299 108Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="${range(15, i => { const x = 78 + i * 11.4; return `M${pt(x, sheer(x) + 1)}V${n1(sheer(x) - 8)}`; }).join('')}" stroke="${INK}" stroke-width="2"/><path d="${along(-8.500, 0, 72, 244)}" stroke="${INK}" stroke-width="4"/><path d="${along(-9, 0, 72, 244)}" stroke="#d79a5e" stroke-width="2.200"/><path d="${HULL}" fill="url(#~hullw)"/><g clip-path="url(#~hull)"><path d="M0 ${g.water}H320V240H0Z" fill="url(#~lead)"/><path d="${range(16, i => `M${30 + i * 17} ${g.water + 3}l-3 34`).join('')}M20 ${g.water + 14}H300" stroke="#454b60" stroke-width="1" opacity=".7"/><g clip-path="url(#~dry)"><path d="${range(7, i => along(8, 0.09 * (i + 1))).join('')}" stroke="${INK}" stroke-width="1" opacity=".7"/><path d="${fibres}" stroke="#f2c794" stroke-width=".9" opacity=".5"/></g><path d="${along(8.500)}" stroke="${INK}" stroke-width="7"/><path d="${along(8.500)}" stroke="#d9a03a" stroke-width="5"/><path d="${nails}" stroke="#7a4a0c" stroke-width="2.200"/><path d="${along(2.200)}" stroke="#eab983" stroke-width="3.600"/><path d="M66 ${g.portY - 5.500}H248" stroke="${INK}" stroke-width="2.600"/><path d="M66 ${g.portY - 6}H248" stroke="#dba166" stroke-width="1.300"/><path d="M0 ${g.water}H320" stroke="#e7ecf6" stroke-width="1.800" opacity=".9"/></g><path d="${HULL}" stroke="${INK}" stroke-width="1.600"/><path d="M284 171L315 176.500V183.500L286 190Q281 180 284 171Z" fill="url(#~gold)" stroke="#7a4a0c"/><path d="M288 177l25 2M288 183l25-1.500" stroke="#7a4a0c" stroke-width="1"/>${ports.map(x => `<ellipse cx="${x}" cy="${g.portY}" rx="3.600" ry="2.900" fill="#2a1509" stroke="#e0a56e" stroke-width="1.300"/>`).join('')}<path d="M252 150q12-9 26-2-10 11-26 2Z" fill="#fffaf0" stroke="${INK}" stroke-width="1.300"/><circle cx="266" cy="149.500" r="4" fill="#3f7fe8" stroke="#1b2f6b"/><circle cx="266" cy="149.500" r="1.800" fill="#140905"/><circle cx="264.800" cy="148.300" r=".9" fill="#fff"/><path d="M250 144q14-9 30-1" stroke="${INK}" stroke-width="1.600"/>`,
      },
      {
        part: 'rudder',
        m: 'ship',
        svg: `<g @helm><path d="M60 122L31 188" stroke="${INK}" stroke-width="5.600"/><path d="M60 122L31 188" stroke="#d79a5e" stroke-width="3.600"/><path d="M39 170l7 3q-3 17-18 30l-7-3q2-18 18-30Z" fill="url(#~barrel)" stroke="${INK}" stroke-width="1.200"/><path d="M41 175L27 199" stroke="#f2c794" stroke-width="1" opacity=".7"/><path d="M58 119l7 3" stroke="${INK}" stroke-width="3.600"/></g><path d="M45 144l12 6M44 148l12 6" stroke="#6a4a1f" stroke-width="3.200"/><path d="M45 144l12 6M44 148l12 6" stroke="#e2c587" stroke-width="1.700"/>`,
      },
      { part: 'oars', m: 'ship', svg: `<g clip-path="url(#~outside)">${ports.map((_, i) => `<g @oar${i}>${oar}</g>`).join('')}</g>` },
      {
        scene: true,
        svg: `<g @wave><path d="${waterLine(g.water, 2.4)}V244H-90Z" fill="url(#~water)" opacity=".62"/><path d="${waterLine(g.water, 2.4)}" stroke="#eaf7ff" stroke-width="1.700"/><path d="${waterLine(g.water + 20, 1.6)}" stroke="#cfeaff" stroke-width="1.300" stroke-dasharray="${n2(wave / 2)} ${n2(wave / 2)}" opacity=".7"/><path d="${waterLine(g.water + 42, 1.6)}" stroke="#cfeaff" stroke-width="1.300" stroke-dasharray="${n2(wave / 4)} ${n2((wave * 3) / 4)}" opacity=".6"/></g><path d="M288 ${g.water + 1}q9-7 22-3 9 3 10 6M284 ${g.water + 5}q14-5 30 1M30 ${g.water + 3}q-12-5-30 0M36 ${g.water + 8}q-16-4-36 3" stroke="#fff" stroke-width="2" opacity=".85"/><g @splash><path d="${ports.map(x => `M${x + g.tipX - 7} ${g.water + 2.5}q5-5 10 0`).join('')}" stroke="#fff" stroke-width="1.400"/></g>`,
      },
    ],
    pose(t) {
      const a = TAU * t;
      const pitch = g.pitch * Math.sin(a / 2);
      const heave = g.heave * Math.sin(a / 2 + 1);
      const toSea = p => {
        const q = turn(p, pitch, g.center);
        return [q[0], q[1] + heave];
      };
      // путь лопасти в осях корабля, одинаковый у всех вёсел
      const tip = [g.tipX + g.strokeX * Math.cos(a), g.tipY + g.strokeY * Math.sin(a)];
      const dir = Math.atan2(g.portY - tip[1], -tip[0]); // от конца лопасти к отверстию в борту
      const oars = ports.map(x => ({
        port: toSea([x, g.portY]),
        tip: toSea([x + tip[0], tip[1]]),
        neck: toSea([x + tip[0] + g.blade * Math.cos(dir), tip[1] + g.blade * Math.sin(dir)]),
      }));
      return { pitch, heave, toSea, tip, dir: deg(dir), oars, dipped: Math.sin(a) > 0, wind: a, travel: TAU * g.strokeX * t };
    },
    moves(p) {
      const m = {
        ship: { y: p.heave, r: p.pitch, cx: g.center[0], cy: g.center[1] },
        wave: { x: -(p.travel % wave) },
        flag: { r: 4 * Math.sin(p.wind), cx: 160, cy: 15 },
        helm: { r: 2.5 * Math.sin(p.wind / 2), cx: 51, cy: 148 },
        splash: { o: clamp(Math.sin(p.wind) * 1.6, 0, 1) },
      };
      ports.forEach((x, i) => (m['oar' + i] = { x: x + p.tip[0], y: p.tip[1], r: p.dir }));
      return m;
    },
    paint: {
      hullw: down([0, '#cd8d56'], [0.45, '#a5643a'], [1, '#6b3a1c']),
      lead: down([0, '#8b93a8'], [1, '#4d5468']),
      sail: across([0, '#fffaf0'], [0.55, '#f7ead0'], [1, '#dcc79c']),
      red: across([0, '#e5654f'], [0.6, '#cf4636'], [1, '#a93226']),
    },
  };
}

// ==================== НЕБЕСНЫЙ ШАР ====================
// Ручка → малая шестерня → большая → Луна. Солнце за один свой круг пропускает вперёд Луну 254/19 ≈ 13,4 раза —
// настоящее отношение, известное грекам. Меркурий и Венера ходят рядом с Солнцем, дальние планеты ещё медленнее.
export const SPHERE = {
  center: [160, 86], R: 76, view: 0.4, tilt: 23.4, earthR: 11.5, small: 10, big: 30, module: 1.34, bigAt: [143, 204], hand: 16,
  moonPerSun: 254 / 19,
  bodies: [
    // id, радиус круга, размер, начальный угол, сколько лет длится круг (у Луны — доля года)
    { id: 'moon', name: 'Луна', orbit: 24, size: 4.8, from: 205, years: 19 / 254 },
    { id: 'mercury', name: 'Меркурий', orbit: 33, size: 2.7, from: 322, years: 1 },
    { id: 'venus', name: 'Венера', orbit: 41, size: 3.6, from: 272, years: 1 },
    { id: 'sun', name: 'Солнце', orbit: 51, size: 8, from: 306, years: 1 },
    { id: 'mars', name: 'Марс', orbit: 60, size: 4, from: 158, years: 1.881 },
    { id: 'jupiter', name: 'Юпитер', orbit: 66, size: 5.6, from: 228, years: 11.86 },
    { id: 'saturn', name: 'Сатурн', orbit: 71.5, size: 4.6, from: 20, years: 29.46 },
  ],
};
export function makeSphere(g = SPHERE) {
  const [cx, cy] = g.center;
  const [r1, r2] = [(g.module * g.small) / 2, (g.module * g.big) / 2];
  const small = [g.bigAt[0] + r1 + r2, g.bigAt[1]];
  const gear = (z, rp, from) => {
    const p = 360 / z;
    const pts = [];
    for (let i = 0; i < z; i++)
      for (const [a, r] of [[-0.31, rp - 1.7], [-0.15, rp + 1.4], [0.15, rp + 1.4], [0.31, rp - 1.7]]) pts.push(turn([r, 0], from + (i + a) * p));
    return poly(pts);
  };
  const orbit = (r, front) => `M${n1(-r)} 0A${r} ${n1(r * g.view)} 0 0 ${front ? 0 : 1} ${n1(r)} 0`;
  const tilted = `transform="translate(${cx} ${cy}) rotate(${-g.tilt})"`;
  const rings = front => `<g ${tilted} stroke-linecap="butt"><path d="${g.bodies.map(b => orbit(b.orbit, front)).join('')}" stroke="#6d3f08" stroke-width="2.600"/><path d="${g.bodies.map(b => orbit(b.orbit, front)).join('')}" stroke="#f0bd4e" stroke-width="1.300"/></g>`;
  const art = {
    moon: s => `<circle r="${s}" fill="url(#~moon)" stroke="#6c7488" stroke-width=".8"/><g fill="#8d95a8" opacity=".7"><circle cx="1.500" cy="-1.200" r="1.100"/><circle cx="-1" cy="1.800" r=".9"/><circle cx="2" cy="2" r=".6"/></g>`,
    sun: s => `<path d="${range(12, i => { const [a, b, c] = [turn([s - 0.5, 0], i * 30 - 11), turn([s + 3.6, 0], i * 30), turn([s - 0.5, 0], i * 30 + 11)]; return poly([a, b, c]); }).join('')}" fill="#ffb323" stroke="#94590f" stroke-width=".7"/><circle r="${s}" fill="url(#~goldB)" stroke="#94590f"/>`,
    jupiter: s => `<circle r="${s}" fill="#e6bb87" stroke="#7a4a2a" stroke-width=".8"/><path d="M${-s + 0.8} -1.600q${s} 1.400 ${2 * s - 1.6} 0M${-s + 0.7} 1.500q${s} 1.400 ${2 * s - 1.4} 0" stroke="#a8683c" stroke-width="1.300"/><path d="M-3.500-3q1-1.500 2.500-1.800" stroke="#fff" stroke-width="1.100"/>`,
  };
  const plain = { mercury: ['#c9ced9', '#666d80'], venus: ['#fff0c4', '#a98a4a'], mars: ['#ea6a4a', '#8a2f1c'], saturn: ['#d9b565', '#7a5a1c'] };
  const body = b => (art[b.id] ? art[b.id](b.size) : `<circle r="${b.size}" fill="${plain[b.id][0]}" stroke="${plain[b.id][1]}" stroke-width=".8"/><circle cx="${n1(-b.size * 0.35)}" cy="${n1(-b.size * 0.35)}" r="${n1(b.size * 0.28)}" fill="#fff" opacity=".8"/>`);
  const lights = side => g.bodies.map(b => `<g @${b.id}${side}>${body(b)}</g>`).join('');
  const R = rng(23);
  const stars = range(64, () => {
    const [a, q] = [R() * TAU, Math.sqrt(R()) * (g.R - 6)];
    return `<circle cx="${n1(cx + Math.cos(a) * q)}" cy="${n1(cy + Math.sin(a) * q)}" r="${n1(0.5 + R() * 0.8)}"/>`;
  }).join('');
  const constellation = pts => `<path d="${line(pts)}" stroke="#c9a6ff" stroke-width=".8" opacity=".75"/><g fill="#fff6d0">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700"/>`).join('')}</g>`;
  const meridian = q => `M${n1(cx)} ${cy - g.R}A${n1(g.R * q)} ${g.R} 0 0 0 ${n1(cx)} ${cy + g.R}`;
  const fork = (q, f0, f1) => `M${pt(cx + q * Math.cos(rad(f0)), cy + q * Math.sin(rad(f0)))}A${q} ${q} 0 0 1 ${pt(cx + q * Math.cos(rad(f1)), cy + q * Math.sin(rad(f1)))}`;
  return {
    id: 'sphere',
    name: 'Небесный шар',
    phrase: 'Крутишь ручку, и небо идёт вокруг Земли, как думали в древности.',
    box: [0, 0, 320, 240],
    icon: [12, 0, 296, 238],
    period: 2.2,
    still: 0,
    build: 0,
    geometry: { ...g, smallAt: small, r1, r2 },
    parts: [
      { id: 'stand', name: 'Подставка', frame: [68, 82, 185, 157] },
      { id: 'gears', name: 'Шестерёнки', frame: [118, 179, 64, 50] },
      { id: 'sky', name: 'Звёздное небо', frame: [71, 0, 174, 172] },
      { id: 'earth', name: 'Земля', frame: [145, 71, 30, 30] },
      { id: 'lights', name: 'Светила', frame: [89, 42, 142, 89] },
      { id: 'crank', name: 'Ручка', frame: [161, 181, 30, 32] },
    ],
    clips: { glass: `<rect x="${g.bigAt[0] - 25}" y="${g.bigAt[1] - 22}" width="66" height="44" rx="9"/>` },
    layers: [
      {
        back: true,
        svg: `<rect width="320" height="240" fill="url(#~wall)"/><path d="M0 60h64M96 34h60M210 26h70M20 130h46M262 118h58M250 168h40" stroke="#c9a878" stroke-width="1.400" opacity=".55"/><path d="M22 176V84q26-40 52 0V176Z" fill="#3a2f78" stroke="#b98f5c" stroke-width="5"/><path d="M48 176V66M22 122H74" stroke="#b98f5c" stroke-width="3"/><g fill="#fff6d0"><circle cx="34" cy="92" r="1.500"/><circle cx="60" cy="102" r="1.500"/><circle cx="38" cy="140" r="1.200"/></g><path d="M250 74h58v5h-58ZM250 122h58v5h-58Z" fill="#a5643a" stroke="${INK}"/><g stroke="#6b3a1c" stroke-width="1"><path d="M256 74q-5-8 0-18h8q5 10 0 18Z" fill="#c4614a"/><path d="M280 74q-9-10 2-20l-1-5h7l-1 5q11 10 2 20Z" fill="#6f8fb8"/><path d="M256 122v-22h7v22ZM263 122v-26h6v26ZM269 122v-20h8v20Z" fill="#d9b878"/><path d="M286 122q-6-8 0-14h10q6 6 0 14Z" fill="#7fab45"/></g><path d="M0 196H320V240H0Z" fill="url(#~wood)"/><path d="M0 197H320M0 214H320M0 230H320" stroke="#5e341a" stroke-width="1.200" opacity=".6"/>`,
      },
      { scene: true, svg: shadow(162, 235, 88, 5) },
      { part: 'stand', svg: `<path d="M118 178h84v46H118Z" fill="#2a1509"/>` },
      {
        part: 'gears',
        svg: `<g transform="translate(${n2(g.bigAt[0])} ${g.bigAt[1]})"><g @big><path d="${gear(g.big, r2, 180 / g.big)}" fill="#cf9330" stroke="#6d3f08" stroke-width=".9"/></g><circle r="${n1(r2 - 2.6)}" fill="url(#~goldB)"/><g @big><path d="${range(5, i => { const c = turn([r2 * 0.56, 0], i * 72); return `M${pt(c[0] - 3.6, c[1])}a3.600 3.600 0 1 0 7.200 0a3.600 3.600 0 1 0-7.200 0Z`; }).join('')}" fill="#4a2f12" stroke="#6d3f08" stroke-width=".7"/><circle cx="0" cy="${n1(-r2 + 4.4)}" r="1.200" fill="#c43d4d"/></g><circle r="4.500" fill="url(#~ironB)" stroke="#262b3b"/></g><g transform="translate(${n2(small[0])} ${small[1]})"><g @small><path d="${gear(g.small, r1, 0)}" fill="#929bb0" stroke="#262b3b" stroke-width=".8"/></g><circle r="${n1(r1 - 2)}" fill="url(#~ironB)"/><circle r="2.600" fill="#262b3b"/></g>`,
      },
      {
        part: 'stand',
        svg: `<path d="M106 176h108v50H106ZM${g.bigAt[0] - 16} ${g.bigAt[1] - 22}q-9 0-9 9v26q0 9 9 9h48q9 0 9-9v-26q0-9-9-9Z" fill="url(#~barrel)" fill-rule="evenodd" stroke="${INK}" stroke-width="1.400"/><rect x="${g.bigAt[0] - 25}" y="${g.bigAt[1] - 22}" width="66" height="44" rx="9" stroke="#6d3f08" stroke-width="4"/><rect x="${g.bigAt[0] - 25}" y="${g.bigAt[1] - 22}" width="66" height="44" rx="9" stroke="#f0bd4e" stroke-width="2"/>${grain(108, 178, 9, 46, rng(91), 0)}${grain(188, 178, 25, 46, rng(92), 0)}<path d="M100 170h120l3 8H97Z" fill="url(#~wood)" stroke="${INK}" stroke-width="1.200"/><path d="M96 224h128l6 11H90Z" fill="url(#~wood)" stroke="${INK}" stroke-width="1.200"/><path d="M100 226.500h120M103 172.500h114" stroke="#ffe6c0" stroke-width="1.100" opacity=".7"/>${bolt(112, 184, 1.8, 'goldB')}${bolt(208, 184, 1.8, 'goldB')}${bolt(112, 218, 1.8, 'goldB')}${bolt(208, 218, 1.8, 'goldB')}<path d="M138 170q8-1 9-8h26q1 7 9 8Z" fill="url(#~gold)" stroke="#6d3f08"/><path d="${fork(g.R + 9, 4, 176)}" stroke="#4a2c06" stroke-width="8"/><path d="${fork(g.R + 9, 4, 176)}" stroke="#c98a2c" stroke-width="5.600"/><path d="${fork(g.R + 10, 60, 172)}" stroke="#ffe9a8" stroke-width="1.400" opacity=".8"/>${bolt(cx - g.R - 7, cy + 5, 5.5, 'goldB')}${bolt(cx + g.R + 7, cy + 5, 5.5, 'goldB')}`,
      },
      { part: 'sky', svg: `<circle cx="${cx - 5}" cy="${cy - 3}" r="${g.R + 4}" fill="#7a4a0c" stroke="#4a2c06"/><circle cx="${cx}" cy="${cy}" r="${g.R}" fill="url(#~night)" stroke="#120c3a"/><g fill="#fff" opacity=".85">${stars}</g>${constellation([[112, 62], [121, 55], [131, 53], [141, 47], [152, 50], [150, 38], [138, 36], [141, 47]])}${constellation([[176, 34], [184, 27], [192, 35], [200, 29], [207, 39]])}${constellation([[176, 138], [186, 132], [196, 134], [190, 146], [180, 150], [176, 138]])}<path d="${meridian(0.55)}M${cx} ${cy - g.R}A${n1(g.R * 0.55)} ${g.R} 0 0 1 ${cx} ${cy + g.R}" stroke="#8c7ee0" stroke-width="1" opacity=".45"/>` },
      { part: 'lights', svg: `${rings(false)}${lights('Far')}` },
      { part: 'sky', svg: `<path d="M${cx} ${cy - g.R + 1}V${cy + g.R - 1}" stroke="#30364a" stroke-width="3.400"/><path d="M${cx} ${cy - g.R + 1}V${cy + g.R - 1}" stroke="#aab3c6" stroke-width="1.700"/>` },
      { part: 'earth', svg: earth(cx, cy, g.earthR) },
      { part: 'lights', svg: `${rings(true)}${lights('Near')}` },
      { part: 'sky', svg: `<circle cx="${cx}" cy="${cy}" r="${g.R + 1.5}" stroke="#6d3f08" stroke-width="8"/><circle cx="${cx}" cy="${cy}" r="${g.R + 1.5}" stroke="url(#~gold)" stroke-width="6"/><path d="${range(48, i => line([turn([cx + g.R - 0.6, cy], i * 7.5, g.center), turn([cx + g.R + (i % 4 ? 1.6 : 3.4), cy], i * 7.5, g.center)])).join('')}" stroke="#6d3f08" stroke-width=".8"/>${bolt(cx, cy - g.R - 1, 4, 'goldB')}<path d="M${cx - 58} ${cy - 40}q14-24 40-31" stroke="#fff" stroke-width="3" opacity=".28"/>` },
      {
        part: 'crank',
        svg: `<g transform="translate(${n2(small[0])} ${small[1]})"><g @turn><path d="M-2.500 3.500L-1.800-${g.hand}h3.600L2.500 3.500Z" fill="url(#~iron)" stroke="#262b3b"/></g><circle r="4.600" fill="url(#~ironB)" stroke="#262b3b"/><g @knob><path d="M-1.500-1.500l9 5.500" stroke="#262b3b" stroke-width="3.400"/><g transform="translate(9 5) rotate(32)"><rect x="-4" y="-4.200" width="13" height="8.400" rx="3.600" fill="url(#~wood)" stroke="${INK}" stroke-width="1.100"/><path d="M-1-2.400h7" stroke="#ffe6c0" opacity=".8"/></g></g></g>`,
      },
    ],
    pose(t) {
      const handle = 360 * t; // по часовой стрелке
      const big = (-handle * g.small) / g.big;
      const moonTurn = -big; // Луна делает круг вместе с большой шестернёй
      const lights = {};
      for (const b of g.bodies) {
        const travelled = (moonTurn * (19 / 254)) / b.years * (254 / 19 / g.moonPerSun);
        const a = rad(b.from + travelled);
        const [x, y] = turn([b.orbit * Math.cos(a), -b.orbit * g.view * Math.sin(a)], -g.tilt);
        lights[b.id] = { travelled, x: cx + x, y: cy + y, far: Math.sin(a) > 0 };
      }
      return { handle, big, moonTurn, lights, knob: turn([0, -g.hand], handle) };
    },
    moves(p) {
      const m = { small: { r: p.handle }, big: { r: p.big }, turn: { r: p.handle }, knob: { x: p.knob[0], y: p.knob[1] } };
      for (const b of g.bodies) {
        const l = p.lights[b.id];
        m[b.id + 'Far'] = { x: l.x, y: l.y, o: l.far ? 1 : 0 };
        m[b.id + 'Near'] = { x: l.x, y: l.y, o: l.far ? 0 : 1 };
      }
      return m;
    },
    paint: {
      night: `<radialGradient id="~" cx=".5" cy=".45" r=".6">${stops([[0, '#4b3aa8'], [0.6, '#2a1f6b'], [1, '#150e42']])}</radialGradient>`,
      moon: ball([0, '#ffffff'], [0.5, '#d5dae6'], [1, '#8d95a8']),
      wall: down([0, '#f6ead2'], [1, '#e6cfa6']),
    },
  };
}

// ==================== ВСЕ ВМЕСТЕ ====================
export const MAKERS = { screw: makeScrew, lever: makeLever, catapult: makeCatapult, pulleys: makePulleys, ship: makeShip, sphere: makeSphere };
export const MECHANISMS = Object.values(MAKERS).map(make => make());

/** Атрибуты подвижной группы: только сдвиг, поворот и прозрачность. */
export function attrs({ x = 0, y = 0, r = 0, cx = 0, cy = 0, o = 1 } = {}) {
  const t = [];
  if (x || y) t.push(`translate(${n2(x)} ${n2(y)})`);
  if (r) t.push(cx || cy ? `rotate(${n2(r)} ${n2(cx)} ${n2(cy)})` : `rotate(${n2(r)})`);
  return { transform: t.join(' ') || 'translate(0 0)', opacity: n2(o) };
}
const inline = (key, move) => {
  const a = attrs(move);
  return `data-m="${key}" transform="${a.transform}"${a.opacity == '1' ? '' : ` opacity="${a.opacity}"`}`;
};

let count = 0;
/**
 * Содержимое <svg>: определения и слои.
 *   uid    — приставка внутренних имён; без неё берётся новая
 *   phase, choice — положение механизма
 *   parts  — какие детали показать (по умолчанию все)
 *   ghost  — прозрачность, с которой показать места остальных деталей (0 — не показывать)
 *   scene, back   — рисовать ли обстановку и задний план
 */
export function markup(mech, { uid = `mech${++count}`, phase = mech.still, choice = 1, parts = null, ghost = 0, scene = true, back = false } = {}) {
  const whole = !parts || mech.parts.every(p => parts.includes(p.id));
  const moves = mech.moves(mech.pose(phase, choice));
  const body = mech.layers
    .filter(l => (l.part ? ghost || !parts || parts.includes(l.part) : l.back ? back : scene && (!l.when || (l.when == 'all') == whole)))
    .map(l => {
      const svg = l.svg.replace(/@(\w+)/g, (_, key) => inline(key, moves[key]));
      const g = `<g${l.part ? ` data-part="${l.part}"` : ''}${l.m ? ` ${inline(l.m, moves[l.m])}` : ''}>${svg}</g>`;
      return ghost && l.part && parts && !parts.includes(l.part) ? `<g opacity="${ghost}">${g}</g>` : g;
    })
    .join('\n');
  const defs = new Set();
  const collect = text => {
    for (const [, name] of text.matchAll(/#~(\w+)/g)) {
      if (defs.has(name)) continue;
      defs.add(name);
    }
  };
  collect(body);
  const paints = { ...PAINT, ...mech.paint };
  const defsHtml = [...defs]
    .map(name => (mech.clips?.[name] ? `<clipPath id="${uid}-${name}">${mech.clips[name]}</clipPath>` : paints[name].replace('id="~"', `id="${uid}-${name}"`)))
    .join('');
  return `<defs>${defsHtml}</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">${body.replaceAll('#~', `#${uid}-`)}</g>`.replace(/(\.\d*?[1-9])0+(?=[^\d.])/g, '$1');
}
/** Готовый <svg> механизма. view: 'box' — всё поле, 'icon' — для полки, id детали — её рамка. */
export function picture(mech, { view = 'box', label = mech.name, ...opts } = {}) {
  const part = mech.parts.find(p => p.id == view);
  const box = part ? part.frame : mech[view];
  const inner = markup(mech, part ? { phase: mech.build, ...opts, parts: [part.id], scene: false } : opts);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.map(n1).join(' ')}" role="img" aria-label="${part ? part.name : label}">${inner}</svg>`;
}
/** Привязать движение к нарисованному <svg>: вернёт функцию (фаза, выбор). */
export function mover(root, mech) {
  const groups = [...root.querySelectorAll('[data-m]')].map(el => [el, el.dataset.m]);
  return (phase, choice) => {
    const moves = mech.moves(mech.pose(phase, choice));
    for (const [el, key] of groups) {
      const a = attrs(moves[key]);
      el.setAttribute('transform', a.transform);
      el.setAttribute('opacity', a.opacity);
    }
  };
}
