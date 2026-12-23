// Сцены раздела «Чётность (2 класс)». Устройство сцены — в content/scenes.js.
// fly лежит в состоянии: его пишет next, когда предмет и правда перелетел, а после неверного нажатия там null.

import { EYE, INK, numbers, placed, sum, svg, tap } from './draw.js';

/** Карточка со словом-ответом: неверная после нажатия гаснет. */
const word = (act, text, bad) => tap(act, !bad, `sc-parity-word ${bad ? 'out' : ''}`, `Ответ: ${text}`, `<b>${text}</b>`);
const below = inside => `<div class="sc-parity-below">${inside}</div>`;

// ---------- «Чёт и нечет»: санки на двоих, 3 красных медвежонка и 7 синих ----------
const HATS = {
  red: `<path d="M14 23C14 8 22 2 32 2s18 6 18 21z" fill="#e5484d"/><path d="M24 5c-3 5-4 10-4 17M40 5c3 5 4 10 4 17" stroke="#c2363c" stroke-width="2.4" fill="none"/><rect x="10" y="18" width="44" height="10" rx="5" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/><circle cx="32" cy="1" r="6" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/>`,
  blue: `<path d="M13 23C16 9 25-3 47-5c-5 5-3 9 0 13 3 5 4 9 4 15z" fill="#3f7fe8"/><path d="M27 6l3 5 5-3M35 13l3 5 5-3" stroke="#b9d4ff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="18" width="44" height="10" rx="5" fill="#2453ad"/><path d="M14 25l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4" stroke="#b9d4ff" stroke-width="2" fill="none" stroke-linejoin="round"/>`,
};
const bear = team =>
  svg(
    '0 -7 64 84',
    `<ellipse cx="32" cy="64" rx="21" ry="13" fill="#a8714a"/><ellipse cx="32" cy="66" rx="11" ry="9" fill="#e9c9a6"/>
     <g fill="#a8714a"><circle cx="13" cy="25" r="8"/><circle cx="51" cy="25" r="8"/></g><g fill="#f0b9a0"><circle cx="12.5" cy="25.5" r="4"/><circle cx="51.5" cy="25.5" r="4"/></g>
     <circle cx="32" cy="36" r="21" fill="#bd8457"/><path d="M17 51c9 6 21 6 30 0l1 7c-10 5-22 5-32 0z" fill="${{ red: '#e5484d', blue: '#3f7fe8' }[team]}"/>
     <ellipse cx="32" cy="43" rx="9.5" ry="7.5" fill="#f6e2cb"/><ellipse cx="32" cy="39.5" rx="3.8" ry="2.7" fill="${INK}"/><path d="M27.5 44.5c2.5 3 6.5 3 9 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
     ${EYE(23, 35, 2.9)}${EYE(41, 35, 2.9)}${HATS[team]}`,
  );
const BEARS = { red: bear('red'), blue: bear('blue') };
const SLED = svg(
  '0 0 110 36',
  `<path d="M30 9v18M78 9v18" stroke="#8a5a34" stroke-width="5"/><path d="M8 29h82c11 0 16-6 13-15" stroke="#7a4a28" stroke-width="5" fill="none" stroke-linecap="round"/>
   <rect x="4" y="3" width="98" height="10" rx="5" fill="#d79a5e"/><path d="M10 6h84" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`,
);
/** Санки: seats — кто сидит, слева направо; key — метка мест; пустое место обведено. */
const sled = (key, seats, cls = '') =>
  `<span class="sc-parity-sled ${cls}">${[0, 1].map(i => `<i class="${seats[i] ? '' : 'empty'}">${seats[i] ? placed(`${key}-${i}`, BEARS[seats[i]]) : ''}</i>`).join('')}${SLED}</span>`;
const PAIR = { red: ['red', 'red'], blue: ['blue', 'blue'] };
const WHO = { red: 'Красный', blue: 'Синий' };

