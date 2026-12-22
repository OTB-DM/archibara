// Сцены «Худшего случая (2 класс)». Устройство сцены — в content/scenes.js.
// Рисунки — без id и градиентов: одинаковых предметов на экране много.

const svg = (box, body) => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
/** Рисунок с меткой места: по ней экран находит, откуда и куда перелетел предмет. */
const placed = (at, picture) => picture.replace('<svg ', `<svg data-at="${at}" `);

const shine = d => `<path d="${d}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
const stalk = d => `<path d="${d}" stroke="#7a4a28" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const RABBIT = svg(
  '0 0 70 84',
  `<g fill="#a9a3b8"><ellipse cx="24" cy="21" rx="8" ry="20"/><ellipse cx="46" cy="21" rx="8" ry="20"/><ellipse cx="35" cy="66" rx="25" ry="18"/><circle cx="35" cy="46" r="20"/></g>
   <g fill="#f5b8c4"><ellipse cx="24" cy="22" rx="3.5" ry="13"/><ellipse cx="46" cy="22" rx="3.5" ry="13"/><path d="M31 50h8l-4 5z"/></g>
   <circle cx="27" cy="43" r="3" fill="#272042"/><circle cx="43" cy="43" r="3" fill="#272042"/><ellipse cx="35" cy="70" rx="13" ry="11" fill="#dedae8"/>`,
);
const PEAR = svg(
  '0 0 70 84',
  `<path d="M35 18c10 0 11 10 14 20 3 9 13 13 13 25 0 13-12 18-27 18S8 76 8 63c0-12 10-16 13-25 3-10 4-20 14-20z" fill="#c5d23f"/>${stalk('M35 19c0-7 2-11 6-15')}${shine('M19 56c1-5 5-8 8-12')}`,
);
const APPLE = svg(
  '0 0 70 84',
  `<path d="M35 28c8-7 28-5 28 18 0 20-13 34-21 34-4 0-4-2-7-2s-3 2-7 2C20 80 7 66 7 46c0-23 20-25 28-18z" fill="#e5484d"/>${stalk('M35 28c0-8 2-13 6-18')}<path d="M41 18c5-9 14-9 19-7-3 8-11 12-19 7z" fill="#4fa83d"/>${shine('M17 45c1-6 4-9 8-10')}`,
);
const COLORS = [
  ['#e5484d', 'Красная'],
  ['#3f7fe8', 'Синяя'],
  ['#ffb323', 'Жёлтая'],
  ['#1fa971', 'Зелёная'],
];
const MITTENS = COLORS.map(([c]) =>
  svg(
    '0 0 80 90',
    `<path d="M18 62V34C18 14 28 6 41 6s22 9 22 28v28z" fill="${c}"/><path d="M58 48c4-12 9-17 15-14s4 13-2 20l-10 9z" fill="${c}"/>${shine('M29 20c3-5 7-7 12-7')}<rect x="13" y="60" width="55" height="22" rx="9" fill="#fff" stroke="${c}" stroke-width="4"/>`,
  ),
);

const MYSTERY = svg(
  '0 0 80 90',
  `<path d="M18 80V34C18 14 28 6 41 6s22 9 22 28v14c4-12 5-17 10-14s4 13-2 20l-8 9v17z" fill="#5e321b" stroke="#e8c9a0" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"/><path d="M31 32c0-14 20-13 20 0 0 9-10 8-10 18" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="41" cy="62" r="4" fill="#fff"/>`,
);

/** Стол: size мест с номерами, вытянутое ложится по порядку; hot — выделенные места. */
const table = (size, things, hot = []) =>
  `<div class="scene-slots table" style="--n:${size}">${Array.from({ length: size }, (_, i) => {
    const thing = things[i];
    return `<span class="${thing ? (hot.includes(i) ? 'glow' : '') : 'empty'}">${thing ? placed(`table-${i}`, thing) : ''}<small>${i + 1}</small></span>`;
  }).join('')}</div>`;
