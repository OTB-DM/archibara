// Сцены раздела «Расстановки по правилам». Устройство сцены — в content/scenes.js.
// Во всех пяти одни и те же гости: слон, пингвин, лев и черепаха.

import { ELEPHANT, EYE, ROCKET, TOY_BALL, numbers, penguin, placed, shine, sum, svg, tap } from './draw.js';

// ---------- гости ----------
const MANE = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  return `<circle cx="${(54 + 29 * Math.cos(a)).toFixed(1)}" cy="${(41 + 28 * Math.sin(a)).toFixed(1)}" r="11"/>`;
}).join('');
const LION = svg(
  '0 0 108 116',
  `<path d="M78 98c16 2 22-9 18-22" stroke="#e79a32" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M95 60c8 4 9 14 2 20-8-3-10-14-2-20z" fill="#b65a1c"/>
   <path d="M54 62c18 0 29 14 29 32 0 12-8 18-29 18s-29-6-29-18c0-18 11-32 29-32z" fill="#f2ab3f"/><ellipse cx="54" cy="92" rx="14" ry="16" fill="#ffdd9c"/>
   <g fill="#f7bb55"><rect x="27" y="98" width="22" height="15" rx="7.5"/><rect x="59" y="98" width="22" height="15" rx="7.5"/></g>
   <g fill="#c4681f">${MANE}<circle cx="54" cy="41" r="31"/></g>
   <g fill="#f7bb55"><circle cx="33" cy="19" r="8"/><circle cx="75" cy="19" r="8"/></g><g fill="#f2b9a0"><circle cx="33.5" cy="20" r="4"/><circle cx="74.5" cy="20" r="4"/></g>
   <circle cx="54" cy="43" r="25" fill="#f7bb55"/><path d="M54 48c7-3 15 1 15 8s-7 10-15 10-15-3-15-10 8-11 15-8z" fill="#fff1d4"/>
   ${EYE(44, 39, 3.6)}${EYE(64, 39, 3.6)}<path d="M48.5 46h11c0 4-3 6-5.5 6s-5.5-2-5.5-6z" fill="#7a3f1a"/><path d="M54 52v3c-1 4-6 4-8 1M54 55c1 4 6 4 8 1" stroke="#7a3f1a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
);
const TURTLE = svg(
  '0 0 124 92',
  `<path d="M14 66c-6 0-10 3-12 8 7 2 12 1 16-3z" fill="#7cc27f"/><g fill="#6bb36f"><rect x="20" y="66" width="22" height="24" rx="9"/><rect x="68" y="66" width="22" height="24" rx="9"/></g>
   <path d="M84 68c10 0 14-8 15-18l14 4c0 14-9 24-24 24z" fill="#8fd08f"/><circle cx="105" cy="35" r="17" fill="#8fd08f"/>
   <path d="M10 66c0-30 20-48 44-48s44 18 44 48z" fill="#3c8f63"/>
   <g fill="#5fb585"><path d="M42 26h24l9 15-9 14H42l-9-14z"/><path d="M34 29l-7 12 8 14-3 7H15c1-15 8-26 19-33zM74 29l7 12-8 14 3 7h17c-1-15-8-26-19-33z"/></g>
   <path d="M8 62h92c4 0 6 3 6 6s-2 7-7 7H9c-5 0-7-4-7-7s2-6 6-6z" fill="#e6c27a"/>${EYE(110, 31, 3.8)}<path d="M107 43c4 3 9 2 11-1" stroke="#3c7a4c" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="99" cy="41" r="3.5" fill="#f5b8a8" opacity=".8"/>`,
);
const PENGUIN = penguin(false);

/** Дальше на следующий экран: неверные нажатия прежнего забыты. */
const on = (state, more = {}) => ({ ...state, step: state.step + 1, bad: [], oops: null, ...more });
/** Неверное нажатие: предмет гаснет до следующего экрана; oops — какой был последним. */
const no = (state, what) => ({ ...state, bad: [...state.bad, what].sort(), oops: what });

// ---------- «Кто за кем»: слон, пингвин, лев, черепаха ----------
const GUESTS = {
  turtle: { name: 'Черепаха', picture: TURTLE, words: 'Я сразу за\u00a0львом!', seat: 4, from: 4 },
  penguin: { name: 'Пингвин', picture: PENGUIN, words: 'Я пришёл раньше льва!', seat: 2, from: 6 },
  elephant: { name: 'Слон', picture: ELEPHANT, words: 'Я пришёл первым!', seat: 1, from: 1 },
  lion: { name: 'Лев', picture: LION, words: 'Р-р-р!', seat: 3, from: 3 },
};
// step — номер экрана с нуля; from — с какого экрана гость стоит на своём месте
const line = {
  answer: 'Пингвин',
  same: ['arr2-01', 'arr2-02', 'arr2-03', 'arr2-04', 'arr2-05'],
  start: () => ({ step: 0, bad: [], oops: null }),
  view({ step, bad, oops }) {
    const all = Object.entries(GUESTS);
    const pressed = { 0: Object.keys(GUESTS), 3: ['turtle'], 5: ['penguin'] }[step] ?? [];
    const who = pressed.filter(k => !bad.includes(k));
    const seats = step === 2 ? [2, 3, 4].filter(n => !bad.includes(n)) : [];
    const pair = k => [2, 3, 4].includes(step) && (k === 'lion' || k === 'turtle');
    const moved = all.find(([, g]) => g.from === step)?.[0];
    const seat = n => {
      const [k, g] = all.find(([, x]) => x.seat === n && step >= x.from) ?? [];
      const look = k ? (pair(k) || (step === 6 && k === 'penguin') ? 'glow' : '') : bad.includes(n) ? 'off' : seats.includes(n) ? '' : 'empty';
      const title = step === 6 ? `<small class="name">${g.name}</small>` : `<small>${n}</small>`;
      return `<div class="sc-arrange-seat">${tap(`seat:${n}`, seats.includes(n), `sc-arrange-spot ${look}`, `Место ${n}`, k ? placed(`seat-${k}`, g.picture) : '')}${title}</div>`;
    };
    const guest = ([k, g]) => {
      const gone = step >= g.from;
      const look = [gone && 'gone', bad.includes(k) && 'off', !gone && pair(k) && 'glow'].filter(Boolean).join(' ');
      return tap(`who:${k}`, who.includes(k), `sc-arrange-guest ${look}`, `${g.name}: ${g.words}`, `<span class="sc-arrange-pic">${placed(`wait-${k}`, g.picture)}</span><b class="sc-arrange-says">${g.words}</b>`);
    };
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 1 || step === 4,
      say: [
        { penguin: 'Он раньше льва. А где лев\u00a0— пока неизвестно!', turtle: 'Она сразу за львом. А где лев?', lion: 'Лев про своё место молчит. Послушай других!' }[oops] ??
          'Звери пришли друг за другом. Чьё место известно точно? Нажми!',
        'Начинай с того, чьё место известно точно!',
        { 2: 'Тогда пингвину останется последнее место. А он раньше льва!', 4: 'А черепахе места за ним не хватит!' }[oops] ??
          'Черепаха\u00a0— сразу за львом. Им нужны два места! Где лев?',
        'Черепаха\u00a0— сразу за ним. Нажми на неё!',
        '«Сразу за»\u00a0— это пара. Ставь двоих вместе!',
        'Кто же второй? Нажми на него!',
        'Сначала точное место, потом пара, потом остальные. И\u00a0проверь!',
      ][step],
      go: { 1: 'Дальше', 4: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: [...who.map(k => `who:${k}`), ...seats.map(n => `seat:${n}`)],
      fly: moved ? { from: `wait-${moved}`, to: `seat-${moved}` } : null,
      art: `<div class="sc-arrange-seats">${[1, 2, 3, 4].map(seat).join('')}</div><div class="sc-arrange-guests">${all.map(guest).join('')}</div><div class="sc-arrange-line">${step === 6 ? sum('2 — Пингвин') : ''}</div>`,
    };
  },
  next(state, act) {
    const v = line.view(state);
    if (act === 'go') return v.go && !v.last ? on(state) : null;
    if (!v.acts.includes(act)) return null;
    const what = act.split(':')[1];
    if (state.step === 2) return what === '3' ? on(state) : no(state, Number(what));
    return state.step || what === 'elephant' ? on(state) : no(state, what);
  },
};

// ---------- «Кому что»: лев — не мяч и не ракета, черепаха — не мяч ----------
const CAR = svg(
  '0 0 70 70',
  `<path d="M14 36c3-12 7-19 13-19h15c7 0 12 8 16 19z" fill="#8fd0f5" stroke="#3b3556" stroke-width="2.5"/><path d="M36 17v19" stroke="#3b3556" stroke-width="2.5"/>
   <path d="M8 35h52c4 0 7 3 7 7v9c0 2-1 3-3 3H6c-2 0-3-1-3-3v-9c0-4 2-7 5-7z" fill="#35a86b" stroke="#3b3556" stroke-width="2.5"/><path d="M60 41h7v5h-7zM3 41h6v5H3z" fill="#ffe08a"/>
   <g fill="#3b3556"><circle cx="20" cy="54" r="10"/><circle cx="51" cy="54" r="10"/></g><g fill="#dfe3f2"><circle cx="20" cy="54" r="4.5"/><circle cx="51" cy="54" r="4.5"/></g>${shine('M20 32c1-4 3-7 5-8')}`,
);
const GIFTS = { ball: ['мяч', TOY_BALL], car: ['машинка', CAR], rocket: ['ракета', ROCKET] };
const ROWS = {
  turtle: { name: 'Черепаха', picture: TURTLE, words: 'У меня не мяч!', gift: 'rocket', from: 5 },
  lion: { name: 'Лев', picture: LION, words: 'У меня не мяч и не ракета!', gift: 'car', from: 2 },
  penguin: { name: 'Пингвин', picture: PENGUIN, words: 'А я не скажу!', gift: 'ball', from: 7 },
};
// minus — где уже стоит минус: «кто-подарок», по алфавиту; from — с какого экрана подарок известен
const gifts = {
  answer: 'мяч',
  same: ['arr2-08', 'arr2-10', 'arr2-11', 'arr2-12'],
  start: () => ({ step: 0, minus: [], bad: [], oops: null }),
  view({ step, minus, bad, oops }) {
    // в каких строках сейчас нажимают на подарки
    const live = { 1: ['lion'], 3: ['turtle', 'penguin'], 4: ['turtle'], 6: ['penguin'] }[step] ?? [];
    const cells = live.flatMap(k => Object.keys(GIFTS).map(g => `${k}-${g}`)).filter(c => !minus.includes(c) && !bad.includes(c));
    const row = ([k, r]) => {
      const known = step >= r.from;
      const cell = g => {
        const id = `${k}-${g}`;
        const plus = known && r.gift === g;
        const off = minus.includes(id);
        const mark = off ? '<i class="sc-arrange-minus"></i>' : plus ? '<i class="sc-arrange-plus"></i>' : '';
        return tap(`gift:${id}`, cells.includes(id), `sc-arrange-gift ${plus ? 'glow' : off ? 'off' : ''}`, `${r.name}: ${GIFTS[g][0]}`, GIFTS[g][1] + mark);
      };
      const words = `<b class="sc-arrange-told ${step === 7 ? 'known' : ''}">${step === 7 ? `${r.name}\u00a0— ${GIFTS[r.gift][0]}` : r.words}</b>`;
      const inside = `<span class="sc-arrange-face">${r.picture}</span>${words}<span class="sc-arrange-gifts">${Object.keys(GIFTS).map(cell).join('')}</span>`;
      const now = live.includes(k) || (step === 2 && k === 'lion') || (step === 5 && k === 'turtle');
      return tap(`who:${k}`, step === 0 && !bad.includes(k), `sc-arrange-row ${now ? 'now' : ''} ${bad.includes(k) ? 'dim' : ''}`, `${r.name}: ${r.words}`, inside);
    };
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 5, fly: null,
      say: [
        { turtle: 'Тут только одно «не». Найди, где больше!', penguin: 'Пингвин ничего не сказал. Послушай других!' }[oops] ?? 'Кому какой подарок? Нажми, про кого известно больше!',
        oops ? 'Про машинку лев так не говорил!' : 'У льва не мяч и не ракета. Поставь минусы!',
        'Осталась одна машинка\u00a0— она у льва!',
        oops ? 'Минус\u00a0— только машинке: она занята!' : 'Машинка занята. Поставь минус у черепахи и у пингвина!',
        oops ? 'Она сказала: не мяч!' : 'У черепахи не мяч. Какой подарок у неё?',
        'Машинка занята, мяч\u00a0— не её. Осталась ракета!',
        oops ? 'Ракета уже у черепахи!' : 'А что у пингвина?',
        'Начни там, где больше «не». Занято\u00a0— ставь минус!',
      ][step],
      go: { 2: 'Дальше', 5: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      acts: step ? cells.map(c => `gift:${c}`) : Object.keys(ROWS).filter(k => !bad.includes(k)).map(k => `who:${k}`),
      art: `<div class="sc-arrange-table">${Object.entries(ROWS).map(row).join('')}</div>`,
    };
  },
  next(state, act) {
    const { step, minus } = state;
    const v = gifts.view(state);
    if (act === 'go') return v.go && !v.last ? on(state) : null;
    if (!v.acts.includes(act)) return null;
    const what = act.split(':')[1];
    const put = (...list) => [...new Set([...minus, ...list])].sort();
    if (step === 0) return what === 'lion' ? on(state) : no(state, what);
    if (step === 1 || step === 3) {
      const need = step === 1 ? ['lion-ball', 'lion-rocket'] : ['penguin-car', 'turtle-car'];
      if (!need.includes(what)) return no(state, what);
      const now = put(what);
      return need.every(c => now.includes(c)) ? on(state, { minus: now }) : { ...state, minus: now, oops: null };
    }
    // подарок угадан — на втором минус встаёт сам; ошибка ставит минус на неверный
    const [right, wrong] = step === 4 ? ['turtle-rocket', 'turtle-ball'] : ['penguin-ball', 'penguin-rocket'];
    return what === right ? on(state, { minus: put(wrong) }) : { ...state, minus: put(wrong), oops: what };
  },
};

// ---------- «Без повторов»: печенье на противне 4 на 4 ----------
const STAR = 'M35 7l8.5 17.5 19 2.7-13.8 13.3 3.3 19L35 50.5 18 59.5l3.3-19L7.5 27.2l19-2.7z';
const MOON = 'M44 8C24 6 9 19 9 36s15 29 34 26c5-1 9-3 12-6-16 1-27-8-27-21 0-12 6-21 16-27z';
const HEART = 'M35 61C18 49 8 39 8 26 8 16 15 10 22 10c6 0 10 3 13 9 3-6 7-9 13-9 7 0 14 6 14 16 0 13-10 23-27 35z';
const FIR = 'M35 6l15 19h-7l13 17h-8l10 14H40v8H30v-8H12l10-14h-8l13-17h-7z';
/** Печенье: форма из теста, на ней такая же поменьше — глазурь. */
const cookie = (shape, icing, dots, [x, y] = [35, 36]) =>
  svg(
    '0 0 70 70',
    `<path d="${shape}" fill="#d79a55" stroke="#d79a55" stroke-width="9" stroke-linejoin="round"/><path d="${shape}" fill="#eab874" stroke="#eab874" stroke-width="4" stroke-linejoin="round"/>
     <path d="${shape}" transform="translate(${x} ${y}) scale(.8) translate(${-x} ${-y})" fill="${icing}" stroke="${icing}" stroke-width="5" stroke-linejoin="round"/>
     <g fill="#fff" opacity=".9">${dots.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.6"/>`).join('')}</g>`,
  );
const COOKIES = [
  null,
  ['луна', cookie(MOON, '#6fa8ec', [[24, 26], [19, 38], [27, 50]], [28, 36])],
  ['звезда', cookie(STAR, '#ffc83d', [[35, 24], [25, 33], [45, 33], [35, 42]])],
  ['сердце', cookie(HEART, '#ef6a7a', [[22, 24], [47, 24], [35, 36], [35, 47]])],
  ['ёлка', cookie(FIR, '#4fae62', [[35, 20], [29, 33], [41, 35], [33, 47]])],
];
const [MOON_ID, STAR_ID, HEART_ID, FIR_ID] = [1, 2, 3, 4];
const TRAY = [0, 0, 1, 0, 0, 2, 0, 4, 0, 1, 0, 0, 0, 0, 0, 1]; // противень построчно, 0 — пустое место
const [HOLE, NEXT] = [6, 4]; // куда лягут сердце и луна
const mates = i => TRAY.map((_, j) => j).filter(j => j !== i && (j >> 2 === i >> 2 || j % 4 === i % 4));
/** Какое печенье подходит на место: такого нет ни в его строке, ни в его столбце. */
const fits = (tray, i) => [1, 2, 3, 4].filter(n => !mates(i).some(j => tray[j] === n));
// seen — печенье, которое ребёнок уже отметил в строке и в столбце
const cookies = {
  answer: 'луна',
  same: ['arr2-15', 'arr2-17'],
  start: () => ({ step: 0, seen: [], bad: [], oops: null }),
  view({ step, seen, bad, oops }) {
    const tray = TRAY.map((n, i) => (i === HOLE && step >= 3 ? HEART_ID : i === NEXT && step >= 5 ? MOON_ID : n));
    const cells = [
      () => [5, 7].filter(i => !seen.includes(TRAY[i])),
      () => [2],
      () => [],
      () => tray.flatMap((n, i) => (n || bad.includes(i) ? [] : [i])),
    ][step]?.() ?? [];
    const box = step === 2 ? [HEART_ID] : step === 4 ? [2, 3, 4, 1].filter(n => !bad.includes(n)) : [];
    const lit = i => (step === 0 && i >> 2 === 1) || (step === 1 && i % 4 === 2) || (step === 2 && (i >> 2 === 1 || i % 4 === 2)) || (step === 6 && i >> 2 === 1);
    const hole = i => (step < 3 && i === HOLE) || (step === 4 && i === NEXT);
    const bright = i => (step === 5 && (i === HOLE || i === NEXT)) || (step === 6 && i === NEXT) || (step === 4 && oops && i >> 2 === 1 && tray[i] === oops);
    const cell = (n, i) => {
      const where = `строка ${(i >> 2) + 1}, столбец ${(i % 4) + 1}`;
      const look = [lit(i) && 'lit', hole(i) && 'hole', bright(i) && 'glow', !n && !hole(i) && (bad.includes(i) && step === 3 ? 'off' : 'free')].filter(Boolean).join(' ');
      return tap(`cell:${i}`, cells.includes(i), `sc-arrange-cell ${look}`, n ? `На противне: ${COOKIES[n][0]}, ${where}` : `Пустое место: ${where}`, n ? placed(`cell-${i}`, COOKIES[n][1]) : hole(i) ? '<b>?</b>' : '');
    };
    const could = step === 3 && oops !== null ? fits(tray, oops) : [];
    const kind = n => {
      const off = step < 3 ? seen.includes(n) : step === 4 && bad.includes(n);
      const look = off ? 'off' : could.includes(n) || (step === 6 && n === MOON_ID) ? 'glow' : '';
      return tap(`box:${n}`, box.includes(n), `sc-arrange-kind ${look}`, `Взять из коробки: ${COOKIES[n][0]}`, `<span>${placed(`box-${n}`, COOKIES[n][1])}${off ? '<i class="sc-arrange-minus"></i>' : ''}</span><b>${COOKIES[n][0]}</b>`);
    };
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 5,
      say: [
        'Какое печенье сюда? В строке всё разное. Нажми, что уже есть!',
        'И в столбце всё разное. Нажми, что там есть!',
        'Строка и столбец вместе оставили одно печенье. Клади его!',
        oops === null ? 'Сердце легло! Где ещё осталось только одно? Нажми на место!' : 'Сюда подходит не одно печенье. Ищи другое место!',
        oops ? 'Такое печенье в строке уже есть!' : 'Верно! Что сюда положим?',
        'Новое печенье помогло найти следующее!',
        'Ищи место, где строка и столбец оставили одно.',
      ][step],
      go: { 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: [...cells.map(i => `cell:${i}`), ...box.map(n => `box:${n}`)],
      fly: step === 3 && oops === null ? { from: `box-${HEART_ID}`, to: `cell-${HOLE}` } : step === 5 ? { from: `box-${MOON_ID}`, to: `cell-${NEXT}` } : null,
      art: `<div class="sc-arrange-tray">${tray.map(cell).join('')}</div><div class="sc-arrange-box">${[STAR_ID, FIR_ID, MOON_ID, HEART_ID].map(kind).join('')}</div>`,
    };
  },
  next(state, act) {
    const { step, seen } = state;
    const v = cookies.view(state);
    if (act === 'go') return v.go && !v.last ? on(state) : null;
    if (!v.acts.includes(act)) return null;
    const n = Number(act.split(':')[1]);
    if (step < 2) {
      const now = [...seen, TRAY[n]].sort();
      return step || now.length === 2 ? on(state, { seen: now }) : { ...state, seen: now };
    }
    if (step === 2 || n === (step === 3 ? NEXT : MOON_ID)) return on(state);
    // пустых мест девять: гаснет только последнее неверное, иначе состояний слишком много
    return no(step === 3 ? { ...state, bad: [] } : state, n);
  },
};

// ---------- «Числа по местам»: в ряду 5, 4 и угол, в столбике угол, 7 и последняя тарелка; везде по 12 ----------
const BERRY = svg(
  '0 0 40 44',
  `<path d="M20 11c9-5 17 0 17 10 0 11-10 20-17 22C13 41 3 32 3 21 3 11 11 6 20 11z" fill="#e8434f"/><g fill="#ffe3a3"><ellipse cx="13" cy="21" rx="1.5" ry="2.3"/><ellipse cx="27" cy="21" rx="1.5" ry="2.3"/><ellipse cx="20" cy="27" rx="1.5" ry="2.3"/><ellipse cx="14" cy="31" rx="1.5" ry="2.3"/><ellipse cx="26" cy="31" rx="1.5" ry="2.3"/><ellipse cx="20" cy="18" rx="1.5" ry="2.3"/></g>
   <path d="M20 12c-6 3-10 1-12-3 4-1 7-1 9 0-1-3 0-6 2-8 3 2 4 5 3 8 3-1 6-1 10 0-2 4-7 6-12 3z" fill="#4fae4a"/>`,
);
const PILE = 5; // ягод в миске: три в угол, две на последнюю тарелку
// где на тарелке лежат ягоды: доли ширины
const HEAP = {
  2: [[34, 50], [66, 50]],
  3: [[33, 38], [67, 38], [50, 68]],
  4: [[33, 34], [67, 34], [33, 66], [67, 66]],
  5: [[30, 32], [70, 32], [50, 51], [30, 70], [70, 70]],
  7: [[34, 25], [66, 25], [20, 51], [50, 51], [80, 51], [34, 77], [66, 77]],
};
// berries — сколько ягод вынуто из миски; right — ребёнок нашёл число 2
const plates = {
  answer: 2,
  same: ['arr2-22', 'arr2-26'],
  start: () => ({ step: 0, berries: 0, right: false, bad: [], oops: null }),
  view({ step, berries, right, bad, oops }) {
    const [corner, end] = [Math.min(berries, 3), Math.max(berries - 3, 0)];
    const pulling = step === 1 || (step === 3 && right);
    const lines = step === 0 ? ['row', 'column'].filter(k => !bad.includes(k)) : [];
    const plate = (at, n, full, first = null) => {
      const heap = HEAP[full].slice(0, n).map(([x, y], i) => `<span style="left:${x}%;top:${y}%">${first === null ? BERRY : placed(`plate-${first + i}`, BERRY)}</span>`);
      const hot = (at === 'corner' && step === 2) || (at === 'end' && step === 4);
      return `<div class="sc-arrange-plate ${at} ${hot ? 'glow' : ''} ${n ? '' : 'none'}">${heap.join('')}<b>${n || '?'}</b></div>`;
    };
    const left = Array.from({ length: PILE }, (_, i) => `<span>${i < berries ? '' : placed(`bowl-${i}`, BERRY)}</span>`);
    const count = (list, all) => `<div class="sc-arrange-count">${list} = ${all}</div>`;
    const cards = step === 3 && !right;
    const under = [
      () => '',
      () => (corner ? count(`5 + 4 + ${corner}`, 9 + corner) : count('5 + 4', 9)),
      () => count('12 − 5 − 4', 3),
      () => count(`3 + 7 + ${end || '?'}`, end ? 10 + end : 12),
      () => sum('12 − 3 − 7 = 2'),
    ][step]();
    const now = { row: step !== 3, column: step !== 1 };
    return {
      at: step + 1, of: 5, last: step === 4, key: step === 2,
      say: [
        oops ? 'В столбике пустых тарелок две. Начни с ряда!' : 'В ряду 12\u00a0ягод, и в столбике\u00a012. С чего начать?',
        'Пустая тарелка одна! Клади ягоды, пока в ряду не станет\u00a012.',
        'Угловая тарелка и в ряду, и в столбике!',
        right ? 'Верно, две! Клади их по одной.' : { 5: 'А ягоды в углу? Их тоже считай!', 10: 'Это 3 и 7 вместе. А нужно\u00a012!' }[oops] ?? 'В столбике теперь 3 и\u00a07. Сколько ягод не хватает?',
        'Ищи, где пустое место одно. Новое число поможет соседям!',
      ][step],
      go: { 2: 'Дальше', 4: 'К задачам!' }[step] ?? null,
      acts: [...lines.map(k => `line:${k}`), ...(pulling ? ['pull'] : []), ...(cards ? [2, 5, 10].filter(n => !bad.includes(n)).map(n => `num:${n}`) : [])],
      fly: berries && ((step < 3 && step) || (step === 3 && end) || step === 4) ? { from: `bowl-${berries - 1}`, to: `plate-${berries - 1}` } : null,
      art:
        `<div class="sc-arrange-cloth"><i class="row ${now.row ? '' : 'rest'}"></i><i class="column ${now.column ? '' : 'rest'}"></i>
         <div class="sc-arrange-tag row">ряд<b>12</b></div><div class="sc-arrange-tag column">столбик<b>12</b></div>
         ${plate('p1', 5, 5)}${plate('p2', 4, 4)}${plate('corner', corner, 3, 0)}${plate('p4', 7, 7)}${plate('end', end, 2, 3)}
         ${tap('pull', pulling, 'sc-arrange-bowl', 'Взять ягоду из миски', `<span class="sc-arrange-stock">${left.join('')}</span>`)}
         ${lines.map(k => `<button class="sc-arrange-pick ${k}" data-act="line:${k}" aria-label="${k === 'row' ? 'Начать с ряда' : 'Начать со столбика'}"></button>`).join('')}</div>
         <div class="sc-arrange-below">${under}${cards ? numbers([2, 5, 10], bad) : ''}</div>`,
    };
  },
  next(state, act) {
    const { step, berries } = state;
    const v = plates.view(state);
    if (act === 'go') return v.go && !v.last ? on(state) : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'pull') return berries === 2 || berries === 4 ? on(state, { berries: berries + 1 }) : { ...state, berries: berries + 1 };
    const what = act.split(':')[1];
    if (step === 0) return what === 'row' ? on(state) : no(state, what);
    return what === '2' ? { ...state, right: true, bad: [], oops: null } : no(state, Number(what));
  },
};