// red, blue — кто из троих ждущих уже в санках, по возрастанию; mixed — лишние в общих санках, по порядку посадки
const sleds = {
  answer: 10,
  same: ['par-01', 'par-03'],
  start: () => ({ step: 0, red: [], blue: [], mixed: [], bad: false, fly: null }),
  view({ step, red, blue, mixed, bad, fly }) {
    const gone = { red, blue };
    /** Трое ждут: кого сажают — кнопки, на месте ушедшего пустой кружок, лишний подсвечен. Когда сели все, мест уже не видно. */
    const wait = team => {
      if (step > 4) return `<span class="sc-parity-wait">${team === 'blue' ? '<b>Лишние сели парой:</b>' : ''}</span>`;
      const now = step === (team === 'red' ? 0 : 1);
      const extra = step === 3 && !mixed.includes(team);
      return `<span class="sc-parity-wait">${[0, 1, 2].map(i => {
        const lone = gone[team].length === 2 && !gone[team].includes(i);
        if (gone[team].includes(i) || (lone && mixed.includes(team))) return '<span class="sc-parity-bear empty"></span>';
        return tap(lone ? `lone:${team}` : `${team}:${i}`, now || (extra && lone), `sc-parity-bear ${lone ? 'glow' : ''}`, `${WHO[team]} медвежонок ${i + 1}: сесть в санки`, placed(`${team}-${i}`, BEARS[team]));
      }).join('')}</span>`;
    };
    const title = (team, text, odd) => `<b class="sc-parity-team ${team}">${text}${odd ? '\u00a0— нечётное' : ''}</b>`;
    const under =
      step === 5 ? word('say:even', 'чётное', false) + word('say:odd', 'нечётное', bad)
      : step === 6 ? '<div class="sc-parity-total"><b>3</b><b>+</b><b>7</b><b>=</b><b>10</b><small>нечётное</small><small></small><small>нечётное</small><small></small><small>чётное</small></div>'
      : '';
    return {
      at: step + 1, of: 7, last: step === 6, fly,
      key: (step === 1 && !blue.length) || step === 4,
      say: [
        red.length ? 'Место рядом свободно. Сажай ещё одного!' : 'Санки на двоих. Сажай красных медвежат! Нажимай на них.',
        blue.length ? 'Посади ему пару!' : 'Один без пары\u00a0— число\u00a03 нечётное! Теперь сажай синих.',
        'И здесь один без пары: 7\u00a0— нечётное!',
        mixed.length ? 'Теперь второго!' : 'Лишних двое! Посади их в одни санки.',
        'Двое лишних\u00a0— уже пара! Без пары никого.',
        bad ? 'Без пары никого нет. Значит, число чётное!' : 'Сложили: 3 + 7 = 10. Какое это число?',
        'Дели на пары! Один остался\u00a0— нечётное, все парами\u00a0— чётное.',
      ][step],
      go: { 2: 'Дальше', 4: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts:
        step < 2 ? [0, 1, 2].filter(i => !gone[['red', 'blue'][step]].includes(i)).map(i => `${['red', 'blue'][step]}:${i}`)
        : step === 3 ? ['red', 'blue'].filter(t => !mixed.includes(t)).map(t => `lone:${t}`)
        : step === 5 ? ['say:even', ...(bad ? [] : ['say:odd'])]
        : [],
      art:
        `<div class="sc-parity-snow">${title('red', 'Красные: 3', step > 0)}${sled('r', red.map(() => 'red'))}${wait('red')}
         ${title('blue', 'Синие: 7', step > 1)}${sled('b0', PAIR.blue)}${sled('b1', PAIR.blue)}${sled('b2', blue.map(() => 'blue'))}${wait('blue')}
         ${sled('m', mixed, `${step < 3 ? 'later' : ''} ${step > 3 ? 'glow' : ''}`)}</div>${below(under)}`,
    };
  },
  next(state, act) {
    const { step, mixed } = state;
    const v = sleds.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1, fly: null } : null;
    if (!v.acts.includes(act)) return null;
    const [kind, what] = act.split(':');
    if (kind === 'say') return what === 'even' ? { ...state, step: 6, bad: false, fly: null } : { ...state, bad: true, fly: null };
    if (kind === 'lone') {
      const place = [0, 1, 2].find(i => !state[what].includes(i));
      return { ...state, step: mixed.length ? 4 : 3, mixed: [...mixed, what], fly: { from: `${what}-${place}`, to: `m-${mixed.length}` } };
    }
    const seated = [...state[kind], Number(what)].sort();
    return { ...state, step: seated.length === 2 ? step + 1 : step, [kind]: seated, fly: { from: act.replace(':', '-'), to: `${{ red: 'r', blue: 'b2' }[kind]}-${seated.length - 1}` } };
  },
};

