// Сцены раздела «Клетки и фигуры». Устройство сцены — в content/scenes.js.
// У всех пяти в состоянии: step — номер экрана с нуля, bad — неверные числа этого экрана по порядку нажатий,
// fly — предмет, который перелетел последним нажатием.

import { INK, numbers, placed, sum, svg, tap } from './draw.js';

const GOLD = '#ffb323';
const range = n => Array.from({ length: n }, (_, i) => i);
/** Место на поле w × h: стиль в процентах, чтобы кнопки и рисунок росли вместе. */
const spots = (w, h) => (x, y, sx, sy) => {
  const part = (v, all) => `${((100 * v) / all).toFixed(2)}%`;
  return `left:${part(x, w)};top:${part(y, h)};width:${part(sx, w)};height:${part(sy, h)};`;
};
const board = (name, inside) => `<div class="sc-cells-board ${name}">${inside}</div>`;
const spot = (cls, style, inside = '') => `<span class="${cls}" style="${style}">${inside}</span>`;
const below = inside => `<div class="sc-cells-below">${inside}</div>`;
const line = text => `<div class="sc-cells-line">${text}</div>`;
const label = (x, y, size, text) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${INK}" text-anchor="middle" dominant-baseline="central">${text}</text>`;
const free = (list, bad) => list.filter(n => !bad.includes(n)).map(n => `num:${n}`);
const plus = (n, times) => Array(times).fill(n).join(' + ');
const add = (list, x) => [...list, x].sort();

const onward = (state, more = {}) => ({ ...state, step: state.step + 1, bad: [], fly: null, ...more });
/** Общие правила: нижняя кнопка — следующий экран, неверное число гаснет, верное ведёт дальше. Остальное — move(вид, номер). */
const follow = (scene, state, act, right, move) => {
  const v = scene.view(state);
  if (act === 'go') return v.go && !v.last ? onward(state) : null;
  if (!v.acts.includes(act)) return null;
  const [kind, n] = act.split(':');
  if (kind !== 'num') return move(kind, n && Number(n));
  return Number(n) === right[state.step] ? onward(state) : { ...state, bad: [...state.bad, Number(n)], fly: null };
};

// ---------- «Считаем клетки»: одеяло 5 × 4, трёх лоскутков не хватает ----------
const patch = (fill, dark, motif) =>
  svg('0 0 50 50', `<rect x="1" y="1" width="48" height="48" rx="8" fill="${fill}"/><rect x="6" y="6" width="38" height="38" rx="5" fill="none" stroke="${dark}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>${motif}`);
const PATCHES = [
  patch('#8fb9f2', '#dcebff', '<path d="M25 35C17 29 14 25 14 21c0-6 8-8 11-2 3-6 11-4 11 2 0 4-3 8-11 14z" fill="#fff" opacity=".9"/>'),
  patch('#93d6a6', '#ddf6e4', `<g fill="#fff" opacity=".9">${range(5).map(i => `<circle cx="${(25 + 7.5 * Math.sin(i * 1.2566)).toFixed(1)}" cy="${(25 - 7.5 * Math.cos(i * 1.2566)).toFixed(1)}" r="5"/>`).join('')}</g><circle cx="25" cy="25" r="4" fill="#4fae6b"/>`),
  patch('#f5a9c0', '#ffe3ec', '<g fill="#fff" opacity=".9"><circle cx="18" cy="18" r="4"/><circle cx="32" cy="18" r="4"/><circle cx="25" cy="25" r="4"/><circle cx="18" cy="32" r="4"/><circle cx="32" cy="32" r="4"/></g>'),
];
const YELLOW = patch('#ffd23f', '#a87400', '<path d="M25 13l3.6 7.6 8.4 1-6.2 5.7 1.7 8.3-7.5-4.2-7.5 4.2 1.7-8.3-6.2-5.7 8.4-1z" fill="#fff"/>');
const GAPS = [[3, 0], [4, 0], [0, 3]];
const inQuilt = spots(302, 200);

