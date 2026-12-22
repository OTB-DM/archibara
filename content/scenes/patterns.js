// Сцены раздела «Закономерности и циклы». Устройство сцены — в content/scenes.js.

import { placed, sum, svg } from './draw.js';

const INK = '#272042';
/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside, style = '') =>
  on ? `<button class="${cls}" data-act="${act}" aria-label="${label}" style="${style}">${inside}</button>` : `<div class="${cls}" style="${style}">${inside}</div>`;
const label = (x, y, size, fill, text, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="${anchor}">${text}</text>`;

// ---------- «Найди правило»: кролик прыгает 5, 7, 10, 14 и дальше на 19 ----------
// step — номер экрана с нуля; out — прибавки, выбранные зря; told — верная прибавка уже на дуге: все три ребёнок
// видит до главной реплики, она закрывает рисунок.
const RABBIT = svg(
  '0 0 70 84',
  `<g fill="#a9a3b8"><ellipse cx="24" cy="21" rx="8" ry="20"/><ellipse cx="46" cy="21" rx="8" ry="20"/><ellipse cx="35" cy="66" rx="25" ry="18"/><circle cx="35" cy="46" r="20"/></g>
   <g fill="#f5b8c4"><ellipse cx="24" cy="22" rx="3.5" ry="13"/><ellipse cx="46" cy="22" rx="3.5" ry="13"/><path d="M31 50h8l-4 5z"/></g>
   <circle cx="27" cy="43" r="3" fill="${INK}"/><circle cx="43" cy="43" r="3" fill="${INK}"/><ellipse cx="35" cy="70" rx="13" ry="11" fill="#dedae8"/>`,
);
const STOPS = [5, 7, 10, 14, 19];
const JUMPS = [2, 3, 4, 5];
const PEAKS = [90, 72, 54, 36]; // чем больше прибавка, тем выше дуга
const [W, H, TOP] = [330, 232, 176]; // поле и верх кочек
const middle = i => 33 + 66 * i;
/** Прибавка на дуге и на карточке — один рисунок: карточка перелетает на дугу. */
const chip = n =>
  svg('0 0 60 44', `<rect x="1" y="1" width="58" height="42" rx="15" fill="${n ? '#6c4cf1' : '#ffb323'}"/>${label(30, 32, 28, n ? '#fff' : INK, n ? `+${n}` : '?')}`);
/** Поляна: кочки с числами и дуги прыжков. known — сколько чисел видно, arcs — сколько дуг. */
const meadow = (known, arcs) =>
  svg(
    `0 0 ${W} ${H}`,
    `<rect width="${W}" height="${H}" rx="22" fill="#e1f3ff"/><g fill="#fff"><ellipse cx="62" cy="34" rx="26" ry="10"/><ellipse cx="78" cy="26" rx="17" ry="11"/></g>
     <path d="M0 186c60-14 110-6 165-2s120 8 165-6v32a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#c8eab2"/>
     ${JUMPS.slice(0, arcs).map((_, i) => `<path d="M${middle(i)} ${TOP}Q${middle(i) + 33} ${2 * PEAKS[i] - TOP} ${middle(i + 1)} ${TOP}" stroke="#a996f7" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="1 9"/>`).join('')}
     ${STOPS.map((n, i) => {
       const x = middle(i);
       return `<path d="M${x - 30} 216c1-30 15-42 30-42s29 12 30 42z" fill="#5fb04c"/><path d="M${x - 20} 190c4-8 11-11 20-11" stroke="#9bd787" stroke-width="4" fill="none" stroke-linecap="round"/>
         <rect x="${x - 21}" y="190" width="42" height="33" rx="11" fill="${i < known ? '#fff' : '#ffe9b8'}"/>${label(x, 215, 25, INK, i < known ? n : '?')}`;
     }).join('')}`,
  );
const hops = {
  answer: 19,
  same: ['pat-01', 'pat-03'],
  start: () => ({ step: 0, out: [], told: false }),
  view({ step, out, told }) {
    const seat = step === 7 ? 4 : Math.min(step, 3);
    const right = step < 5 ? 4 : 5; // верная прибавка на карточках
    const ask = (step === 3 && !told) || step === 5;
    const free = ask ? [right - 1, right, right + 1].filter(n => !out.includes(n)) : [];
    const jumping = step < 3 || step === 6;
    const arcs = step < 5 ? seat : 4;
    const signs = JUMPS.slice(0, arcs).map((n, i) => {
      const hidden = ask && i === arcs - 1;
      return `<span class="sc-patterns-jump" style="left:${20 * (i + 1)}%;top:${(100 * PEAKS[i]) / H}%">${placed(`jump-${i}`, chip(hidden ? 0 : n))}</span>`;
    });
    const rabbit = tap('hop', jumping, 'sc-patterns-rabbit', 'Кролик: прыгнуть', placed(`stop-${seat}`, RABBIT), `left:${20 * seat + 10}%`);
    const cards = step < 3 || step === 7 ? [] : [right - 1, right, right + 1].map(n =>
      !ask && n === right
        ? '<div class="sc-patterns-card empty"></div>'
        : tap(`add:${n}`, free.includes(n), `sc-patterns-card ${free.includes(n) ? '' : 'off'}`, `Плюс ${n}`, placed(`card-${n}`, chip(n))),
    );
    const wrong = out.at(-1);
    const fly =
      step === 0 || step === 4 || out.length ? null
      : step === 3 && told ? { from: 'card-4', to: 'jump-2' }
      : step === 5 ? null
      : step === 6 ? { from: 'card-5', to: 'jump-3' }
      : { from: `stop-${seat - 1}`, to: `stop-${seat}` };
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 4, fly,
      acts: jumping ? ['hop'] : free.map(n => `add:${n}`),
      go: told || step === 4 ? 'Дальше' : step === 7 ? 'К задачам!' : null,
      say: [
        'Кролик прыгает по числам. Нажми на него!',
        'С 5 на 7 — плюс 2. Ещё прыжок!',
        'Теперь плюс 3. И ещё прыжок!',
        told ? 'Верно, плюс 4! Посмотри на все прыжки.' : wrong ? `10 + ${wrong} = ${10 + wrong}. А кролик на\u00a014!` : 'С 10 на 14 — сколько прибавили?',
        'Вот правило: каждый прыжок на 1 больше прошлого!',
        wrong === 4 ? 'Плюс 4 уже был. Следующий прыжок больше!' : wrong ? 'Слишком много! Прыжок растёт только на один.' : 'Какой прыжок будет дальше?',
        'Верно, плюс 5! Нажми на кролика.',
        'Сравнивай числа рядом — и найдёшь правило ряда.',
      ][step],
      art: `<div class="sc-patterns-meadow">${meadow(step === 7 ? 5 : 4, arcs)}${signs.join('')}${rabbit}</div>
        <div class="sc-patterns-cards">${step === 7 ? sum('14 + 5 = 19') : cards.join('')}</div>`,
    };
  },
  next(state, act) {
    const { step, out } = state;
    const v = hops.view(state);
    if (act === 'go') return v.go && !v.last ? { step: step + 1, out: [], told: false } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'hop') return { ...state, step: step + 1 };
    const n = Number(act.slice(4));
    if (n !== (step === 3 ? 4 : 5)) return { ...state, out: [...out, n] };
    return step === 3 ? { step, out: [], told: true } : { step: 6, out: [], told: false };
  },
};

// ---------- «Группы и круги»: торт из 11 слоёв, группа — шоколад, крем, ягоды ----------
// step — номер экрана с нуля; groups — сколько групп лежит; singles — сколько слоёв положено по одному;
// out — слои, выбранные зря; told — торт готов, его видно до главной реплики.
const LAYERS = [
  { name: 'шоколад', text: '#fff', fill: '#7d4a33', edge: '#5e321b', trim: (w, y, h) => `<g fill="#b98463">${[0.12, 0.3, 0.52, 0.71, 0.9].map((x, i) => `<rect x="${w * x}" y="${y + h * (i % 2 ? 0.62 : 0.22)}" width="7" height="3" rx="1.5"/>`).join('')}</g>` },
  { name: 'крем', text: INK, fill: '#fff0cc', edge: '#e3bf7c', trim: (w, y, h) => `<path d="M6 ${y + h * 0.66}q${w / 16 - 1.5} ${h * 0.22} ${w / 8 - 3} 0${`t${w / 8 - 1.3} 0`.repeat(7)}" stroke="#f3d79c" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
  { name: 'ягоды', text: '#fff', fill: '#e2507a', edge: '#b52c57', trim: (w, y, h) => `<g fill="#b52c57">${[0.09, 0.26, 0.44, 0.62, 0.78, 0.92].map((x, i) => `<circle cx="${w * x}" cy="${y + h * (i % 2 ? 0.7 : 0.3)}" r="3"/>`).join('')}</g>` },
];
/** Слой торта: полоса с украшением или, на образце справа, с номером в группе и названием. */
const band = (k, w, y, h, named) => {
  const { name, text, fill, edge, trim } = LAYERS[k];
  return `<rect x="1.5" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="${h / 3}" fill="${fill}" stroke="${edge}" stroke-width="2"/>${named ? label(14, y + h / 2 + 6, 17, text, `${k + 1}`, 'start') + label(34, y + h / 2 + 6, 17, text, name, 'start') : trim(w, y, h)}`;
};
const wide = picture => picture.replace('<svg ', '<svg preserveAspectRatio="none" '); // ширина коробки зависит от экрана
const PIECE = LAYERS.map((_, k) => wide(svg('0 0 150 24', band(k, 150, 0, 24))));
const BLOCK = wide(svg('0 0 150 72', LAYERS.map((_, k) => band(k, 150, 48 - 24 * k, 24)).join('')));
const NAMED = LAYERS.map((_, k) => svg('0 0 130 38', band(k, 130, 0, 38, true)));
const GROUP = svg('0 0 130 114', LAYERS.map((_, k) => band(k, 130, 76 - 38 * k, 38, true)).join(''));
const CHERRY = svg('0 0 40 24', `<path d="M21 9c2-5 5-7 10-8" stroke="#4c8f3a" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="20" cy="15" r="8.5" fill="#d3223f"/><path d="M15 13c1-3 3-4 5-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`);
const FLOORS = 11;
/** Место в коробке: ряды считаются снизу, их двенадцать — последний торчит над коробкой. */
const rows = (n, size = 1) => `grid-row:${14 - n - size}/span ${size}`;
const cake = {
  answer: 'крем',
  same: ['pat-04', 'pat-05', 'pat-06', 'pat-13', 'pat-14', 'pat-15'],
  start: () => ({ step: 0, groups: 0, singles: 0, out: [], told: false }),
  view({ step, groups, singles, out, told }) {
    const over = step === 3; // четвёртая группа лежит и торчит
    const last = step === 7;
    const height = 3 * groups + singles + (over ? 3 : 0);
    const picking = step === 5 && !told;
    const pull = step === 1 || step === 2;
    const free = picking ? [0, 1, 2].filter(k => !out.includes(k)) : [];
    const slots = Array.from({ length: FLOORS - Math.min(height, FLOORS) }, (_, i) => FLOORS - i).map(
      n => `<span class="sc-patterns-slot ${step === 4 ? 'glow' : ''}" style="${rows(n)}">${n === FLOORS && step < 4 ? '?' : ''}</span>`,
    );
    const blocks = Array.from({ length: groups }, (_, k) => `<span class="sc-patterns-block" style="${rows(3 * k + 1, 3)}">${placed(`block-${k}`, BLOCK)}</span>`);
    const tops = Array.from({ length: singles }, (_, k) => `<span class="sc-patterns-block ${step === 6 || (last && k) ? 'glow' : ''}" style="${rows(10 + k)}">${placed(`layer-${k}`, PIECE[k])}</span>`);
    const extra = over ? `${tap('off', true, 'sc-patterns-block', 'Снять верхнюю группу', placed('block-3', BLOCK), rows(10, 3))}<span class="sc-patterns-over" style="${rows(12)}"></span>` : '';
    const scale = last
      ? [[1, 3], [4, 3], [7, 3], [10, 2]].map(([n, size]) => `<span class="sc-patterns-brace" style="${rows(n, size)}">${size}</span>`)
      : Array.from({ length: over ? 12 : FLOORS }, (_, i) => i + 1).map(n => `<span class="sc-patterns-floor ${n > 11 ? 'bad' : n === height ? 'now' : n < height ? 'full' : ''}" style="${rows(n)}">${n}</span>`);
    const side = last
      ? `<span class="sc-patterns-top">крем</span><div class="sc-patterns-total">3 + 3 + 3 + 2<br>= 11</div>`
      : step === 5
        ? [2, 1, 0].map(k => tap(`layer:${k}`, free.includes(k), `sc-patterns-layer ${picking && !free.includes(k) ? 'off' : ''}`, `Слой: ${LAYERS[k].name}`, placed(`pick-${k}`, NAMED[k]))).join('')
        : over
          ? '<div class="sc-patterns-group empty"></div>'
          : tap('group', pull, 'sc-patterns-group', 'Группа из трёх слоёв: положить', `${placed('group', GROUP)}${step === 6 ? '<span class="sc-patterns-second"></span>' : ''}`);
    const wrong = out.at(-1);
    return {
      at: step + 1, of: 8, last, key: step === 4 || step === 6,
      acts: over ? ['off'] : pull ? ['group'] : free.map(k => `layer:${k}`),
      fly:
        over ? { from: 'group', to: 'block-3' }
        : step === 4 ? { from: 'block-3', to: 'group' }
        : pull && groups ? { from: 'group', to: `block-${groups - 1}` }
        : step === 5 && singles && !out.length ? { from: `pick-${singles - 1}`, to: `layer-${singles - 1}` }
        : null,
      go: told ? 'Почему крем?' : ({ 0: 'Соберём!', 4: 'Дальше', 6: 'Дальше', 7: 'К задачам!' }[step] ?? null),
      say: [
        'Соберём торт из\u00a011 слоёв. Какой слой будет верхним?',
        ['Группа — три слоя. Нажми на неё!', 'Три слоя. Группа повторяется — клади ещё!', 'Шесть слоёв. Клади ещё группу!'][groups],
        'Уже девять. Влезет ещё группа? Проверь!',
        'Не влезла, торчит! Нажми и сними её.',
        'Влезли три группы — 9\u00a0слоёв. Осталось два!',
        told ? 'Крем! Торт готов до самого верха.'
        : singles ? (wrong === undefined ? 'Верно! А какой одиннадцатый?' : wrong ? 'Рано! Ягоды в группе третьи.' : 'Шоколад уже есть. Что идёт за ним?')
        : wrong ? 'Группа всегда начинается с шоколада!' : 'Клади по одному слою. Какой десятый?',
        'Осталось два слоя, значит, верхний — второй в группе!',
        'Сосчитай целые группы и смотри, сколько осталось.',
      ][step],
      art: `<div class="sc-patterns-cake"><div class="sc-patterns-box"><span class="sc-patterns-walls"></span>${scale.join('')}${slots.join('')}${blocks.join('')}${tops.join('')}${extra}${
        height === FLOORS ? `<span class="sc-patterns-block" style="${rows(12)}">${CHERRY}</span>` : ''
      }</div><div class="sc-patterns-side">${side}</div></div>`,
    };
  },
  next(state, act) {
    const { step, groups, singles, out } = state;
    const v = cake.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1, told: false } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'off' || step === 2) return { ...state, step: step + 1 };
    if (act === 'group') return { ...state, step: groups === 2 ? 2 : 1, groups: groups + 1 };
    const k = Number(act.slice(6));
    return k === singles ? { ...state, singles: singles + 1, out: [], told: singles === 1 } : { ...state, out: [...out, k] };
  },
};

