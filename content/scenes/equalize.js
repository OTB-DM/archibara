// Сцены раздела «Части и уравнивание». Устройство сцены — в content/scenes.js.
// Общее в состоянии: step — номер экрана с нуля; bad — неверные нажатия этого экрана по порядку; now — что переместили
// последним нажатием (по нему строится перелёт), после других действий — null.

import { EYE, INK, numbers, placed, shine, sum, svg, tap } from './draw.js';

/** Число не отрывается от своего слова, а тире и знаки — от того, что перед ними. */
const tie = say => say.replace(/(\d|[+−=]) (?=\S)/g, '$1\u00a0').replace(/ (?=[+−=—])/g, '\u00a0');
const range = n => Array.from({ length: n }, (_, i) => i);
const add = (list, x) => [...list, x].sort((a, b) => a - b);
/** Рисунок сцены: сверху картина, снизу место под карточки или итог — одной высоты на всех экранах. */
const board = (kind, picture, more = '') => `<div class="sc-equalize ${kind}"><div class="sc-equalize-top">${picture}</div><div class="sc-equalize-more">${more}</div></div>`;
const lines = (list, small) => `<div class="scene-sum sc-equalize-lines ${small ? 'small' : ''}">${list.map(x => `<span>${tie(x)}</span>`).join('')}</div>`;
const free = (list, bad) => list.filter(n => !bad.includes(n)).map(n => `num:${n}`);

const on = state => ({ ...state, step: state.step + 1, bad: [], now: null });
/** Общие правила: нижняя кнопка — следующий экран; неверное число гаснет, верное ведёт дальше. undefined — решает сама сцена. */
const usual = (v, state, act, right) => {
  if (act === 'go') return v.go && !v.last ? on(state) : null;
  if (!v.acts.includes(act)) return null;
  if (!act.startsWith('num:')) return undefined;
  const n = Number(act.slice(4));
  return n === right ? on(state) : { ...state, now: null, bad: [...state.bad, n] };
};

// ---------- «На сколько больше»: у хомяков вместе 13 семечек, у рыжего на 3 больше ----------
const EACH = 5; // поровну у каждого
const EXTRA = 3;
const seed = fill =>
  svg(
    '0 0 40 52',
    `<path d="M20 2c9 10 15 21 15 31 0 11-7 17-15 17S5 44 5 33C5 23 11 12 20 2z" fill="${fill}"/><path d="M20 11v31M12.5 23c-2 5-2 10-1 15M27.5 23c2 5 2 10 1 15" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" opacity=".9"/>`,
  );
const SEED = seed('#4a4368');
const SPARE = seed('#d9731a'); // лишнее семечко
/** Хомяк: чем больше семечек за щеками, тем они толще. */
const hamster = ([fur, dark, light], seeds) => {
  const r = 7 + seeds * 2.7;
  const cheek = x => `<circle cx="${x}" cy="76" r="${r.toFixed(1)}" fill="${light}" stroke="${dark}" stroke-width="2.5"/>`;
  return svg(
    '0 0 130 122',
    `<ellipse cx="65" cy="104" rx="37" ry="17" fill="${dark}"/><g fill="${dark}"><circle cx="33" cy="21" r="14"/><circle cx="97" cy="21" r="14"/></g><g fill="#f5b8c4"><circle cx="34" cy="23" r="7.5"/><circle cx="96" cy="23" r="7.5"/></g>
     <ellipse cx="65" cy="56" rx="43" ry="42" fill="${fur}"/><path d="M65 15c8 0 11 13 11 24s-4 17-11 17-11-6-11-17 3-24 11-24z" fill="${light}"/>
     ${cheek(31)}${cheek(99)}<path d="M22 72L8 69M22 79L8 82M108 72l14-3M108 79l14 3" stroke="${dark}" stroke-width="2" stroke-linecap="round"/>
     ${EYE(46, 45, 5.4)}${EYE(84, 45, 5.4)}<path d="M59 60h12l-6 7z" fill="#d4576b"/><path d="M65 67v4M58 72c2 3 5 3 7-1 2 4 5 4 7 1" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
     <path d="M60.5 76h9v7a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z" fill="#fff" stroke="#cfc9e0" stroke-width="1.5"/><g fill="${light}" stroke="${dark}" stroke-width="2"><ellipse cx="51" cy="105" rx="9" ry="7"/><ellipse cx="79" cy="105" rx="9" ry="7"/></g>`,
  );
};
const RED = ['#ef9a4a', '#c06a22', '#ffe3bd'];
const GREY = ['#a9a7bd', '#77748f', '#e8e6f2'];

