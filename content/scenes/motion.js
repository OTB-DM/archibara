// Сцены раздела «Движение и работа». Устройство сцены — в content/scenes.js.
// Дорога — ряд клеток по метру. Герой — кнопка, пока его очередь; одно нажатие — один ход одного героя.
// Место героя считается по носу: у встретившихся нос к носу и у догнавшего рисунки не закрывают друг друга.

import { shine, sum, svg } from './draw.js';

/** При переносе строки число не отрывается от соседнего слова или знака, а тире не начинает строку. */
const tie = say => say.replace(/(\d|[+−=]) (?=\S)/g, '$1\u00a0').replace(/ (?=[+−=—])/g, '\u00a0');

// ---------- рисунки: ёжик, слонёнок и котёнок смотрят вправо, мышонок — влево ----------
const EYE = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#272042"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`;
const HEDGEHOG = svg(
  '0 0 112 88',
  `<g fill="#8a5a3a"><rect x="24" y="70" width="15" height="15" rx="7"/><rect x="64" y="70" width="15" height="15" rx="7"/></g>
   <path d="M3 60l9-7-7-10 11-4-4-12 12 0 0-12 11 4 4-11 9 8 8-9 6 10 10-5 2 12 10 0-2 12 9 5-7 9 4 24z" fill="#6b4a3a"/>
   <path d="M10 62c0-22 16-38 37-38 18 0 31 12 34 30v24H22c-8 0-12-7-12-16z" fill="#84604a"/>
   <path d="M24 50l6-11 6 11zM42 42l6-11 6 11zM60 50l6-11 6 11zM34 66l6-11 6 11zM52 66l6-11 6 11z" fill="#5a3d30"/>
   <path d="M66 78c-4-18 2-34 16-34 12 0 17 12 27 17 3 2 2 7-2 8-9 3-12 9-24 9z" fill="#f1cfa4"/>
   <circle cx="74" cy="47" r="7" fill="#e0b080"/><circle cx="108" cy="63" r="4" fill="#272042"/>
   ${EYE(89, 56)}<path d="M92 70c4 1 7 0 9-3" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
);
const ELEPHANT = svg(
  '0 0 124 116',
  `<path d="M12 56C3 58 2 70 6 78" stroke="#7288b8" stroke-width="5" fill="none" stroke-linecap="round"/>
   <g fill="#7f95c4"><rect x="16" y="74" width="21" height="40" rx="9"/><rect x="55" y="74" width="21" height="40" rx="9"/></g>
   <path d="M10 66c0-22 17-34 38-34 24 0 38 14 38 36S72 98 48 98 10 88 10 66z" fill="#9db1dc"/>
   <path d="M100 52c13 4 15 18 13 32-1 8-10 8-11 1 0-12-3-18-14-20z" fill="#9db1dc"/><path d="M104 84c0 8 9 10 18 4" stroke="#9db1dc" stroke-width="10" fill="none" stroke-linecap="round"/>
   <circle cx="82" cy="42" r="28" fill="#9db1dc"/>
   <path d="M66 14C46 8 36 22 38 40c2 17 16 25 28 18 10-6 14-36 0-44z" fill="#7f95c4"/><path d="M62 23c-11-4-17 5-16 17 1 10 9 15 16 11 6-5 8-24 0-28z" fill="#f2b9c9"/>
   ${EYE(92, 38, 4)}<path d="M90 60c4 4 9 4 12 1" stroke="#5a6f9f" stroke-width="3" fill="none" stroke-linecap="round"/>
   <g fill="#eef2fb"><path d="M19 110h15M58 110h15" stroke="#eef2fb" stroke-width="5" stroke-linecap="round"/></g>`,
);
const MOUSE = svg(
  '0 0 92 72',
  `<path d="M74 58c14 2 16-10 9-15s0-13 6-13" stroke="#e59bb0" stroke-width="4" fill="none" stroke-linecap="round"/>
   <path d="M80 50c0 12-11 18-28 18-20 0-34-4-44-13-4-4-4-8 0-10 12-6 18-19 38-19 20 0 34 10 34 24z" fill="#a79fb8"/>
   <circle cx="49" cy="20" r="16" fill="#a79fb8"/><circle cx="49" cy="20" r="10" fill="#f5b8c4"/><path d="M30 26c-4-12 4-19 10-20" stroke="#8d84a1" stroke-width="7" fill="none" stroke-linecap="round"/>
   <circle cx="6" cy="50" r="5" fill="#e0567f"/>${EYE(25, 42)}
   <path d="M15 56L4 62M18 59l-7 8" stroke="#6f6685" stroke-width="2" stroke-linecap="round"/><path d="M30 69h12M58 69h12" stroke="#f5b8c4" stroke-width="6" stroke-linecap="round"/>`,
);
const KITTEN = svg(
  '0 0 116 92',
  `<path d="M16 54C2 44 2 24 14 14" stroke="#e08a35" stroke-width="10" fill="none" stroke-linecap="round"/>
   <path d="M26 64L10 84M36 68L28 88M68 68l12 18M76 62l22 16" stroke="#e08a35" stroke-width="11" stroke-linecap="round"/>
   <path d="M14 56c0-14 14-20 34-20s36 6 36 20-14 20-34 20-36-6-36-20z" fill="#f0a04b"/>
   <path d="M34 37l-3 13M46 36l-2 14M58 36v13" stroke="#cf7a28" stroke-width="5" stroke-linecap="round"/>
   <path d="M68 24L66 2l17 10h9l16-10 1 22z" fill="#f0a04b"/><path d="M72 17l-1-8 7 5zM102 17l1-8-7 5z" fill="#f5b8c4"/>
   <ellipse cx="88" cy="34" rx="25" ry="22" fill="#f0a04b"/><ellipse cx="95" cy="43" rx="13" ry="9" fill="#fff3df"/>
   ${EYE(83, 31, 3.8)}${EYE(102, 31, 3.8)}<path d="M91 37h8l-4 5z" fill="#d4576b"/><path d="M95 42c0 5-6 5-7 2M95 42c0 5 6 5 7 2" stroke="#7a4a28" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
);
const BALL = svg(
  '0 0 60 60',
  `<circle cx="30" cy="30" r="28" fill="#8b6be8"/><path d="M7 20c16-9 32-5 44 10M4 32c18-9 32-3 42 13M10 48c6-20 22-34 42-32M20 55c2-20 14-34 34-34" stroke="#5f42bd" stroke-width="3.5" fill="none" stroke-linecap="round"/>${shine('M14 17c3-4 6-6 10-7')}`,
);
const PUDDLE = svg('0 0 96 76', '<path d="M4 50c-4-18 20-18 34-22s50-6 54 14-14 28-44 28S8 66 4 50z" fill="#4fa3e0"/><path d="M12 48c0-13 18-12 30-16s42-2 43 11-14 19-37 19-34-3-36-14z" fill="#7cc4f0"/><path d="M26 47c8-5 14-3 22-6M52 53c9 1 15-2 20-6" stroke="#e2f4fd" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M52 4c6 8 9 12 9 16a9 9 0 0 1-18 0c0-4 3-8 9-16z" fill="#4fa3e0"/>');
/** Минута: пустая — ещё не прошла. */
const CLOCK = {
  empty: svg('0 0 60 66', '<circle cx="30" cy="38" r="23" fill="#fff" stroke="#cfc9e2" stroke-width="5" stroke-dasharray="8 6.5"/>'),
  full: svg('0 0 60 66', '<path d="M30 13V5M22 4h16" stroke="#14885a" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="38" r="23" fill="#fff" stroke="#1fb573" stroke-width="6"/><path d="M30 38V20a18 18 0 1 1-18 18z" fill="#bfeed6"/><path d="M30 38V24M30 38h9" stroke="#272042" stroke-width="5" stroke-linecap="round"/>'),
};

