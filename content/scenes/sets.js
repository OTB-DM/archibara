// Сцены раздела «Множества». Устройство сцены — в content/scenes.js.
// Круги — как в подсказках раздела: первый сплошной линией, второй пунктиром, общая часть темнее.

import { APPLE, placed, sum, svg } from './draw.js';

/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside) =>
  on ? `<button class="${cls}" data-act="${act}" aria-label="${label}">${inside}</button>` : `<div class="${cls}">${inside}</div>`;
/** Карточки с числами: неверное число после нажатия гаснет. */
const numbers = (list, bad) => `<div class="scene-nums">${list.map(n => tap(`num:${n}`, !bad.includes(n), `scene-num ${bad.includes(n) ? 'out' : ''}`, `Ответ ${n}`, n)).join('')}</div>`;
const below = inside => `<div class="sc-sets-below">${inside}</div>`;

// ---------- «Два круга»: 3 пчелы летают, 5 рыбок плавают, 2 утки — и то и другое ----------
const BEE = svg(
  '0 0 70 70',
  `<g fill="#d8efff" stroke="#7fb4d8" stroke-width="2"><ellipse cx="33" cy="19" rx="9" ry="16" transform="rotate(-16 33 19)"/><ellipse cx="49" cy="20" rx="8" ry="15" transform="rotate(20 49 20)"/></g>
   <path d="M62 43l7 2-7 5z" fill="#3b2a20"/><ellipse cx="41" cy="45" rx="24" ry="17" fill="#ffc933"/>
   <path d="M37 29c4 10 4 22 0 32M50 31c4 9 4 19 0 28" stroke="#3b2a20" stroke-width="7" fill="none"/>
   <path d="M12 30C9 24 7 21 3 21M19 28c-1-6-1-9-4-13" stroke="#3b2a20" stroke-width="2.6" fill="none" stroke-linecap="round"/>
   <circle cx="17" cy="41" r="14" fill="#ffd95e"/><circle cx="12" cy="39" r="3" fill="#272042"/><circle cx="22" cy="39" r="3" fill="#272042"/><path d="M12 46c3 4 7 4 10 0" stroke="#272042" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
);
const FISH = svg(
  '0 0 70 70',
  `<path d="M47 36c7-10 14-14 20-14-3 9-3 19 0 28-6 0-13-4-20-14z" fill="#e8602c"/><path d="M24 20c6-9 16-10 22-7-1 6-3 9-6 12z" fill="#e8602c"/>
   <ellipse cx="29" cy="37" rx="26" ry="18" fill="#ff8a4c"/><path d="M26 20c5 11 5 23 0 34M38 22c4 10 4 20 0 30" stroke="#fff" stroke-width="5" fill="none" opacity=".85"/>
   <circle cx="14" cy="33" r="5" fill="#fff"/><circle cx="13" cy="33" r="2.8" fill="#272042"/><path d="M7 43c3 3 7 3 9 1" stroke="#272042" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
);
const DUCK = svg(
  '0 0 70 70',
  `<path d="M58 35c5-1 8-4 10-8 2 10-1 18-8 23z" fill="#6f5b4b"/><path d="M22 36c10 2 26 1 38-2 5 14-4 28-22 28-15 0-24-8-22-20z" fill="#b99f86"/>
   <path d="M31 42c9-5 19-5 27-2-2 10-9 15-17 15-6 0-10-6-10-13z" fill="#8a705b"/><path d="M36 45c6-2 11-2 16-1M38 50c4-1 8-1 11-1" stroke="#d9c7b4" stroke-width="2.4" fill="none" stroke-linecap="round"/>
   <path d="M13 34h18v7c-6 3-12 3-18 0z" fill="#fff"/><circle cx="22" cy="22" r="15" fill="#1f8a5b"/><path d="M10 21c-5 0-8 2-9 5 3 3 8 4 12 3z" fill="#ffb323"/>
   <circle cx="18" cy="18" r="3" fill="#fff"/><circle cx="17.4" cy="18" r="1.9" fill="#272042"/>`,
);
const TICK = color => svg('0 0 30 30', `<circle cx="15" cy="15" r="13.5" fill="${color}" stroke="#fff" stroke-width="3"/><path d="M8.5 15.5l4.5 4.5 8.5-9.5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
const TICKS = { fly: TICK('#c96a00'), swim: TICK('#2563c9') };

// места в кругах — центр рисунка в поле 328×204; at — метка для перелёта, есть только у тех, кого сажают
const SEATS = [
  ...[[82, 54], [82, 150], [54, 102, 'bee']].map(([x, y, at]) => ({ x, y, at, who: BEE, fly: true })),
  ...[[222, 52], [272, 52], [230, 102], [282, 102], [248, 152]].map(([x, y]) => ({ x, y, who: FISH, swim: true })),
  ...[[164, 78, 'duck1'], [164, 127, 'duck2']].map(([x, y, at]) => ({ x, y, at, who: DUCK, fly: true, swim: true })),
];
const WAITING = ['bee', 'duck1', 'duck2'];
const PICTURES = { bee: BEE, duck1: DUCK, duck2: DUCK };
const PARTS = {
  left: 'M164 26A98 98 0 1 0 164 178A98 98 0 0 1 164 26z',
  both: 'M164 26A98 98 0 0 1 164 178A98 98 0 0 1 164 26z',
  right: 'M164 26A98 98 0 1 1 164 178A98 98 0 0 0 164 26z',
};
const PLACE_NAMES = { left: 'Место: только летают', both: 'Место посередине: и летают, и плавают', right: 'Место: только плавают' };
const share = (v, all) => `${((100 * v) / all).toFixed(2)}%`;
/** Два круга: seated — кто из ждущих уже сидит; hot и off — части, куда можно нажать и куда уже нельзя; counted — сосчитанные круги. */
const rings = ({ seated, hot = [], off = [], counted = [], glow = false, buttons = '' }) => {
  const part = k => `<path class="sc-sets-part ${k} ${hot.includes(k) ? 'hot' : ''} ${off.includes(k) ? 'off' : ''}" d="${PARTS[k]}"/>`;
  const back = svg(
    '0 0 328 204',
    `${Object.keys(PARTS).map(part).join('')}<g fill="none" stroke-width="4"><circle cx="102" cy="102" r="98" stroke="#c96a00"/><circle cx="226" cy="102" r="98" stroke="#2563c9" stroke-dasharray="11 7"/></g>`,
  );
  const animals = SEATS.filter(s => !s.at || seated.includes(s.at)).map(s => {
    const ticks = ['fly', 'swim'].filter(k => s[k] && counted.includes(k)).map(k => `<i class="${k}">${TICKS[k]}</i>`);
    return `<span class="sc-sets-one ${glow && s.fly && s.swim ? 'glow' : ''}" style="left:${share(s.x - 23, 328)};top:${share(s.y - 23, 204)}">${s.at ? placed(`in-${s.at}`, s.who) : s.who}${ticks.join('')}</span>`;
  });
  const title = (k, text) => `<b class="${k}">${text}${counted.includes(k) ? `:\u00a0${SEATS.filter(s => s[k]).length}` : ''}</b>`;
  return `<div class="sc-sets-names">${title('fly', 'Летают')}${title('swim', 'Плавают')}</div><div class="sc-sets-rings">${back}${animals.join('')}${buttons}</div>`;
};
/** Очередь под кругами: кого сажают сейчас — подсвечен, на месте ушедшего пусто. */
const queue = (seated, now) =>
  below(`<div class="sc-sets-queue">${WAITING.map(k => `<span class="${seated.includes(k) ? 'gone' : k === now ? 'glow' : ''}">${seated.includes(k) ? '' : placed(`wait-${k}`, PICTURES[k])}</span>`).join('')}</div>`);

// step — номер экрана с нуля; bad — неверные места или числа этого экрана по порядку нажатий; counted — сосчитанные круги
const circles = {
  answer: 10,
  same: ['set-01', 'set-03'],
  start: () => ({ step: 0, bad: [], counted: [] }),
  view({ step, bad, counted }) {
    const wrong = bad.at(-1);
    const seated = WAITING.slice(0, [0, 1, 2, 2][step] ?? 3);
    const placing = [0, 1, 3].includes(step);
    const now = placing ? WAITING[seated.length] : null;
    const places = placing ? Object.keys(PARTS).filter(k => !bad.includes(k)) : [];
    const count = step === 4 ? ['fly', 'swim'].filter(k => !counted.includes(k)) : [];
    // середина входит в оба круга: она засчитывается тому, который ещё не сосчитан
    const wide = { fly: 'left both', swim: count.includes('fly') ? 'right' : 'both right' };
    const buttons = [
      ...places.map(k => `<button class="sc-sets-place ${k}" data-act="to:${k}" aria-label="${PLACE_NAMES[k]}"></button>`),
      ...count.map(k => `<button class="sc-sets-place ${wide[k]}" data-act="count:${k}" aria-label="Сосчитать круг «${{ fly: 'Летают', swim: 'Плавают' }[k]}»"></button>`),
    ].join('');
    const hot = placing ? places : [...new Set(count.flatMap(k => (k === 'fly' ? ['left', 'both'] : ['both', 'right'])))];
    const under =
      step < 4 ? queue(seated, now)
      : step === 5 ? below(`<div class="sc-sets-sum">5 + 7 = 12</div>${numbers([10, 11, 12], bad)}`)
      : step === 7 ? below(sum('12 − 2 = 10'))
      : below(step === 6 ? '<div class="sc-sets-sum">5 + 7 = 12</div>' : '');
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 6,
      say: [
        { both: 'Посередине и летают, и плавают. Пчела только летает!', right: 'Пчела не плавает! Посади её в другой круг.' }[wrong] ?? 'Пчела летает, рыбка плавает. Посади пчелу в её круг!',
        { left: 'Утка ещё и плавает! Выбери другое место.', right: 'Утка ещё и летает! Выбери другое место.' }[wrong] ?? 'Утка летает и плавает. Где её место?',
        'Утка\u00a0— посередине: она сразу в двух кругах!',
        { left: 'Она ещё и плавает!', right: 'Она ещё и летает!' }[wrong] ?? 'Посади и вторую утку!',
        'Сколько в каждом круге? Нажми на оба!',
        wrong ? 'Проверь: считай каждого по одному разу!' : 'Сложили\u00a0— вышло\u00a012. Сосчитай всех животных!',
        'У уток две галочки: их посчитали дважды!',
        'Кто в двух кругах, того считай один раз.',
      ][step],
      go: { 2: 'Дальше', 4: count.length ? null : 'Сложим!', 6: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      acts: [...places.map(k => `to:${k}`), ...count.map(k => `count:${k}`), ...(step === 5 ? [10, 11, 12].filter(n => !bad.includes(n)).map(n => `num:${n}`) : [])],
      fly: !bad.length && !counted.length && [1, 2, 4].includes(step) ? { from: `wait-${seated.at(-1)}`, to: `in-${seated.at(-1)}` } : null,
      art: rings({ seated, hot, off: placing ? bad : [], counted, glow: step >= 6, buttons }) + under,
    };
  },
  next(state, act) {
    const { step, bad, counted } = state;
    const v = circles.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1 } : null;
    if (!v.acts.includes(act)) return null;
    const [kind, what] = act.split(':');
    if (kind === 'count') return { ...state, counted: ['fly', 'swim'].filter(k => k === what || counted.includes(k)) };
    if (kind === 'num') return what === '10' ? { ...state, step: step + 1, bad: [] } : { ...state, bad: [...bad, Number(what)] };
    return what === (step === 0 ? 'left' : 'both') ? { ...state, step: step + 1, bad: [] } : { ...state, bad: [...bad, what] };
  },
};

// ---------- «Кто в обоих?»: 5 кроликов, 4 морковки, 3 яблока, без еды никого — у двоих и то и другое ----------
const RABBIT = svg(
  '0 0 70 84',
  `<g fill="#a9a3b8"><ellipse cx="24" cy="21" rx="8" ry="20"/><ellipse cx="46" cy="21" rx="8" ry="20"/><ellipse cx="35" cy="66" rx="25" ry="18"/><circle cx="35" cy="46" r="20"/></g>
   <g fill="#f5b8c4"><ellipse cx="24" cy="22" rx="3.5" ry="13"/><ellipse cx="46" cy="22" rx="3.5" ry="13"/><path d="M31 50h8l-4 5z"/></g>
   <circle cx="27" cy="43" r="3" fill="#272042"/><circle cx="43" cy="43" r="3" fill="#272042"/><ellipse cx="35" cy="70" rx="13" ry="11" fill="#dedae8"/>`,
);
const CARROT = svg(
  '0 0 70 84',
  `<g fill="none" stroke="#3f9a45" stroke-width="7" stroke-linecap="round"><path d="M35 28C34 19 30 11 22 7"/><path d="M35 28c0-10 1-17 2-23"/><path d="M36 28c2-9 7-15 14-18"/></g>
   <path d="M35 24c13 0 19 7 17 17-3 16-9 30-17 40-8-10-14-24-17-40-2-10 4-17 17-17z" fill="#ff8a2b"/>
   <path d="M20 41h10M38 50h9M26 60h8" stroke="#d9640f" stroke-width="3.6" stroke-linecap="round"/><path d="M28 32c-3 2-4 5-3 9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`,
);
const RABBITS = [0, 1, 2, 3, 4];
const HUNGRY = 4; // пятому кролику морковки не хватило
const CARROTS = 4;
const APPLES = 3;