// out — сколько лишних семечек уже достали; back — какие из них вернули
const hamsters = {
  answer: 8,
  same: ['eq2-04', 'eq2-05', 'eq2-06'],
  start: () => ({ step: 0, out: 0, back: [], bad: [], now: null }),
  view({ step, out, back, bad, now }) {
    const extra = EXTRA - out + back.length; // лишние за щекой у рыжего
    const known = step >= 4;
    const last = step === 6;
    const can = { red: step === 1, grey: step === 1 && !out && !bad.length };
    const one = (id, name, fur, seeds) =>
      tap(
        id, can[id], `sc-equalize-hamster ${bad.includes(id) ? 'off' : ''}`, `${name} хомяк`,
        `<span class="sc-equalize-face">${hamster(fur, seeds)}${id === 'red' ? `<i class="sc-equalize-cheek ${step === 4 && now ? 'gulp' : ''}">${placed('cheek', SPARE)}</i>` : ''}</span><b>${name}: ${known ? seeds : '?'}</b>`,
      );
    const shelf = range(EXTRA).map(i => {
      const here = i < out && !back.includes(i);
      return tap(`seed:${i}`, here && step === 4, `sc-equalize-seed ${here ? '' : 'empty'}`, `Вернуть семечко ${i + 1} рыжему`, here ? placed(`shelf-${i}`, SPARE) : '');
    });
    const row = (name, fur, spare) => `<div class="sc-equalize-row"><span class="who" role="img" aria-label="${name}">${hamster(fur, EACH)}</span>${range(EACH).map(() => `<span>${SEED}</span>`).join('')}${range(spare).map(() => `<span class="spare">${SPARE}</span>`).join('')}</div>`;
    return {
      at: step + 1, of: 7, last, key: step === 2 || step === 5,
      say: tie([
        'У хомяков вместе 13 семечек. У рыжего на 3 больше.',
        bad.length ? 'У серого лишних нет! Нажми на рыжего.' : ['Достань лишние семечки! За чьей они щекой?', 'Одно есть! Достань ещё.', 'И ещё одно!'][out],
        'Лишних больше нет — у хомяков стало поровну!',
        { 4: '4 + 4 = 8. А осталось 10!', 10: '10 — это у двоих вместе. Раздели поровну!' }[bad.at(-1)] ?? 'Осталось 10 на двоих. Сколько у каждого?',
        'Верно, по 5! Верни рыжему лишние семечки.',
        '5 и ещё 3 лишних — у рыжего 8!',
        'Убери лишнее, раздели поровну, потом верни лишнее!',
      ][step]),
      go: { 0: 'Сколько у рыжего?', 2: 'Дальше', 5: 'Проверим!', 6: 'К задачам!' }[step] ?? null,
      acts: [...Object.keys(can).filter(k => can[k]), ...(step === 3 ? free([4, 5, 10], bad) : []), ...(step === 4 ? range(EXTRA).filter(i => !back.includes(i)).map(i => `seed:${i}`) : [])],
      fly: now === null ? null : now === 'out' ? { from: 'cheek', to: `shelf-${out - 1}` } : { from: `shelf-${now}`, to: 'cheek' },
      art: last
        ? board('hamsters', row('Рыжий хомяк', RED, EXTRA) + row('Серый хомяк', GREY, 0), lines(['5 + 3 = 8']) + '<div class="sc-equalize-note">8 + 5 = 13</div>')
        : board(
            'hamsters',
            `<div class="sc-equalize-tags"><b class="sc-equalize-tag">вместе: ${2 * EACH + extra}</b><b class="sc-equalize-tag ${extra ? 'extra' : 'even'}">${extra ? `у рыжего на ${extra} больше` : 'поровну'}</b></div>
             <div class="sc-equalize-pair">${one('red', 'Рыжий', RED, EACH + extra)}${one('grey', 'Серый', GREY, EACH)}</div><div class="sc-equalize-shelf">${shelf.join('')}</div>`,
            step === 3 ? numbers([4, 5, 10], bad) : '',
          ),
    };
  },
  next(state, act) {
    const v = hamsters.view(state);
    const after = usual(v, state, act, EACH);
    if (after !== undefined) return after;
    if (act === 'grey') return { ...state, bad: ['grey'], now: null };
    if (act === 'red') return { ...(state.out + 1 === EXTRA ? on(state) : state), out: state.out + 1, bad: [], now: 'out' };
    const i = Number(act.slice(5));
    const back = add(state.back, i);
    return { ...(back.length === EXTRA ? on(state) : state), back, now: i };
  },
};

