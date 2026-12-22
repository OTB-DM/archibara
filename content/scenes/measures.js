// Сцены раздела «Время, деньги и меры». Устройство сцены — в content/scenes.js.

import { placed, sum, svg } from './draw.js';

const INK = '#272042';
/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside, style = '') =>
  on ? `<button class="${cls}" data-act="${act}" aria-label="${label}" style="${style}">${inside}</button>` : `<div class="${cls}" style="${style}">${inside}</div>`;
/** Карточки с числами: неверное число после нажатия гаснет. */
const numbers = (list, bad) => `<div class="scene-nums">${list.map(n => tap(`num:${n}`, !bad.includes(n), `scene-num ${bad.includes(n) ? 'out' : ''}`, `Ответ ${n}`, n)).join('')}</div>`;
const label = (x, y, size, fill, text) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="middle" dominant-baseline="central">${text}</text>`;
const below = inside => `<div class="sc-measures-below">${inside}</div>`;
const free = (list, bad) => list.filter(n => !bad.includes(n)).map(n => `num:${n}`);
/** Общие правила шага: нижняя кнопка — следующий экран, неверное число гаснет, верное ведёт дальше. */
const step = (scene, state, act, right) => {
  const v = scene.view(state);
  if (act === 'go') return v.go && !v.last ? { ...state, step: state.step + 1, bad: [] } : null;
  if (!v.acts.includes(act)) return null;
  if (!act.startsWith('num:')) return undefined; // действие самой сцены
  const n = Number(act.slice(4));
  return n === right ? { ...state, step: state.step + 1, bad: [] } : { ...state, bad: [...state.bad, n] };
};

// ---------- «Который час»: от 4 часов длинная стрелка трижды проходит по 15 минут ----------
const spot = (r, deg) => [130 + r * Math.sin((deg * Math.PI) / 180), 130 - r * Math.cos((deg * Math.PI) / 180)].map(n => Math.round(n * 10) / 10);
/** Часы: quarters — сколько раз по 15 минут прошло после четырёх; marks — у скольких чисел подписаны минуты; glow — какая стрелка подсвечена. */
const dial = (quarters, { marks = 0, glow = '', moved = false } = {}) => {
  const [short, long] = [120 + quarters * 7.5, quarters * 90];
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i || 12;
    const [x, y] = spot(74, i * 30);
    const [mx, my] = spot(113, i * 30);
    const minutes = i && i <= marks ? `<circle cx="${mx}" cy="${my}" r="15" fill="#dfe9ff"/>${label(mx, my, 16, '#1f4fb0', i * 5)}` : '';
    return `${label(x, y, 23, INK, n)}${minutes}`;
  });
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const [[a, b], [c, d]] = [spot(96, i * 30), spot(89, i * 30)];
    return `M${a} ${b}L${c} ${d}`;
  });
  const hand = (deg, len, width, color, name) =>
    `<g class="sc-measures-hand ${name} ${moved ? 'moved' : ''}">${glow === name ? `<path d="M130 130L${spot(len, deg).join(' ')}" stroke="#ffd34d" stroke-width="${width + 12}" stroke-linecap="round"/>` : ''}<path d="M130 130L${spot(len, deg).join(' ')}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/></g>`;
  return svg(
    '0 0 260 260',
    `<circle cx="130" cy="130" r="98" fill="#fffdf5" stroke="${INK}" stroke-width="5"/><path d="${ticks.join('')}" stroke="${INK}" stroke-width="3"/>${nums.join('')}
     ${hand(short, 38, 10, INK, 'short')}${hand(long, 60, 6, '#2463c4', 'long')}<circle cx="130" cy="130" r="8" fill="${INK}"/>`,
  );
};
// step — номер экрана с нуля; bad — неверные числа этого экрана
const hands = {
  answer: 45,
  same: ['mea2-01', 'mea2-04'],
  start: () => ({ step: 0, bad: [] }),
  view({ step: at, bad }) {
    const turning = at < 3;
    const asks = { 3: [4, 5], 5: [9, 45] }[at];
    const pic = dial(Math.min(at, 3), { moved: at > 0 && at < 4 && !bad.length, glow: at === 3 || at === 4 ? 'short' : at === 5 ? 'long' : '', marks: at === 5 ? (bad.length ? 9 : 3) : at === 6 ? 9 : 0 });
    return {
      at: at + 1, of: 7, last: at === 6, key: at === 4, fly: null,
      acts: turning ? ['turn'] : asks ? free(asks, bad) : [],
      go: { 4: 'Дальше', 6: 'К задачам!' }[at] ?? null,
      say: [
        'Ровно 4\u00a0часа. Нажми на часы: пусть пройдёт 15\u00a0минут!',
        'Короткая стрелка тоже чуть сдвинулась. Нажми ещё!',
        'Прошло полчаса. Нажми ещё раз!',
        bad.length ? 'До пяти короткая стрелка ещё не дошла!' : 'Посмотри на короткую стрелку. Какое число она уже прошла?',
        'Короткая показывает час, который уже прошла!',
        bad.length ? 'От числа до числа 5\u00a0минут. Считай по пять!' : 'Теперь длинная. Сколько минут она показывает?',
        'Сначала часы, потом минуты: так записывают время.',
      ][at],
      art: `${tap('turn', turning, 'sc-measures-clock', 'Часы: пройдёт 15 минут', pic)}${below(asks ? numbers(asks, bad) : at === 6 ? sum('4:45') : '')}`,
    };
  },
  next(state, act) {
    const to = step(hands, state, act, { 3: 4, 5: 45 }[state.step]);
    return to === undefined ? { ...state, step: state.step + 1 } : to;
  },
};