// ---------- дорога ----------
const pct = (k, n) => `${+((100 * k) / n).toFixed(3)}%`;
const metres = n => `${n} ${n < 5 ? 'метра' : 'метров'}`;
/** Герой: act — его действие, on — его очередь; side — какой край рисунка стоит на отметке k. Перелетает вместе с рамкой. */
const hero = ({ act, on, name, picture, at, k, n, side }) => {
  const place = { right: `right:${pct(n - k, n)}`, left: `left:${pct(k, n)}`, middle: `left:${pct(k, n)}` }[side];
  const attrs = `class="sc-motion-hero ${act}" data-at="${at}" style="${place}"`;
  return on ? `<button ${attrs} data-act="${act}" aria-label="${name}">${picture}</button>` : `<div ${attrs}>${picture}</div>`;
};
/** Скобка над дорогой от одного героя до другого. */
const gap = (a, b, n) => `<div class="sc-motion-gap" style="left:${pct(a, n)};width:${pct(b - a, n)}"><b>${metres(b - a)}</b></div>`;
/** Числа вдоль дороги: { k, text, look }, k — отметка, на которой середина числа. */
const labels = (n, list) => list.map(({ k, text, look = '' }) => `<b class="${look && `on-${look}`}" style="left:${pct(k, n)}">${text}</b>`).join('');
/** Длина каждого куска — посередине него. */
const lengths = parts => parts.map(({ from, to, look }) => ({ k: (from + to) / 2, text: to - from, look }));
/** Дорога из n клеток. parts — пройденные куски { from, to, look, now, back }: now — пройден этим нажатием, back — справа налево;
 *  inside — числа на самой дороге, marks — числа под ней. */
