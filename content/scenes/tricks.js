// Сцены раздела «Хитрый счёт». Устройство сцены — в content/scenes.js.

import { EYE, INK, numbers, placed, shine, sum, svg, tap } from './draw.js';

const range = n => Array.from({ length: n }, (_, i) => i);
const label = (x, y, size, fill, text) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="middle" dominant-baseline="central">${text}</text>`;
/** Место под рисунком есть всегда: он не сдвигается, когда появляются карточки или итог. */
const below = inside => `<div class="sc-tricks-below">${inside}</div>`;
const free = (kind, list, bad) => list.map(x => `${kind}:${x}`).filter(act => !bad.includes(act));
/** Карточки с числами; bad — действия, выбранные зря. */
const cards = (list, bad) => numbers(list, bad.filter(x => x.startsWith('num:')).map(x => Number(x.slice(4))));
/** Общие правила шага: кнопка внизу и верный выбор ведут дальше, неверный гаснет. right — верное действие; без него ход делает сама сцена. */
const step = (scene, state, act, right) => {
  const v = scene.view(state);
  if (act === 'go') return v.go && !v.last ? { ...state, step: state.step + 1, bad: [] } : null;
  if (!v.acts.includes(act)) return null;
  if (!right) return undefined;
  return right.includes(act) ? { ...state, step: state.step + 1, bad: [] } : { ...state, bad: [...state.bad, act] };
};

// ---------- «Удобные пары»: 18 + 7 + 2 + 23 яиц в коробках по десять ----------
const egg = (x, y, dark) =>
  `<path d="M${x} ${y - 12}c5.5 0 9.5 7.5 9.5 13S${x + 5.5} ${y + 11} ${x} ${y + 11}s-9.5-4.5-9.5-10S${x - 5.5} ${y - 12} ${x} ${y - 12}z" fill="${dark ? '#d98f5c' : '#fff4e2'}" stroke="${dark ? '#a8602f' : '#d8b98d'}" stroke-width="1.6"/><path d="M${x - 5} ${y - 1}c.5-3 1.5-5 3.5-6.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
/** Яйца, которых не хватает в коробке: в миске и в коробке они лежат одинаково, поэтому перелетают целиком. */
const PILES = {
  2: svg('0 0 48 26', range(2).map(i => egg(12 + 24 * i, 13, true)).join('')),
  7: svg('0 0 96 52', range(8).slice(1).map(i => egg(12 + 24 * (i >> 1), i % 2 ? 39 : 13, true)).join('')),
};
const shut = x =>
  `<rect x="${x + 1}" y="3" width="46" height="56" rx="10" fill="#8fa3bb" stroke="#64788f" stroke-width="2"/><path d="M${x + 9} 12h30M${x + 9} 50h30" stroke="#b6c5d6" stroke-width="5" stroke-linecap="round"/><rect x="${x + 7}" y="19" width="34" height="24" rx="8" fill="#fff"/>${label(x + 24, 32, 20, INK, 10)}`;
/** Коробки ряда: shutN полных закрытых и открытая, в ней яйца на местах seats (номер места: столбец * 2 + ряд). */
const boxes = (shutN, seats) =>
  svg(
    '0 0 236 62',
    `${range(shutN).map(i => shut(104 - 52 * (shutN - i))).join('')}<rect x="105" y="1" width="128" height="60" rx="12" fill="#8fa3bb" stroke="#64788f" stroke-width="2"/>
     <g fill="#5d7088">${range(10).map(i => `<ellipse cx="${121 + 24 * (i >> 1)}" cy="${i % 2 ? 45 : 19}" rx="9.5" ry="10.5"/>`).join('')}</g>${seats.map(i => egg(121 + 24 * (i >> 1), i % 2 ? 44 : 18)).join('')}`,
  );
const ROWS = {
  18: { add: 2, all: 20, picture: boxes(1, [0, 1, 2, 3, 4, 5, 6, 8]) },
  23: { add: 7, all: 30, picture: boxes(2, [0, 1, 2]) },
};
const BASKET = n => svg('0 0 130 40', `<path d="M4 6h122c-1 20-10 32-26 32H30C14 38 5 26 4 6z" fill="#c98a4b" stroke="#8a5528" stroke-width="2"/><path d="M8 15h114" stroke="#8a5528" stroke-width="2" stroke-dasharray="9 5"/><rect x="43" y="7" width="44" height="28" rx="11" fill="#fff"/>${label(65, 22, 25, INK, n)}`);
/** Число примера по цифрам: последнюю можно выделить. */
const figure = (x, n, lit) => {
  const list = String(n).split('');
  return list.map((d, i) => {
    const at = x + 18 * i - 9 * (list.length - 1);
    const on = lit && i === list.length - 1;
    return `${on ? `<rect x="${at - 11}" y="22" width="22" height="32" rx="7" fill="#ffe08a" stroke="#d98e00" stroke-width="2"/>` : ''}${label(at, 39, 31, INK, d)}`;
  }).join('');
};
/** Пример с дугами: first — пара 18 и 2, second — пара 7 и 23; у готовой пары выделены последние цифры. */
const example = (first, second) =>
  svg(
    '0 0 320 80',
    `${first ? `<path d="M46 20C46 6 186 6 186 20" stroke="#6c4cf1" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="132" y="0" width="38" height="22" rx="9" fill="#6c4cf1"/>${label(151, 12, 17, '#fff', 20)}` : ''}
     ${second ? `<path d="M116 59C116 73 268 73 268 59" stroke="#c75b00" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="1 8"/><rect x="205" y="58" width="38" height="22" rx="9" fill="#c75b00"/>${label(224, 70, 17, '#fff', 30)}` : ''}
     ${[[18, 46], [7, 116], [2, 186], [23, 268]].map(([n, x]) => figure(x, n, n === 18 || n === 2 ? first : second)).join('')}${[83, 151, 224].map(x => label(x, 39, 28, '#7a7594', '+')).join('')}`,
  );