// ---------- «Задачи со звёздочкой»: пингвин в шапке четвёртый с начала и второй с конца ----------
// step — номер экрана с нуля; front, back — скольких уже посчитали с начала и с конца; out — у кого искали второй
// номер зря; off — какой номер пингвина в шапке убрали.
const penguin = hat =>
  svg(
    '2 0 66 108',
    `<path d="M20 100c-7 0-12 3-12 6h24c0-4-5-6-12-6zM50 100c-7 0-12 2-12 6h24c0-3-5-6-12-6z" fill="#f08a3c"/>
     <path d="M12 62C3 70 1 82 4 90c7-2 12-9 13-17zM58 62c9 8 11 20 8 28-7-2-12-9-13-17z" fill="#2b3152"/>
     <path d="M35 22c15 0 21 11 21 23 0 6 6 15 6 32 0 18-11 26-27 26S8 95 8 77c0-17 6-26 6-32 0-12 6-23 21-23z" fill="#3a4270"/>
     <path d="M35 60c12 0 18 8 18 20s-7 20-18 20-18-8-18-20 6-20 18-20z" fill="#fff"/>
     <path d="M35 40c4-6 15-5 15 5 0 9-8 14-15 14s-15-5-15-14c0-10 11-11 15-5z" fill="#fff"/>
     <circle cx="28" cy="44" r="3" fill="${INK}"/><circle cx="42" cy="44" r="3" fill="${INK}"/><path d="M29 50h12l-6 8z" fill="#f9a13a"/>
     ${hat ? '<path d="M14 33c0-16 9-24 21-24s21 8 21 24z" fill="#e5484d"/><path d="M30 10c-3 7-4 15-4 22M41 10c3 7 4 15 4 22" stroke="#c2363c" stroke-width="2.5" fill="none"/><rect x="10" y="28" width="50" height="10" rx="5" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/><circle cx="35" cy="8" r="7" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/>' : ''}`,
  );