const cells = (n, parts, inside = []) =>
  `<div class="sc-motion-cells" style="--n:${n}">${Array.from({ length: n }, (_, i) => {
    const p = parts.find(x => i >= x.from && i < x.to);
    return p ? `<i class="${p.look} ${p.now ? 'now' : ''} ${i === p.from ? 'edge' : ''}" style="--i:${p.back ? p.to - 1 - i : i - p.from}"></i>` : '<i></i>';
  }).join('')}${labels(n, inside)}</div>`;
const marks = (n, list) => `<div class="sc-motion-marks">${labels(n, list)}</div>`;
/** Карточки с числами: off — неверные, их уже пробовали; hit — верная, выбрана. */
const cards = (numbers, { off = [], hit = null } = {}) =>
  `<div class="scene-nums">${numbers
    .map(x =>
      hit !== null || off.includes(x)
        ? `<div class="scene-num ${x === hit ? 'glow' : 'sc-motion-off'}">${x}</div>`
        : `<button class="scene-num" data-act="card:${x}" aria-label="${metres(x)}">${x}</button>`,
    )
    .join('')}</div>`;
const board = (kind, road, more = '') => `<div class="sc-motion ${kind}"><div class="sc-motion-road">${road}</div><div class="sc-motion-more">${more}</div></div>`;