// ---------- «Сколько прошло»: зайчик бежит с 2:50 до 3:25 двумя прыжками ----------
const HARE = svg(
  '0 0 70 84',
  `<g fill="#c9a27c"><ellipse cx="24" cy="21" rx="8" ry="20"/><ellipse cx="46" cy="21" rx="8" ry="20"/><ellipse cx="35" cy="66" rx="25" ry="18"/><circle cx="35" cy="46" r="20"/></g>
   <g fill="#f5b8c4"><ellipse cx="24" cy="22" rx="3.5" ry="13"/><ellipse cx="46" cy="22" rx="3.5" ry="13"/><path d="M31 50h8l-4 5z"/></g>
   <circle cx="27" cy="43" r="3" fill="${INK}"/><circle cx="43" cy="43" r="3" fill="${INK}"/><ellipse cx="35" cy="70" rx="13" ry="11" fill="#f1e2d0"/>`,
);
const STOPS = [[44, '2:50'], [120, '3:00'], [286, '3:25']]; // место на дороге и время
/** Дорога времени: три отметки, не в одном масштабе; jumps — сколько прыжков сделано. */
const road = jumps => {
  const arcs = [[44, 120, 10], [120, 286, 25]].slice(0, jumps).map(([a, b, n], i) => {
    const mid = (a + b) / 2;
    const top = i ? 26 : 56;
    return `<path d="M${a} 128Q${mid} ${2 * top - 128} ${b} 128" stroke="#6c4cf1" stroke-width="5" fill="none" stroke-dasharray="2 10" stroke-linecap="round"/><rect x="${mid - 27}" y="${top - 18}" width="54" height="36" rx="13" fill="#6c4cf1"/>${label(mid, top + 1, 24, '#fff', `+${n}`)}`;
  });
  return svg(
    '0 0 330 200',
    `<rect width="330" height="200" rx="22" fill="#e1f3ff"/><path d="M0 150h330v28a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#c8eab2"/>
     <path d="M20 148H310" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
     ${STOPS.map(([x, t], i) => `<path d="M${x} 138v20" stroke="${i === 1 ? '#c96a00' : INK}" stroke-width="5" stroke-linecap="round"/><rect x="${x - 31}" y="163" width="62" height="31" rx="10" fill="${i === 1 ? '#ffe3a8' : '#fff'}"/>${label(x, 179, 23, INK, t)}`).join('')}${arcs.join('')}`,
  );
};
const bridge = {
  answer: 35,
  same: ['mea2-09', 'mea2-11'],
  start: () => ({ step: 0, bad: [] }),
  view({ step: at, bad }) {
    const seat = Math.min(at, 2);
    const jumping = at < 2;
    const hare = tap('jump', jumping, 'sc-measures-hare', 'Зайчик: прыгнуть', placed(`stop-${seat}`, HARE), `left:${((100 * STOPS[seat][0]) / 330).toFixed(2)}%`);
    const ask = at === 3;
    return {
      at: at + 1, of: 5, last: at === 4, key: at === 2,
      acts: jumping ? ['jump'] : ask ? free([25, 35, 75], bad) : [],
      go: { 2: 'Дальше', 4: 'К задачам!' }[at] ?? null,
      fly: at === 1 || at === 2 ? { from: `stop-${at - 1}`, to: `stop-${at}` } : null,
      say: [
        'Зайчик бежит с\u00a02:50 до\u00a03:25. Нажми на него!',
        'Прошло 10\u00a0минут, и ровно 3\u00a0часа. Прыгай дальше!',
        'Сначала до целого часа, потом\u00a0— после него!',
        { 75: 'В часе 60\u00a0минут, а не\u00a0100! Сложи прыжки.', 25: 'Это один прыжок. А было два!' }[bad.at(-1)] ?? 'Сколько минут бежал зайчик?',
        'Прыгай через целый час и складывай прыжки!',
      ][at],
      art: `<div class="sc-measures-road">${road(seat)}${hare}</div>${below(ask ? numbers([25, 35, 75], bad) : at === 4 ? sum('10 + 25 = 35') : '')}`,
    };
  },
  next(state, act) {
    const to = step(bridge, state, act, 35);
    return to === undefined ? { ...state, step: state.step + 1 } : to;
  },
};