// on — какие пустые места закрыты жёлтыми; rows — сосчитанные ряды
const quilt = {
  answer: 17,
  same: ['cel2-02', 'cel2-05'],
  start: () => ({ step: 0, bad: [], on: [], rows: [], fly: null }),
  view({ step, bad, on, rows, fly }) {
    const wait = GAPS.length - on.length;
    const cells = range(20).map(i => {
      const [x, y] = [i % 5, Math.floor(i / 5)];
      const place = inQuilt(26 + x * 50, y * 50, 50, 50);
      const gap = GAPS.findIndex(g => g[0] === x && g[1] === y);
      if (gap < 0) return spot('', place, PATCHES[(x + 2 * y) % 3]);
      if (on.includes(gap)) return tap(`off:${gap}`, step === 3, `sc-cells-patch ${step === 2 ? 'mark' : ''}`, `Жёлтый лоскуток ${gap + 1}: снять`, placed(`gap-${gap}`, YELLOW), place);
      return tap(`put:${gap}`, step === 0, `sc-cells-gap ${step === 5 ? 'mark' : ''}`, `Пустое место ${gap + 1}: положить лоскуток`, step === 0 ? '<i>+</i>' : '', place);
    });
    const counts = step === 1 || step === 2 ? range(4).map(r => tap(`row:${r}`, step === 1 && !rows.includes(r), `sc-cells-row ${rows.includes(r) ? 'done' : ''}`, `Сосчитать ряд ${r + 1}`, rows.includes(r) ? '<b>5</b>' : '', inQuilt(26, r * 50, 250, 50))) : [];
    const pile = tap('pull', step === 0, 'sc-cells-pile', 'Взять жёлтый лоскуток', range(3).map(i => `<span>${i < wait ? placed(`pile-${i}`, YELLOW) : ''}</span>`).join(''));
    const n = rows.length;
    return {
      at: step + 1, of: 6, last: step === 5, key: step === 2, fly,
      acts: [
        ...(step === 0 ? ['pull', ...range(3).filter(g => !on.includes(g)).map(g => `put:${g}`)] : []),
        ...(step === 1 ? range(4).filter(r => !rows.includes(r)).map(r => `row:${r}`) : []),
        ...(step === 3 ? on.map(g => `off:${g}`) : []),
        ...(step === 4 ? free([17, 18, 23], bad) : []),
      ],
      go: { 2: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      say: [
        ['Сколько лоскутков в\u00a0одеяле? Сначала заполни пустые места!', 'Ещё два пустых места!', 'Осталось одно!'][on.length],
        ['Теперь все ряды полные! Сосчитай: нажми на каждый ряд.', 'В ряду 5\u00a0лоскутков. Дальше!', 'Уже\u00a010. Дальше!', 'Уже\u00a015. Остался один ряд!'][n],
        'Вышло\u00a020. Но жёлтые мы добавили сами!',
        ['', 'Остался один!', 'Сними ещё два!', 'Сними жёлтые лоскутки: нажимай на них!'][on.length],
        { 18: 'Отними от\u00a020 все три жёлтых!', 23: 'Жёлтые мы сняли, а не пришили!' }[bad.at(-1)] ?? 'Было\u00a020, сняли\u00a03. Сколько лоскутков в\u00a0одеяле?',
        'Дополни до прямоугольника и вычти лишнее!',
      ][step],
      art: board('quilt', cells.join('') + counts.join('')) + pile + below(step === 4 ? numbers([17, 18, 23], bad) : step === 5 ? sum('20 − 3 = 17') : n ? line(`${plus(5, n)}${n > 1 ? ` = ${5 * n}` : ''}`) : ''),
    };
  },
  next: (state, act) =>
    follow(quilt, state, act, { 4: 17 }, (kind, n) => {
      const { on, rows } = state;
      if (kind === 'row') return rows.length === 3 ? onward(state, { rows: add(rows, n) }) : { ...state, rows: add(rows, n), fly: null };
      if (kind === 'off') {
        const less = { on: on.filter(g => g !== n), fly: { from: `gap-${n}`, to: `pile-${3 - on.length}` } };
        return on.length === 1 ? onward(state, less) : { ...state, ...less };
      }
      const gap = kind === 'put' ? n : range(3).find(g => !on.includes(g));
      const more = { on: add(on, gap), fly: { from: `pile-${2 - on.length}`, to: `gap-${gap}` } };
      return on.length === 2 ? onward(state, more) : { ...state, ...more };
    }),
};

// ---------- «Длина по клеткам»: каток 5 × 2, на краю у каждой стороны клетки фонарик; тают угол и середина ----------
const lantern = (fill, dark) =>
  svg('0 0 32 32', `<circle cx="16" cy="16" r="15" fill="${fill}" opacity=".28"/><rect x="10" y="3" width="12" height="5" rx="2" fill="${dark}"/><rect x="7" y="7" width="18" height="18" rx="7" fill="${fill}" stroke="${dark}" stroke-width="2"/><path d="M13 11v10M19 11v10" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><rect x="10" y="24" width="12" height="5" rx="2" fill="${dark}"/>`);
const RED_LAMP = lantern('#f0585e', '#9c2a30');
const NEW_LAMP = lantern('#ffc72e', '#8a5a00');
// места фонариков — середины сторон клеток; клетка — 50
const LAMPS = {
  ...Object.fromEntries(range(5).flatMap(i => [[`t${i}`, [25 + 50 * i, 0]], [`b${i}`, [25 + 50 * i, 100]]])),
  l0: [0, 25], l1: [0, 75], r0: [250, 25], r1: [250, 75],
};
const MOVES = { t4: [225, 50], r0: [200, 25], b2: [125, 50] }; // куда фонарик встаёт, когда его клетка растаяла
const CORNER = ['t4', 'r0'];
const NEW_PLACES = [[100, 75], [150, 75]];
const RINK = [302, 152];
const inRink = spots(...RINK);
const round = ([x, y], size) => inRink(26 + x - size / 2, 26 + y - size / 2, size, size);
/** Каток: melted — растаявшие клетки «x,y»; walls — подсветить стенки средней лужи. */
const rink = (melted, fresh, walls) => {
  const ice = (x, y) => x >= 0 && y >= 0 && x < 5 && y < 2 && !melted.includes(`${x},${y}`);
  const all = range(10).map(i => [i % 5, Math.floor(i / 5)]);
  const at = (x, y) => `${26 + x * 50} ${26 + y * 50}`;
  const edge = all.filter(([x, y]) => ice(x, y)).flatMap(([x, y]) =>
    [[0, -1, [x, y], [x + 1, y]], [0, 1, [x, y + 1], [x + 1, y + 1]], [-1, 0, [x, y], [x, y + 1]], [1, 0, [x + 1, y], [x + 1, y + 1]]]
      .filter(([dx, dy]) => !ice(x + dx, y + dy))
      .map(([, , a, b]) => `M${at(...a)}L${at(...b)}`),
  );
  const cells = all.map(([x, y]) => {
    const [px, py] = [26 + x * 50, 26 + y * 50];
    return ice(x, y)
      ? `<rect x="${px}" y="${py}" width="50" height="50" fill="#d8f0ff" stroke="#9cc9e6" stroke-width="1.5"/><path d="M${px + 11} ${py + 33}l14-16M${px + 24} ${py + 37}l12-14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`
      : `<g class="${fresh === `${x},${y}` ? 'sc-cells-melt' : ''}"><path d="M${px + 25} ${py + 4}c12-3 22 6 20 17 4 11-5 22-17 22-11 4-24-2-24-14-4-12 7-25 21-25z" fill="#7fb8e4"/><path d="M${px + 14} ${py + 22}c2-6 6-9 11-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
  });
  return svg(
    `0 0 ${RINK.join(' ')}`,
    `<rect width="${RINK[0]}" height="${RINK[1]}" rx="24" fill="#e4e9f8"/>${cells.join('')}<path d="${edge.join('')}" stroke="#3f6f9f" stroke-width="5" stroke-linecap="round"/>${walls ? `<path d="M${at(2, 1)}V126M${at(3, 1)}V126" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>` : ''}`,
  );
};

// moved — передвинутые фонарики, pit — середина растаяла, extra — куда поставлены новые
const lamps = {
  answer: 16,
  same: ['cel2-09', 'cel2-10', 'cel2-11'],
  start: () => ({ step: 0, bad: [], moved: [], pit: false, extra: [], fly: null }),
  view({ step, bad, moved, pit, extra, fly }) {
    const melted = [...(step > 0 ? ['4,0'] : []), ...(pit ? ['2,1'] : [])];
    const fresh = step === 1 && !moved.length ? '4,0' : step === 3 && pit ? '2,1' : null;
    const hot = step === 1 ? CORNER.filter(k => !moved.includes(k)) : step === 3 && pit ? ['b2'] : [];
    const marked = step === 2 ? CORNER : [];
    const red = Object.keys(LAMPS).map(k => {
      const on = hot.includes(k);
      const old = moved.includes(k) && step < 6 ? spot('sc-cells-was', round(LAMPS[k], 22)) : '';
      return old + tap(`lamp:${k}`, on, `sc-cells-lamp ${on ? k : ''} ${marked.includes(k) ? 'mark' : ''}`, `Фонарик ${k === 'r0' ? 2 : 1} у лужи: подвинуть ко льду`, `<i>${placed(`lamp-${k}`, RED_LAMP)}</i>`, round(moved.includes(k) ? MOVES[k] : LAMPS[k], on ? 50 : 34));
    });
    const fresher = NEW_PLACES.map((p, i) =>
      extra.includes(i) ? spot(`sc-cells-lamp ${step >= 6 ? 'mark' : ''}`, round(p, 34), `<i>${placed(`new-${i}`, NEW_LAMP)}</i>`)
      : step === 4 ? tap(`new:${i}`, true, 'sc-cells-lamp place', `Пустое место ${i + 1}: поставить фонарик`, '<i>+</i>', round(p, 50))
      : '',
    );
    const melt = step === 0 ? tap('melt', true, 'sc-cells-ice', 'Угол катка: растопить', '', inRink(226, 26, 50, 50)) : step === 3 && !pit ? tap('melt', true, 'sc-cells-ice', 'Клетка посередине края: растопить', '', inRink(126, 76, 50, 50)) : '';
    const left = 2 - extra.length;
    const box = step >= 4 ? tap('pull', step === 4, 'sc-cells-box', 'Взять новый фонарик', range(2).map(i => `<span>${i < left ? placed(`box-${i}`, NEW_LAMP) : ''}</span>`).join('')) : '';
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 6, fly,
      acts: [
        ...(melt ? ['melt'] : []),
        ...hot.map(k => `lamp:${k}`),
        ...(step === 4 ? ['pull', ...[0, 1].filter(i => !extra.includes(i)).map(i => `new:${i}`)] : []),
        ...(step === 5 ? free([14, 15, 16], bad) : []),
      ],
      go: { 2: 'Дальше', 6: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      say: [
        'Вокруг катка 14\u00a0фонариков. Нажми на угол: он растает!',
        moved.length ? 'Теперь второй!' : 'Фонарики стоят у\u00a0лужи! Подвинь их ко льду.',
        'Угол растаял, а\u00a0фонариков столько\u00a0же!',
        pit ? 'Подвинь фонарик ко льду!' : 'Нажми на клетку посередине: она тоже растает!',
        extra.length ? 'И с другой стороны!' : 'По бокам лужи пусто! Поставь новые фонарики.',
        { 14: 'Два фонарика мы добавили! Прибавь их.', 15: 'Добавили не один фонарик, а два!' }[bad.at(-1)] ?? 'Сколько теперь фонариков вокруг катка?',
        'Две новые стенки\u00a0— два новых фонарика!',
        'Вырез в\u00a0углу\u00a0— край тот\u00a0же. Посередине\u00a0— длиннее!',
      ][step],
      art:
        board('rink', rink(melted, fresh, step >= 6) + red.join('') + fresher.join('') + melt) +
        `<div class="sc-cells-count">${line(step < 4 ? 'Фонариков:\u00a014' : 'Было:\u00a014')}${box}</div>` +
        below(step === 5 ? numbers([14, 15, 16], bad) : step === 7 ? `${sum('14 + 2 = 16')}<small>1\u00a0фонарик\u00a0— 1\u00a0сторона клетки</small>` : ''),
    };
  },
  next: (state, act) => {
    if (act.startsWith('lamp:')) {
      const k = act.slice(5);
      if (!lamps.view(state).acts.includes(act)) return null;
      const more = { moved: add(state.moved, k), fly: { from: `lamp-${k}`, to: `lamp-${k}` } };
      return k === 'b2' || state.moved.length === 1 ? onward(state, more) : { ...state, ...more };
    }
    return follow(lamps, state, act, { 5: 16 }, (kind, n) => {
      if (kind === 'melt') return state.step === 0 ? onward(state) : { ...state, pit: true, fly: null };
      const { extra } = state;
      const to = kind === 'new' ? n : [0, 1].find(i => !extra.includes(i));
      const more = { extra: add(extra, to), fly: { from: `box-${1 - extra.length}`, to: `new-${to}` } };
      return extra.length ? onward(state, more) : { ...state, ...more };
    });
  },
};

// ---------- «Сколько фигур»: поле 4 × 2, рамка 2 × 2 проходит его за два сдвига ----------
const TINTS = ['#ffb9b3', '#ffd79a', '#fff0a3', '#c5ebab', '#a9e6d8', '#aed6ff', '#c8c1fc', '#f8c1ea'];
const inField = spots(252, 132);
const FRAME = svg('0 0 120 120', `<rect x="7" y="7" width="106" height="106" rx="14" fill="none" stroke="#7a4a00" stroke-width="14"/><rect x="7" y="7" width="106" height="106" rx="14" fill="none" stroke="${GOLD}" stroke-width="9"/>`);
/** Найденный большой квадрат — маленькой картинкой: поле, на нём закрашены четыре клетки. */
const found = c =>
  svg(
    '0 0 88 48',
    `${range(8).map(i => `<rect x="${4 + (i % 4) * 20}" y="${4 + Math.floor(i / 4) * 20}" width="20" height="20" fill="${[c, c + 1].includes(i % 4) ? TINTS[i] : '#fff'}" stroke="#b9b3cc" stroke-width="1.5"/>`).join('')}<rect x="${4 + c * 20}" y="4" width="40" height="40" rx="3" fill="none" stroke="#7a4a00" stroke-width="4"/>`,
  );
const chevrons = n => svg('0 0 60 60', `<circle cx="30" cy="30" r="19" fill="#fff" stroke="#6c4cf1" stroke-width="3"/>${range(n).map(i => `<path d="M${(n > 1 ? 20 : 26) + i * 11} 20l9 10-9 10" stroke="#6c4cf1" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`);
const ROWS = ['верхний', 'нижний'];

// rows — сосчитанные ряды; frame — где рамка: сколько клеток слева от неё, null — ещё не на поле
const frames = {
  answer: 11,
  same: ['cel2-14', 'cel2-15', 'cel2-16', 'cel2-17', 'cel2-18'],
  start: () => ({ step: 0, bad: [], rows: [], frame: null, fly: null }),
  view({ step, bad, rows, frame, fly }) {
    const cells = svg(
      '0 0 252 132',
      `<rect x="2" y="2" width="248" height="128" rx="10" fill="${INK}"/>${range(8).map(i => {
        const [x, y] = [6 + (i % 4) * 60, 6 + Math.floor(i / 4) * 60];
        const nth = rows.indexOf(Math.floor(i / 4)); // номера идут в том порядке, в каком нажимали ряды
        return `<rect x="${x + 1}" y="${y + 1}" width="58" height="58" rx="5" fill="${TINTS[i]}"/>${nth >= 0 ? label(x + 30, y + 31, 26, nth * 4 + (i % 4) + 1) : ''}`;
      }).join('')}`,
    );
    const lines = step === 0 ? range(2).map(r => tap(`row:${r}`, !rows.includes(r), 'sc-cells-line-of', `Сосчитать ${ROWS[r]} ряд`, '', inField(6, 6 + r * 60, 240, 60))) : [];
    const trace = step === 3 ? spot('sc-cells-trace', inField(6, 6, 120, 120)) : '';
    const inPlace = frame === null ? '' : tap('move', step === 4, 'sc-cells-frame', 'Рамка: подвинуть на одну клетку', placed(`frame-${frame}`, FRAME), inField(6 + frame * 60, 6, 120, 120));
    const jumps = step === 2 ? [1, 2] : step === 4 ? [2] : [];
    const ways = jumps.map(to => {
      const by = to - frame;
      return tap(`to:${to}`, !bad.includes(to), `sc-cells-way ${bad.includes(to) ? 'off' : ''}`, `Подвинуть рамку на ${by === 1 ? 'одну клетку' : 'две клетки'}`, chevrons(by), inField(6 + (to + 1) * 60, 6, 60, 120));
    });
    const small = frame === null ? '' : `<div class="sc-cells-found">${range(frame + 1).map(c => `<span class="${step === 3 ? 'glow' : ''}">${found(c)}</span>`).join('')}</div>`;
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 3, fly,
      acts: [
        ...(step === 0 ? range(2).filter(r => !rows.includes(r)).map(r => `row:${r}`) : []),
        ...(step === 1 ? ['take'] : []),
        ...jumps.filter(to => !bad.includes(to)).map(to => `to:${to}`),
        ...(step === 4 ? ['move'] : []),
        ...(step === 5 ? free([8, 10, 11], bad) : []),
      ],
      go: { 3: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      say: [
        rows.length ? 'Четыре! Теперь другой ряд.' : 'Сколько квадратов? Сначала маленькие: нажми на\u00a0каждый ряд!',
        'Маленьких\u00a08. Есть и большие: нажми на рамку!',
        bad.length ? 'Так один квадрат пропустим! Двигай на одну клетку.' : 'Вот большой квадрат! Куда теперь подвинуть рамку?',
        'Эти квадраты накладываются, но\u00a0они разные. Считай оба!',
        'Подвинь рамку ещё раз!',
        { 8: '8\u00a0— это только маленькие. Прибавь большие!', 10: 'Больших квадратов не два, а\u00a0три!' }[bad.at(-1)] ?? 'Больших квадратов\u00a03. Сколько всего квадратов?',
        'Считай по размерам и двигай рамку по\u00a0одной клетке!',
      ][step],
      art:
        board('squares', cells + lines.join('') + trace + ways.join('') + inPlace) +
        `<div class="sc-cells-under">${step === 1 ? tap('take', true, 'sc-cells-take', 'Рамка: положить на поле', placed('frame-wait', FRAME)) : small}${step >= 2 ? below(step === 5 ? numbers([8, 10, 11], bad) : step === 6 ? sum('8 + 3 = 11') : '') : ''}</div>`,
    };
  },
  next: (state, act) =>
    follow(frames, state, act, { 5: 11 }, (kind, n) => {
      const { rows, frame, step } = state;
      if (kind === 'row') return rows.length ? onward(state, { rows: [...rows, n] }) : { ...state, rows: [n], fly: null };
      if (kind === 'take') return onward(state, { frame: 0, fly: { from: 'frame-wait', to: 'frame-0' } });
      if (step === 2 && n === 2) return { ...state, bad: [2], fly: null };
      return onward(state, { frame: frame + 1, fly: { from: `frame-${frame}`, to: `frame-${frame + 1}` } });
    }),
};

// ---------- «Кубики»: внизу 3 × 2, на трёх дальних — верхние; два нижних не видно ----------
const cube = ([top, left, right], extra = '') =>
  svg('-1.5 -1.5 67 75', `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" ${extra}><path d="M32 0l32 18-32 18L0 18z" fill="${top}"/><path d="M0 18l32 18v36L0 54z" fill="${left}"/><path d="M64 18L32 36v36l32-18z" fill="${right}"/></g>`);
const [UPPER, LOWER, OPENED] = [['#ffe6a0', '#f4b942', '#cf8c1c'], ['#d6e6ff', '#94b8ee', '#6289cc'], ['#a5f0c0', '#94b8ee', '#6289cc']];
const [UPPER_CUBE, LOWER_CUBE, OPENED_CUBE] = [UPPER, LOWER, OPENED].map(c => cube(c));
const TOPS = [[0, 0], [1, 0], [0, 1]]; // на каких нижних кубиках стоят верхние
const HIDDEN = ['0,0', '1,0']; // эти нижние закрыты со всех сторон
const inTower = spots(166, 190);
const LIFT = 24; // на последнем экране верхний слой приподнят
/** Место кубика: x — вправо вниз, y — влево вниз, z — вверх. */
const seat = (x, y, z, lift = 0) => inTower(33 + (x - y) * 32, 60 + (x + y) * 18 - z * 36 - lift, 67, 75);

// off — какие верхние кубики сняты
const cubes = {
  answer: 9,
  same: ['cel2-21', 'cel2-26'],
  start: () => ({ step: 0, bad: [], off: [], fly: null }),
  view({ step, bad, off, fly }) {
    const xray = step === 5;
    const lift = step === 6 ? LIFT : 0;
    const bottom = range(6).map(i => [i % 3, Math.floor(i / 3)]).map(([x, y]) => {
      const top = TOPS.findIndex(t => t[0] === x && t[1] === y);
      const opened = step < 2 && off.includes(top);
      return { x, y, html: spot(xray ? 'sc-cells-ghost' : '', seat(x, y, 0), opened ? OPENED_CUBE : LOWER_CUBE) };
    });
    const upper = TOPS.map(([x, y], i) => {
      if (off.includes(i)) return { x, y, html: '' };
      return { x, y, html: tap(`top:${i}`, step === 0, `sc-cells-cube ${xray ? 'sc-cells-ghost' : ''}`, `Верхний кубик ${i + 1}: снять`, placed(`top-${i}`, UPPER_CUBE), seat(x, y, 1, lift)) };
    });
    // рисуются от дальних к ближним: сначала нижний слой, на нём верхний
    const hidden = xray ? HIDDEN.map(k => spot('sc-cells-found-cube', seat(...k.split(',').map(Number), 0), LOWER_CUBE)) : [];
    const shelf = TOPS.map((_, i) => (off.includes(i) ? tap(`back:${i}`, step === 3, 'sc-cells-shelf', `Кубик ${i + 1}: поставить обратно`, placed(`shelf-${i}`, UPPER_CUBE)) : '<div class="sc-cells-shelf"></div>'));
    const known = { low: step >= 3 ? 6 : '', high: step >= 2 ? 3 : '' };
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 1 || step === 5, fly,
      acts: [
        ...(step === 0 ? range(3).filter(i => !off.includes(i)).map(i => `top:${i}`) : []),
        ...(step === 3 ? off.map(i => `back:${i}`) : []),
        ...(step === 2 ? free([5, 6, 8], bad) : []),
        ...(step === 4 ? free([7, 8, 9], bad) : []),
      ],
      go: { 1: 'Дальше', 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      say: [
        // под дальним верхним кубиком нижний закрыт соседями: его видно, только когда сняли второй
        ['Сколько здесь кубиков? Снимай верхние: нажимай на\u00a0них!', ...(off[0] === 0 ? ['Теперь сними соседний и посмотри вниз!', 'Под ними тоже кубики! Сними последний.'] : ['Под ним ещё кубик! Снимай дальше.', 'И под этим есть! Сними последний.'])][off.length],
        'Под каждым верхним кубиком стоял ещё один!',
        bad.length ? 'Считай рядами: в\u00a0каждом три кубика!' : 'Сняли\u00a03. Сколько кубиков в\u00a0нижнем слое?',
        ['', 'Остался один!', 'Ещё два!', 'Поставь верхние кубики обратно!'][off.length],
        { 7: 'Видно\u00a07. А\u00a0сколько спряталось под верхними?', 8: 'Сложи слои: 6\u00a0внизу и\u00a03\u00a0наверху!' }[bad.at(-1)] ?? 'Сколько всего кубиков в\u00a0постройке?',
        'Двух кубиков не видно, но\u00a0они есть!',
        'Считай слоями: внизу, потом наверху. Спрятанные тоже считай!',
      ][step],
      art:
        `<div class="sc-cells-build">${board('tower', [...bottom, ...upper].map(c => c.html).join('') + hidden.join('') + `<b class="low">внизу${known.low && `: ${known.low}`}</b>`)}<div class="sc-cells-shelves"><b>наверху${known.high && `: ${known.high}`}</b>${shelf.join('')}</div></div>` +
        below(step === 2 ? numbers([5, 6, 8], bad) : step === 4 ? numbers([7, 8, 9], bad) : step === 6 ? sum('6 + 3 = 9') : ''),
    };
  },
  next: (state, act) =>
    follow(cubes, state, act, { 2: 6, 4: 9 }, (kind, i) => {
      const { off } = state;
      const more = kind === 'top' ? { off: add(off, i), fly: { from: `top-${i}`, to: `shelf-${i}` } } : { off: off.filter(k => k !== i), fly: { from: `shelf-${i}`, to: `top-${i}` } };
      return more.off.length === (kind === 'top' ? 3 : 0) ? onward(state, more) : { ...state, ...more };
    }),
};

// ---------- «Разрежь и сложи»: поднос 4 × 4 с чашкой, пять вафель-уголков ----------
/** Вафля: три клетки из четырёх; hole — какой клетки нет: [справа ли, снизу ли]. */
const wafer = ([hx, hy], [fill, dark]) => {
  const cells = range(4).map(i => [i % 2, i >> 1]).filter(([x, y]) => x !== hx || y !== hy);
  // контур уголка: обход вокруг пустой клетки, края чуть внутри клеток, чтобы соседние вафли не слипались
  const [a, b, c] = [3, 48, 93];
  const flip = ([x, y]) => `${hx ? x : 96 - x} ${hy ? y : 96 - y}`;
  const shape = [[a, a], [c, a], [c, b - a], [b - a, b - a], [b - a, c], [a, c]].map(flip).join('L');
  const grid = cells.map(([x, y]) => `<path d="M${x * b + 17} ${y * b + 9}v30M${x * b + 31} ${y * b + 9}v30M${x * b + 9} ${y * b + 17}h30M${x * b + 9} ${y * b + 31}h30"/>`).join('');
  return svg('0 0 96 96', `<path d="M${shape}z" fill="${fill}" stroke="${dark}" stroke-width="5" stroke-linejoin="round"/><g stroke="${dark}" stroke-width="3" stroke-linecap="round" opacity=".55">${grid}</g>`);
};
const TONES = [['#f3c172', '#a8671c'], ['#e9ab55', '#8f5312'], ['#f8d391', '#b07629']];
// куда ложатся вафли по порядку: левая верхняя клетка места 2 × 2, пустая клетка места, оттенок
const LAID = [[2, 0, [0, 1], 0], [2, 2, [0, 0], 1], [0, 2, [1, 0], 0], [0, 0, [0, 0], 1], [1, 1, [0, 0], 2]];
const WAFER = wafer([0, 1], TONES[0]); // в запасе все вафли лежат одинаково
const CUP = svg(
  '0 0 48 48',
  `<circle cx="22" cy="25" r="19" fill="#fff" stroke="#b9c6e4" stroke-width="2"/><path d="M34 15c7-4 12 3 6 8" stroke="#6f8fd6" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="22" cy="25" r="13.5" fill="#6f8fd6"/><circle cx="22" cy="25" r="10" fill="#a8532a"/><path d="M16 22c2-3 5-4 8-3" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".6"/>`,
);
const inTray = spots(208, 208);
const TRAY = svg(
  '0 0 208 208',
  `<rect x="1.5" y="1.5" width="205" height="205" rx="18" fill="#7fa3d8" stroke="#4d73ad" stroke-width="3"/>${range(16).map(i => `<rect x="${8.75 + (i % 4) * 48}" y="${8.75 + Math.floor(i / 4) * 48}" width="46.5" height="46.5" rx="5" fill="#f4f8ff" stroke="#c2d3ee" stroke-width="1.5"/>`).join('')}`,
);

// used — какие вафли из запаса уже взяты
const wafers = {
  answer: 5,
  same: ['cel2-27', 'cel2-28', 'cel2-30', 'cel2-34'],
  start: () => ({ step: 0, bad: [], used: [], fly: null }),
  view({ step, bad, used, fly }) {
    const laying = step === 0 || step === 3;
    const n = used.length;
    const laid = LAID.slice(0, n).map(([x, y, hole, tone], i) => spot('', inTray(8 + x * 48, 8 + y * 48, 96, 96), placed(`laid-${i}`, wafer(hole, TONES[tone]))));
    const stock = range(5).map(i => tap(`waf:${i}`, laying && !used.includes(i), 'sc-cells-wafer', `Вафля ${i + 1}: положить на поднос`, used.includes(i) ? '' : placed(`stock-${i}`, WAFER)));
    const all = `${plus(3, 5)} = 15`;
    return {
      at: step + 1, of: 6, last: step === 5, key: step === 2 || step === 4, fly,
      acts: [...(laying ? range(5).filter(i => !used.includes(i)).map(i => `waf:${i}`) : []), ...(step === 1 ? free([4, 5, 6], bad) : [])],
      go: { 2: 'Проверим!', 4: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      say: [
        'На подносе 15\u00a0свободных клеток. Положи туда вафлю!',
        { 4: 'Четыре вафли займут 12\u00a0клеток. Останется место!', 6: 'Шесть вафель займут 18\u00a0клеток. Столько места нет!' }[bad.at(-1)] ?? 'Вафля заняла 3\u00a0клетки. Сколько вафель заполнят весь поднос?',
        'Клеток в\u00a0вафлях столько\u00a0же, сколько на\u00a0подносе!',
        ['', 'Клади остальные вафли на\u00a0поднос!', 'Занято 6\u00a0клеток. Клади ещё!', 'Занято\u00a09. Клади ещё!', 'Занято\u00a012. Осталась одна!'][n],
        'Вафли повёрнуты по‑разному, но\u00a0все они одинаковые!',
        'Сосчитай все клетки и\u00a0клетки в\u00a0одной части!',
      ][step],
      art:
        board('tray', TRAY + spot('', inTray(8, 8, 48, 48), CUP) + laid.join('')) +
        `<div class="sc-cells-stock">${stock.join('')}</div>` +
        below(step === 1 ? numbers([4, 5, 6], bad) : step === 3 ? line(`${plus(3, n)}${n > 1 ? ` = ${3 * n}` : ''}`) : step === 0 ? '' : `${line(all)}${step === 5 ? line('5\u00a0вафель') : ''}`),
    };
  },
  next: (state, act) =>
    follow(wafers, state, act, { 1: 5 }, (_, i) => {
      const n = state.used.length;
      const more = { used: add(state.used, i), fly: { from: `stock-${i}`, to: `laid-${n}` } };
      return n === 0 || n === 4 ? onward(state, more) : { ...state, ...more };
    }),
};

export default {
  'cells-2kl-1': quilt,
  'cells-2kl-2': lamps,
  'cells-2kl-3': frames,
  'cells-2kl-4': cubes,
  'cells-2kl-5': wafers,
};