// step — номер экрана с нуля; bad — неверные действия этого экрана. Верно: миска 2 к восемнадцати, миска 7 к двадцати трём.
const eggs = {
  answer: 50,
  same: ['trk2-01', 'trk2-06'],
  start: () => ({ step: 0, bad: [] }),
  view({ step: at, bad }) {
    const full = { 18: at >= 1, 23: at >= 3 };
    const picks = { 0: ['egg:7', 'egg:2', 'row:23'], 2: ['egg:7', 'row:18'], 3: ['num:40', 'num:50', 'num:60'] }[at] ?? [];
    const acts = picks.filter(x => !bad.includes(x));
    const goal = { 0: 18, 2: 23 }[at];
    const wrong = bad.at(-1);
    const row = n => {
      const { add, all, picture } = ROWS[n];
      const act = `row:${n}`;
      return tap(
        act, acts.includes(act), `sc-tricks-row ${goal === n ? 'glow' : ''} ${bad.includes(act) ? 'off' : ''}`, `Яйца в коробках: ${full[n] ? all : n}`,
        `<span class="sc-tricks-count"><b>${full[n] ? all : n}</b>${full[n] ? `<small>${n} + ${add}</small>` : ''}</span><span class="sc-tricks-boxes">${picture}${full[n] ? `<span class="sc-tricks-pile in-${n}">${placed(`in-${add}`, PILES[add])}</span>` : ''}</span>`,
      );
    };
    const basket = n => {
      const gone = full[n === 2 ? 18 : 23];
      return tap(
        `egg:${n}`, acts.includes(`egg:${n}`), `sc-tricks-basket ${bad.includes(`egg:${n}`) ? 'off' : ''}`, `Миска: ${n === 2 ? '2 яйца' : '7 яиц'}`,
        `<span class="sc-tricks-heap n${n}">${gone ? '' : placed(`out-${n}`, PILES[n])}</span>${BASKET(n)}`,
      );
    };
    return {
      at: at + 1, of: 5, last: at === 4, key: at === 1, acts,
      go: { 1: 'Дальше', 4: 'К задачам!' }[at] ?? null,
      fly: bad.length ? null : { 1: { from: 'out-2', to: 'in-2' }, 3: { from: 'out-7', to: 'in-7' } }[at] ?? null,
      say: [
        { 'egg:7': 'Пустых мест два, а яиц семь. Пять лишних!', 'row:23': 'Здесь тоже пустые места! Выбери яйца в миске.' }[wrong] ?? 'Сосчитаем все яйца! Чем дополнить\u00a018, чтобы коробки стали полными? Нажми!',
        'Смотри на последние цифры: 8\u00a0и\u00a02\u00a0— это\u00a010!',
        wrong ? '20 и\u00a023\u00a0— это\u00a043, число не круглое.' : 'А какое число подойдёт к\u00a023? Нажми на него!',
        { 'num:40': 'Это 20 и\u00a020. А тут 20 и\u00a030!', 'num:60': 'Это 30 и\u00a030. А тут 20 и\u00a030!' }[wrong] ?? '20 и\u00a030\u00a0— круглые, складывать легко! Сколько всего яиц?',
        'Складывай в любом порядке: сначала пары до круглого числа!',
      ][at],
      art: `<div class="sc-tricks-eggs"><div class="sc-tricks-example">${example(full[18], full[23])}</div>${row(18)}${row(23)}${
        at < 3 ? `<div class="sc-tricks-baskets">${basket(7)}${basket(2)}</div>` : below(at === 3 ? cards([40, 50, 60], bad) : sum('20 + 30 = 50'))
      }</div>`,
    };
  },
  next: (state, act) => step(eggs, state, act, [{ 0: 'egg:2', 2: 'egg:7', 3: 'num:50' }[state.step]]),
};