// ---------- «Шаг за шагом»: ёжик, 6 метров за минуту, 4 минуты ----------
// step — шаг показа; went — сколько минут прошло на каждом шаге; off — неверные флажки, последний объясняется.
const EACH = 6;
const MINUTES = 4;
const FLAGS = [13, 18, 24];
const HEDGEHOG_STEPS = [
  { at: 1, went: 0, say: 'Сколько пройдёт ёжик за 4 минуты? Нажми на него!', tap: true },
  { at: 2, went: 1, say: 'За минуту — 6 метров. Нажми ещё!', tap: true },
  { at: 2, went: 2, say: 'Ещё минута — и ещё 6 метров!', go: 'Что получается?' },
  { at: 3, went: 2, say: 'Каждую минуту — ещё 6 метров. Всегда одинаково!', go: 'Дальше', key: true },
  { at: 4, went: 2, say: 'Где ёжик будет через минуту? Нажми на флажок!', flags: true },
  { at: 5, went: 3, say: '12 + 6 = 18. Осталась минута. Нажми на ёжика!', tap: true },
  { at: 6, went: 4, say: 'Четыре минуты — четыре раза по 6!', go: 'Сколько всего?' },
  { at: 7, went: 4, say: 'Считай по минутам: за каждую — ещё столько же.', go: 'К задачам!' },
];
const hedgehog = {
  answer: 24,
  same: ['mov-01', 'mov-02', 'mov-03', 'mov-04', 'mov-06'],
  start: () => ({ step: 0, off: [] }),
  view({ step, off }) {
    const { at, went, say, tap = false, go = null, key = false, flags } = HEDGEHOG_STEPS[step];
    const n = EACH * MINUTES;
    const last = at === 7;
    const moved = step > 0 && went > HEDGEHOG_STEPS[step - 1].went;
    const minutes = Array.from({ length: MINUTES }, (_, i) => `<span>${i < went ? `${CLOCK.full}<b>+${EACH}</b>` : CLOCK.empty}</span>`);
    const parts = Array.from({ length: went }, (_, i) => ({ from: i * EACH, to: (i + 1) * EACH, look: i % 2 ? 'leaf two' : 'leaf', now: moved && i === went - 1 }));
    const flag = f => {
      const attrs = `style="left:${pct(f, n)}"`;
      return off.includes(f) ? `<div class="sc-motion-flag sc-motion-off" ${attrs}><b>${f}</b></div>` : `<button class="sc-motion-flag" ${attrs} data-act="flag:${f}" aria-label="Флажок ${f}"><b>${f}</b></button>`;
    };
    const lane = hero({ act: 'hedgehog', on: tap, name: 'Ёжик', picture: HEDGEHOG, at: `hedgehog-${went}`, k: went * EACH, n, side: 'right' }) + (flags ? FLAGS.map(flag).join('') : '');
    const numbers = [...parts.map(p => ({ k: p.to, text: p.to })), ...(went < MINUTES && !flags ? [{ k: n, text: '?' }] : [])];
    return {
      at, of: 7, last, key, go,
      acts: tap ? ['hedgehog'] : flags ? FLAGS.filter(f => !off.includes(f)).map(f => `flag:${f}`) : [],
      fly: moved ? { from: `hedgehog-${went - 1}`, to: `hedgehog-${went}` } : null,
      say: tie({ 13: 'Это ещё 1 метр. А за минуту — 6!', 24: 'Сюда идти ещё две минуты. А пройдёт одна!' }[flags && off.at(-1)] ?? say),
      art: board('hedgehog-way', `<div class="sc-motion-minutes">${minutes.join('')}</div><div class="sc-motion-lane">${lane}</div>${cells(n, parts)}${marks(n, numbers)}`, last ? sum('6 + 6 + 6 + 6 = 24') : ''),
    };
  },
  next(state, act) {
    const { step, off } = state;
    const v = hedgehog.view(state);
    if (act === 'go' ? !v.go || v.last : !v.acts.includes(act)) return null;
    if (act.startsWith('flag:') && act !== 'flag:18') return { step, off: [...off, Number(act.slice(5))] };
    return { step: step + 1, off: [] };
  },
};