// carrots — сколько морковок роздано (кроликам по порядку); given — кому достались яблоки, по порядку;
// bad — неверный кролик уже погашен (или погашенные числа); oops — последнее нажатие было неверным
const food = {
  answer: 2,
  same: ['set-03', 'set-12', 'set-20'],
  start: () => ({ step: 0, carrots: 0, given: [], bad: [], oops: false }),
  view({ step, carrots, given, bad, oops }) {
    const both = given.filter(r => r !== HUNGRY);
    const can = r => (step === 1 ? !bad.length || r === HUNGRY : step === 3 && (r === HUNGRY ? !bad.length : !both.includes(r)));
    const place = (at, picture, has) => `<span class="${has ? '' : 'empty'}">${has ? placed(at, picture) : ''}</span>`;
    const row = RABBITS.map(r => {
      const has = [r < carrots && 'морковка', given.includes(r) && 'яблоко'].filter(Boolean).join(' и ') || 'без еды';
      return tap(
        `rab:${r}`, can(r), `sc-sets-eater ${step >= 4 && both.includes(r) ? 'glow' : ''}`, `Кролик ${r + 1}: ${has}`,
        `${RABBIT}${place(`eat-c${r}`, CARROT, r < carrots)}${place(`eat-a${r}`, APPLE, given.includes(r))}`,
      );
    });
    const pile = ({ name, label, picture, key, all, gone, on }) =>
      tap(
        'pull', on, `sc-sets-pile ${step === 2 && gone < all ? 'glow' : ''}`, `Взять ${label}`,
        `<b>${name}</b><span class="sc-sets-heap">${Array.from({ length: all }, (_, i) => `<span>${i < gone ? '' : placed(`${key}${i}`, picture)}</span>`).join('')}</span>`,
      );
    const piles =
      pile({ name: 'Морковки', label: 'морковку', picture: CARROT, key: 'c', all: CARROTS, gone: carrots, on: step === 0 }) +
      pile({ name: 'Яблоки', label: 'яблоко', picture: APPLE, key: 'a', all: APPLES, gone: given.length, on: step === 1 || step === 3 });
    // на четвёртый экран и на два последних пришли по кнопке: там ничего не летело
    const moved = !oops && step < 5 && !(step === 3 && !both.length);
    const flight = step < 2 ? carrots > 0 && { from: `c${carrots - 1}`, to: `eat-c${carrots - 1}` } : { from: `a${given.length - 1}`, to: `eat-a${given.at(-1)}` };
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 4,
      say: [
        'Кроликов\u00a05, морковок\u00a04, яблок\u00a03. Раздай морковки!',
        oops ? 'У него уже есть морковка. Дай голодному!' : 'Один кролик без еды. Дай ему яблоко!',
        'У всех есть еда, а два яблока лишние!',
        oops ? 'У него яблоко уже есть! Выбери другого.' : 'Раздай и лишние яблоки! Выбирай кроликов.',
        'Лишние\u00a0— у тех, кто взял и то и другое!',
        oops ? 'Отними от 7 всех кроликов!' : 'Еды\u00a07, кроликов\u00a05. Сколько лишних?',
        'Сложи и отними всех: столько взяли и то и другое.',
      ][step],
      go: { 2: 'Дальше', 4: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: [
        ...RABBITS.filter(can).map(r => `rab:${r}`),
        ...([0, 1, 3].includes(step) ? ['pull'] : []),
        ...(step === 5 ? [1, 2, 3].filter(n => !bad.includes(n)).map(n => `num:${n}`) : []),
      ],
      fly: (moved && flight) || null,
      art:
        `<div class="sc-sets-row">${row.join('')}</div>` +
        below(
          step < 5 ? `<div class="sc-sets-piles">${piles}</div>`
          : step === 5 ? `<div class="sc-sets-sum">4 + 3 = 7</div>${numbers([1, 2, 3], bad)}`
          : '<div class="sc-sets-sum big">4 + 3 = 7<br>7 − 5 = 2</div>',
        ),
    };
  },
  next(state, act) {
    const { step, carrots, given, bad } = state;
    const v = food.view(state);
    const on = { ...state, step: step + 1, bad: [], oops: false };
    const no = what => ({ ...state, bad: [...bad, what].sort(), oops: true });
    if (act === 'go') return v.go && !v.last ? on : null;
    if (!v.acts.includes(act)) return null;
    if (step === 0) return { ...(carrots + 1 === CARROTS ? on : state), carrots: carrots + 1 };
    if (step === 1) return act === 'pull' || act === `rab:${HUNGRY}` ? { ...on, given: [HUNGRY] } : no('rab');
    if (step === 5) return act === 'num:2' ? on : no(Number(act.slice(4)));
    const r = act === 'pull' ? RABBITS.find(x => !given.includes(x)) : Number(act.slice(4));
    if (r === HUNGRY) return no('rab');
    return { ...(given.length + 1 === APPLES ? on : state), given: [...given, r], oops: false };
  },
};