// ---------- «Длинные суммы»: стопки из 1, 2, 3, 4, 5 и 6 блинов складываются с двух концов ----------
/** Стопка из n блинов; dark — переложенные: видно, что семь — это шесть и один. */
const pancakes = (n, dark) => {
  const [side, top, edge] = dark ? ['#a65f2c', '#c98048', '#70401a'] : ['#e8a548', '#ffd07a', '#a86a1c'];
  const h = 12 * n + 8;
  return svg(
    `0 0 48 ${h}`,
    `${range(n).map(i => `<rect x="2" y="${h - 12 * (i + 1) - 1}" width="44" height="12" rx="6" fill="${side}" stroke="${edge}" stroke-width="1.6"/><path d="M8 ${h - 12 * i - 10}h32" stroke="${top}" stroke-width="3.4" stroke-linecap="round"/>`).join('')}<path d="M18 ${h - 12 * n - 2}l3-5h9l-3 5z" fill="#fff3a6" stroke="#d9b13a" stroke-width="1.4" stroke-linejoin="round"/>`,
  );
};
const PLATE = svg('0 0 48 12', '<path d="M1 2h46c-2 6-8 9-15 9H16C9 11 3 8 1 2z" fill="#7fb8e6" stroke="#4284b8" stroke-width="1.6" stroke-linejoin="round"/>');
/** Числа под тарелками и дуги пар; steps — подписи «+1» и «−1» между соседними числами. */
const pairs = (n, steps, plus) => {
  const x = i => 28 + 56 * i;
  const hop = (from, to, text) => `<path d="M${from} 21H${to}m${to > from ? '-6-5l6 5-6 5' : '6-5l-6 5 6 5'}" stroke="#1f7a4d" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${label((from + to) / 2, 8, 16, '#1f7a4d', text)}`;
  return svg(
    '0 0 336 74',
    `${range(6).map(i => label(x(i), 21, 26, INK, i + 1)).join('')}${plus ? range(5).map(i => label(x(i) + 28, 21, 22, '#7a7594', '+')).join('') : ''}
     ${range(n).map(i => `<path d="M${x(i)} 36C${x(i)} ${[78, 62, 50][i]} ${x(5 - i)} ${[78, 62, 50][i]} ${x(5 - i)} 36" stroke="${['#6c4cf1', '#c75b00', '#1f7a9c'][i]}" stroke-width="4" fill="none" stroke-linecap="round" ${['', 'stroke-dasharray="10 7"', 'stroke-dasharray="1 8"'][i]}/>`).join('')}
     ${steps ? hop(x(0) + 13, x(1) - 17, '+1') + hop(x(5) - 13, x(4) + 17, '−1') : ''}`,
  );
};
// step — номер экрана с нуля; moved — сколько стопок уже переложено
const stacks = {
  answer: 21,
  same: ['trk2-08', 'trk2-10'],
  start: () => ({ step: 0, bad: [] }),
  view({ step: at, bad }) {
    const moved = [0, 1, 2, 2, 3, 3][at];
    const wrong = bad.at(-1);
    const acts = { 0: ['take:1', 'take:6'], 1: free('take', [3, 4, 5], bad), 3: ['take:3', 'take:4'], 4: free('num', [14, 21, 28], bad) }[at] ?? [];
    const column = n => {
      const act = `take:${n}`;
      const gone = n <= moved;
      const extra = 7 - n <= moved ? 7 - n : 0;
      const lifted = at === 1 && n === 2;
      return tap(
        act, acts.includes(act), `sc-tricks-column ${bad.includes(act) ? 'off' : ''} ${lifted ? 'lifted' : ''}`, `Стопка, блинов: ${n}`,
        `${extra ? `<b>7</b>${placed(`on-${extra}`, pancakes(extra, true))}` : ''}${gone ? '' : placed(`stack-${n}`, pancakes(n))}<span class="plate">${PLATE}</span>`,
      );
    };
    return {
      at: at + 1, of: 6, last: at === 5, key: at === 2, acts,
      go: { 2: 'Дальше', 5: 'К задачам!' }[at] ?? null,
      fly: !bad.length && [1, 2, 4].includes(at) ? { from: `stack-${moved}`, to: `on-${moved}` } : null,
      say: [
        'Сколько здесь блинов? Положи самую низкую стопку на самую высокую!',
        { 'take:3': '2 и\u00a03\u00a0— только\u00a05. Ищи стопку повыше!', 'take:4': '2 и\u00a04\u00a0— только\u00a06. Ищи стопку повыше!' }[wrong] ?? 'Вышло\u00a07. Где пара для двойки, чтобы снова вышло\u00a07?',
        'Слева на один больше, справа на один меньше\u00a0— опять\u00a07!',
        'Осталась последняя пара. Сложи и её!',
        { 'num:14': 'Это две стопки. А\u00a0их три!', 'num:28': 'Это четыре стопки. А\u00a0их три!' }[wrong] ?? 'Три стопки по\u00a07! Сколько всего блинов?',
        'Складывай с двух концов: первое с последним, второе с предпоследним!',
      ][at],
      art: `<div class="sc-tricks-table"><div class="sc-tricks-columns">${range(6).map(i => column(i + 1)).join('')}</div>${pairs(moved, at === 2, at === 5)}</div>${below(at === 4 ? cards([14, 21, 28], bad) : at === 5 ? sum('7 + 7 + 7 = 21') : '')}`,
    };
  },
  next: (state, act) => step(stacks, state, act, { 0: ['take:1', 'take:6'], 1: ['take:5'], 3: ['take:3', 'take:4'], 4: ['num:21'] }[state.step] ?? []),
};

