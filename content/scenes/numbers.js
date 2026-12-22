// Сцены раздела «Числа и цифры». Устройство сцены — в content/scenes.js.
// Десятки везде синие и слева, единицы оранжевые и справа. Цвет цифр двузначного числа — в стилях (::first-letter):
// число остаётся одним словом, и программа чтения с экрана называет его целиком.

import { placed, shine, sum, svg } from './draw.js';

/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside) =>
  on ? `<button class="${cls}" data-act="${act}" aria-label="${label}">${inside}</button>` : `<div class="${cls}">${inside}</div>`;
const number = n => `<span class="sc-numbers-n">${n}</span>`;
/** Карточка с цифрой; at — метка места, по ней карточка перелетает. */
const card = (digit, at) => `<span class="sc-numbers-card" data-at="${at}">${digit}</span>`;

const STICK = x => `<rect x="${x}" y="0" width="10" height="100" rx="2.5" fill="#2f6fd6"/><path d="${[10, 20, 30, 40, 50, 60, 70, 80, 90].map(y => `M${x} ${y}h10`).join('')}" stroke="#fff" stroke-width="1.6"/>`;
const CUBE = (x, y) => `<rect x="${x}" y="${y}" width="10" height="9.4" rx="2.5" fill="#e07a1a"/>`;
/** Число из столбиков по 10 кубиков и отдельных кубиков: у всех чисел один масштаб. */
const blocks = n => {
  const [tens, units] = [Math.floor(n / 10), n % 10];
  const wide = tens * 14 - 4 + (units ? 8 + Math.ceil(units / 5) * 14 - 4 + 4 : 0);
  const left = (120 - wide) / 2;
  const sticks = Array.from({ length: tens }, (_, i) => STICK(left + i * 14)).join('');
  const cubes = Array.from({ length: units }, (_, i) => CUBE(left + tens * 14 + 8 + Math.floor(i / 5) * 14, 90 - (i % 5) * 11)).join('');
  return `<span class="sc-numbers-blocks">${svg('0 0 120 100', sticks + cubes)}</span>`;
};