// ---------- «В пути и за работой»: слонёнок 5 метров за минуту, мышонок 1, между ними 12 ----------
// step: 0 — ждёт слонёнок, 1 — мышонок, 2 — вопрос, 3 — главная реплика, 4 — вторая минута, 5 — встреча, 6 — вывод.
// big, small — сколько минут прошёл каждый; now — кто пошёл последним нажатием.
const WAY = 12;
const BIG = 5;
const SMALL = 1;
const BOTH = BIG + SMALL;
const meeting = {
  answer: 2,
  same: ['mov-09', 'mov-10', 'mov-16'],
  start: () => ({ step: 0, big: 0, small: 0, now: null, off: [] }),
  view({ step, big, small, now, off }) {
    const last = step === 6;
    const can = { elephant: step === 0 || (step === 4 && big < 2), mouse: step === 1 || (step === 4 && small < 2) };
    const [a, b] = [big * BIG, WAY - small * SMALL];
    const parts = [
      ...Array.from({ length: big }, (_, i) => ({ from: i * BIG, to: (i + 1) * BIG, look: i ? 'sky two' : 'sky', now: now === 'elephant' && i === big - 1 })),
      ...Array.from({ length: small }, (_, i) => ({ from: WAY - (i + 1) * SMALL, to: WAY - i * SMALL, look: i ? 'rose two' : 'rose', now: now === 'mouse' && i === small - 1, back: true })),
    ];
    const passed = Math.min(big, small);
    const clocks = Array.from({ length: passed }, () => `<span class="${last ? 'glow' : ''}">${CLOCK.full}<b>1 минута</b></span>`).join('');
    const lane =
      hero({ act: 'elephant', on: can.elephant, name: 'Слонёнок', picture: ELEPHANT, at: `elephant-${big}`, k: a, n: WAY, side: 'right' }) +
      hero({ act: 'mouse', on: can.mouse, name: 'Мышонок', picture: MOUSE, at: `mouse-${small}`, k: b, n: WAY, side: 'left' });
    // Скобки нет, пока считают, сколько прошли: осталось тоже 6 метров, и число подсказало бы ответ.
    const between = step === 0 || (step === 4 && big === small) ? gap(a, b, WAY) : '';
    const second = big < small ? 'Теперь слонёнок!' : 'Теперь мышонок!';
    return {
      at: step + 1, of: 7, last, key: step === 3,
      go: { 3: 'Дальше', 5: 'Сколько минут?', 6: 'К задачам!' }[step] ?? null,
      acts: [...Object.keys(can).filter(x => can[x]), ...(step === 2 ? [4, 5, 6].filter(x => !off.includes(x)).map(x => `card:${x}`) : [])],
      fly: now ? { from: `${now}-${(now === 'mouse' ? small : big) - 1}`, to: `${now}-${now === 'mouse' ? small : big}` } : null,
      say: tie([
        'Когда слонёнок и мышонок встретятся? Нажми на слонёнка!',
        'За минуту — 5 метров. Мышонок тоже шёл! Нажми на него!',
        { 4: 'Мышонок шёл навстречу, а не убегал. Прибавь!', 5: 'Это прошёл один слонёнок. А мышонок?' }[off.at(-1)] ?? 'На сколько метров они стали ближе?',
        'За минуту вдвоём — 5 + 1 = 6 метров!',
        big === small ? 'Осталось 6 метров. Ещё минута! Нажми на каждого!' : second,
        'Встретились! 6 и 6 — все 12 метров.',
        'Двое вместе? Сложи, что делают за минуту!',
      ][step]),
      art: board(
        'meeting',
        `<div class="sc-motion-clocks">${clocks}</div><div class="sc-motion-lane">${between}${lane}</div>${cells(WAY, parts, lengths(parts))}`,
        step === 2 ? cards([4, 5, 6], { off }) : step === 3 ? cards([4, 5, 6], { hit: BOTH }) : last ? sum('6 + 6 = 12') + sum('<span class="sc-motion-answer glow">2 минуты</span>') : '',
      ),
    };
  },
  next(state, act) {
    const { step, big, small, off } = state;
    const v = meeting.view(state);
    if (act === 'go' ? !v.go || v.last : !v.acts.includes(act)) return null;
    if (act === 'go') return { ...state, step: step + 1, now: null };
    if (act.startsWith('card:')) return act === `card:${BOTH}` ? { ...state, step: 3, now: null, off: [] } : { ...state, now: null, off: [...off, Number(act.slice(5))] };
    const after = { ...state, now: act, big: big + (act === 'elephant'), small: small + (act === 'mouse') };
    return { ...after, step: step < 2 || (after.big === 2 && after.small === 2) ? step + 1 : step };
  },
};