// ---------- «Набери сумму»: на пяти камнях 25, а дверь открывают ровно 14 — лишние 3 и 8 ----------
const STONES = [2, 3, 5, 7, 8];
const [NEED, EXTRA] = [14, 11];
const stone = (n, lit) => {
  const odd = STONES.indexOf(n) % 2;
  return svg(
    '0 0 60 56',
    `<path ${odd ? 'transform="matrix(-1 0 0 1 60 0)"' : ''} d="M11 48C3 42 2 24 9 14 17 4 35 2 46 8c11 6 13 19 11 30-2 10-9 14-20 15-11 1-20 0-26-5z" fill="${lit ? '#ffd97a' : '#b4bccb'}" stroke="${lit ? '#b98300' : '#7d879b'}" stroke-width="2.5"/>
     <path d="M15 20c4-6 10-9 17-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".65"/>${label(30, 31, 30, INK, n)}`,
  );
};
const bricks = range(4).flatMap(r => range(7).map(c => `<rect x="${c * 52 - (r % 2 ? 26 : 0) + 2}" y="${r * 28 + 2}" width="48" height="24" rx="6"/>`)).join('');
const torch = x => `<path d="M${x} 74v-26" stroke="#5e321b" stroke-width="8" stroke-linecap="round"/><path d="M${x} 14c9 10 13 16 13 23 0 8-6 12-13 12s-13-4-13-12c0-7 4-13 13-23z" fill="#ff9d2e"/><path d="M${x} 27c5 6 7 9 7 13s-3 7-7 7-7-3-7-7 2-7 7-13z" fill="#ffe27a"/>`;
/** Стена с дверью; над дверью — нужное число. */
const wall = open =>
  svg(
    '0 0 330 114',
    `<rect width="330" height="114" rx="16" fill="#8b86a8"/><g fill="#a29dbd">${bricks}</g>
     <path d="M107 114V58c0-32 26-50 58-50s58 18 58 50v56z" fill="#5d5878"/>
     ${open
       ? `<path d="M117 114V62c0-26 20-42 48-42s48 16 48 42v52z" fill="#ffe9a8"/><path d="M165 60L122 48M165 60l43-12M165 60l-34 46M165 60l34 46" stroke="#fff7d9" stroke-width="9" stroke-linecap="round"/>
          <rect x="138" y="80" width="54" height="28" rx="5" fill="#a8653a" stroke="#5e321b" stroke-width="2.5"/><path d="M138 82c0-17 12-22 27-22s27 5 27 22z" fill="#c07a48" stroke="#5e321b" stroke-width="2.5"/><g fill="#ffc93d" stroke="#c98a00" stroke-width="1.5"><circle cx="150" cy="80" r="7"/><circle cx="163" cy="78" r="7"/><circle cx="177" cy="80" r="7"/></g><path d="M138 84h54" stroke="#5e321b" stroke-width="3"/><rect x="159" y="86" width="12" height="13" rx="3" fill="#ffc93d" stroke="#5e321b" stroke-width="2"/>`
       : `<path d="M117 114V62c0-26 20-42 48-42s48 16 48 42v52z" fill="#a8653a"/><path d="M141 24v90M165 20v94M189 24v90" stroke="#7a4527" stroke-width="3"/><path d="M118 100h94" stroke="#4d4a5e" stroke-width="7"/><circle cx="202" cy="82" r="5" fill="#ffc93d"/>`}
     <path d="M137 26c0-12 12-20 28-20s28 8 28 20c0 14-12 30-28 36-16-6-28-22-28-36z" fill="#fff" stroke="${INK}" stroke-width="3" ${open ? 'transform="translate(82.5 0) scale(.5)"' : ''}/>${open ? label(165, 14, 15, INK, NEED) : label(165, 31, 30, INK, NEED)}
     ${torch(54)}${torch(276)}`,
  );