// ---------- «Задачи со звёздочкой»: 6 котят, красный плед укрыл четырёх, синий укроет троих ----------
const face = (fur, eyes) =>
  svg(
    '0 0 70 56',
    `<path d="M12 26L10 4l16 9h18l16-9-2 22z" fill="${fur}"/><path d="M15 17l-1-7 7 4zM55 17l1-7-7 4z" fill="#f5b8c4"/><ellipse cx="35" cy="32" rx="26" ry="21" fill="${fur}"/>
     <path d="M31 36h8l-4 4z" fill="#d4576b"/><path d="M20 39L5 37M20 43L7 46M50 39l15-2M50 43l13 3" stroke="#7a4a28" stroke-width="2" stroke-linecap="round"/>${eyes}`,
  );
// под пледом котёнок спит, без пледа — мёрзнет
const ASLEEP = face('#f0a04b', '<path d="M20 29c3 4 8 4 11 0M39 29c3 4 8 4 11 0M31 44c2 2 6 2 8 0" stroke="#272042" stroke-width="2.6" fill="none" stroke-linecap="round"/>');
const COLD = face('#9db7d6', '<circle cx="26" cy="29" r="3.8" fill="#272042"/><circle cx="44" cy="29" r="3.8" fill="#272042"/><path d="M27 46l3-3 3 3 3-3 3 3 3-3" stroke="#272042" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
/** Плед на cells котят; arrows — стрелки на его концах. */
const plaid = (cells, [base, dark, light], arrows = '') => {
  const w = cells * 50;
  const across = Array.from({ length: cells * 2 }, (_, i) => `<path d="M${i * 25 + 12} 2v44" stroke="${i % 2 ? light : dark}" stroke-width="7" opacity=".5"/>`).join('');
  const fringe = Array.from({ length: cells * 5 }, (_, i) => `<path d="M${i * 10 + 5} 46v8" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`).join('');
  return svg(`0 0 ${w} 56`, `${fringe}<rect x="1" y="1" width="${w - 2}" height="46" rx="9" fill="${base}"/><path d="M2 14h${w - 4}M2 34h${w - 4}" stroke="${light}" stroke-width="6" opacity=".45"/>${across}${arrows}`);
};
const RED = plaid(4, ['#e5484d', '#a92c33', '#ffb3a8']);
const ARROWS = {
  left: '<circle cx="22" cy="24" r="16" fill="#fff"/><path d="M30 24H15M21 17l-7 7 7 7" stroke="#2a5fc4" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  right: '<circle cx="128" cy="24" r="16" fill="#fff"/><path d="M120 24h15M129 17l7 7-7 7" stroke="#2a5fc4" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};
const blue = ways => plaid(3, ['#3f7fe8', '#2453ad', '#b9d4ff'], ways.map(w => ARROWS[w]).join(''));
const KITTENS = 6;
const [UNDER_RED, UNDER_BLUE] = [4, 3];

// step — номер экрана с нуля; spot — на сколько котят синий плед сдвинут вправо (4 — свисает с лавки);
// left — влево уже двигали: меньше не стало
const plaids = {
  answer: 1,
  same: ['set-22', 'set-28'],
  start: () => ({ step: 0, spot: null, left: false }),
  view({ step, spot, left }) {
    const on = spot !== null;
    const inRed = k => k < UNDER_RED;
    const inBlue = k => on && k >= spot && k < spot + UNDER_BLUE;
    const ways = step === 1 ? (spot === 1 && !left ? ['left', 'right'] : ['right']) : step === 2 ? ['right'] : step === 3 ? [spot === 4 ? 'left' : 'right'] : [];
    // голова котёнка — в первом ряду, ниже полосы пледов; кто под двумя, у того подсвечен весь столбец
    const kittens = Array.from({ length: KITTENS }, (_, k) => {
      const col = `style="grid-column:${k + 1}"`;
      return `${inRed(k) && inBlue(k) ? `<span class="sc-sets-both glow" ${col}></span>` : ''}<span class="sc-sets-kitten" ${col}>${inRed(k) || inBlue(k) ? ASLEEP : COLD}</span>`;
    });
    const buttons = ways.map(w => `<button class="sc-sets-pull ${ways.length > 1 ? w : ''}" data-act="${w}" aria-label="Сдвинуть синий плед ${{ left: 'влево', right: 'вправо' }[w]}"></button>`);
    const bench =
      kittens.join('') +
      `<span class="sc-sets-plaid red" style="grid-column:1 / span ${UNDER_RED}">${RED}</span>` +
      (on ? `<span class="sc-sets-plaid blue" style="grid-column:${spot + 1} / span ${UNDER_BLUE}">${placed('plaid', blue(ways))}${buttons.join('')}</span>` : `<span class="sc-sets-plaid blue" style="grid-column:1 / span ${UNDER_BLUE}"></span>`);
    const n = Array.from({ length: KITTENS }, (_, k) => k).filter(k => inRed(k) && inBlue(k)).length;
    return {
      at: step + 1, of: 6, last: step === 5, key: step === 4, acts: step === 0 ? ['take'] : ways,
      say: [
        'Красный плед укрыл 4\u00a0котят. Синий укроет\u00a03. Нажми на него!',
        spot === 0 ? 'Опять трое! Двигай плед в другую сторону.' : 'Под двумя пледами трое. Двигай плед, чтобы стало меньше!',
        'Уже двое! Двигай ещё.',
        spot === 4 ? 'Плед укрыл только двоих, а нужно троих. Верни!' : 'Теперь один. А совсем без таких можно? Попробуй!',
        'Меньше нельзя: все котята уже укрыты!',
        'Наименьшее число\u00a0— когда без пледа никого не осталось.',
      ][step],
      go: { 4: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      fly: on && step < 5 ? { from: 'plaid', to: 'plaid' } : null,
      art:
        `<div class="sc-sets-bench">${bench}</div>` +
        below(
          on
            ? `<div class="sc-sets-count">Под двумя: <b>${n}</b></div>${step === 5 ? '<div class="sc-sets-sum big">4 + 3 = 7<br>7 − 6 = 1</div>' : ''}`
            : `<button class="sc-sets-new" data-act="take" aria-label="Синий плед: укрыть котят">${placed('plaid', blue([]))}</button>`,
        ),
    };
  },
  next(state, act) {
    const { step, spot } = state;
    const v = plaids.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1 } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'take') return { ...state, step: 1, spot: 1 };
    const to = spot + (act === 'right' ? 1 : -1);
    if (step === 3) return { ...state, spot: to, step: act === 'left' ? 4 : 3 };
    return { step: Math.max(1, to), spot: to, left: state.left || act === 'left' };
  },
};

export default {
  'sets-1': circles,
  'sets-2': food,
  'sets-3': plaids,
};