// ---------- «По очереди»: ряд из 7 цветов сгибается в венок, и две ромашки встают рядом ----------
const around = (n, draw) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} 35 35)">${draw}</g>`).join('');
const FLOWERS = {
  daisy: svg(
    '0 0 70 70',
    `<g fill="#fff" stroke="#b9b3cf" stroke-width="1.6">${around(12, '<ellipse cx="35" cy="14.5" rx="6.2" ry="12.5"/>')}</g><circle cx="35" cy="35" r="11.5" fill="#ffc933" stroke="#e09c12" stroke-width="2"/><path d="M29 32c1.5-3 4-4.5 7-4.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>`,
  ),
  corn: svg(
    '0 0 70 70',
    `<g fill="#3f6fe0" stroke="#2a4fb0" stroke-width="1.4" stroke-linejoin="round">${around(8, '<path d="M35 35L25 9l5 3.5L35 4l5 8.5L45 9z"/>')}</g><g fill="#8a5fe0">${around(8, '<ellipse cx="35" cy="26" rx="2.6" ry="6"/>')}</g><circle cx="35" cy="35" r="5.5" fill="#4a2f9a"/>`,
  ),
};
const kindOf = i => (i % 2 ? 'corn' : 'daisy');
const NAMES = { daisy: 'ромашек', corn: 'васильков', same: 'поровну' };
const [LONG, FULL] = [7, 8]; // сколько цветов в ряду и сколько в готовом венке
// Поле 328 × 212, центр цветка — в процентах от поля. Ряд сгибается концами вверх: стык венка наверху.
const [W, H, R] = [328, 212, 80];
const inRow = i => [(W * (i + 0.5)) / LONG, H / 2];
const inRing = (i, n) => {
  const turn = (2 * Math.PI * (n === FULL ? i + 1 : i + 0.5)) / n;
  return [W / 2 - R * Math.sin(turn), H / 2 - R * Math.cos(turn)];
};
/** Посреди изгиба: дуга вдвое положе венка, иначе цветы шли бы напрямик друг через друга. */
const halfway = i => [W / 2 + 132 * Math.sin(((i - 3) * Math.PI) / LONG), 14 + 132 * Math.cos(((i - 3) * Math.PI) / LONG)];
const pct = (v, all) => `${((100 * v) / all).toFixed(2)}%`;
/** Цветок на поле; was — где он был, via — через что идёт: стиль двигает его оттуда (в процентах от своего размера, 46 точек). */
const flower = (i, [x, y], { was = null, via = null, glow = false } = {}) => {
  const from = (name, at) => (at ? `;--${name}x:${pct(at[0] - x, 46)};--${name}y:${pct(at[1] - y, 46)}` : '');
  const move = from('d', was) + from('m', via);
  return `<span class="sc-parity-flower ${glow ? 'glow' : ''} ${via ? 'bent' : was ? 'moved' : ''}" style="left:${pct(x, W)};top:${pct(y, H)}${move}">${placed(`f-${i}`, FLOWERS[kindOf(i)])}</span>`;
};
const LEAF = (x, y, deg) => `<path d="M0 0c4-9 14-11 20-8-2 8-10 13-20 8z" fill="#6fb552" transform="translate(${x} ${y}) rotate(${deg})"/>`;
const STEM = svg(
  `0 0 ${W} ${H}`,
  `<path d="M12 106H316" stroke="#4f9a45" stroke-width="6" stroke-linecap="round"/>${[45, 92, 139, 186, 233, 280].map((x, i) => LEAF(x - 4, 106, i % 2 ? 40 : 0)).join('')}`,
);
const HOOP = svg(
  `0 0 ${W} ${H}`,
  `<circle cx="164" cy="106" r="${R}" stroke="#4f9a45" stroke-width="7" fill="none"/>${Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * (i + 0.5)) / 8;
    return LEAF((164 + R * Math.sin(a)).toFixed(1), (106 - R * Math.cos(a)).toFixed(1), i * 22.5 + (i % 2 ? -50 : 40));
  }).join('')}`,
);
/** Сколько каких цветов: рисунок и число. */
const count = (daisies, corns) => `<div class="sc-parity-count"><span>${FLOWERS.daisy}<b>${daisies}</b></span><span>${FLOWERS.corn}<b>${corns}</b></span></div>`;