const total = list => list.reduce((a, b) => a + b, 0);
const insert = (list, n) => [...list, n].sort((a, b) => a - b);
// counted — сосчитанные камни, off — снятые (оба списка по порядку чисел); put — последний ход: ['off' или 'back', камень]
const stones = {
  answer: '3 и 8',
  same: ['trk2-17'],
  start: () => ({ step: 0, bad: [], counted: [], off: [], put: null }),
  view({ step: at, bad, counted, off, put }) {
    const picking = at === 3;
    const both = off.length === 2;
    const left = STONES.filter(n => !off.includes(n));
    const acts =
      at === 0 ? STONES.filter(n => !counted.includes(n)).map(n => `count:${n}`)
      : at === 1 ? free('num', [9, 11, 14], bad)
      : picking ? [...(both ? [] : left.map(n => `off:${n}`)), ...off.map(n => `back:${n}`)] : [];
    const place = n => {
      if (off.includes(n)) return '<div class="sc-tricks-stone hole"></div>';
      const act = at === 0 ? `count:${n}` : `off:${n}`;
      const on = acts.includes(act);
      return tap(act, on, `sc-tricks-stone ${on ? 'can' : ''}`, `Камень ${n}`, placed(`row-${n}`, stone(n, counted.includes(n))));
    };
    const line = [
      `Вместе: ${total(counted)}`, 'Вместе: 25', '25 − 14 = <mark>11</mark>', '25 − 14 = <mark>11</mark>', '2 + 5 + 7 = 14', '25 − 14 = <mark>11</mark>',
    ][at];
    const grass = `<div class="sc-tricks-grass">${range(2).map(i => {
      const n = off[i];
      return n ? tap(`back:${n}`, picking, `sc-tricks-stone ${both && picking ? 'can' : ''}`, `Вернуть камень ${n}`, placed(`grass-${n}`, stone(n))) : '<div class="sc-tricks-stone hole"></div>';
    }).join('')}</div>`;
    return {
      at: at + 1, of: 6, last: at === 5, key: at === 2, acts,
      go: { 2: 'Дальше', 4: 'Дальше', 5: 'К задачам!' }[at] ?? null,
      fly: put && (at === 3 || at === 4) ? (put[0] === 'off' ? { from: `row-${put[1]}`, to: `grass-${put[1]}` } : { from: `grass-${put[1]}`, to: `row-${put[1]}` }) : null,
      say: [
        'Дверь откроется, когда камни вместе дадут ровно\u00a014. Нажимай\u00a0— сосчитаем!',
        { 'num:14': '14 должно остаться! А\u00a0сколько убрать?', 'num:9': '14 и\u00a09\u00a0— только\u00a023. А\u00a0камней на\u00a025!' }[bad.at(-1)] ?? 'Всего\u00a025, а\u00a0нужно\u00a014. Сколько лишнего?',
        'Ищи не то, что останется, а\u00a0лишнее:\u00a011!',
        both ? `${off[1]} и\u00a0${off[0]}\u00a0— это\u00a0${total(off)}, а\u00a0нужно\u00a011. Верни один!` : off.length ? `Снято\u00a0${off[0]}. Какой ещё камень, чтобы вышло\u00a011?` : 'Сними два камня, чтобы вместе было\u00a011!',
        'Дверь открылась! Осталось 2\u00a0+\u00a05\u00a0+\u00a07\u00a0=\u00a014.',
        'Сложи всё, найди лишнее и убери его!',
      ][at],
      art: `<div class="sc-tricks-cave">${wall(at >= 4)}<div class="sc-tricks-stones">${STONES.map(place).join('')}</div><div class="sc-tricks-line">${line}</div>${
        at === 0 || at === 1 ? below(at ? cards([9, 11, 14], bad) : '') : at === 5 ? `<div class="sc-tricks-extra"><span>3 + 8 = 11<em>лишние: 3 и 8</em></span>${grass}</div>` : grass
      }</div>`,
    };
  },
  next(state, act) {
    const to = step(stones, state, act, state.step === 1 ? [`num:${EXTRA}`] : null);
    if (to !== undefined) return to && { ...to, put: null };
    const [kind, x] = act.split(':');
    const n = Number(x);
    if (kind === 'count') {
      const counted = insert(state.counted, n);
      return { ...state, counted, step: counted.length === STONES.length ? 1 : 0 };
    }
    const off = kind === 'off' ? insert(state.off, n) : state.off.filter(k => k !== n);
    return { ...state, off, put: [kind, n], step: off.length === 2 && total(off) === EXTRA ? 4 : 3 };
  },
};