/** Открытый мешок. pull — его можно нажать, чтобы вытянуть предмет: нажимается целиком, выбрать фрукт нельзя. */
const bag = (title, slots, pull) => {
  const inside = `<b>${title}</b><span class="scene-slots" style="--n:4">${slots.join('')}</span>`;
  return pull ? `<button class="scene-bag" data-act="pull" aria-label="Тянуть из мешка">${inside}</button>` : `<div class="scene-bag">${inside}</div>`;
};
/** Закрытый ящик: что внутри, не видно — тянут не глядя. Цвета точек — какие варежки там бывают. */
const closedBox = () =>
  `<button class="scene-bag closed" data-act="pull" aria-label="Тянуть из ящика"><b>Ящик</b><span class="scene-dots">${COLORS.map(([c]) => `<i style="background:${c}"></i>`).join('')}</span><span class="scene-mystery">${placed('box', MYSTERY)}</span></button>`;
const sum = text => `<div class="scene-sum">${text}</div>`;

// ---------- «Кролики и клетки»: 5 кроликов, 4 клетки ----------
// seats[k] — в какую клетку сел k-й кролик; why — последний экран.
const RABBITS = 5;
const CAGES = 4;
const cages = {
  answer: 5, // при четырёх клетках сосед неизбежен у пятого кролика
  same: ['pig-01', 'pig-02', 'pig-03', 'pig-04', 'pig-05'],
  start: () => ({ seats: [], why: false }),
  view({ seats, why }) {
    const n = seats.length;
    if (why) {
      return {
        at: 4, of: 4, last: true, go: 'К задачам!', acts: [], fly: null,
        say: 'Кроликов больше, чем клеток. Без соседа не выйдет!',
        art: `${sum('5 кроликов<br>4 клетки')}<div class="scene-pair glow">${RABBIT}${RABBIT}</div>`,
      };
    }
    const open = Array.from({ length: CAGES }, (_, c) => n < CAGES ? !seats.includes(c) : n < RABBITS);
    const wait = Array.from({ length: RABBITS }, (_, k) => `<span>${k < n ? '' : placed(`wait-${k}`, RABBIT)}</span>`);
    const cage = c => {
      const inside = seats.map((s, k) => (s === c ? k : -1)).filter(k => k >= 0);
      const label = `Клетка ${c + 1}, ${['пустая', 'один кролик', 'два кролика'][inside.length]}`;
      return `<button class="scene-cage ${inside.length > 1 ? 'glow' : ''}" data-act="cage:${c}" aria-label="${label}" ${open[c] ? '' : 'disabled'}>${inside.map(k => placed(`cage-${k}`, RABBIT)).join('')}</button>`;
    };
    const at = n < CAGES ? 1 : n < RABBITS ? 2 : 3;
    return {
      at, of: 4, last: false, key: at > 1,
      go: at === 3 ? 'Почему?' : null,
      acts: open.flatMap((yes, c) => (yes ? [`cage:${c}`] : [])),
      fly: n ? { from: `wait-${n - 1}`, to: `cage-${n - 1}` } : null,
      say: ['Рассади кроликов по одному. Нажимай на клетки!', 'Клетки заняты, а кролик остался. Посади и его!', 'Теперь в одной клетке двое. Иначе никак!'][at - 1],
      art: `<div class="scene-wait">${wait.join('')}</div><div class="scene-cages">${Array.from({ length: CAGES }, (_, c) => cage(c)).join('')}</div>`,
    };
  },
  next(state, act) {
    const { seats, why } = state;
    if (why) return null;
    if (act === 'go') return seats.length === RABBITS ? { seats, why: true } : null;
    return cages.view(state).acts.includes(act) ? { seats: [...seats, Number(act.slice(5))], why } : null;
  },
};