const BIRDS = 5;
const HERO = 3;
const ARROW = { front: 'M2 8h24M19 2l7 6-7 6', back: 'M28 8H4M11 2L4 8l7 6' };
const way = (side, word) =>
  `<span class="sc-patterns-way ${side}">${side === 'front' ? word : ''}${svg('0 0 30 16', `<path d="${ARROW[side]}" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)}${side === 'back' ? word : ''}</span>`;
const queue = {
  answer: 5,
  same: ['pat-18', 'pat-26'],
  start: () => ({ step: 0, front: 0, back: 0, out: [], off: null }),
  view({ step, front, back, out, off }) {
    const next = step === 0 ? front : step === 1 ? BIRDS - 1 - back : null; // кого считают сейчас
    const free = step === 3 ? [0, 1, 2, 3, 4].filter(i => !out.includes(i)) : next === null ? [] : [next];
    const badge = (i, side) => {
      const n = side === 'front' ? i + 1 : BIRDS - i;
      const there = n <= (side === 'front' ? front : back) && !(i === HERO && off === side);
      const name = `Убрать номер ${n} — с ${side === 'front' ? 'начала' : 'конца'}`;
      return `<span class="sc-patterns-spot">${there ? tap(`off:${side}`, step === 5 && i === HERO, `sc-patterns-mark ${side}`, name, n) : ''}</span>`;
    };
    const birds = Array.from({ length: BIRDS }, (_, i) => {
      const cls = `sc-patterns-bird ${step === 4 && i === HERO ? 'glow' : ''} ${out.includes(i) ? 'off' : ''}`;
      return `<div class="sc-patterns-column">${badge(i, 'front')}${tap(`bird:${i}`, free.includes(i), cls, i === HERO ? 'Пингвин в шапке' : `Пингвин ${i + 1}`, penguin(i === HERO))}${badge(i, 'back')}</div>`;
    });
    const total = step < 3 ? '' : step === 6 ? '4 + 2 − 1 = 5' : '4 + 2 = 6';
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 4, fly: null,
      acts: step === 5 ? ['off:front', 'off:back'] : free.map(i => `bird:${i}`),
      go: { 2: 'Сложим!', 4: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      say: [
        ['Какой по счёту пингвин в шапке? Считай с начала!', 'Первый. Дальше!', 'Второй. Дальше!', 'Третий. Дальше!'][front],
        back ? 'Первый с конца. Дальше!' : 'С начала он четвёртый. Теперь считай с конца!',
        'А с конца он второй. Сложим оба числа!',
        out.length ? 'У него один номер. Ищи, у кого два!' : 'Вышло 6, а пингвинов 5! Кого посчитали дважды?',
        'Пингвина в шапке посчитали два раза!',
        'Убери лишний номер: нажми на него!',
        'Кого-то посчитали дважды? Вычти один!',
      ][step],
      art: `<div class="sc-patterns-ice">${way('front', 'начало')}<div class="sc-patterns-line">${birds.join('')}</div>${way('back', 'конец')}</div><div class="sc-patterns-cards">${total ? sum(total) : ''}</div>`,
    };
  },
  next(state, act) {
    const { step, front, back, out } = state;
    const v = queue.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1 } : null;
    if (!v.acts.includes(act)) return null;
    if (step === 0) return { ...state, front: front + 1, step: front + 1 > HERO ? 1 : 0 };
    if (step === 1) return { ...state, back: back + 1, step: back ? 2 : 1 };
    if (step === 5) return { ...state, off: act.slice(4), step: 6 };
    const i = Number(act.slice(5));
    return i === HERO ? { ...state, step: 4, out: [] } : { ...state, out: [...out, i].sort() };
  },
};

export default {
  'patterns-1': hops,
  'patterns-2': cake,
  'patterns-3': queue,
};