// ---------- «Плюс или минус»: панда в лифте, 5 + 3 и 5 − 3; потом 7 + 8 + 4 + 2, где один плюс стал минусом ----------
const FLOOR = 34;
const floorY = n => 14 + FLOOR * (8 - n);
const LIFT = svg(
  '0 0 56 34',
  `<rect x="1.5" y="1.5" width="53" height="31" rx="6" fill="#fff7e6" stroke="#d43d43" stroke-width="3"/><g fill="${INK}"><circle cx="17" cy="11" r="6"/><circle cx="39" cy="11" r="6"/></g>
   <path d="M28 5c10 0 15 7 15 14 0 5-2 9-5 12H18c-3-3-5-7-5-12C13 12 18 5 28 5z" fill="#fff" stroke="${INK}" stroke-width="1.6"/><g fill="${INK}"><ellipse cx="21.5" cy="18" rx="4.2" ry="5" transform="rotate(24 21.5 18)"/><ellipse cx="34.5" cy="18" rx="4.2" ry="5" transform="rotate(-24 34.5 18)"/><ellipse cx="28" cy="23" rx="2.6" ry="1.8"/></g><circle cx="22" cy="17" r="1.7" fill="#fff"/><circle cx="34" cy="17" r="1.7" fill="#fff"/>`,
);
/** Дом в восемь этажей; downs — сколько раз лифт уже спустился на три. */
const house = (downs, hot) =>
  svg(
    '0 0 184 290',
    `<path d="M4 14L14 2h156l10 12z" fill="#c4553f"/><rect x="6" y="14" width="172" height="${FLOOR * 8}" fill="#ffe7c2"/><rect x="76" y="14" width="58" height="${FLOOR * 8}" fill="#8a84a3"/>
     ${range(8).map(i => {
       const n = i + 1;
       const y = floorY(n);
       return `<path d="M6 ${y + FLOOR}h172" stroke="#e0b880" stroke-width="2"/>${n === 5 ? `<rect x="10" y="${y + 3}" width="26" height="28" rx="8" fill="#6c4cf1"/>` : ''}${label(23, y + 18, 20, n === 5 ? '#fff' : INK, n)}<rect x="44" y="${y + 7}" width="24" height="20" rx="4" fill="${(n * 5) % 3 ? '#a9dcf7' : '#ffdf7a'}" stroke="#c48f55" stroke-width="2"/><path d="M56 ${y + 7}v20" stroke="#c48f55" stroke-width="2"/>`;
     }).join('')}
     ${range(downs).map(i => {
       const [a, b] = [floorY(8 - 3 * i) + 17, floorY(5 - 3 * i) + 17];
       return `<path d="M143 ${a + 3}V${b - 5}m-6-8l6 9 6-9" stroke="${hot ? '#d43d43' : '#a8323a'}" stroke-width="${hot ? 6 : 5}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="147" y="${(a + b) / 2 - 15}" width="34" height="30" rx="10" fill="#d43d43"/>${label(164, (a + b) / 2 + 1, 20, '#fff', '−3')}`;
     }).join('')}`,
  );
const LIFT_AT = [5, 8, 8, 5, 2]; // этаж лифта на экранах с домом
/** Полоски «было 21» и «стало 13»: клетка — единица; split — недостающие восемь показаны двумя четвёрками. */
const bars = split => {
  const C = 15;
  const cells = (from, n, y, fill, line) => range(n).map(i => `<rect x="${3 + C * (from + i)}" y="${y}" width="${C}" height="26" fill="${fill}" stroke="${line}" stroke-width="1.5"/>`).join('');
  const four = (x, fill, line) => `<rect x="${x}" y="98" width="56" height="26" rx="6" fill="${fill}" stroke="${line}" stroke-width="2.5" stroke-dasharray="6 5"/>${label(x + 28, 112, 21, INK, 4)}`;
  return svg(
    '0 0 322 126',
    `<g text-anchor="start">${[['было 21', 12], ['стало 13', 82]].map(([t, y]) => label(3, y, 20, INK, t).replace('middle', 'start')).join('')}</g>${cells(0, 21, 28, '#8fc7f2', '#3f86bd')}${cells(0, 13, 98, '#8fc7f2', '#3f86bd')}
     ${split ? four(3 + C * 13 + 3, '#ffe3de', '#c2443a') + four(3 + C * 17 + 2, '#fff0c9', '#b98300') : `<rect x="${3 + C * 13}" y="98" width="${C * 8}" height="26" rx="4" fill="none" stroke="#c2443a" stroke-width="2.5" stroke-dasharray="6 5"/>`}`,
  );
};
const lift = {
  answer: 4,
  same: ['trk2-24', 'trk2-25', 'trk2-26'],
  start: () => ({ step: 0, bad: [] }),
  view({ step: at, bad }) {
    const riding = [0, 2, 3].includes(at);
    const acts = riding ? ['lift'] : at === 1 ? ['plus'] : at === 5 ? free('n', [8, 4, 2], bad) : [];
    const building = () => {
      const minus = at >= 2;
      const top = ((100 * floorY(LIFT_AT[at])) / 290).toFixed(2);
      const sign = tap('plus', at === 1, `sc-tricks-sign ${minus ? 'minus' : ''} ${at === 2 ? 'flip' : ''}`, 'Плюс: превратить в минус', minus ? '−' : '+');
      const result = { 0: '?', 1: 8, 4: 2 }[at] ?? '?';
      return `<div class="sc-tricks-ride"><div class="sc-tricks-house">${house(Math.max(0, at - 2), at === 4)}${tap('lift', riding, 'sc-tricks-lift', 'Лифт с пандой: поехать', placed(`lift-${at}`, LIFT), `top:${top}%`)}</div>
        <div class="sc-tricks-sums"><div class="sc-tricks-two"><b>5</b>${sign}<b>3</b></div><div class="sc-tricks-two"><b>=</b><b>${result}</b></div>
        <p>${at > 1 ? 'было <b>8</b>' : ''}</p><p>${at === 4 ? 'стало <b>2</b>' : ''}</p></div></div>`;
    };
    const signs = n => `<i class="${at === 6 && n === 4 ? 'minus' : ''}">${at === 6 && n === 4 ? '−' : '+'}</i>`;
    const second = () =>
      `<div class="sc-tricks-long"><div class="sc-tricks-sum"><b>7</b>${[8, 4, 2].map(n => signs(n) + tap(`n:${n}`, acts.includes(`n:${n}`), `sc-tricks-n ${bad.includes(`n:${n}`) ? 'off' : ''} ${at === 6 && n === 4 ? 'hit' : ''}`, `Число ${n}`, n)).join('')}</div>${bars(at === 6)}
        <div class="sc-tricks-half">${at === 6 ? '<span>21 − 13 = 8</span><span>8 = 4 + 4</span>' : ''}</div></div>`;
    return {
      at: at + 1, of: 7, last: at === 6, key: at === 4, acts,
      go: { 4: 'Дальше', 6: 'К задачам!' }[at] ?? null,
      fly: [1, 3, 4].includes(at) ? { from: `lift-${at - 1}`, to: `lift-${at}` } : null,
      say: [
        '5\u00a0+\u00a03: панда едет вверх. Нажми на лифт!',
        'Теперь нажми на плюс: он станет минусом!',
        'Плюса больше нет\u00a0— вернись на пятый этаж!',
        'А теперь минус: ещё на\u00a03 вниз!',
        'Два раза вниз: не\u00a0прибавили и\u00a0ещё отняли!',
        { 'n:8': 'Тогда станет меньше на\u00a016. А\u00a0стало\u00a0— на\u00a08!', 'n:2': 'Тогда станет меньше на\u00a04. А\u00a0стало\u00a0— на\u00a08!' }[bad.at(-1)] ?? 'Было\u00a021, стало\u00a013. Перед каким числом минус? Нажми!',
        'Минус забирает число два раза! Ищи половину.',
      ][at],
      art: at < 5 ? building() : second(),
    };
  },
  next: (state, act) => step(lift, state, act, [['lift'], ['plus'], ['lift'], ['lift'], [], ['n:4']][state.step] ?? []),
};

// ---------- «Числовые машины»: барсук идёт назад через ворота «вдвое» и «+4», было 6 каштанов, стало 20 ----------
const BADGER = svg(
  '0 0 76 84',
  `<path d="M54 72c8 3 16 0 18-7 1-4-3-6-6-3-3 3-6 4-10 2z" fill="#8f93a0"/><ellipse cx="36" cy="66" rx="23" ry="17" fill="#8f93a0"/><ellipse cx="36" cy="70" rx="13" ry="12" fill="#3d3a4a"/>
   <circle cx="14" cy="17" r="8" fill="#3d3a4a"/><circle cx="58" cy="17" r="8" fill="#3d3a4a"/><circle cx="14" cy="17" r="4" fill="#fff"/><circle cx="58" cy="17" r="4" fill="#fff"/>
   <path d="M36 8c17 0 28 11 28 25 0 13-13 24-28 24S8 46 8 33C8 19 19 8 36 8z" fill="#fff" stroke="#c9c6d3" stroke-width="1.6"/>
   <path d="M20 12c5-2 9-3 12-3 0 12-2 28-9 41-6-2-11-6-13-11-2-10 3-20 10-27zM52 12c-5-2-9-3-12-3 0 12 2 28 9 41 6-2 11-6 13-11 2-10-3-20-10-27z" fill="#3d3a4a"/>
   <circle cx="22" cy="33" r="5" fill="#fff"/><circle cx="50" cy="33" r="5" fill="#fff"/>${EYE(22.6, 33, 3.4)}${EYE(49.4, 33, 3.4)}
   <ellipse cx="36" cy="43" rx="5" ry="3.8" fill="${INK}"/><path d="M36 46v3M30 50c3 3 9 3 12 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
);
const nut = `<path d="M14 2c5 3 12 6 12 13 0 7-6 11-12 11S2 22 2 15C2 8 9 5 14 2z" fill="#8a4b22" stroke="#5c2f12" stroke-width="1.6"/><path d="M5 20c5 5 13 5 18 0-5-3-13-3-18 0z" fill="#e3c39b"/><path d="M8 13c1-3 2-4 4-5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/>`;
const NUT = svg('0 0 28 28', nut);
/** Поднос на десять каштанов: TEN перелетает целиком, с TRAY каштаны берут по одному. */
const onTray = inside => svg('0 0 150 66', `<rect x="1" y="1" width="148" height="64" rx="14" fill="#f3dcb8" stroke="#b98a4e" stroke-width="2"/>${range(10).map(i => `<g transform="translate(${6 + 27.6 * (i % 5)} ${i > 4 ? 35 : 4})">${inside}</g>`).join('')}`);
const TEN = onTray(nut);
const TRAY = onTray('<circle cx="14" cy="15" r="10" fill="#e2c293"/>');
const gate = (x, text, fill, dark, hot) =>
  `<path d="M${x - 30} 122V70c0-20 12-30 30-30s30 10 30 30v52h-13V72c0-10-6-16-17-16s-17 6-17 16v50z" fill="${fill}" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/><rect x="${x - 38}" y="16" width="76" height="32" rx="12" fill="${hot ? '#ffe08a' : '#fff'}" stroke="${hot ? '#d98e00' : dark}" stroke-width="${hot ? 4 : 2.5}"/>${label(x, 33, text.length > 3 ? 21 : 25, INK, text)}`;