// ---------- «Задачи со звёздочкой»: котёнок 3 метра за секунду, клубок 1, до клубка 6, до лужи 10 ----------
// step: 0, 1 — первая секунда, 2 — вопрос, 3 — главная реплика, 4 и 5 — ещё две секунды, 6 — поймал, 7 — вывод.
// ran, rolled — сколько секунд бежал котёнок и катился клубок; клубок всегда первый, иначе котёнок его перескочит.
const PUDDLE_AT = 10;
const START = 6;
const RUN = 3;
const chase = {
  answer: 'Успеет',
  same: ['mov-11', 'mov-20', 'mov-21', 'mov-22'],
  start: () => ({ step: 0, ran: 0, rolled: 0, now: null, off: [] }),
  view({ step, ran, rolled, now, off }) {
    const last = step === 7;
    const seconds = [0, 1, 4, 5].includes(step);
    const can = { ball: seconds && ran === rolled, kitten: seconds && ran < rolled };
    const [a, b] = [ran * RUN, START + rolled];
    const parts = Array.from({ length: ran }, (_, i) => ({ from: i * RUN, to: (i + 1) * RUN, look: i % 2 ? 'fur two' : 'fur', now: now === 'kitten' && i === ran - 1 }));
    const rolls = Array.from({ length: rolled }, (_, i) => ({ from: START + i, to: START + i + 1, look: 'yarn' }));
    const thread = rolled ? `<div class="sc-motion-thread" style="left:${pct(START, PUDDLE_AT)};width:${pct(rolled, PUDDLE_AT)}"></div>` : '';
    const lane =
      `<div class="sc-motion-puddle">${PUDDLE}</div>${a < b ? gap(a, b, PUDDLE_AT) : ''}${thread}` +
      hero({ act: 'kitten', on: can.kitten, name: 'Котёнок', picture: KITTEN, at: `kitten-${ran}`, k: a, n: PUDDLE_AT, side: 'right' }) +
      hero({ act: 'ball', on: can.ball, name: 'Клубок', picture: BALL, at: `ball-${rolled}`, k: b, n: PUDDLE_AT, side: 'middle' });
    // запись, сколько осталось до клубка: после главной реплики над стрелкой видно, на сколько ближе
    const log = Array.from({ length: ran + 1 }, (_, i) => `${i ? `<i>${step > 2 ? '<small>−2</small>' : ''}→</i>` : ''}<b>${START - 2 * i}</b>`).join('');
    const tail = step === 2 ? cards([2, 3, 4], { off }) : step === 3 ? cards([2, 3, 4], { hit: 2 }) : last ? sum('Успеет!') : '';
    return {
      at: step + 1, of: 8, last, key: step === 3,
      go: { 3: 'Дальше', 6: 'Успел!', 7: 'К задачам!' }[step] ?? null,
      acts: [...Object.keys(can).filter(x => can[x]), ...(step === 2 ? [2, 3, 4].filter(x => !off.includes(x)).map(x => `card:${x}`) : [])],
      fly: now ? { from: `${now}-${(now === 'ball' ? rolled : ran) - 1}`, to: `${now}-${now === 'ball' ? rolled : ran}` } : null,
      say: tie([
        'Клубок катится к луже! Успеет ли котёнок? Нажми на клубок!',
        'Клубок откатился. Котёнок тоже бежит! Нажми на него!',
        { 3: 'Он пробежал 3, но и клубок откатился!', 4: '4 метра ещё осталось. А было 6!' }[off.at(-1)] ?? 'Было 6 метров. На сколько котёнок стал ближе?',
        'За секунду — ближе на 3 − 1 = 2 метра!',
        can.kitten ? 'Теперь котёнок!' : 'Осталось 4 метра. Ещё секунда! Сначала клубок.',
        can.kitten ? 'Теперь котёнок!' : 'Осталось 2 метра. Ещё секунда!',
        'Поймал! Три раза по 2 метра.',
        'Догоняет? Считай, на сколько ближе за секунду!',
      ][step]),
      art: board(
        'chase',
        `<div class="sc-motion-lane">${lane}</div>${cells(PUDDLE_AT, parts, lengths(parts))}${marks(PUDDLE_AT, lengths(rolls))}`,
        `<div class="sc-motion-log">${ran ? `<span>До клубка:</span>${log}` : ''}</div>${tail}`,
      ),
    };
  },
  next(state, act) {
    const { step, ran, rolled, off } = state;
    const v = chase.view(state);
    if (act === 'go' ? !v.go || v.last : !v.acts.includes(act)) return null;
    if (act === 'go') return { ...state, step: step + 1, now: null };
    if (act.startsWith('card:')) return act === 'card:2' ? { ...state, step: 3, now: null, off: [] } : { ...state, now: null, off: [...off, Number(act.slice(5))] };
    if (act === 'ball') return { ...state, now: act, rolled: rolled + 1, step: step === 0 ? 1 : step };
    return { ...state, now: act, ran: ran + 1, step: step + 1 };
  },
};

export default {
  'motion-1': hedgehog,
  'motion-2': meeting,
  'motion-3': chase,
};