// ---------- «Дни и недели»: от вторника 10 шагов по кругу из семи дней ----------
const FROG = svg(
  '0 0 70 60',
  `<ellipse cx="35" cy="38" rx="28" ry="19" fill="#4fae4a"/><circle cx="21" cy="17" r="12" fill="#4fae4a"/><circle cx="49" cy="17" r="12" fill="#4fae4a"/><circle cx="21" cy="16" r="7.5" fill="#fff"/><circle cx="49" cy="16" r="7.5" fill="#fff"/>
   <circle cx="22" cy="17" r="4" fill="${INK}"/><circle cx="48" cy="17" r="4" fill="${INK}"/><path d="M20 38c8 9 22 9 30 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
);
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const [TUESDAY, FAR] = [1, 10];
// gone — сколько дней прошло
const week = {
  answer: 'пятница',
  same: ['mea2-16', 'mea2-18'],
  start: () => ({ step: 0, bad: [], gone: 0 }),
  view({ step: at, bad, gone }) {
    const here = (TUESDAY + gone) % 7;
    const walking = at === 0 || at === 3;
    const ask = at === 2;
    const ring = DAYS.map((d, i) => {
      const a = (i / 7) * 2 * Math.PI;
      const place = `left:${(50 + 39 * Math.sin(a)).toFixed(1)}%;top:${(50 - 39 * Math.cos(a)).toFixed(1)}%`;
      const inside = `<b>${d}</b>${i === here ? `<span class="sc-measures-frog">${placed(`day-${gone}`, FROG)}</span>` : ''}`;
      return i === here ? tap('walk', walking, 'sc-measures-day here', 'Лягушонок: следующий день', inside, place) : `<div class="sc-measures-day ${i === TUESDAY ? 'start' : ''}" style="${place}">${inside}</div>`;
    });
    const arrived = gone > 0 && (at === 0 || at === 1 || (at === 3 && gone > 7) || at === 4);
    return {
      at: at + 1, of: 6, last: at === 5, key: at === 1 || at === 4,
      acts: walking ? ['walk'] : ask ? free([2, 3, 4], bad) : [],
      go: { 1: 'Дальше', 4: 'Дальше', 5: 'К задачам!' }[at] ?? null,
      fly: arrived ? { from: `day-${gone - 1}`, to: `day-${gone}` } : null,
      say: [
        'Сегодня вторник. Что будет через 10\u00a0дней? Нажимай на лягушонка!',
        'Прошло 7\u00a0дней\u00a0— и снова вторник!',
        bad.length ? 'Всего 10, а\u00a07 уже прошли. Отними!' : 'Сколько дней осталось пройти?',
        'Верно, ещё\u00a03! Прыгай дальше.',
        'Целые недели можно пропускать: день тот же!',
        'Отними неделю и сосчитай оставшиеся дни.',
      ][at],
      art: `<div class="sc-measures-week"><div class="sc-measures-gone"><b>${gone}</b>${gone === 1 ? 'день' : gone > 1 && gone < 5 ? 'дня' : 'дней'}</div>${ring.join('')}</div>${below(ask ? numbers([2, 3, 4], bad) : at === 5 ? '<div class="scene-sum small">10 − 7 = 3<br>пятница</div>' : '')}`,
    };
  },
  next(state, act) {
    const to = step(week, state, act, 3);
    if (to !== undefined) return to;
    const gone = state.gone + 1;
    return { ...state, gone, step: state.step + (gone === 7 || gone === FAR ? 1 : 0) };
  },
};

// ---------- «Монеты и покупки»: пять монет по 2 рубля и две по 10 ----------
const coin = n =>
  svg('0 0 60 60', n === 2
    ? `<circle cx="30" cy="30" r="24" fill="#dfe5ea" stroke="#8b98a3" stroke-width="3"/><circle cx="30" cy="30" r="19" fill="none" stroke="#8b98a3" stroke-width="1.5"/>${label(30, 31, 25, INK, 2)}`
    : `<circle cx="30" cy="30" r="28" fill="#ffd866" stroke="#b98300" stroke-width="3"/><circle cx="30" cy="30" r="23" fill="none" stroke="#b98300" stroke-width="1.5"/>${label(30, 31, 25, INK, 10)}`);
const PURSES = { red: { n: 2, all: 5, name: 'Красный кошелёк', fill: '#e5575c', dark: '#b2363b' }, blue: { n: 10, all: 2, name: 'Синий кошелёк', fill: '#4a83e6', dark: '#2a59b0' } };
const purse = ({ fill, dark }) => svg('0 0 120 70', `<rect x="6" y="16" width="108" height="50" rx="14" fill="${fill}"/><path d="M6 34c30 12 78 12 108 0" stroke="${dark}" stroke-width="4" fill="none"/><path d="M14 18c10-14 82-14 92 0" stroke="${dark}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="60" cy="41" r="7" fill="#ffd866" stroke="#b98300" stroke-width="2"/>`);
// red, blue — сколько монет выложено
const purses = {
  answer: 20,
  same: ['mea2-23', 'mea2-25'],
  start: () => ({ step: 0, bad: [], red: 0, blue: 0 }),
  view(state) {
    const { step: at, bad } = state;
    const now = { 1: 'red', 2: 'blue' }[at];
    const side = k => {
      const { n, all, name } = PURSES[k];
      const out = state[k];
      const pick = at === 0 && !bad.includes(k);
      const on = pick || now === k;
      // монеты лежат рядом с кошельком: в начале видны все, потом ребёнок по одной перекладывает их в счёт
      const wait = Array.from({ length: all }, (_, i) => `<span>${i < out ? '' : placed(`${k}-in-${i}`, coin(n))}</span>`).join('');
      const laid = Array.from({ length: all }, (_, i) => `<span>${i < out ? placed(`${k}-out-${i}`, coin(n)) : ''}</span>`).join('');
      return `<div class="sc-measures-side">${tap(pick ? `pick:${k}` : 'pull', on, `sc-measures-purse ${at === 0 && !pick ? 'off' : ''}`, pick ? `${name}: здесь денег больше` : `${name}: достать монету`, `${purse(PURSES[k])}<span class="sc-measures-coins">${wait}</span>`)}
        <div class="sc-measures-laid"><span class="sc-measures-coins">${laid}</span><b>${at > 0 ? `${out * n}\u00a0₽` : ''}</b></div></div>`;
    };
    const last = at === 1 && state.red ? ['red', state.red - 1] : at === 2 ? (state.blue ? ['blue', state.blue - 1] : ['red', 4]) : at === 3 ? ['blue', 1] : null;
    return {
      at: at + 1, of: 5, last: at === 4, key: at === 3,
      acts: at === 0 ? ['red', 'blue'].filter(k => !bad.includes(k)).map(k => `pick:${k}`) : now ? ['pull'] : [],
      go: { 3: 'Дальше', 4: 'К задачам!' }[at] ?? null,
      fly: last ? { from: `${last[0]}-in-${last[1]}`, to: `${last[0]}-out-${last[1]}` } : null,
      say: [
        bad.length ? 'Монет тут больше, а рублей? Посмотри на числа!' : 'В каком кошельке больше денег? Нажми на него!',
        'Проверим! Доставай монеты из красного кошелька.',
        'Пять монет\u00a0— 10\u00a0рублей. Теперь синий!',
        'Монет меньше, а денег больше!',
        'Считай рубли, а не монеты.',
      ][at],
      art: `<div class="sc-measures-purses">${side('red')}${side('blue')}</div>`,
    };
  },
  next(state, act) {
    const to = step(purses, state, act);
    if (to !== undefined) return to;
    if (act.startsWith('pick:')) return act === 'pick:blue' ? { ...state, step: 1, bad: [] } : { ...state, bad: ['red'] };
    const k = state.step === 1 ? 'red' : 'blue';
    const n = state[k] + 1;
    return { ...state, [k]: n, step: state.step + (n === PURSES[k].all ? 1 : 0) };
  },
};

// ---------- «Одной меркой»: красная лента 3 дециметра, синяя 25 сантиметров ----------
const roll = (fill, dark) => svg('0 0 90 80', `<path d="M45 70h40" stroke="${fill}" stroke-width="13"/><circle cx="42" cy="40" r="34" fill="${fill}" stroke="${dark}" stroke-width="3"/><circle cx="42" cy="40" r="22" fill="none" stroke="${dark}" stroke-width="3"/><circle cx="42" cy="40" r="9" fill="#fff" stroke="${dark}" stroke-width="3"/>`);
const ROLLS = { red: ['#e5575c', '#b2363b', '3 дм'], blue: ['#4a83e6', '#2a59b0', '25 см'] };
/** Кусок ленты в cm сантиметров: cut — видны отдельные сантиметры. Сантиметр — 10 единиц рисунка. */
const strip = (cm, fill, dark, cut, name) =>
  svg(`0 0 ${cm * 10} 54`, `<rect x="1.5" y="1.5" width="${cm * 10 - 3}" height="51" fill="${fill}" stroke="${dark}" stroke-width="3"/>${cut ? `<path d="${Array.from({ length: cm - 1 }, (_, i) => `M${(i + 1) * 10} 3v${i % 5 === 4 ? 24 : 14}`).join('')}" stroke="#fff" stroke-width="2"/>` : ''}${label(cm * 5, 39, 21, '#fff', name)}`);
// cut — какие дециметры уже разделены на сантиметры
const ribbons = {
  answer: 5,
  same: ['mea2-32', 'mea2-33'],
  start: () => ({ step: 0, bad: [], cut: [] }),
  view({ step: at, bad, cut }) {
    const left = [0, 1, 2].filter(i => !cut.includes(i));
    const rolls = () =>
      `<div class="sc-measures-rolls">${Object.entries(ROLLS).map(([k, [fill, dark, name]]) => tap(`pick:${k}`, !bad.includes(k), `sc-measures-roll ${bad.includes(k) ? 'off' : ''}`, `${k === 'red' ? 'Красная' : 'Синяя'} лента длиннее`, `${roll(fill, dark)}<b>${name}</b>`)).join('')}</div>`;
    const [red, blue] = [ROLLS.red, ROLLS.blue];
    const tapes = () =>
      `<div class="sc-measures-tapes"><div class="sc-measures-red">${[0, 1, 2].map(i => tap(`dm:${i}`, at === 1 && left.includes(i), 'sc-measures-dm', `Дециметр ${i + 1}: разделить на сантиметры`, strip(10, red[0], red[1], cut.includes(i), cut.includes(i) ? '10 см' : '1 дм'))).join('')}</div><div class="sc-measures-blue">${strip(25, blue[0], blue[1], true, '25 см')}</div></div>`;
    return {
      at: at + 1, of: 5, last: at === 4, key: at === 3, fly: null,
      acts: at === 0 ? ['red', 'blue'].filter(k => !bad.includes(k)).map(k => `pick:${k}`) : at === 1 ? left.map(i => `dm:${i}`) : at === 2 ? free([3, 13, 30], bad) : [],
      go: { 3: 'Дальше', 4: 'К задачам!' }[at] ?? null,
      say: [
        bad.length ? '25 больше\u00a03, но мерки разные! Дециметр длиннее.' : 'Какая лента длиннее? Нажми на неё!',
        'Проверим! Нажимай на дециметры: в каждом 10\u00a0сантиметров.',
        bad.length ? 'Сложи: 10, ещё\u00a010 и ещё\u00a010!' : 'Сколько сантиметров в красной ленте?',
        'Мерка одна\u00a0— теперь можно сравнивать!',
        'Сначала одна мерка, потом сравнивай и считай!',
      ][at],
      art: at === 0 ? rolls() : `${tapes()}${below(at === 2 ? numbers([3, 13, 30], bad) : at === 4 ? sum('30 − 25 = 5') : '')}`,
    };
  },
  next(state, act) {
    const to = step(ribbons, state, act, 30);
    if (to !== undefined) return to;
    if (act.startsWith('pick:')) return act === 'pick:red' ? { ...state, step: 1, bad: [] } : { ...state, bad: ['blue'] };
    const cut = [...state.cut, Number(act.slice(3))].sort();
    return { ...state, cut, step: cut.length === 3 ? 2 : 1 };
  },
};

export default {
  'measures-2kl-1': hands,
  'measures-2kl-2': bridge,
  'measures-2kl-3': week,
  'measures-2kl-4': purses,
  'measures-2kl-5': ribbons,
};