// ---------- «Цифры и числа»: из карточек 6, 0, 2 — самое маленькое и самое большое двузначное число ----------
// step — номер экрана с нуля; bad — на что уже нажали зря, oops — последнее из них.
const TRAY = [6, 0, 2];
const PAIRS = [20, 26, 60, 62];
const RIGHT = { 0: 2, 1: 0, 4: 62 }; // верное нажатие на экранах с вопросом
const WHY_NOT = {
  0: { 6: 'Шесть десятков — это много. Есть цифра поменьше!', 0: 'Число с нуля не начинается: 02 — это просто 2!' },
  1: { 6: 'Выйдет 26. А можно ещё меньше!' },
  4: {
    20: 'Это самое маленькое! Ищи, где десятков больше.',
    26: 'Здесь только два десятка. Ищи, где больше!',
    60: 'Шесть десятков есть! А единиц можно побольше.',
  },
};
const compose = {
  answer: 20,
  same: ['num-02', 'num-03', 'num-04', 'num-22'],
  start: () => ({ step: 0, bad: [], oops: null }),
  view({ step, bad, oops }) {
    const taken = [2, 0].slice(0, step); // карточки, которые уже наверху
    const free = (step < 2 ? TRAY.filter(d => !taken.includes(d)) : step === 4 ? PAIRS : []).filter(x => !bad.includes(x));
    const place = (i, name, title) =>
      `<div class="sc-numbers-col ${name}"><b>${title}</b><span class="sc-numbers-slot ${step === i ? 'next' : ''}">${step > i ? card(taken[i], `slot-${i}`) : ''}</span>${i === 0 && step > 0 ? blocks(20) : '<span class="sc-numbers-blocks"></span>'}</div>`;
    const spot = d =>
      taken.includes(d)
        ? '<span class="sc-numbers-spot"></span>'
        : tap(`card:${d}`, free.includes(d) && step < 2, `sc-numbers-take ${bad.includes(d) ? 'off' : ''}`, `Цифра ${d}`, card(d, `tray-${d}`));
    // 0 и 2 лежали рядом: на их пустых местах как раз читается 02
    const tray = step < 2 ? TRAY.map(spot).join('') : `${spot(6)}<span class="sc-numbers-ghost ${step === 3 ? 'no' : ''}">02${step === 2 ? '?' : ''}</span>`;
    const board = `<div class="sc-numbers-board">${place(0, 'tens', 'десятки')}${place(1, 'units', 'единицы')}</div><div class="sc-numbers-tray">${tray}</div>`;
    const pairs = `<div class="sc-numbers-pairs ${step === 5 ? 'left' : ''}">${PAIRS.map(n =>
      tap(`num:${n}`, step === 4 && free.includes(n), `sc-numbers-pair ${bad.includes(n) && step === 4 ? 'off' : ''} ${step === 5 && n === 62 ? 'glow' : ''}`, `Число ${n}`, number(n) + blocks(n)),
    ).join('')}</div>`;
    const ends = `<div class="sc-numbers-pairs ends">${[[20, 'самое<br>маленькое'], [62, 'самое<br>большое']].map(([n, title]) => `<div class="sc-numbers-pair show">${number(n)}${blocks(n)}<b>${title}</b></div>`).join('')}</div>`;
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 3 || step === 5,
      acts: free.map(x => (step < 2 ? `card:${x}` : `num:${x}`)),
      fly: oops === null ? ({ 1: { from: 'tray-2', to: 'slot-0' }, 2: { from: 'tray-0', to: 'slot-1' } }[step] ?? null) : null,
      go: { 2: 'Проверим!', 3: 'Дальше', 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      say:
        oops !== null
          ? WHY_NOT[step][oops]
          : [
              'Собери самое маленькое двузначное число. Какая цифра слева?',
              'Есть два десятка! Какая цифра будет справа?',
              'Вышло 20. А вдруг 02 ещё меньше?',
              '02 — это просто 2. Число с нуля не начинается!',
              'Вот все числа из этих карточек. Где самое большое?',
              'Цифра слева самая важная: она считает десятки!',
              'Собираешь число — начинай с цифры слева!',
            ][step],
      art: step < 4 ? board : step < 6 ? pairs : ends,
    };
  },
  next({ step, bad, oops }, act) {
    const v = compose.view({ step, bad, oops });
    const on = { step: step + 1, bad: [], oops: null };
    if (act === 'go') return v.go && !v.last ? on : null;
    if (!v.acts.includes(act)) return null;
    const x = Number(act.split(':')[1]);
    return x === RIGHT[step] ? on : { step, bad: [...bad, x].sort((a, b) => a - b), oops: x };
  },
};

