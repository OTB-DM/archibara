// Сцены раздела «Взгляд и пространство». Устройство сцены — в content/scenes.js.

import { DUCK, FISH, INK, numbers, penguin, placed, ROCKET, shine, sum, svg, tap, TOY_BALL } from './draw.js';

const LINE = '#3b3556';
const at = (list, k) => list[k] ?? null;
const free = (list, bad) => list.filter(n => !bad.includes(n)).map(n => `num:${n}`);
const share = (v, all) => `${((100 * v) / all).toFixed(2)}%`;
/** Готовый рисунок внутри другого: угол — в точке x, y, размер — в k раз. */
const inside = (picture, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${picture.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
const below = (what, cls = '') => `<div class="sc-space-below ${cls}">${what}</div>`;

// ---------- «Смотри внимательно»: два шкафа по четыре полки, отличий по полкам 1, 0, 2 и 2 ----------
const CUBE = svg(
  '0 0 70 70',
  `<g stroke="${LINE}" stroke-width="3" stroke-linejoin="round"><path d="M8 22L26 8h36L46 22z" fill="#9be0a8"/><path d="M46 22L62 8v36L46 60z" fill="#2f9f66"/><path d="M8 22h38v38H8z" fill="#5cc98a"/></g>
   <path d="M27 31v20M17 41h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
);
const TOYS = { b: ['мяч', TOY_BALL], c: ['кубик', CUBE], d: ['утка', DUCK], r: ['ракета', ROCKET], '.': ['пусто', ''] };
const CABINETS = { l: ['bcd', 'cbr', 'd.b', 'rdc'], r: ['brd', 'cbr', 'dc.', 'bdr'] };
const SHELVES = [0, 1, 2, 3];
const SPOTS = [0, 1, 2];
const DIFF = SHELVES.map(k => SPOTS.filter(i => CABINETS.l[k][i] !== CABINETS.r[k][i]));
const DOWN = svg('0 0 24 34', `<path d="M12 4v22M4 19l8 9 8-9" stroke="#6c4cf1" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);

// step — номер экрана с нуля; found — найденные отличия полки; bad — неверные места (или числа);
// oops — чем было последнее неверное нажатие: 'same' — одинаковое место, 'early' — полку бросили раньше времени
const cabinets = {
  answer: 5,
  same: ['spc2-01', 'spc2-02', 'spc2-03', 'spc2-05'],
  start: () => ({ step: 0, found: [], bad: [], oops: '' }),
  view({ step, found, bad, oops }) {
    const now = at([0, null, 1, 2, null, 3], step); // полка, которую сравнивают
    const next = step === 1 ? 1 : step === 2 ? 2 : step === 3 && found.length ? 3 : null; // на неё можно перейти
    const done = [0, 1, 1, 2, 3, 3, 4, 4][step];
    const can = now === null ? [] : SPOTS.filter(i => !found.includes(i) && !bad.includes(i));
    const row = k => {
      const seen = k < done ? DIFF[k] : k === now ? found : [];
      const side = s =>
        `<div class="sc-space-side">${SPOTS.map(i => {
          const [name, picture] = TOYS[CABINETS[s][k][i]];
          const cls = `sc-space-spot ${seen.includes(i) ? 'diff' : ''} ${k === now && bad.includes(i) ? 'off' : ''}`;
          return tap(`toy:${s}${i}`, k === now && can.includes(i), cls, `${s === 'l' ? 'Левый' : 'Правый'} шкаф, место ${i + 1}: ${name}`, picture);
        }).join('')}</div>`;
      const cls = `sc-space-shelf ${k === now ? 'now' : k === next ? 'next' : k < done ? '' : 'later'}`;
      return tap('shelf', k === next, cls, `Полка ${k + 1}: перейти к ней`, `${side('l')}<b class="sc-space-count">${k < done ? DIFF[k].length : k === next ? DOWN : ''}</b>${side('r')}`);
    };
    const wrong = 'Здесь одинаково! Сравни с другим шкафом.';
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 4, fly: null,
      say: [
        oops ? wrong : 'Шкафы почти одинаковые. Что не так на верхней полке?',
        'Верно! Теперь нажми на вторую полку.',
        oops ? 'И здесь одинаково! Нажми на третью полку.' : 'Здесь всё одинаково? Тогда нажми на третью полку!',
        { early: 'Рано! На этой полке есть ещё отличие.', same: wrong }[oops] ?? (found.length ? 'Одно есть! Идём на четвёртую полку?' : 'А на третьей что не так?'),
        'Отличие нашлось? Не спеши! Досмотри полку до конца.',
        { early: 'Досмотри полку до конца: есть ещё!', same: wrong }[oops] ?? (found.length ? 'Одно есть! Это всё?' : 'Последняя полка. Найди все отличия!'),
        bad.length ? 'Сложи ещё раз числа между шкафами!' : '1 + 0 + 2 + 2. Сколько всего отличий?',
        'Сравнивай ряд за рядом\u00a0— и ничего не пропустишь!',
      ][step],
      go: { 4: 'Дальше', 5: found.length ? 'Это всё' : null, 7: 'К задачам!' }[step] ?? null,
      acts: step === 6 ? free([4, 5, 6], bad) : [...['l', 'r'].flatMap(s => can.map(i => `toy:${s}${i}`)), ...(next === null ? [] : ['shelf'])],
      art:
        `<div class="sc-space-cabinets ${step === 6 ? 'sum' : ''}"><i></i><i></i>${SHELVES.map(row).join('')}</div>` +
        below(step === 6 ? numbers([4, 5, 6], bad) : step === 7 ? sum('1 + 0 + 2 + 2 = 5') : ''),
    };
  },
  next(state, act) {
    const { step, found, bad } = state;
    const v = cabinets.view(state);
    const on = { step: step + 1, found: [], bad: [], oops: '' };
    if (act === 'go') return !v.go || v.last ? null : step === 5 ? { ...state, oops: 'early' } : on;
    if (!v.acts.includes(act)) return null;
    if (act === 'shelf') return step === 3 ? { ...state, oops: 'early' } : on;
    if (step === 6) return act === 'num:5' ? on : { ...state, bad: [...bad, Number(act.slice(4))].sort() };
    const spot = Number(act.at(-1));
    const all = DIFF[[0, 0, 1, 2, 2, 3][step]];
    if (!all.includes(spot)) return { ...state, bad: [...bad, spot].sort(), oops: 'same' };
    return found.length + 1 === all.length ? on : { ...state, found: [...found, spot], oops: '' };
  },
};

// ---------- «Зеркало»: на крыльях бабочки не хватает четырёх точек ----------
// места в ряду — 0…5 слева направо, зеркало между 2 и 3; отражение места i — 5 − i
const OLD_DOTS = [[2], [0], [0, 3]];
const NEW_DOTS = OLD_DOTS.map(row => row.map(i => 5 - i).filter(i => !row.includes(i)));
const DOT_X = [22, 66, 110, 178, 222, 266];
const DOT_Y = [48, 94, 140];
const FIELD = [288, 196];
const dot = (fill, edge) => svg('0 0 40 40', `<circle cx="20" cy="20" r="16" fill="${fill}" stroke="${edge}" stroke-width="3"/><path d="M12 15c2-3 5-5 8-5" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".7"/>`);
const [OLD_DOT, NEW_DOT] = [dot('#6c4cf1', '#4a31bf'), dot('#ffc933', '#a86400')];
const wings = () => {
  const half = `<path d="M136 106C112 124 60 116 30 117 0 118-12 150 8 168c32 20 98 8 128-32z" fill="#c9ecfb"/><path d="M137 62C120 24 62 12 24 16-6 20-10 52-6 82c4 26 24 36 60 36 40 0 70-2 83-18z" fill="#a4daf6"/>`;
  return `<g stroke="#4c93c4" stroke-width="4" stroke-linejoin="round">${half}<g transform="matrix(-1 0 0 1 288 0)">${half}</g></g>`;
};
/** Бабочка. put — новые точки по рядам; row — ряд, где сейчас ставят; bad — неверные места; look — чья пара нужна; steps — шаги от линии; arcs — дуги между парами. */
const butterfly = ({ put, row = null, spots = [], bad = [], look = false, steps = false, arcs = false }) => {
  const seat = (i, y) => `left:${share(DOT_X[i] - 22, FIELD[0])};top:${share(DOT_Y[y] - 22, FIELD[1])}`;
  const back = svg(
    `-10 0 308 ${FIELD[1]}`, // крылья выходят за крайние места
    `${wings()}<path d="M142 34C136 18 126 10 116 8M146 34c6-16 16-24 26-26" stroke="#5b4a7a" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="134" y="42" width="20" height="124" rx="10" fill="#5b4a7a"/><circle cx="144" cy="38" r="13" fill="#5b4a7a"/>
     ${DOT_Y.flatMap(y => DOT_X.map(x => `<circle cx="${x}" cy="${y}" r="14" fill="#fff" fill-opacity=".45" stroke="#4c93c4" stroke-width="1.6" stroke-dasharray="4 4"/>`)).join('')}
     ${arcs ? `<path d="M22 160C60 200 228 200 266 160M110 160c12 18 56 18 68 0" stroke="#c96a00" stroke-width="4" fill="none" stroke-dasharray="1 8" stroke-linecap="round"/>` : ''}
     <path d="M144 4V190" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>`,
  );
  const dots = DOT_Y.flatMap((_, y) => [
    ...OLD_DOTS[y].map(i => `<span class="sc-space-dot ${look && y === row ? 'look' : ''}" style="${seat(i, y)}">${OLD_DOT}</span>`),
    ...put[y].map(i => `<span class="sc-space-dot" style="${seat(i, y)}">${placed(`dot-${y}${i}`, NEW_DOT)}</span>`),
  ]);
  const places = [...spots, ...bad].map(i =>
    tap(`to:${i}`, spots.includes(i), `sc-space-place ${bad.includes(i) ? 'off' : ''}`, `${i < 3 ? 'Левое' : 'Правое'} крыло, место ${i < 3 ? 3 - i : i - 2} от линии`, '<i></i>', seat(i, row)),
  );
  const marks = steps ? [[0, 2], [0, 3], [1, 2], [1, 3], [1, 1], [1, 4], [1, 0], [1, 5]].map(([y, i]) => `<b class="sc-space-step ${OLD_DOTS[y].includes(i) ? 'light' : ''}" style="${seat(i, y)}">${i < 3 ? 3 - i : i - 2}</b>`) : [];
  return `<div class="sc-space-wings">${back}${dots.join('')}${places.join('')}${marks.join('')}</div>`;
};
const JAR = `<div class="sc-space-jar">${svg('0 0 84 64', `<rect x="12" y="8" width="60" height="54" rx="12" fill="#eef6fb" stroke="${LINE}" stroke-width="3"/><path d="M14 30h56v20a11 11 0 0 1-11 11H25a11 11 0 0 1-11-11z" fill="#ffc933"/><rect x="7" y="4" width="70" height="11" rx="5.5" fill="#fff" stroke="${LINE}" stroke-width="3"/>${shine('M22 24v16')}`)}${placed('jar', NEW_DOT)}</div>`;

// put — новые точки ряда, который заполняют; bad — неверные места ряда (или числа); oops — последнее неверное нажатие
const mirror = {
  answer: 4,
  same: ['spc2-09', 'spc2-11', 'spc2-12'],
  start: () => ({ step: 0, put: [], bad: [], oops: '' }),
  view({ step, put, bad, oops }) {
    const row = at([0, 1, null, 2], step);
    const full = [0, 1, 2, 2, 3, 3, 3][step]; // сколько рядов уже готово
    const all = NEW_DOTS.map((list, y) => (y < full ? list : y === row ? put : []));
    const spots = row === null ? [] : [0, 1, 2, 3, 4, 5].filter(i => (row === 2 || i > 2) && !OLD_DOTS[row].includes(i) && !put.includes(i) && !bad.includes(i));
    // последняя поставленная точка: она прилетела из баночки
    const fresh = oops !== '' ? null : { 1: '03', 2: '15', 3: put.length ? `2${put[0]}` : null, 4: `2${at(put, 0) ?? ''}` }[step];
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 4,
      say: [
        { 5: 'Точка рядом с линией. А это место\u00a0— на краю!', 4: 'Ближе! Точка стоит у самой линии.' }[oops] ?? 'Красная линия\u00a0— зеркало. Где на другом крыле пара этой точки?',
        { 3: 'Это у самой линии. А точка\u00a0— на краю!', 4: 'Ещё дальше от линии! Точка на самом краю.' }[oops] ?? 'Верно! А где пара у точки на краю?',
        'Точка и её пара одинаково далеко от красной линии!',
        oops === 'go' ? 'Ещё нет! Найди точку без пары.'
        : oops !== '' ? 'Здесь пусто с обеих сторон. Ищи точку без пары!'
        : put.length ? 'Верно! А теперь узор готов?'
        : 'Нижний ряд: точки есть слева и справа. Узор готов?',
        'Пара нужна каждой точке\u00a0— и слева, и справа!',
        { 8: 'Это все точки. А новые\u00a0— жёлтые!', 3: 'Посчитай жёлтые точки во всех рядах!' }[oops] ?? 'Сколько новых точек получилось?',
        'Ищи каждой клетке пару по другую сторону линии!',
      ][step],
      go: { 2: 'Дальше', 3: 'Готов!', 4: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: step === 5 ? free([3, 4, 8], bad) : spots.map(i => `to:${i}`),
      fly: fresh ? { from: 'jar', to: `dot-${fresh}` } : null,
      art:
        butterfly({ put: all, row, spots, bad: row === null ? [] : bad, look: step < 2, steps: step === 2, arcs: step === 4 }) +
        below(step < 5 ? JAR : step === 5 ? numbers([3, 4, 8], bad) : sum('1 + 1 + 2 = 4')),
    };
  },
  next(state, act) {
    const { step, put, bad } = state;
    const v = mirror.view(state);
    const on = { step: step + 1, put: [], bad: [], oops: '' };
    if (act === 'go') return !v.go || v.last ? null : step === 3 ? { ...state, oops: 'go' } : on;
    if (!v.acts.includes(act)) return null;
    const n = Number(act.split(':')[1]);
    if (step === 5) return n === 4 ? on : { ...state, bad: [...bad, n].sort(), oops: n };
    const need = NEW_DOTS[step === 3 ? 2 : step];
    if (!need.includes(n)) return { ...state, bad: [...bad, n].sort(), oops: n };
    // на четвёртом экране запоминаем, какая точка легла последней: она и летит
    return put.length + 1 === need.length ? { ...on, put: step === 3 ? [n] : [] } : { ...state, put: [n], oops: '' };
  },
};

// ---------- «Поворот»: три магнитные буквы Р, вторая зеркальная ----------
/** Четверть оборота по часовой стрелке, times раз. Фигура — строки, «#» и «|» — клетки, «|» — длинная полоска. */
const turned = (rows, times) => {
  let g = rows;
  for (let n = 0; n < times % 4; n++) g = [...g[0]].map((_, x) => g.map((_, y) => g[g.length - 1 - y][x]).join(''));
  return g;
};
const flipped = rows => rows.map(r => [...r].reverse().join(''));
const ER = ['|##', '|.#', '|##', '|..', '|..'];
const WRONG_ER = flipped(ER);
const LETTERS = [[ER, 2], [WRONG_ER, 3], [ER, 1]]; // буква и на сколько четвертей она упала
const CELL = 17;
/** Буква из клеток в квадрате 100×100; strong — длинная полоска темнее, а стрелка показывает, где остальное. */
const letter = (rows, times, strong) => {
  const g = turned(rows, times);
  const [x0, y0] = [50 - (g[0].length * CELL) / 2, 50 - (g.length * CELL) / 2];
  const cells = g.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect x="${x0 + x * CELL}" y="${y0 + y * CELL}" width="${CELL}" height="${CELL}" rx="2.5" fill="${strong && c === '|' ? '#e8602c' : '#ffb35c'}"/>`)));
  const right = rows === ER;
  const arrow = strong ? `<path d="${right ? 'M48 76h20M60 67l9 9-9 9' : 'M52 76H32M40 67l-9 9 9 9'}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  return svg('0 0 100 100', `<g stroke="#a3480f" stroke-width="2.4">${cells.join('')}</g>${arrow}`);
};
const AROUND = svg('0 0 40 40', `<circle cx="20" cy="20" r="18" fill="#6c4cf1"/><path d="M29 15a10.5 10.5 0 1 0 1.5 7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M31 7v10H21z" fill="#fff"/>`);
const YES = svg('0 0 30 30', '<circle cx="15" cy="15" r="13.5" fill="#1a9c63"/><path d="M8.5 15.5l4.5 4.5 8.5-9.5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
const TURNS = { 0: 2, 1: 5, 4: 3 }; // сколько нажатий на экране: вторая встаёт с первого раза, потом полный круг

// n — сколько раз на этом экране повернули букву; bad — зеркальная карточка погашена
const letters = {
  answer: 2,
  same: ['spc2-18', 'spc2-19'],
  start: () => ({ step: 0, n: 0, bad: false }),
  view({ step, n, bad }) {
    const now = at([0, 1, null, null, 2], step); // какую букву крутят
    const times = LETTERS.map(([, fell], k) => (k === now ? fell + n : step > [0, 1, 4][k] ? 0 : fell));
    const names = ['Первая', 'Вторая', 'Третья'];
    const board = LETTERS.map(([rows], k) => {
      const cls = `sc-space-letter ${k === now ? 'now' : ''} ${step === 3 && k === 2 ? 'glow' : ''}`;
      const known = step === 5 || (step >= 2 && k < 2);
      const note = !known ? '' : rows === ER ? YES : 'зеркальная';
      return `<div class="sc-space-magnet">${tap('turn', k === now, cls, `${names[k]} буква: повернуть`, `${placed(`letter-${k}`, letter(rows, times[k], step === 5))}${k === now ? `<i>${AROUND}</i>` : ''}`)}<small>${note}</small></div>`;
    });
    const cards = [WRONG_ER, ER].map((rows, k) =>
      tap(k ? 'card:right' : 'card:left', k === 1 || !bad, `sc-space-card ${!k && bad ? 'off' : ''}`, `Буква, у которой петелька ${k ? 'справа' : 'слева'}`, letter(rows, 0)),
    );
    // следы: четыре положения буквы, которую крутят, — на полном круге видно, что других нет
    const [spun, spins] = step === 2 ? [1, TURNS[1]] : [now, n];
    const trail = spun === null ? '' : [0, 1, 2, 3].map(i => `<span class="${i > spins ? 'empty' : i === spins % 4 ? 'here' : ''}">${i > spins ? '' : letter(LETTERS[spun][0], LETTERS[spun][1] + i)}</span>`).join('');
    // повернулась та, которую крутят, или та, что встала с последним нажатием
    const last = { 0: n ? 0 : null, 1: n ? 1 : 0, 2: 1, 4: n ? 2 : null, 5: 2 }[step] ?? null;
    return {
      at: step + 1, of: 6, last: step === 5, key: step === 2, fly: null,
      turn: last === null ? null : `letter-${last}`,
      say: [
        n ? 'Четверть оборота. Нажми ещё раз!' : 'Магнитные буквы Р\u00a0упали! Нажимай на первую, пока не встанет.',
        ['Встала! Петелька справа. Теперь поставь вторую.', 'Стоит, а петелька слева! Покрути ещё: вдруг исправится?'][n] ?? 'Крути дальше!',
        'Сколько ни крути, петелька слева. Значит, буква зеркальная!',
        bad ? 'Наклони голову вправо и посмотри ещё раз!' : 'Третью сначала поставь в уме. Какой она будет?',
        n ? 'Ещё!' : 'Проверь! Нажимай, пока не встанет.',
        'Ставь длинную полоску прямо и смотри, с какой стороны остальное.',
      ][step],
      go: { 2: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      acts: now !== null ? ['turn'] : step === 3 ? ['card:right', ...(bad ? [] : ['card:left'])] : [],
      art:
        `<div class="sc-space-board"><div class="sc-space-magnets">${board.join('')}</div>${below(step === 3 ? cards.join('') : step === 5 ? sum('Правильных букв:\u00a02') : `<div class="sc-space-trail">${trail}</div>`, 'cards')}</div>`,
    };
  },
  next(state, act) {
    const { step, n } = state;
    const v = letters.view(state);
    const on = { step: step + 1, n: 0, bad: false };
    if (act === 'go') return v.go && !v.last ? on : null;
    if (!v.acts.includes(act)) return null;
    if (step === 3) return act === 'card:right' ? on : { ...state, bad: true };
    return n + 1 === TURNS[step] ? on : { ...state, n: n + 1 };
  },
};

// ---------- «Собери из частей»: льдина 3×3 раскололась на куски из 5 и 4 клеток ----------
const WITH_PENGUIN = ['#..', '##.', '##.'];
const LOST = ['##', '.#', '.#']; // пустое место: две клетки сверху и ещё две под правой
const HOLES = [[1, 0], [2, 0], [2, 1], [2, 2]];
const FLOES = [['.#', '.#', '##'], turned(LOST, 2), ['##', '##', '#.']]; // зеркальная, нужная вверх ногами, лишняя клетка
const TILE = 44;
/** Льдина в квадрате 150×150, фигура — по центру: тогда поворот на месте не сдвигает её. placedIn — легла на место: видна линия разлома. */
const floe = (rows, { guest = '', placedIn = false } = {}) => {
  const [x0, y0] = [75 - (rows[0].length * TILE) / 2, 75 - (rows.length * TILE) / 2];
  const each = (f, from = 0) => rows.flatMap((r, y) => [...r].map((c, x) => (c === '#' && y >= from ? f(x0 + x * TILE, y0 + y * TILE) : ''))).join('');
  const crack = placedIn ? `<path d="M${x0} ${y0}v${TILE}h${TILE}v${2 * TILE}" stroke="#2c6f9e" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` : '';
  return svg(
    '0 0 150 150',
    `<g fill="#5ba3cb" stroke="#5ba3cb" stroke-width="3" stroke-linejoin="round">${each((x, y) => `<rect x="${x}" y="${y + 6}" width="${TILE}" height="${TILE}"/>`, placedIn ? rows.length - 1 : 0)}</g>
     <g fill="#f4fcff" stroke="#4c93c4" stroke-width="2.5" stroke-linejoin="round">${each((x, y) => `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}"/>`)}</g>
     <path d="${each((x, y) => `M${x + 9} ${y + 13}l9-5`)}" stroke="#b5dff2" stroke-width="3.5" stroke-linecap="round"/>${guest}${crack}`,
  );
};
const WAVES = svg('0 0 340 330', `<path d="${[[14, 40], [262, 26], [276, 120], [10, 150], [36, 316], [232, 312]].map(([x, y]) => `M${x} ${y}q9-9 18 0t18 0t18 0`).join('')}" stroke="#b9e2f8" stroke-width="4" fill="none" stroke-linecap="round"/>`).replace('<svg', '<svg preserveAspectRatio="none"'); // волны тянутся за водой
const HOME = floe(WITH_PENGUIN, { guest: inside(penguin(false), 9, 62, 0.64) });

// on — сосчитанные пустые клетки по порядку нажатий: в них стоят числа, а порядков всего 24;
// bad — неверные льдины по порядку; n — сколько раз повернули нужную
const ice = {
  answer: 4,
  same: ['spc2-24', 'spc2-25', 'spc2-27'],
  start: () => ({ step: 0, on: [], bad: [], n: 0 }),
  view({ step, on, bad, n }) {
    const outline = `<div class="sc-space-outline">
      ${svg('0 0 132 132', '<rect x="1.5" y="1.5" width="129" height="129" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/>')}
      ${step ? `<span class="whole">${placed('home', HOME)}</span>` : ''}
      ${step && step < 5 ? HOLES.map(([x, y], i) => tap(`hole:${i}`, step === 1 && !on.includes(i), `sc-space-hole ${step === 2 ? 'found' : ''}`, `Пустая клетка ${i + 1}`, on.includes(i) ? on.indexOf(i) + 1 : '', `left:${share(x, 3)};top:${share(y, 3)}`)).join('') : ''}
      ${step === 5 ? `<span class="part">${placed('part', floe(LOST, { placedIn: true }))}</span>` : ''}</div>`;
    const drift = step === 0 ? tap('piece', true, 'sc-space-piece', 'Кусок льдины с пингвином: вернуть на место', placed('drift', HOME)) : '';
    const three = FLOES.map((rows, i) => {
      const mine = i === 1 && step === 4;
      return tap(mine ? 'turn' : `floe:${i}`, mine || (step === 3 && !bad.includes(i)), `sc-space-floe ${mine ? 'now' : ''} ${bad.includes(i) || (step === 4 && !mine) ? 'off' : ''}`, mine ? (n < 2 ? 'Льдина: повернуть' : 'Льдина: поставить на место') : `Льдина ${i + 1}`, placed(`floe-${i}`, floe(turned(rows, mine ? n : 0))));
    });
    return {
      at: step + 1, of: 6, last: step === 5, key: step === 2,
      say: [
        'Льдина раскололась. Нажми на пингвина: верни кусок на место!',
        'Остальное уплыло. Нажимай на пустые клетки: сколько их?',
        'Пустое место\u00a0— это и есть вторая часть!',
        { 0: 'Она зеркальная: сколько ни крути, не подойдёт!', 2: 'Здесь пять клеток, а уплыло четыре!' }[bad.at(-1)] ?? 'Вот три льдины. Какая из них\u00a0— вторая часть?',
        ['Она! Только повернулась. Нажимай, пока не подойдёт!', 'Четверть оборота. Ещё!', 'Подходит! Нажми, и она встанет на место.'][n],
        'Положи известную часть\u00a0— пустое место покажет вторую!',
      ][step],
      go: { 2: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      acts: { 0: ['piece'], 1: [0, 1, 2, 3].filter(i => !on.includes(i)).map(i => `hole:${i}`), 3: [0, 1, 2].filter(i => !bad.includes(i)).map(i => `floe:${i}`), 4: ['turn'] }[step] ?? [],
      fly: step === 1 && !on.length ? { from: 'drift', to: 'home' } : step === 5 ? { from: 'floe-1', to: 'part' } : null,
      turn: step === 4 && n ? 'floe-1' : null,
      art: `<div class="sc-space-water">${WAVES}${outline}<div class="sc-space-drift">${step === 0 ? drift : step === 3 || step === 4 ? three.join('') : step === 5 ? sum('9 − 5 = 4') : ''}</div></div>`,
    };
  },
  next(state, act) {
    const { step, on, bad, n } = state;
    const v = ice.view(state);
    const next = { step: step + 1, on: [], bad: [], n: 0 };
    if (act === 'go') return v.go && !v.last ? next : null;
    if (!v.acts.includes(act)) return null;
    if (step === 0) return next;
    if (step === 4) return n === 2 ? next : { ...state, n: n + 1 };
    const i = Number(act.split(':')[1]);
    if (step === 1) return { ...(on.length + 1 === HOLES.length ? next : state), on: [...on, i] };
    return i === 1 ? next : { ...state, bad: [...bad, i] };
  },
};

// ---------- «Что поверх чего»: достать книгу с ракетой, на которой лежит рыбка, а на рыбке — звезда ----------
const STAR = svg(
  '0 0 70 70',
  `<path d="M35 5l9 19 21 3-15 15 4 21-19-10-19 10 4-21L5 27l21-3z" fill="#ffc933" stroke="#a86400" stroke-width="3" stroke-linejoin="round"/><circle cx="28" cy="34" r="3" fill="${INK}"/><circle cx="42" cy="34" r="3" fill="${INK}"/><path d="M29 43c4 4 8 4 12 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
);
const HOUSE = svg(
  '0 0 70 70',
  `<g stroke="${LINE}" stroke-width="3" stroke-linejoin="round"><path d="M46 12h9v16h-9z" fill="#c9b8a4"/><path d="M13 32h44v31H13z" fill="#ffe3a8"/><path d="M5 35L35 8l30 27z" fill="#e5484d"/><path d="M29 63V47h12v16z" fill="#a8653a"/></g><circle cx="35" cy="26" r="5" fill="#fff" stroke="${LINE}" stroke-width="2.5"/>`,
);
const [BOOK_W, BOOK_H] = [92, 110];
/** Книга: обложка, корешок, кружок с рисунком — там, где его не закроют соседи. */
const book = ([base, dark], picture, [cx, cy]) =>
  svg(
    `0 0 ${BOOK_W} ${BOOK_H}`,
    `<rect x="1.5" y="1.5" width="89" height="107" rx="8" fill="${base}" stroke="${LINE}" stroke-width="3"/><path d="M3 9a6 6 0 0 1 6-6h5v104H9a6 6 0 0 1-6-6z" fill="${dark}"/>
     <circle cx="${cx}" cy="${cy}" r="29" fill="#fff"/>${inside(picture, cx - 21, cy - 21, 0.6)}`,
  );
// снизу вверх; поле 288×228. Звезда лежит на рыбке, рыбка — на ракете, ракета и мяч — на доме
const BOOKS = {
  house: { name: 'Книга с домом', x: 28, y: 118, art: book(['#ffa24d', '#d97a1f'], HOUSE, [40, 73]) },
  rocket: { name: 'Красная книга с ракетой', x: 96, y: 50, art: book(['#ef5f64', '#b9363c'], ROCKET, [51, 36]) },
  ball: { name: 'Книга с мячом', x: 0, y: 28, art: book(['#4fb981', '#2c8a59'], TOY_BALL, [53, 50]) },
  fish: { name: 'Книга с рыбкой', x: 150, y: 112, art: book(['#5b93ec', '#2f63b8'], FISH, [53, 58]) },
  star: { name: 'Книга со звездой', x: 194, y: 24, art: book(['#9077f2', '#5e44c4'], STAR, [53, 50]) },
};
const PILE = Object.keys(BOOKS);
const CHAIN = { rocket: [14, 100], fish: [96, 60], star: [178, 20] }; // последний экран: лесенкой
const lies = (x, y) => `left:${share(x, 288)};top:${share(y, 228)}`;

// off — снятые книги по порядку; bad — книги (или числа), на которые нажимали зря; oops — последнее такое нажатие
const books = {
  answer: 2,
  same: ['spc2-32'],
  start: () => ({ step: 0, off: [], bad: [], oops: '' }),
  view({ step, off, bad, oops }) {
    const picking = step < 3 || step === 4;
    const can = picking ? PILE.filter(k => !off.includes(k) && !bad.includes(k)) : [];
    const held = step === 2 ? 'fish' : 'rocket'; // её достают, но на ней что-то лежит
    const stuck = bad.length ? (oops === held ? held : null) : at([null, 'rocket', 'fish'], step); // дёрнулась, но не вышла
    const gone = step < 5 ? off.map(k => `<span class="sc-space-gone" style="${lies(BOOKS[k].x, BOOKS[k].y)}"></span>`) : [];
    const pile = PILE.filter(k => !off.includes(k)).map(k => {
      const { name, x, y, art } = BOOKS[k];
      return tap(`book:${k}`, can.includes(k), `sc-space-book ${stuck === k ? 'stuck' : ''} ${picking && bad.includes(k) ? 'off' : ''}`, name, placed(`pile-${k}`, art), lies(x, y));
    });
    const chain = Object.entries(CHAIN).map(([k, [x, y]]) => `<div class="sc-space-book" style="${lies(x, y)}">${BOOKS[k].art}${k === 'rocket' ? '' : `<i>${YES}</i>`}</div>`);
    const rack = [0, 1, 2].map(i => `<span>${off[i] ? placed(`rack-${off[i]}`, BOOKS[off[i]].art) : ''}</span>`).join('');
    const taken = off.at(-1);
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 3,
      say: [
        oops ? 'Ракета\u00a0— на красной книге. Нажми на неё!' : 'Достань книгу с ракетой! Нажми на неё.',
        oops === held ? 'Её не снять: сверху лежит книга!' : oops ? 'Эта книга на ракете не лежит. Ищи другую!' : 'Не снять: сверху что-то лежит! Какая книга прямо на ракете?',
        oops === held ? 'Её не снять: сверху лежит книга!' : oops ? 'Эта книга на рыбке не лежит. Ищи другую!' : 'И рыбку не снять! Какая книга на ней?',
        'Звезда ракету не закрывает, а снять её пришлось!',
        oops === 'rocket' ? 'Не снять: сверху что-то лежит!' : oops ? 'Эта книга не мешает. Её не трогай!' : off.length === 2 ? 'Ракета свободна! Забирай её.' : 'Теперь снимай рыбку!',
        { 1: 'А звезда? Её тоже снимали!', 3: 'Третья — сама ракета. А сколько книг ей мешало?' }[oops] ?? 'Сколько книг пришлось снять, чтобы взять ракету?',
        'Ищи, что лежит сверху. А\u00a0на нём? И так до конца!',
      ][step],
      go: { 3: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: step === 5 ? free([1, 2, 3], bad) : can.map(k => `book:${k}`),
      fly: taken && !oops && (step === 3 || (step === 4 && off.length === 2) || step === 5) ? { from: `pile-${taken}`, to: `rack-${taken}` } : null,
      art:
        `<div class="sc-space-pile">${step === 6 ? chain.join('') : gone.join('') + pile.join('')}${step === 5 ? numbers([1, 2, 3], bad) : ''}</div>` +
        below(step === 6 ? sum('Сняли:\u00a02') : `<div class="sc-space-rack">${rack}</div>`),
    };
  },
  next(state, act) {
    const { step, off, bad } = state;
    const v = books.view(state);
    const on = { step: step + 1, off, bad: [], oops: '' };
    if (act === 'go') return v.go && !v.last ? on : null;
    if (!v.acts.includes(act)) return null;
    const what = act.split(':')[1];
    if (step === 5) return what === '2' ? on : { ...state, bad: [...bad, Number(what)].sort(), oops: what };
    const right = step === 4 ? (off.length === 2 ? 'rocket' : 'fish') : ['rocket', 'fish', 'star'][step];
    if (what !== right) return { ...state, bad: [...bad, what].sort(), oops: what };
    if (step < 2) return on;
    return step === 4 && what === 'fish' ? { ...state, off: [...off, what], bad: [], oops: '' } : { ...on, off: [...off, what] };
  },
};

export default {
  'space-2kl-1': cabinets,
  'space-2kl-2': mirror,
  'space-2kl-3': letters,
  'space-2kl-4': ice,
  'space-2kl-5': books,
};