// n — сколько цветов сплетено; bad — неверные кучки или карточки этого экрана по порядку нажатий
const wreath = {
  answer: 8,
  same: ['par2-01', 'par2-02'],
  start: () => ({ step: 0, n: 3, bad: [], fly: null }),
  view({ step, n, bad, fly }) {
    const wrong = bad.at(-1);
    const ring = step > 3;
    const picking = step === 0 || step === 4;
    const fresh = !bad.length; // после неверного нажатия цветы стоят на месте
    const flowers = Array.from({ length: n }, (_, i) => {
      const end = i === 0 || i === LONG - 1;
      if (!ring) return flower(i, inRow(i), { glow: step === 2 && end });
      if (step === 4) return flower(i, inRing(i, LONG), { ...(fresh && { was: inRow(i), via: halfway(i) }), glow: end });
      return flower(i, inRing(i, FULL), { was: step === 5 && i < LONG ? inRing(i, LONG) : null });
    }).join('');
    const holes = step ? '' : Array.from({ length: LONG - n }, (_, k) => `<span class="sc-parity-flower empty ${k ? '' : 'next'}" style="left:${pct(inRow(n + k)[0], W)};top:50%"></span>`).join('');
    const middle = ring ? `<div class="sc-parity-middle">${step === 6 ? '<b>4 + 4</b><b>= 8</b>' : count(4, step === 4 ? 3 : 4)}</div>` : '';
    const field = `<div class="sc-parity-field ${step === 4 && fresh ? 'bending' : ''}">${step === 3 ? tap('bend', true, 'sc-parity-row', 'Ряд цветов: соединить концы', STEM + flowers) : (ring ? HOOP : STEM) + holes + flowers + middle}</div>`;
    const pile = (k, name) =>
      tap(`put:${k}`, picking && !bad.includes(k), `sc-parity-pile ${bad.includes(k) ? 'out' : ''}`, `Взять ${{ daisy: 'ромашку', corn: 'василёк' }[k]}`, `<span>${FLOWERS[k]}${placed(`pile-${k}`, FLOWERS[k])}${FLOWERS[k]}</span><b>${name}</b>`);
    const cards = ['daisy', 'corn', 'same'];
    const under =
      picking || step === 5 ? pile('daisy', 'Ромашки') + pile('corn', 'Васильки')
      : step === 1 ? cards.map(k => word(`more:${k}`, NAMES[k], bad.includes(k))).join('')
      : step === 6 ? `<div class="sc-parity-mini"><span>${Array.from({ length: LONG }, (_, i) => FLOWERS[kindOf(i)]).join('')}</span><b>А в ряду было 4 и 3</b></div>`
      : count(4, 3);
    return {
      at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 5, fly, once: true,
      say: [
        { daisy: 'Рядом выйдут две ромашки! Возьми василёк.', corn: 'Рядом выйдут два василька! Возьми ромашку.' }[wrong] ?? (n === 3 ? 'Плетём венок: ромашка, василёк\u00a0— по очереди. Какой цветок дальше?' : 'Верно! Плети дальше по очереди.'),
        wrong ? 'Сосчитай ещё раз: сначала ромашки, потом васильки.' : 'Ряд готов! Каких цветов больше?',
        'На обоих концах ромашки\u00a0— их на одну больше!',
        'Теперь соедини концы! Нажми на цветы.',
        wrong ? 'Будет три ромашки подряд! Возьми другой цветок.' : 'Ой, две ромашки рядом! Какой цветок вставить между ними?',
        'У круга концов нет\u00a0— цветов стало поровну!',
        'По очереди в кругу\u00a0— поровну, всего чётное число!',
      ][step],
      go: { 2: 'Дальше', 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts:
        picking ? ['daisy', 'corn'].filter(k => !bad.includes(k)).map(k => `put:${k}`)
        : step === 1 ? cards.filter(k => !bad.includes(k)).map(k => `more:${k}`)
        : step === 3 ? ['bend']
        : [],
      art: `${field}${below(under)}`,
    };
  },
  next(state, act) {
    const { step, n, bad } = state;
    const v = wreath.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1, bad: [], fly: null } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'bend') return { ...state, step: 4, fly: null };
    const [kind, what] = act.split(':');
    if (what !== (kind === 'more' ? 'daisy' : kindOf(n))) return { ...state, bad: [...bad, what], fly: null };
    if (kind === 'more') return { ...state, step: 2, bad: [], fly: null };
    return { step: step === 0 && n + 1 < LONG ? 0 : step + 1, n: n + 1, bad: [], fly: { from: `pile-${what}`, to: `f-${n}` } };
  },
};