// ---------- «Ходы и лабиринты»: семь облаков, шар летит на 3 вверх или на 2 вниз, с первого на третье ----------
const NUMBER = n => svg('0 0 40 40', `<circle cx="20" cy="20" r="18" fill="#6c4cf1" stroke="#fff" stroke-width="3"/><text x="20" y="21" font-size="25" font-weight="900" fill="#fff" text-anchor="middle" dominant-baseline="central">${n}</text>`);
const CLOUD = svg(
  '0 0 170 46',
  '<path d="M20 45C8 45 1 38 1 29s7-15 16-15c4-8 13-12 22-9 6-5 17-6 24 0 8-5 20-5 27 1 8-6 20-6 27 1 9-3 18 1 21 8 17-2 31 3 31 15 0 9-7 15-18 15z" fill="#fff"/>',
);
const FLYER = svg(
  '0 0 76 74',
  `<path d="M58 36c-1 10-8 15-15 18" stroke="#6d6588" stroke-width="2" fill="none"/><path d="M57 1c11 0 18 8 18 18 0 9-7 16-16 17l3 5h-9l3-5c-9-1-16-8-16-17 0-10 6-18 17-18z" fill="#e5484d"/><path d="M47 15c1-4 4-7 8-8" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
   <g transform="translate(0 2) scale(.66)">${PENGUIN.replace(/<\/?svg[^>]*>/g, '')}</g>`,
);
const [UP, DOWN] = [3, 2];
// слои по порядку: с какого облака на какое долетает шар за следующий полёт
const FLIGHTS = [[[1, 4]], [[4, 7], [4, 2]], [], [[7, 5], [2, 5]], [[5, 3]]];
const REACHED = [[], [4], [4, 7, 2], [4, 7, 2], [4, 7, 2, 5], [4, 7, 2, 5, 3], [4, 7, 2, 5, 3]]; // что подписано к началу экрана
const TIMES = { 1: 0, 4: 1, 7: 2, 2: 2, 5: 3, 3: 4 };
const Y = n => 23 + (7 - n) * 49; // середина облака на рисунке 288 × 340
/** Дуга полёта: вверх — слева от облаков, вниз — справа. */
const arc = ([a, b]) => {
  const up = b > a;
  const [x, bend, y1, y2] = up ? [31, 3, Y(a), Y(b) + 9] : [189, 216, Y(a) + 4, Y(b) - 4];
  const tip = up ? `M${x - 13} ${y2 - 1}L${x} ${y2}L${x - 5} ${y2 + 13}` : `M${x + 13} ${y2 + 1}L${x} ${y2}L${x + 5} ${y2 - 13}`;
  return `<path d="M${x} ${y1}C${bend} ${y1 + (up ? -22 : 22)} ${bend} ${y2 + (up ? 22 : -22)} ${x} ${y2}${tip}" stroke="${up ? '#c2570c' : '#1f63b8'}"/>`;
};
// found — облака, подписанные на этом экране, по порядку номеров
const clouds = {
  answer: 4,
  same: ['arr2-29', 'arr2-31', 'arr2-32'],
  start: () => ({ step: 0, found: [], bad: [], oops: null, latest: 0 }),
  view({ step, found, bad, oops, latest }) {
    const known = [1, ...REACHED[step], ...found];
    const free = FLIGHTS[step]?.length ? [1, 2, 3, 4, 5, 6, 7].filter(n => !known.includes(n) && !bad.includes(n)) : [];
    const from = (FLIGHTS[step] ?? []).map(([a]) => a);
    const home = step < 5;
    const way = step === 6 ? [[1, 4], [4, 2], [2, 5], [5, 3]] : FLIGHTS.flat().filter(([, b]) => known.includes(b));
    const cloud = n => {
      const who = n === 1 ? (home ? placed('fly-1', FLYER) : '') : n === 3 ? `${LION}${home ? '' : placed('fly-3', FLYER)}` : '';
      const look = [free.includes(n) && 'free', bad.includes(n) && 'off', from.includes(n) && 'from', step === 6 && n === 3 && 'aim'].filter(Boolean).join(' ');
      const inside = `${CLOUD}<b>${n}</b><span class="sc-arrange-riders">${who}</span>${known.includes(n) ? `<i>${placed(`num-${n}`, NUMBER(TIMES[n]))}</i>` : ''}`;
      return tap(`to:${n}`, free.includes(n), `sc-arrange-cloud ${look}`, `Облако ${n}`, inside, `top:${Y(n) - 23}px`);
    };
    const rule = `<div class="sc-arrange-rule ${oops ? 'glow' : ''}"><span>шар летит</span><b class="up">${svg('0 0 24 30', '<path d="M12 28V5M3 13l9-9 9 9" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')}на\u00a0${UP}</b><b class="down">${svg('0 0 24 30', '<path d="M12 2v23M3 17l9 9 9-9" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')}на\u00a0${DOWN}</b></div>`;
    const source = FLIGHTS.flat().filter(([, b]) => b === latest).at(-1)?.[0];
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 5,
      say: [
        'Пингвин летит ко льву. Куда попадёт шар за один полёт?',
        'На четвёртое! А\u00a0за\u00a0два? Найди два облака!',
        'Подписывай облака: за сколько полётов туда попадёшь!',
        'Куда за три? Проверь и\u00a07, и\u00a02!',
        'Оба пути\u00a0— на пятое! А\u00a0куда за четыре?',
        'Лев! Раньше не долететь: мы проверили все пути!',
        'Сначала всё за один ход, потом за\u00a0два, за\u00a0три!',
      ].map((s, i) => (oops && i === step ? 'Только на 3 вверх или на 2 вниз!' : s))[step],
      go: { 2: 'Дальше', 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: free.map(n => `to:${n}`),
      fly: latest === 3 ? { from: 'fly-1', to: 'fly-3' } : latest ? { from: `num-${source}`, to: `num-${latest}` } : null,
      art: `<div class="sc-arrange-sky"><div class="sc-arrange-air">${svg('0 0 288 340', `<g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${way.map(arc).join('')}</g>`)}${[7, 6, 5, 4, 3, 2, 1].map(cloud).join('')}${rule}${step === 6 ? '<div class="sc-arrange-total"><b>4</b>полёта</div>' : ''}</div></div>`,
    };
  },
  next(state, act) {
    const { step, found } = state;
    const v = clouds.view(state);
    if (act === 'go') return v.go && !v.last ? on(state, { found: [], latest: 0 }) : null;
    if (!v.acts.includes(act)) return null;
    const n = Number(act.slice(3));
    const need = FLIGHTS[step].map(([, b]) => b);
    if (!need.includes(n)) return { ...no(state, n), latest: 0 };
    const now = [...found, n].sort();
    return need.every(x => now.includes(x)) ? on(state, { found: [], latest: n }) : { ...state, found: now, oops: null, latest: n };
  },
};

export default {
  'arrange-2kl-1': line,
  'arrange-2kl-2': gifts,
  'arrange-2kl-3': cookies,
  'arrange-2kl-4': plates,
  'arrange-2kl-5': clouds,
};