// ---------- «Поровну»: наверху 7 бабочек, внизу 3 ----------
const BASE = 3; // синие: по столько на каждой ветке
const OVER = 4; // оранжевые: лишние, летают только они
/** Синяя бабочка — с белыми кружками, оранжевая — с тёмной каймой и полосками: их не спутать и без цвета. */
const butterfly = spare => {
  const [wing, edge] = spare ? ['#ff9a3d', '#8a3f12'] : ['#6fb1f5', '#3f7fe8'];
  const marks = spare
    ? `<path d="M8 6l8 8M4 12l10 5M38 6l-8 8M42 12l-10 5M12 33l6-6M34 33l-6-6" stroke="${edge}" stroke-width="2.4" stroke-linecap="round"/>`
    : '<g fill="#fff"><circle cx="10" cy="11" r="3.4"/><circle cx="36" cy="11" r="3.4"/><circle cx="14" cy="31" r="2.4"/><circle cx="32" cy="31" r="2.4"/></g>';
  return svg(
    '0 0 46 42',
    `<g fill="${wing}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"><path d="M23 21C19 5 5 0 2 7s3 17 21 16z"/><path d="M23 21C27 5 41 0 44 7s-3 17-21 16z"/><path d="M23 22C12 21 5 27 8 34s13 6 15-8z"/><path d="M23 22c11-1 18 5 15 12s-13 6-15-8z"/></g>${marks}
     <path d="M23 13v22" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M22 12c-1-5-3-8-6-9M24 12c1-5 3-8 6-9" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  );
};
const [BLUE_FLY, ORANGE_FLY] = [butterfly(false), butterfly(true)];
const TWIG = svg(
  '0 0 320 26',
  `<path d="M4 12c60-7 110 6 170 1s100-7 142-1" stroke="#8a5530" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M120 13c6 6 12 8 20 8M236 11c8 5 13 8 24 7" stroke="#8a5530" stroke-width="4" fill="none" stroke-linecap="round"/>
   <g fill="#5fb35a"><path d="M138 21c4-6 13-7 19-2-5 6-14 7-19 2z"/><path d="M258 18c4-6 13-6 19-1-5 6-14 6-19 1z"/><path d="M40 12c3 7 11 10 18 7-2-7-11-11-18-7z"/></g>`,
);

// down — сколько оранжевых сейчас внизу; now — куда полетела последняя: down или up
const butterflies = {
  answer: 2,
  same: ['eq2-07', 'eq2-08'],
  start: () => ({ step: 0, down: 0, bad: [], now: null }),
  view({ step, down, bad, now }) {
    const up = OVER - down;
    const diff = up - down; // лишние: больше нуля — наверху, меньше — внизу
    const can = { up: [0, 1, 3].includes(step), down: step === 4 || (step === 0 && !bad.length) };
    const branch = (id, name, orange, over) => {
      const n = BASE + orange;
      const places = range(BASE + OVER).map(i => `<span class="${i >= n - over && i < n ? 'over' : ''} ${step === 5 && i >= BASE && i < n ? 'glow' : ''}">${i < n ? placed(`${id}-${i}`, i < BASE ? BLUE_FLY : ORANGE_FLY) : ''}</span>`);
      return tap(id, can[id], `sc-equalize-branch ${step === 0 && bad.includes(id) ? 'off' : ''}`, `${name}, бабочек: ${n}`, `<span class="sc-equalize-flies">${places.join('')}<b>${n}</b></span>${TWIG}`);
    };
    const mark = (here, n) => `<div class="sc-equalize-mark">${here ? `<b class="sc-equalize-tag ${n ? 'extra' : 'even'}">${n ? `лишних: ${n}` : 'поровну'}</b>` : ''}</div>`;
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 5,
      say: tie([
        bad.length ? 'Внизу и так меньше! Нажми на верхнюю.' : 'Наверху 7 бабочек, внизу 3. Сделай поровну! Нажимай на ветку.',
        'Наверху на одну меньше, внизу на одну больше. Ещё!',
        'Поровну! Лишних было 4, а перелетели только две.',
        down === 2 ? 'А если перелетят все четыре? Проверь!' : 'И ещё одна!',
        down === 4 ? 'Теперь лишние внизу! Верни двух обратно.' : 'И ещё одну!',
        'Половина лишних перелетела, половина осталась!',
        { 2: 'Двух хватило, когда лишних было 4. А теперь 100!', 100: 'Перелетят все — и лишние окажутся внизу!' }[bad.at(-1)] ?? 'А если лишних 100? Сколько должно перелететь?',
        'Переложи половину лишних — станет поровну!',
      ][step]),
      go: { 2: 'Дальше', 5: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      acts: [...Object.keys(can).filter(k => can[k]), ...(step === 6 ? free([2, 50, 100], bad) : [])],
      fly: now === 'down' ? { from: `up-${BASE + up}`, to: `down-${BASE + down - 1}` } : now === 'up' ? { from: `down-${BASE + down}`, to: `up-${BASE + up - 1}` } : null,
      art: board(
        'butterflies',
        mark(diff >= 0, diff) + branch('up', 'Верхняя ветка', up, Math.max(diff, 0)) + branch('down', 'Нижняя ветка', down, Math.max(-diff, 0)) + mark(diff < 0, -diff),
        step === 6 ? numbers([2, 50, 100], bad) : step === 7 ? lines(['лишних 4 — переложи 2', 'лишних 100 — переложи 50'], true) : '',
      ),
    };
  },
  next(state, act) {
    const { step, down } = state;
    const after = usual(butterflies.view(state), state, act, 50);
    if (after !== undefined) return after;
    if (act === 'down' && step === 0) return { ...state, bad: ['down'] };
    const to = act === 'up' ? down + 1 : down - 1;
    const done = step < 2 || to === (step === 3 ? OVER : OVER / 2);
    return { ...(done ? on(state) : state), down: to, now: act === 'up' ? 'down' : 'up' };
  },
};

// ---------- «Весы и значки»: синий + красный = 11, синий + синий + красный = 14 ----------
const [IN_BLUE, IN_RED] = [3, 8];
const digit = n => `<circle cx="35" cy="46" r="18" fill="#fff"/><text x="35" y="47" font-size="29" font-weight="900" fill="${INK}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
/** Синий подарок — квадратный с бантом, красный — круглый в горошек; открытый — без крышки, видно число. */
const GIFT = {
  blue: n =>
    svg(
      '0 0 70 70',
      n
        ? `<path d="M10 18l44-13 4 11-45 13z" fill="#6ba0f2" stroke="#2453ad" stroke-width="2.5" stroke-linejoin="round"/><rect x="7" y="26" width="56" height="41" rx="6" fill="#3f7fe8" stroke="#2453ad" stroke-width="2.5"/>${digit(n)}`
        : `<rect x="7" y="28" width="56" height="39" rx="6" fill="#3f7fe8" stroke="#2453ad" stroke-width="2.5"/><rect x="3" y="18" width="64" height="15" rx="5" fill="#6ba0f2" stroke="#2453ad" stroke-width="2.5"/><path d="M30 19h10v47H30z" fill="#ffd76a"/>
           <path d="M35 18C27 3 13 2 13 10s12 9 22 8zM35 18C43 3 57 2 57 10s-12 9-22 8z" fill="#ffd76a" stroke="#d98e00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="35" cy="17" r="4.5" fill="#ffb323"/>`,
    ),
  red: n =>
    svg(
      '0 0 70 70',
      n
        ? `<ellipse cx="33" cy="12" rx="27" ry="8" transform="rotate(-14 33 12)" fill="#ff8a8d" stroke="#a92c33" stroke-width="2.5"/><path d="M6 30v26c0 7 13 12 29 12s29-5 29-12V30z" fill="#e5484d" stroke="#a92c33" stroke-width="2.5"/><ellipse cx="35" cy="30" rx="29" ry="7" fill="#a92c33"/>${digit(n)}`
        : `<path d="M8 26v30c0 7 12 12 27 12s27-5 27-12V26z" fill="#e5484d" stroke="#a92c33" stroke-width="2.5"/><g fill="#fff"><circle cx="18" cy="45" r="4.5"/><circle cx="35" cy="52" r="4.5"/><circle cx="52" cy="45" r="4.5"/><circle cx="26" cy="60" r="3.5"/><circle cx="45" cy="61" r="3.5"/></g>
           <path d="M4 18v8c0 7 14 12 31 12s31-5 31-12v-8z" fill="#ff8a8d" stroke="#a92c33" stroke-width="2.5"/><ellipse cx="35" cy="18" rx="31" ry="11" fill="#ff8a8d" stroke="#a92c33" stroke-width="2.5"/><circle cx="35" cy="14" r="6" fill="#fff" stroke="#a92c33" stroke-width="2.5"/>`,
    ),
};

// pair — какая из двух нижних синих нашла пару, red — красная нашла; open — какие синие открыли сами: 0 — внизу, 1 — наверху
const gifts = {
  answer: 8,
  same: ['eq2-17'],
  start: () => ({ step: 0, pair: null, red: false, open: [], bad: [], now: null }),
  view({ step, pair, red, open, bad }) {
    const pairing = step === 1;
    const opening = step === 4;
    const paired = step >= 1 && step <= 3; // пары бледные, пока ищем лишний
    const other = pairing && pair !== null; // вторая синяя пары не найдёт
    const cell = (act, kind, name, { can = false, value = 0, faded = false, glow = false, off = false }) =>
      tap(act, can, `sc-equalize-gift ${faded ? 'faded' : ''} ${glow ? 'glow' : ''} ${off ? 'off' : ''}`, `${name}${value ? `, внутри ${value}` : ''}`, GIFT[kind](value));
    const upOpen = step > 4 || (opening && open.includes(1));
    const lowOpen = i => step > 4 || (opening && (i !== pair || open.includes(0)));
    const redOpen = step === 6 ? IN_RED : 0;
    const redTap = { can: opening && !bad.length, value: redOpen, off: opening && bad.length > 0 };
    const upper =
      `<span></span><i></i>${cell('up:blue', 'blue', 'Синий подарок наверху', { can: opening && !upOpen, value: upOpen ? IN_BLUE : 0, faded: paired && pair !== null })}<i>+</i>` +
      `${cell('up:red', 'red', 'Красный подарок наверху', { ...redTap, faded: paired && red })}<i>=</i><b class="${step === 3 ? 'glow' : ''}">${IN_BLUE + IN_RED}</b>`;
    const blue = i =>
      cell(`low:${i}`, 'blue', `Синий подарок внизу, ${i ? 'второй' : 'первый'}`, {
        can: (pairing && pair !== i && !(other && bad.length)) || (opening && !lowOpen(i)),
        value: lowOpen(i) ? IN_BLUE : 0,
        faded: paired && pair === i,
        glow: (step === 2 || step === 3) && pair !== i,
      });
    const lower =
      `${blue(0)}<i>+</i>${blue(1)}<i>+</i>${cell('low:red', 'red', 'Красный подарок внизу', pairing ? { can: !red, faded: red } : { ...redTap, faded: paired })}<i>=</i>` +
      `<b class="${step === 3 ? 'glow' : ''}">${2 * IN_BLUE + IN_RED}</b>`;
    // ленточки между парами: середины столбцов — в долях сетки (стили .sc-equalize-line)
    const ribbon = (from, to, color) => `<path d="M${from} 0C${from} 22 ${to} 12 ${to} 34" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="1 9"/>`;
    const links = paired ? (pair === null ? '' : ribbon(104, pair ? 104 : 28, '#2453ad')) + (red ? ribbon(180, 180, '#a92c33') : '') : '';
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2,
      say: tie([
        'В одинаковых подарках — одинаковые числа. Сравни строчки!',
        bad.length ? 'Наверху синий только один, и пара у него есть!' : 'Найди внизу такие же подарки, как наверху!',
        'Лишний — только один синий. Вот вся разница!',
        { 4: '11 + 4 = 15. А стало 14!', 14: '14 — это вся нижняя строчка!' }[bad.at(-1)] ?? 'Было 11, стало 14. Какое число в лишнем?',
        bad.length ? 'Про красный мы ещё не знаем. Открой синие!' : 'Верно, 3! Значит, в каждом синем 3. Открой их!',
        { 7: '3 + 7 = 10. А нужно 11!', 14: 'Вместе только 11. Убери из них 3!' }[bad.at(-1)] ?? '3 и красный — вместе 11. Что в красном?',
        'Сравни строчки и найди лишнее. Узнал число — подставь его!',
      ][step]),
      go: { 0: 'Сравним!', 2: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: [
        ...(pairing ? [...[0, 1].filter(i => pair !== i && !(other && bad.length)).map(i => `low:${i}`), ...(red ? [] : ['low:red'])] : []),
        ...(opening ? [...(upOpen ? [] : ['up:blue']), ...(open.includes(0) ? [] : [`low:${pair}`]), ...(bad.length ? [] : ['up:red', 'low:red'])] : []),
        ...(step === 3 ? free([3, 4, 14], bad) : []),
        ...(step === 5 ? free([7, 8, 14], bad) : []),
      ],
      fly: null,
      art: board(
        'gifts',
        `<div class="sc-equalize-line">${upper}</div>${svg('0 0 278 34', links)}<div class="sc-equalize-line">${lower}</div>`,
        step === 3 ? numbers([3, 4, 14], bad) : step === 5 ? numbers([7, 8, 14], bad) : step === 6 ? lines(['3 + 8 = 11', '3 + 3 + 8 = 14']) : '',
      ),
    };
  },
  next(state, act) {
    const { step, pair, open } = state;
    const after = usual(gifts.view(state), state, act, step === 3 ? IN_BLUE : IN_RED);
    if (after !== undefined) return after;
    if (step === 1) {
      if (act !== 'low:red' && pair !== null) return { ...state, bad: ['blue'] };
      const found = act === 'low:red' ? { ...state, red: true } : { ...state, pair: Number(act.slice(4)) };
      return found.red && found.pair !== null ? on(found) : { ...found, bad: [] };
    }
    if (act.endsWith(':red')) return { ...state, bad: ['red'] };
    const opened = { ...state, bad: [], open: add(open, act === 'up:blue' ? 1 : 0) };
    return opened.open.length === 2 ? on(opened) : opened;
  },
};

// ---------- «Части»: 10 пончиков, великану вчетверо больше, чем гному ----------
const GNOME = svg(
  '0 0 80 104',
  `<path d="M22 92h16v11H18c0-6 1-11 4-11zM42 92h16c3 0 4 5 4 11H42z" fill="#5e321b"/><path d="M19 68c2-11 10-15 21-15s19 4 21 15l5 26H14z" fill="#2f86d9"/>
   <path d="M20 70C10 74 8 82 10 88M60 70c10 4 12 12 10 18" stroke="#2368ac" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="10" cy="89" r="6" fill="#ffd9b8"/><circle cx="70" cy="89" r="6" fill="#ffd9b8"/>
   <rect x="16" y="82" width="48" height="6" fill="#5e321b"/><rect x="35" y="80" width="10" height="10" rx="2.5" fill="#ffb323"/>
   <circle cx="40" cy="45" r="18" fill="#ffd9b8"/><path d="M21 44c-2 22 7 38 19 38s21-16 19-38c-3 8-9 11-19 11s-16-3-19-11z" fill="#fff" stroke="#dcd7ec" stroke-width="1.5"/>
   <path d="M17 38C20 22 33 9 47 2c3 11 12 22 16 36-13 6-33 6-46 0z" fill="#e5484d"/><path d="M17 38c13 6 33 6 46 0" stroke="#b52f36" stroke-width="4" fill="none" stroke-linecap="round"/>
   ${EYE(33, 47, 3)}${EYE(47, 47, 3)}<ellipse cx="40" cy="53" rx="6" ry="5" fill="#f5a98a"/>`,
);
const GIANT = svg(
  '-6 0 132 150',
  `<path d="M34 128h21v21H26c0-12 3-21 8-21zM65 128h21c5 0 8 9 8 21H65z" fill="#5e321b"/><path d="M27 82C12 88 5 102 7 118M93 82c15 6 22 20 20 36" stroke="#14885a" stroke-width="19" fill="none" stroke-linecap="round"/>
   <circle cx="7" cy="122" r="11" fill="#ffcf9f"/><circle cx="113" cy="122" r="11" fill="#ffcf9f"/><path d="M23 84c4-15 18-21 37-21s33 6 37 21l7 48H16z" fill="#1fa971"/>
   <rect x="17" y="110" width="86" height="10" fill="#5e321b"/><rect x="51" y="107" width="18" height="16" rx="3.5" fill="#ffb323"/><path d="M60 66v40" stroke="#14885a" stroke-width="3"/>
   <circle cx="29" cy="40" r="7" fill="#f2b98a"/><circle cx="91" cy="40" r="7" fill="#f2b98a"/><ellipse cx="60" cy="39" rx="31" ry="32" fill="#ffcf9f"/>
   <path d="M27 38C22 12 40 1 60 1s38 11 33 37c-4-11-9-17-15-20-9 7-29 9-39 4-5 4-9 9-12 16z" fill="#b5561f"/>
   ${EYE(48, 39, 4)}${EYE(72, 39, 4)}<ellipse cx="60" cy="47" rx="7" ry="5.5" fill="#f2a878"/><path d="M46 57c8 8 20 8 28 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M42 31c4-3 8-3 11-1M67 30c3-2 7-2 11 1" stroke="#8a3f12" stroke-width="3" fill="none" stroke-linecap="round"/>`,
);
const DONUT = svg(
  '0 0 44 44',
  `<path fill-rule="evenodd" d="M22 2a20 20 0 1 0 .01 0zM22 16a6 6 0 1 1-.01 0z" fill="#d1904a"/><path fill-rule="evenodd" d="M22 4c4 0 6 2 9 3s5 3 6 6 3 6 2 9-1 6-3 9-6 4-8 5-6 2-9 1-6-2-9-4-4-6-5-9 0-6 1-9 4-6 7-8 6-3 9-3zM22 14a8 8 0 1 1-.01 0z" fill="#f47fa9"/>
   <path d="M13 13l3 2M28 9l-2 3M35 19l-3 1M33 29l-3-2M20 35l1-3M10 25l3-1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
);
const PLATE = svg('0 0 90 34', '<ellipse cx="45" cy="18" rx="43" ry="14" fill="#fff" stroke="#9fb4de" stroke-width="3"/><ellipse cx="45" cy="16" rx="28" ry="8" fill="#e6edfa"/>');
const PARTS = 5;
const IN_PART = 2;
const DONUTS = PARTS * IN_PART;

// plates — сколько пончиков на каждой тарелке, первая — гнома; now — на какую положили последним
const feast = {
  answer: 8,
  same: ['eq2-19', 'eq2-20'],
  start: () => ({ step: 0, plates: [0, 0, 0, 0, 0], bad: [], now: null }),
  view({ step, plates, bad, now }) {
    const taken = plates.reduce((a, b) => a + b, 0);
    const few = Math.min(...plates);
    const last = step === 5;
    // после неверного нажатия тарелки, где больше, не нажимаются до следующего пончика
    const can = i => step === 3 && (!bad.length || plates[i] === few);
    const donuts = i => `<span class="sc-equalize-on">${range(IN_PART).map(k => `<span>${k < plates[i] ? placed(`plate-${i}-${k}`, DONUT) : ''}</span>`).join('')}</span>`;
    const plate = i =>
      tap(`plate:${i}`, can(i), `sc-equalize-plate ${step === 2 ? 'glow' : ''} ${step === 3 && !can(i) ? 'off' : ''}`, `${i ? `Тарелка великана ${i}` : 'Тарелка гнома'}, пончиков: ${plates[i]}`, donuts(i) + PLATE);
    const tray = `<div class="sc-equalize-tray">${range(DONUTS).map(k => `<span>${k < taken ? '' : placed(`tray-${k}`, DONUT)}</span>`).join('')}</div>`;
    const row = (name, picture, list, n) => `<div class="sc-equalize-share"><span class="who" role="img" aria-label="${name}">${picture}</span>${list.map(plate).join('')}<b>${n}</b></div>`;
    return {
      at: step + 1, of: 6, last, key: step === 2, once: true,
      say: tie([
        'Великан и гном делят 10 пончиков. Великану — вчетверо больше.',
        { 3: 'Это втрое больше. А нужно вчетверо!', 5: 'Это впятеро больше. А нужно вчетверо!' }[bad.at(-1)] ?? 'У гнома одна тарелка. Сколько таких тарелок великану?',
        'Вчетверо больше — это 4 такие части. А всего 5!',
        bad.length ? 'Тут уже больше. Клади, где меньше!' : taken < PARTS ? 'Раздай пончики поровну: нажимай на тарелки!' : taken === PARTS ? 'Всем по одному! Осталось 5 — клади ещё.' : 'Клади ещё, чтобы стало поровну!',
        { 6: 'Это на 4 больше. А нужно вчетверо!', 10: '10 — это все пончики вместе!' }[bad.at(-1)] ?? 'В одной части 2 пончика. Сколько у великана?',
        'Меньшее — одна часть. Сосчитай все части и раздели!',
      ][step]),
      go: { 0: 'Как разделить?', 2: 'Дальше', 5: 'К задачам!' }[step] ?? null,
      acts: [...range(PARTS).filter(can).map(i => `plate:${i}`), ...(step === 1 ? free([3, 4, 5], bad) : []), ...(step === 4 ? free([6, 8, 10], bad) : [])],
      fly: now === null ? null : { from: `tray-${taken - 1}`, to: `plate-${now}-${plates[now] - 1}` },
      art: last
        ? board('feast', row('Гном', GNOME, [0], IN_PART) + row('Великан', GIANT, [1, 2, 3, 4], (PARTS - 1) * IN_PART), lines(['5 частей — 10 пончиков', '1 часть — 2 пончика'], true))
        : board(
            'feast',
            `<div class="sc-equalize-folk"><span class="gnome">${GNOME}</span>${tray}<span class="giant">${GIANT}</span></div>
             <div class="sc-equalize-plates"><div>${step ? plate(0) : ''}</div><div>${step > 1 ? [1, 2, 3, 4].map(plate).join('') : ''}</div></div>`,
            step === 1 ? numbers([3, 4, 5], bad) : step === 4 ? numbers([6, 8, 10], bad) : '',
          ),
    };
  },
  next(state, act) {
    const { step, plates } = state;
    const after = usual(feast.view(state), state, act, step === 1 ? PARTS - 1 : (PARTS - 1) * IN_PART);
    if (after !== undefined) return after;
    const i = Number(act.slice(6));
    if (plates[i] > Math.min(...plates)) return { ...state, bad: ['plate'], now: null };
    const laid = plates.map((n, k) => n + (k === i));
    return { ...(laid.every(n => n === IN_PART) ? on(state) : state), plates: laid, bad: [], now: i };
  },
};

// ---------- «Задачи со звёздочкой»: 5 двуногих и трёхногих чудиков, 14 сапог ----------
const boot = x => `<g transform="translate(${x} 0)"><path d="M6 6h15v17c6 1 10 5 10 11v3H6z" fill="#e5484d"/><rect x="4" y="2" width="19" height="8" rx="4" fill="#fff" stroke="#e8a5a8" stroke-width="1.5"/><path d="M5 37.5h27" stroke="#7d1f26" stroke-width="4" stroke-linecap="round"/></g>`;
const BOOT = svg('0 0 36 41', boot(0));
const PAIR = svg('0 0 68 41', boot(0) + boot(32));
/** Чудики: плащ до земли, поэтому ног не видно; у каждого свой цвет и своё на голове. */
const ODD = [
  ['#8d6cf0', '#6246c2', '<path d="M17 14C11 10 9 5 11 1c6 1 10 5 12 10zM43 14c6-4 8-9 6-13-6 1-10 5-12 10z" fill="#ffd76a"/>'],
  ['#2fae9a', '#1d8070', '<path d="M22 10L17 2M38 10l5-8" stroke="#1d8070" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="3" r="4" fill="#ff8a4c"/><circle cx="44" cy="3" r="4" fill="#ff8a4c"/>'],
  ['#f08a3c', '#c2621b', '<path d="M30 11c-5-4-5-8-1-11 5 3 6 7 1 11zM30 11c-8 0-11-3-11-8 6-1 10 2 11 8zM30 11c8 0 11-3 11-8-6-1-10 2-11 8z" fill="#5fb35a"/>'],
  ['#ea6fa0', '#bb4676', '<ellipse cx="17" cy="9" rx="6" ry="9" fill="#ea6fa0" transform="rotate(-24 17 9)"/><ellipse cx="43" cy="9" rx="6" ry="9" fill="#ea6fa0" transform="rotate(24 43 9)"/>'],
  ['#4a90e2', '#2b67ad', '<path d="M18 11l4-10 5 7 3-8 3 8 5-7 4 10z" fill="#ffd76a" stroke="#d98e00" stroke-width="1.5" stroke-linejoin="round"/>'],
].map(([cloak, dark, top]) =>
  svg(
    '0 0 60 88',
    `${top}<path d="M30 8c15 0 23 12 24 30l4 46c-4 4-8 0-12 2s-8 2-11 0-7 2-10 0-8 2-11 0-8 2-12-2l4-46C7 20 15 8 30 8z" fill="${cloak}"/><path d="M9 62c14 5 28 5 42 0" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
     <ellipse cx="30" cy="33" rx="18" ry="16" fill="#fff3e2"/>${EYE(23, 31, 4)}${EYE(37, 31, 4)}<path d="M24 40c3 4 9 4 12 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="30" cy="55" r="3.5" fill="${dark}"/><circle cx="30" cy="70" r="3.5" fill="${dark}"/>`,
  ),
);
const FOLK = ODD.length;
const LEFT = 4; // лишние сапоги
const BOOTS = 2 * FOLK + LEFT;

// two — кто уже обул пару, three — кому достался третий сапог; now — кого обули последним
const boots = {
  answer: 4,
  same: ['eq2-31'],
  start: () => ({ step: 0, two: [], three: [], bad: [], now: null }),
  view({ step, two, three, bad, now }) {
    const [pairs, ones] = [step === 1, step === 3];
    const done = pairs ? two : three;
    // после неверного нажатия обутые не нажимаются до следующего сапога
    const can = i => (pairs || ones) && (!bad.length || !done.includes(i));
    // после ответа 1 подсвечен не третий сапог, а тот самый двуногий, о котором реплика
    const lone = step === 4 && bad.at(-1) === 1;
    const folk = ODD.map((picture, i) =>
      tap(
        `odd:${i}`, can(i), `sc-equalize-odd ${(pairs || ones) && !can(i) ? 'off' : ''} ${(step >= 5 && three.includes(i)) || (lone && !three.includes(i)) ? 'glow' : ''}`,
        `Чудик ${i + 1}, сапог: ${(two.includes(i) ? 2 : 0) + (three.includes(i) ? 1 : 0)}`,
        `${picture}<span class="sc-equalize-feet"><span>${two.includes(i) ? placed(`feet-${i}`, PAIR) : ''}</span>${three.includes(i) ? `<span class="third ${step === 4 && !lone ? 'glow' : ''}">${placed(`third-${i}`, BOOT)}</span>` : ''}</span>`,
      ),
    );
    const split = step >= 2; // две последние пары разошлись на отдельные сапоги
    const single = k => `<span class="one ${k < three.length ? '' : step === 2 ? 'glow' : ''}">${k < three.length ? '' : placed(`one-${k}`, BOOT)}</span>`;
    const mat = range(BOOTS / 2).map(k => (split && k >= FOLK ? single(2 * (k - FOLK)) + single(2 * (k - FOLK) + 1) : `<span>${k < two.length ? '' : placed(`pair-${k}`, PAIR)}</span>`));
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 5, once: true,
      say: tie([
        'Пришли 5 чудиков: двуногие и трёхногие. У них 14 сапог.',
        bad.length ? 'У него пара уже есть. Обуй другого!' : 'Две ноги есть у каждого. Раздай сапоги парами: нажимай на чудиков!',
        'У всех по паре, а 4 сапога лишние!',
        bad.length ? 'Тут все три ноги обуты. Выбери другого!' : 'Значит, кто-то трёхногий! Раздай лишние сапоги по одному.',
        { 1: 'Этому лишнего сапога не досталось: он двуногий!', 5: 'Пять — это все чудики вместе!' }[bad.at(-1)] ?? 'Сапоги кончились. Сколько чудиков с тремя ногами?',
        'Сколько лишних сапог, столько и трёхногих!',
        'Представь, что у всех поровну. Лишнее раздай по одному!',
      ][step]),
      go: { 0: 'Сколько трёхногих?', 2: 'Чьи они?', 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: [...range(FOLK).filter(can).map(i => `odd:${i}`), ...(step === 4 ? free([1, 4, 5], bad) : [])],
      fly: now === null ? null : three.length ? { from: `one-${three.length - 1}`, to: `third-${now}` } : { from: `pair-${two.length - 1}`, to: `feet-${now}` },
      art: board(
        'boots',
        `<div class="sc-equalize-odds">${folk.join('')}</div><div class="sc-equalize-mat ${split ? 'split' : ''}">${mat.join('')}</div>`,
        step === 4 ? numbers([1, 4, 5], bad) : step === 6 ? lines(['5 × 2 = 10', '14 − 10 = 4']) : '',
      ),
    };
  },
  next(state, act) {
    const { step, two, three } = state;
    const after = usual(boots.view(state), state, act, LEFT);
    if (after !== undefined) return after;
    const i = Number(act.slice(4));
    const [key, list, all] = step === 1 ? ['two', two, FOLK] : ['three', three, LEFT];
    if (list.includes(i)) return { ...state, bad: ['odd'], now: null };
    return { ...(list.length + 1 === all ? on(state) : state), [key]: add(list, i), bad: [], now: i };
  },
};

export default {
  'equalize-2kl-1': hamsters,
  'equalize-2kl-2': butterflies,
  'equalize-2kl-3': gifts,
  'equalize-2kl-4': feast,
  'equalize-2kl-5': boots,
};