// ---------- «Сумма цифр и ребусы»: четыре бусины переезжают из единиц в десятки по одной ----------
// step — номер экрана с нуля; n — сколько бусин уже в десятках; oops — решил, что числа кончились, раньше времени.
const BEADS = 4;
const BEAD = svg('0 0 50 50', `<circle cx="25" cy="25" r="22" fill="#d6336c"/><circle cx="25" cy="25" r="22" fill="none" stroke="#a81e50" stroke-width="3"/>${shine('M13 21c2-5 5-8 10-9')}`);
const beadNumber = n => n * 10 + (BEADS - n);
const beads = {
  answer: 4,
  same: ['num-08', 'num-09'],
  start: () => ({ step: 0, n: 0, oops: false }),
  view({ step, n, oops }) {
    const pull = step === 0 || step === 3 || step === 4;
    const all = step === 4 && !oops;
    const spots = (side, has) => `<span class="sc-numbers-beads">${Array.from({ length: BEADS }, (_, i) => `<span>${has(i) ? placed(`${side}-${i}`, BEAD) : ''}</span>`).join('')}</span>`;
    const digit = d => `<span class="sc-numbers-digit">${d}</span>`;
    const boxes = `<div class="sc-numbers-boxes">
      <div class="sc-numbers-col tens"><b>десятки</b><div class="sc-numbers-box">${spots('ten', i => i < n)}</div>${digit(n || '')}</div>
      <div class="sc-numbers-col units"><b>единицы</b>${tap('pull', pull, 'sc-numbers-box', 'Переложить бусину из единиц в десятки', spots('unit', i => i >= n))}${digit(BEADS - n)}</div>
    </div>`;
    const line = `<div class="sc-numbers-line">${n ? `${number(beadNumber(n))}<span>${n} + ${BEADS - n} = ${BEADS}</span>` : ''}</div>`;
    const found = Array.from({ length: step < 3 ? 0 : n }, (_, i) => `<span class="sc-numbers-chip">${number(beadNumber(i + 1))}</span>`);
    if (step === 4) found.push(tap('all', all, `sc-numbers-all ${all ? '' : 'off'}`, 'Это все числа', 'Это все'));
    // лестница: у каждого числа десятков на один больше, единиц на одну меньше
    const stairs = `<div class="sc-numbers-stairs">${Array.from({ length: BEADS }, (_, i) => `<div>${Array.from({ length: BEADS }, (_, k) => `<i class="${k >= BEADS - 1 - i ? 'tens' : ''}"></i>`).join('')}${number(beadNumber(i + 1))}</div>`).join('')}</div>`;
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 6,
      acts: [...(pull ? ['pull'] : []), ...(all ? ['all'] : [])],
      fly: step === 1 || (step === 3 && n === 2) || (step === 4 && !oops) || step === 5 ? { from: `unit-${n - 1}`, to: `ten-${n - 1}` } : null,
      go: { 1: 'Дальше', 2: 'Найдём ещё!', 5: 'Есть ещё числа?', 6: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      say: [
        'Переложи бусину из единиц в десятки!',
        'Вышло 13. Бусин всего четыре: 1 + 3!',
        '1 + 3 = 4 — это сумма цифр!',
        n === 2 ? '22 подходит! Переложи ещё одну.' : 'Найди все двузначные числа с суммой цифр 4!',
        oops ? 'В единицах осталась бусина. Переложи и её!' : '31 подходит! Это все числа или есть ещё?',
        '40 подходит: 4\u00a0+\u00a00\u00a0=\u00a04! Единицы кончились.',
        'Это все! Десятки шли подряд: 1,\u00a02,\u00a03,\u00a04.',
        'Меняй десятки по порядку — найдёшь все числа!',
      ][step],
      art: step === 7 ? stairs + sum('4 числа') : `${boxes}${line}<div class="sc-numbers-found ${step === 6 ? 'left' : ''}">${found.join('')}</div>`,
    };
  },
  next(state, act) {
    const { step, n } = state;
    const v = beads.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1 } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'all') return { ...state, oops: true };
    return { step: step === 3 && n === 1 ? 3 : step + 1, n: n + 1, oops: false };
  },
};