const ROAD_X = { home: 36, plus: 100, middle: 165, twice: 230, end: 296 }; // места на дороге в рисунке 330 × 168
const plate = (x, text, hot) => `<rect x="${x - 25}" y="133" width="50" height="32" rx="11" fill="${text === '?' ? '#ffe3a8' : '#fff'}" stroke="${hot ? '#d98e00' : '#9fc58a'}" stroke-width="${hot ? 4 : 2}"/>${label(x, 150, 24, INK, text)}`;
/** Дорога: hot — ворота, о которых сейчас речь. */
const road = (home, middle, here, hot) =>
  svg(
    '0 0 330 168',
    `<rect width="330" height="168" rx="20" fill="#e1f3ff"/><path d="M0 114h330v34a20 20 0 0 1-20 20H20a20 20 0 0 1-20-20z" fill="#c8eab2"/><path d="M12 122H318" stroke="#e8cf9c" stroke-width="13" stroke-linecap="round"/>
     <path d="M10 116V72l26-24 26 24v44z" fill="#ffd9a0" stroke="#a8653a" stroke-width="2.5" stroke-linejoin="round"/><path d="M3 76l33-32 33 32" stroke="#c4553f" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 116V92c0-12 20-12 20 0v24z" fill="#8a5230"/>
     ${gate(ROAD_X.plus, '+4', '#7cc7ee', '#2f7fae', hot === 'plus')}${gate(ROAD_X.twice, 'вдвое', '#f2a6c4', '#b3487a', hot === 'twice')}
     ${plate(ROAD_X.home, home, here === 'home')}${middle ? plate(ROAD_X.middle, middle, here === 'middle') : ''}${plate(ROAD_X.end, 20, here === 'end')}`,
  );