// ---------- «Может ли так быть»: 6 пуговиц на трёх снеговиков, каждому нечётное число ----------
const BUTTON = svg('0 0 24 24', '<circle cx="12" cy="12" r="11" fill="#6c4cf1" stroke="#4a31bf" stroke-width="2"/><circle cx="8.5" cy="12" r="2" fill="#fff"/><circle cx="15.5" cy="12" r="2" fill="#fff"/>');
const snowman = happy =>
  svg(
    '0 0 100 156',
    `<path d="M14 92L1 74M7 82l-7 1M86 92l13-18M93 82l7 1" stroke="#8a5a34" stroke-width="4" fill="none" stroke-linecap="round"/>
     <circle cx="50" cy="107" r="45" fill="#fff" stroke="#b7cde6" stroke-width="2.5"/><circle cx="50" cy="44" r="24" fill="#fff" stroke="#b7cde6" stroke-width="2.5"/>
     <path d="M30 63c12 8 28 8 40 0l3 9c-14 9-32 9-46 0z" fill="#f2784b"/><path d="M64 70l11 3 1 16-11-2z" fill="#d95f33"/>
     <path d="M31 24L34 3h32l3 21z" fill="#4fae8f"/><path d="M32.5 17h35l1 7h-37z" fill="#2f8a6d"/><rect x="25" y="22" width="50" height="6" rx="3" fill="#4fae8f"/>
     ${EYE(41, 41, 3.2)}${EYE(59, 41, 3.2)}<path d="M49 45l17 5-17 4z" fill="#ff8a2b"/>
     <path d="${happy ? 'M39 56c5 6 13 6 18 1' : 'M41 60c4-4 10-4 14 0'}" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  );
const SNOWMEN = { odd: snowman(true), even: snowman(false) };
const MEN = [0, 1, 2];
/** Место k-й пуговицы из n: пары рядами снизу вверх, та, что без пары, — сверху посередине. */
const spotOf = (k, n) => ({ x: k === n - 1 && n % 2 ? 50 : k % 2 ? 62 : 38, y: 135 - 20.5 * Math.floor(k / 2) });
/** Коробка: total — сколько пуговиц всего, left — сколько ещё в коробке, places — сколько в ней мест. */
const box = (total, left, places, shut) =>
  `<div class="sc-parity-box ${shut ? 'shut' : ''}"><b>Всего: ${total}</b><span>${Array.from({ length: places }, (_, i) => `<i>${i < left ? placed(`box-${i}`, BUTTON) : ''}</i>`).join('')}</span></div>`;

// c — сколько пуговиц у каждого без последней, спорной; cur — кому дали одну из двух; tried — кому уже пробовали отдать
// последнюю, holder — у кого она сейчас; off — с кого сняли пуговицу без пары; bad — неверные числа по порядку нажатий.
// tried и off — по возрастанию: порядок нажатий ничего не меняет
const buttons = {
  answer: 7,
  same: ['par2-07'],
  start: () => ({ step: 0, c: [1, 1, 1], cur: null, tried: [], holder: null, off: [], bad: [], fly: null }),
  view({ step, c, cur, tried, holder, off, bad, fly }) {
    const total = c.reduce((a, b) => a + b);
    const lineup = [0, 1, 3, 6].includes(step);
    const can = m => (step === 1 ? !tried.includes(m) : step === 3 ? !off.includes(m) : (step === 0 || step === 6) && (cur === null || cur === m));
    const man = m => {
      const n = c[m] + (holder === m ? 1 : 0);
      const odd = n % 2 === 1;
      const dots = Array.from({ length: n }, (_, k) => {
        const { x, y } = spotOf(k, n);
        const single = odd && k === n - 1;
        const taken = single && off.includes(m);
        return `<i class="${taken ? 'empty' : single && step === 3 ? 'glow' : ''}" style="left:${x}%;top:${pct(y, 156)}">${taken ? '' : placed(`b-${m}-${k}`, BUTTON)}</i>`;
      }).join('');
      const text = `${n} — ${odd ? 'нечётное' : 'чётное'}`;
      return tap(`man:${m}`, lineup && can(m), `sc-parity-man ${odd ? '' : 'even'}`, `Снеговик ${m + 1}, пуговиц ${text}`, `<span>${SNOWMEN[odd ? 'odd' : 'even']}${dots}</span><b>${n}</b><small>${odd ? 'нечётное' : 'чётное'}</small>`);
    };
    const laid = off.length;
    const board = `<div class="sc-parity-board">${MEN.map(k => `<i class="${k < laid ? (step === 4 && k === 2 ? 'glow' : '') : 'empty'}">${k < laid ? placed(`board-${k}`, BUTTON) : ''}</i>`).join('')}</div>`;
    const line = `${c.join(' + ')} = ${total}`;
    const under =
      step === 7 ? sum(line)
      : step === 4 ? `<div class="sc-parity-line">${line}</div>${board}`
      : box(step < 6 ? 6 : 7, step < 6 ? 6 - total - (holder === null ? 0 : 1) : 7 - total, step < 6 ? 3 : 2, step === 3) + (step === 3 ? board : step === 5 ? numbers([8, 7, 10], bad) : '');
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 2 || step === 4, fly,
      say: [
        cur === null ? 'Дай каждому нечётное число пуговиц. Нажми на снеговика!' : 'Две\u00a0— чётное число. Дай ему ещё одну!',
        ['Три\u00a0— нечётное! Осталась одна пуговица. Кому её отдать?', 'Вышло чётное! Попробуй отдать другому.', 'Опять чётное! Остался ещё один снеговик.'][tried.length],
        'Никому не подходит! Одна пуговица всегда лишняя.',
        ['У каждого одна без пары. Сними их!', 'Теперь у другого!', 'Две\u00a0— уже пара! Сними третью.'][off.length],
        'Третья опять одна! Три нечётных вместе\u00a0— нечётное.',
        bad.length ? `${bad.at(-1)}\u00a0— чётное! А у троих выйдет нечётное.` : 'А 6\u00a0— чётное! Сколько пуговиц взять?',
        cur === null ? 'Подошло! Отдай обе пуговицы одному снеговику.' : 'И вторую ему же!',
        'Спросили «может ли»? Проверь: чётное или нечётное!',
      ][step],
      go: { 2: 'Почему?', 4: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      acts: lineup ? MEN.filter(can).map(m => `man:${m}`) : step === 5 ? [8, 7, 10].filter(x => !bad.includes(x)).map(x => `num:${x}`) : [],
      art: `<div class="sc-parity-men">${MEN.map(man).join('')}</div><div class="sc-parity-below tall">${under}</div>`,
    };
  },
  next(state, act) {
    const { step, c, cur, tried, holder, off, bad } = state;
    const v = buttons.view(state);
    const on = { ...state, step: step + 1, cur: null, bad: [], fly: null };
    if (act === 'go') {
      if (!v.go || v.last) return null;
      if (step === 2) return { ...on, tried: [], holder: null, fly: { from: `b-${holder}-${c[holder]}`, to: 'box-0' } };
      return { ...on, off: [] };
    }
    if (!v.acts.includes(act)) return null;
    const [kind, what] = act.split(':');
    const m = Number(what);
    if (kind === 'num') return m === 7 ? on : { ...state, bad: [...bad, m], fly: null };
    if (step === 1) {
      const all = [...tried, m].sort();
      const from = holder === null ? 'box-0' : `b-${holder}-${c[holder]}`;
      return { ...(all.length === 3 ? on : state), tried: all, holder: m, fly: { from, to: `b-${m}-${c[m]}` } };
    }
    if (step === 3) return { ...(off.length === 2 ? on : state), off: [...off, m].sort(), fly: { from: `b-${m}-${c[m] - 1}`, to: `board-${off.length}` } };
    // из коробки уходит крайняя правая пуговица
    const left = (step === 0 ? 6 : 7) - c.reduce((a, b) => a + b);
    return { ...(cur === null ? { ...state, cur: m } : on), c: c.map((n, i) => (i === m ? n + 1 : n)), fly: { from: `box-${left - 1}`, to: `b-${m}-${c[m]}` } };
  },
};

export default {
  'parity-2kl-1': sleds,
  'parity-2kl-2': wreath,
  'parity-2kl-3': buttons,
};