// ---------- «Хитрые числа»: из цифр 5, 3, 2, 1 — два двузначных числа с самой большой суммой ----------
// step — номер экрана с нуля; seats[k] — клетка k-й карточки (t — десятки, u — единицы, 0 и 1 — первое и второе число);
// bad — на этом экране уже ошиблись.
const CARDS = [5, 3, 2, 1]; // в каком порядке их ставят
const LYING = [3, 5, 1, 2]; // как лежат внизу
const CELLS = ['t0', 'u0', 't1', 'u1'];
const cellName = c => `${c[0] === 't' ? 'Десятки' : 'Единицы'} ${c[1] === '0' ? 'первого' : 'второго'} числа`;
const twoSums = {
  answer: 83,
  same: ['num-13', 'num-15'],
  start: () => ({ step: 0, seats: [], bad: false }),
  view({ step, seats, bad }) {
    const placing = step === 0 || step === 1 || step === 3;
    const now = placing ? CARDS[seats.length] : null;
    const free = placing ? CELLS.filter(c => !seats.includes(c) && !(bad && c[0] === 'u')) : [];
    const digitAt = c => CARDS[seats.indexOf(c)];
    const cell = c => {
      if (seats.includes(c)) return `<div class="sc-numbers-cell ${c[0]}">${card(digitAt(c), `cell-${c}`)}${c[0] === 't' ? `<i>${digitAt(c)}0</i>` : ''}</div>`;
      return tap(`cell:${c}`, free.includes(c), `sc-numbers-cell ${c[0]} empty ${placing && !free.includes(c) ? 'off' : ''}`, cellName(c), '');
    };
    const full = seats.length === CARDS.length;
    const total = d => `<span class="sc-numbers-total ${full && step === 4 ? 'glow' : ''}">${full ? d : ''}</span>`;
    const column = `<div class="sc-numbers-sum">
      <span></span><b class="t">десятки</b><b class="u">единицы</b>
      <span></span>${cell('t0')}${cell('u0')}
      <span class="plus">+</span>${cell('t1')}${cell('u1')}
      <span class="rule"></span>
      <span></span><span class="t">${total(8)}</span><span class="u">${total(3)}</span>
    </div>`;
    const tray = LYING.map(d => (seats.length > CARDS.indexOf(d) ? '<span class="sc-numbers-spot"></span>' : `<span class="sc-numbers-take ${d === now ? 'now' : ''}">${card(d, `tray-${d}`)}</span>`)).join('');
    const tiles = [[5, 3], [1, 2]].map(([a, b]) => {
      const off = bad && a === 5;
      return tap(`small:${a}${b}`, !off, `sc-numbers-tile ${off ? 'off' : ''}`, `В десятки ${a} и ${b}`, `<span>${a}</span> и <span>${b}</span>`);
    });
    const line = (title, a, b, all, cls) => `<div class="sc-numbers-result ${cls}"><b>${title}</b><p>${number(a)} + ${number(b)} = ${number(all)}</p></div>`;
    const [first, second] = [0, 1].map(k => digitAt(`t${k}`) * 10 + digitAt(`u${k}`));
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2,
      acts: step === 5 ? (bad ? ['small:12'] : ['small:53', 'small:12']) : free.map(c => `cell:${c}`),
      fly: !bad && (step === 1 || step === 2 || step === 4 || (step === 3 && seats.length === 3)) ? { from: `tray-${CARDS[seats.length - 1]}`, to: `cell-${seats.at(-1)}` } : null,
      go: { 2: 'Дальше', 4: 'А самая маленькая?', 6: 'К задачам!' }[step] ?? null,
      say: [
        bad ? 'Здесь пятёрка даст только 5. Найди место лучше!' : 'Нужна самая большая сумма! Нажми, куда поставить пятёрку.',
        bad ? 'Здесь тройка даст только 3. Найди место лучше!' : 'Пятёрка дала 50! Куда теперь тройку?',
        'Большие цифры — в десятки! Там они дают больше.',
        seats.length === 3 ? 'Теперь поставь 1!' : 'Остались 2 и 1. Ставь их как хочешь!',
        'Сумма — 83! Больше не получится.',
        bad ? '5 и 3 дадут 80. Это много!' : 'Нужна самая маленькая сумма. Что поставить в десятки?',
        'Большая сумма — большие цифры в десятки. Маленькая\u00a0— маленькие!',
      ][step],
      art:
        step === 6
          ? line('самая большая', first, second, first + second, 'big') + line('самая маленькая', 13, 25, 38, '')
          : `${column}<div class="sc-numbers-tray">${step === 5 ? tiles.join('') : tray}</div>`,
    };
  },
  next(state, act) {
    const { step, seats } = state;
    const v = twoSums.view(state);
    const on = { step: step + 1, seats, bad: false };
    if (act === 'go') return v.go && !v.last ? on : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'small:12') return on;
    const c = act.slice(5);
    if (act === 'small:53' || (step < 2 && c[0] === 'u')) return { ...state, bad: true };
    return { step: step === 3 && seats.length === 2 ? 3 : step + 1, seats: [...seats, c], bad: false };
  },
};

export default {
  'numbers-1': compose,
  'numbers-2': beads,
  'numbers-3': twoSums,
};