/** Вся цепочка: сверху — вперёд, снизу — назад. */
const CHAIN = svg(
  '0 0 330 112',
  `${[[34, 6], [165, 10], [296, 20]].map(([x, n]) => `<circle cx="${x}" cy="56" r="27" fill="#fff" stroke="${INK}" stroke-width="3"/>${label(x, 57, 28, INK, n)}`).join('')}
   ${[[34, 165, '+4', '−4'], [165, 296, 'вдвое', 'половина']].map(([a, b, on, back]) => `<path d="M${a + 24} 36Q${(a + b) / 2} 14 ${b - 25} 35m-11-7l11 7-12 4" stroke="#8b86a3" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${label((a + b) / 2, 12, 19, '#6a6583', on)}<path d="M${b - 24} 76Q${(a + b) / 2} 98 ${a + 25} 77m11 7l-11-7 12-4" stroke="#d43d43" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${label((a + b) / 2, 102, 19, '#b32930', back)}`).join('')}`,
);
// gone — сколько каштанов отдано воротам «+4»
const gates = {
  answer: 6,
  same: ['trk2-32', 'trk2-34'],
  start: () => ({ step: 0, bad: [], gone: 0 }),
  view({ step: at, bad, gone }) {
    const last = at === 5;
    const acts = { 0: ['back'], 1: free('num', [10, 18, 40], bad), 3: ['give'], 4: ['forward'] }[at] ?? [];
    const spot = ['end', 'twice', 'middle', 'middle', 'home', 'end'][at];
    const from = [null, 'end', 'twice', null, 'middle', 'home'][at];
    const walked = from && !bad.length ? `--from:${(((ROAD_X[from] - ROAD_X[spot]) / 74) * 100).toFixed(0)}%` : '';
    const wrong = bad.at(-1);
    const badger = tap(
      at === 4 ? 'forward' : 'back', at === 0 || at === 4, `sc-tricks-badger ${spot === 'twice' ? 'behind' : ''} ${walked ? 'walked' : ''}`, at === 4 ? 'Барсук: идти вперёд' : 'Барсук: идти назад', BADGER,
      `left:${((100 * ROAD_X[spot]) / 330).toFixed(2)}%;${walked}`,
    );
    const taken = !last && at >= 2 ? `<span class="sc-tricks-taken ten">${placed('gate-ten', TEN)}</span>` : '';
    const four = last ? '' : `<span class="sc-tricks-taken four">${range(gone).map(i => `<i>${placed(`gate-${i}`, NUT)}</i>`).join('')}</span>`;
    const left = 10 - gone;
    // первый поднос: последние четыре каштана — кучка-кнопка, они улетают по одному
    const tray = `${TRAY}${range(left).map(i => `<i style="left:${((600 + 2760 * (i % 5)) / 150).toFixed(2)}%;top:${i > 4 ? 53.03 : 6.06}%">${placed(`nut-${i}`, NUT)}</i>`).join('')}`;
    const trays = `<div class="sc-tricks-trays">${tap('give', at === 3, 'sc-tricks-mine', 'Каштаны: отдать один', tray)}${at < 2 ? `<div class="sc-tricks-mine">${placed('ten', TEN)}</div>` : '<div class="sc-tricks-mine gone"></div>'}</div>`;
    return {
      at: at + 1, of: 6, last, key: at === 2, acts,
      go: { 2: 'Дальше', 5: 'К задачам!' }[at] ?? null,
      fly: at === 2 ? { from: 'ten', to: 'gate-ten' } : gone && (at === 3 || at === 4) ? { from: `nut-${left}`, to: `gate-${gone - 1}` } : null,
      say: [
        'Волшебные ворота добавили барсуку каштанов. Сколько было сначала? Веди его назад!',
        { 'num:18': 'Вдвое\u00a0— это не на\u00a02! Раздели пополам.', 'num:40': 'До ворот каштанов было меньше, а\u00a0не больше!' }[wrong] ?? 'Эти ворота сделали вдвое больше. Сколько было до них?',
        'Назад всё наоборот: было вдвое больше\u00a0— теперь половина!',
        'Эти ворота прибавили\u00a04. Отдай каштаны обратно!',
        'Дома было\u00a06! Проверим: веди барсука вперёд.',
        'Иди с конца и\u00a0делай всё наоборот!',
      ][at],
      art: `<div class="sc-tricks-road">${road(at >= 4 ? 6 : '?', at < 2 ? '' : at === 3 ? left : 10, spot, { 1: 'twice', 2: 'twice', 3: 'plus' }[at])}${taken}${four}${badger}</div><div class="sc-tricks-bottom">${last ? CHAIN : trays + below(at === 1 ? cards([10, 18, 40], bad) : '')}</div>`,
    };
  },
  next(state, act) {
    const to = step(gates, state, act, { 0: ['back'], 1: ['num:10'], 4: ['forward'] }[state.step]);
    if (to !== undefined) return to;
    const gone = state.gone + 1;
    return { ...state, gone, step: gone === 4 ? 4 : 3 };
  },
};

export default {
  'tricks-2kl-1': eggs,
  'tricks-2kl-2': stacks,
  'tricks-2kl-3': stones,
  'tricks-2kl-4': lift,
  'tricks-2kl-5': gates,
};