// ---------- «Самый невезучий»: варежки четырёх цветов, нужны две одинаковые ----------
// step — номер экрана с нуля; pick — какой цвет ребёнок выбрал пятым. Цветов четыре, а не три: при трёх сцена
// решила бы pig-04 (тот же приём, ответ 4).
const mittens = {
  answer: 5,
  same: ['pig-03', 'pig-04'],
  start: () => ({ step: 0, pick: null }),
  view({ step, pick }) {
    const out = MITTENS.slice(0, Math.min(step, 4));
    const choose = `<div class="scene-picks">${MITTENS.map(
      (m, i) => `<button class="scene-pick ${i === pick ? 'glow' : ''}" data-act="pick:${i}" aria-label="${COLORS[i][1]} варежка" aria-pressed="${i === pick}">${placed(`pick-${i}`, m)}</button>`,
    ).join('')}</div>`;
    const five = () => table(6, [...MITTENS, MITTENS[pick]], [pick, 4]);
    const base = { at: step + 1, of: 8, last: step === 7, go: 'Тяну!', acts: ['pull'], fly: null, art: table(6, out) + closedBox() };
    if (step >= 1 && step <= 4) base.fly = { from: 'box', to: `table-${step - 1}` };
    const picks = MITTENS.map((_, i) => `pick:${i}`);
    return [
      { ...base, say: 'В ящике много варежек четырёх цветов. Нужны две одинаковые.' },
      { ...base, say: 'Красная. Тяни ещё!' },
      { ...base, say: 'Синяя. Пары нет!' },
      { ...base, say: 'Жёлтая. Опять не пара!' },
      { ...base, say: 'Вот невезение! Все четыре разные.', key: true, go: 'Ещё одну!' },
      { ...base, say: 'Какой будет пятая? Выбери любую.', go: null, acts: picks, art: table(6, out) + choose },
      step === 6 && { ...base, say: 'Пара! Попробуй и другой цвет.', key: true, go: 'Всегда пара!', acts: picks, fly: { from: `pick-${pick}`, to: 'table-4' }, art: five() + choose },
      step === 7 && { ...base, say: 'Четыре разные и ещё одна. Пятая точно даст пару!', go: 'К задачам!', acts: [], art: five() + sum('4 + 1 = 5') },
    ][step];
  },
  next({ step, pick }, act) {
    if (act === 'go' || (act === 'pull' && step < 5)) return step === 5 || step === 7 ? null : { step: step + 1, pick };
    const i = MITTENS.findIndex((_, j) => act === `pick:${j}`);
    return i >= 0 && (step === 5 || step === 6) ? { step: 6, pick: i } : null;
  },
};

// ---------- «Наверняка»: 6 груш и 2 яблока, нужно яблоко ----------
// step — номер экрана с нуля: после step нажатий вытянуто step фруктов, восьмой экран — вывод.
const PEARS = 6;
const APPLES_AT = [2, 5]; // места яблок в мешке: фрукты лежат вперемешку
const ORDER = [0, 1, 3, 4, 6, 7, 2]; // невезучий порядок: сначала все груши, потом яблоко
const fruit = place => (APPLES_AT.includes(place) ? APPLE : PEAR);
const fruits = {
  answer: 7,
  same: ['pig-07'],
  start: () => ({ step: 0 }),
  view({ step }) {
    const out = ORDER.slice(0, step);
    const left = PEARS - step;
    const sack = bag('Мешок', Array.from({ length: 8 }, (_, p) => (out.includes(p) ? '<span class="empty"></span>' : `<span>${placed(`bag-${p}`, fruit(p))}</span>`)), step < 7);
    const onTable = table(8, out.map(fruit), step >= 7 ? [6] : []);
    const base = {
      at: step + 1, of: 9, last: false, go: 'Тяну!', acts: step < 7 ? ['pull'] : [], art: onTable + sack,
      fly: step >= 1 && step <= 7 ? { from: `bag-${ORDER[step - 1]}`, to: `table-${step - 1}` } : null,
    };
    if (step === 0) return { ...base, say: 'В мешке 6 груш и 2 яблока. Нужно яблоко! Тянем не глядя!' };
    if (left > 0) return { ...base, say: `Груша! ${left === 1 ? 'Осталась одна.' : `Осталось груш:\u00a0${left}.`}` };
    if (left === 0) return { ...base, key: true, say: 'Вот невезение! Груши кончились. Остались только яблоки.' };
    if (step === 7) return { ...base, say: 'Яблоко! Груш в мешке больше нет.', go: 'Сколько всего?' };
    return { ...base, last: true, say: 'Шесть груш и ещё один фрукт. Яблоко наверняка!', go: 'К задачам!', art: onTable + sum('6 + 1 = 7') };
  },
  next: ({ step }, act) => ((act === 'go' && step < 8) || (act === 'pull' && step < 7) ? { step: step + 1 } : null),
};

export default {
  'pigeonhole-1': cages,
  'pigeonhole-2kl-1': mittens,
  'pigeonhole-2kl-2': fruits,
};
