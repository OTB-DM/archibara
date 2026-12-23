// Сцены раздела «Считаем варианты (2 класс)». Устройство сцены — в content/scenes.js.
// В состоянии каждой сцены: p — где мы, put — что только что переместили (по нему строится перелёт).

import { placed, shine, sum, svg } from './draw.js';

/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside, style = '') =>
  on
    ? `<button class="${cls}" data-act="${act}" aria-label="${label}"${style && ` style="${style}"`}>${inside}</button>`
    : `<div class="${cls}"${style && ` style="${style}"`}>${inside}</div>`;
/** Числа на выбор: bad\u00a0— уже отвергнутые. */
const numbers = (list, bad, cls = 'scene-nums') =>
  `<div class="${cls}">${list.map(n => tap(`num:${n}`, !bad.includes(n), `scene-num ${bad.includes(n) ? 'out' : ''}`, `Ответ ${n}`, digit(n, `num-${n}`))).join('')}</div>`;
const digit = (n, at) => `<span class="sc-counting-digit"${at ? ` data-at="${at}"` : ''}>${n}</span>`;
const add = (list, x) => [...list, x].sort();
const range = n => Array.from({ length: n }, (_, i) => i);

// ---------- «По порядку»: три крыши, стены трёх цветов ----------
// row — какой ряд строим; used — какие крыши уже в этом ряду; off — на какие нажали зря; bad — неверные числа.
const ROOFS = [
  ['Острая крыша', '<path d="M3 39L50 4l47 35z" fill="#e5484d"/><path d="M27 30h16M57 30h16M42 19h16" stroke="#b52f36" stroke-width="4" stroke-linecap="round"/>'],
  ['Круглая крыша', '<path d="M5 39C5 16 25 5 50 5s45 11 45 34z" fill="#3f7fe8"/><path d="M31 39C31 23 38 11 50 6c12 5 19 17 19 33" stroke="#2a5fbd" stroke-width="4" fill="none"/>'],
  ['Плоская крыша', '<path d="M12 21h76l9 18H3z" fill="#1fa971"/><rect x="6" y="11" width="88" height="12" rx="6" fill="#14885a"/><path d="M27 28l-4 7M50 28v7M73 28l4 7" stroke="#14885a" stroke-width="4" stroke-linecap="round"/>'],
].map(([name, body]) => ({ name, picture: svg('0 0 100 40', body) }));
const WALLS = [['#ffc93d', '#d99b10', '#fff3d6'], ['#7cc7ee', '#4a9cc9', '#e2f3fc'], ['#f59ac0', '#cf6796', '#fde6ef']].map(([fill, line, street]) => ({
  street,
  picture: svg(
    '0 0 100 48',
    `<path d="M13 0h74v46H13z" fill="${fill}" stroke="${line}" stroke-width="3"/><path d="M57 46V17c0-9 18-9 18 0v29z" fill="#8a5230"/><circle cx="70" cy="31" r="2.4" fill="#ffd45e"/><rect x="25" y="12" width="21" height="20" rx="3" fill="#fff" stroke="${line}" stroke-width="3"/><path d="M35.5 12v20M25 22h21" stroke="${line}" stroke-width="2.5"/>`,
  ),
}));
const ROOF_AGAIN = 'Такой уже есть! Нажми на другую крышу.';
const houses = {
  answer: 9,
  same: ['cnt-01', 'cnt-04', 'cnt-05'],
  start: () => ({ p: 'build', row: 0, used: [], off: [], bad: [], put: null }),
  view({ p, row, used, off, bad, put }) {
    const building = p === 'build';
    const again = building && off.length > 0 && put === null;
    const house = (r, k) =>
      `<span class="sc-counting-house"><span>${r < row || used.includes(k) ? placed(`house-${r}-${k}`, ROOFS[k].picture) : ''}</span>${WALLS[r].picture}</span>`;
    const streets = range(p === 'ask' ? row : row + 1)
      .map(r => `<div class="sc-counting-street" style="background:${WALLS[r].street}">${range(3).map(k => house(r, k)).join('')}</div>`)
      .join('');
    const roofs = `<div class="sc-counting-roofs">${ROOFS.map((x, k) =>
      tap(`roof:${k}`, building && !off.includes(k), `sc-counting-roof ${used.includes(k) ? 'used' : ''}`, x.name, placed(`roof-${k}`, x.picture)),
    ).join('')}</div>`;
    const at = { build: [1, 3, 4][row], stop: 2, ask: 4, all: 5, end: 6 }[p];
    const wrong = bad.at(-1);
    return {
      at, of: 6, last: p === 'end', key: p === 'stop' || p === 'all', once: true,
      say: {
        build: again ? ROOF_AGAIN : ['Построим все разные домики, сначала жёлтые. Нажимай на крыши!', 'Теперь голубые. Нажимай на крыши!', 'Верно, столько же! Построй их.'][row],
        stop: 'Жёлтых три, и больше не выйдет: крыш только три!',
        ask: wrong === 2 ? 'Тогда одну крышу забудем. Подумай ещё!' : wrong === 4 ? 'Крыш только три. Четвёртый домик повторится!' : 'Теперь розовые. Сколько их получится?',
        all: 'К каждому цвету подходит любая крыша. Три раза по три!',
        end: 'Сначала жёлтые, потом голубые, потом розовые. Ничего не забыли!',
      }[p],
      go: { stop: 'Дальше', all: 'Сколько всего?', end: 'К задачам!' }[p] ?? null,
      acts: building ? range(3).filter(k => !off.includes(k)).map(k => `roof:${k}`) : p === 'ask' ? [2, 3, 4].filter(n => !bad.includes(n)).map(n => `num:${n}`) : [],
      fly: put === null ? null : { from: `roof-${put[1]}`, to: `house-${put[0]}-${put[1]}` },
      art: `${p === 'end' ? '' : roofs}<div class="sc-counting-streets">${streets}${p === 'ask' ? numbers([2, 3, 4], bad) : ''}</div>${p === 'end' ? sum('3 + 3 + 3 = 9') : ''}`,
    };
  },
  next(state, act) {
    const { p, row, used, off, bad } = state;
    const v = houses.view(state);
    const fresh = { row, used: [], off: [], bad: [], put: null };
    if (act === 'go') return !v.go || v.last ? null : p === 'stop' ? { ...fresh, p: 'build', row: 1 } : { ...fresh, p: 'end', used };
    if (!v.acts.includes(act)) return null;
    const x = Number(act.split(':')[1]);
    if (p === 'ask') return x === 3 ? { ...fresh, p: 'build' } : { ...state, bad: [...bad, x], put: null };
    if (used.includes(x)) return { ...state, off: add(off, x), put: null };
    const now = { ...state, used: add(used, x), put: [row, x] };
    if (now.used.length < 3) return now;
    // ряд готов: после жёлтого и розового — главная реплика, после голубого — вопрос про розовые
    return row === 1 ? { ...now, p: 'ask', row: 2, used: [], off: [] } : { ...now, p: row === 0 ? 'stop' : 'all', off: [] };
  },
};

// ---------- «Выбираем с условием»: двое в машине, водит мама или папа ----------
// who — кто за рулём; used — с кем фото уже есть; off — на кого нажали зря; bad — неверные ответы.
const eyes = (y, dx = 9) => `<circle cx="${40 - dx}" cy="${y}" r="3.4" fill="#272042"/><circle cx="${40 + dx}" cy="${y}" r="3.4" fill="#272042"/>`;
const smile = (y, color = '#272042') => `<path d="M32 ${y}c5 6 11 6 16 0" stroke="${color}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const SKIN = '<circle cx="40" cy="43" r="25" fill="#ffd9b8"/>';
const PEOPLE = {
  mom: ['Мама', svg('0 0 80 80', `<path d="M9 74C1 28 16 5 40 5s39 23 31 69c-9 6-53 6-62 0z" fill="#b8492b"/>${SKIN}<path d="M14 43c-1-22 11-31 26-31s27 9 26 31c-9-3-18-9-22-17-6 9-17 15-30 17z" fill="#b8492b"/>${eyes(45)}${smile(54, '#d4365a')}<circle cx="15" cy="57" r="4" fill="#ffc93d"/><circle cx="65" cy="57" r="4" fill="#ffc93d"/>`)],
  dad: ['Папа', svg('0 0 80 80', `${SKIN}<path d="M15 40C10 12 26 5 42 5s28 9 23 35c-3-9-7-14-11-16-9 3-20 3-28 0-5 3-9 8-11 16z" fill="#33241c"/><path d="M14 42c0 25 12 35 26 35s26-10 26-35c-4 10-9 12-15 10-7-3-15-3-22 0-6 2-11 0-15-10z" fill="#4d3527"/>${eyes(41)}<path d="M33 60c4 4 10 4 14 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`)],
  olya: ['Оля', svg('0 0 80 80', `<path d="M17 36C4 30-1 48 5 66c8-2 14-12 14-24zM63 36c13-6 18 12 12 30-8-2-14-12-14-24z" fill="#ffc53d"/>${SKIN}<path d="M14 43C12 18 24 10 40 10s28 8 26 33c-6-3-10-9-12-16-10 6-20 6-28 0-2 7-6 13-12 16z" fill="#ffc53d"/><circle cx="15" cy="36" r="6" fill="#e0457b"/><circle cx="65" cy="36" r="6" fill="#e0457b"/>${eyes(46)}${smile(54)}`)],
  yura: ['Юра', svg('0 0 80 80', `${SKIN}<path d="M15 36C13 14 26 6 40 6s27 8 25 30z" fill="#1fa971"/><path d="M12 33c14-5 42-5 63 2 4 2 3 7-1 7-20-3-40-3-60-1-5 0-6-6-2-8z" fill="#14885a"/><circle cx="40" cy="8" r="4" fill="#14885a"/>${eyes(48)}${smile(56)}`)],
  dog: ['Пёс', svg('0 0 80 80', `<circle cx="40" cy="42" r="28" fill="#d99a55"/><path d="M22 17C6 14 0 34 6 58c10 2 17-8 17-22zM58 17c16-3 22 17 16 41-10 2-17-8-17-22z" fill="#8a5230"/><ellipse cx="40" cy="56" rx="17" ry="13" fill="#fff"/><path d="M36 64h8v7c0 6-8 6-8 0z" fill="#e8637a"/><path d="M40 55v8M32 62c3 3 6 3 8 0 2 3 5 3 8 0" stroke="#272042" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="40" cy="50" rx="7" ry="5" fill="#272042"/>${eyes(38, 11)}`)],
};
const ALL = Object.keys(PEOPLE);
const WHEEL = svg('0 0 60 60', '<circle cx="30" cy="30" r="24" fill="none" stroke="#272042" stroke-width="8"/><path d="M8 30h44M30 30v22" stroke="#272042" stroke-width="7"/><circle cx="30" cy="30" r="8" fill="#272042"/>');
const SEAT = svg('0 0 100 80', '<rect x="33" y="6" width="34" height="24" rx="10" fill="#8f86ab"/><path d="M20 80V46c0-12 8-18 18-18h24c10 0 18 6 18 18v34z" fill="#a9a1c2"/>');
const CAR = svg(
  '0 0 300 170',
  `<rect x="34" y="136" width="44" height="32" rx="10" fill="#38324f"/><rect x="222" y="136" width="44" height="32" rx="10" fill="#38324f"/>
   <path d="M48 12C50 4 56 1 64 1h172c8 0 14 3 16 11l22 88H26z" fill="#d43d43"/><path d="M59 17c1-4 3-6 7-6h168c4 0 6 2 7 6l18 79H41z" fill="#d6eefa"/>
   <rect x="12" y="92" width="276" height="58" rx="22" fill="#e5484d"/><rect x="104" y="116" width="92" height="18" rx="9" fill="#a82a31"/>
   <circle cx="52" cy="120" r="15" fill="#ffe58a" stroke="#fff" stroke-width="4"/><circle cx="248" cy="120" r="15" fill="#ffe58a" stroke="#fff" stroke-width="4"/>`,
);
const HOOD = svg('0 0 140 16', '<path d="M4 16V8c0-5 3-8 8-8h116c5 0 8 3 8 8v8z" fill="#e5484d"/><circle cx="17" cy="9" r="5" fill="#ffe58a"/><circle cx="123" cy="9" r="5" fill="#ffe58a"/><rect x="50" y="6" width="40" height="6" rx="3" fill="#a82a31"/>');
const RIDERS = who => ALL.filter(x => x !== who);
/** Фото: кто за рулём и кто рядом; на пустом месте\u00a0— прозрачное сиденье. */
const photo = (who, next, at) =>
  `<div class="sc-counting-photo"><span class="face">${placed(`${at}-wheel`, PEOPLE[who][1])}</span><span class="face">${next ? placed(at, PEOPLE[next][1]) : `<i>${SEAT}</i>`}</span><span class="wheel">${WHEEL}</span><span class="hood">${HOOD}</span></div>`;
const PHOTO_AGAIN = 'Такое фото уже есть. Нажми на другого!';
const ride = {
  answer: 8,
  same: ['cnt2-02', 'cnt2-05', 'cnt2-06'],
  start: () => ({ p: 'intro', used: [], off: [], bad: [], put: null }),
  view({ p, used, off, bad, put }) {
    const seating = p === 'mom' || p === 'dad';
    const album = seating || p === 'ask' || p === 'all' || p === 'end';
    const who = p === 'mom' ? 'mom' : album ? 'dad' : null; // кто сейчас за рулём: в ряду его нет
    const again = seating && off.length > 0 && put === null;
    const wrong = bad.at(-1);
    const row = `<div class="sc-counting-people">${ALL.map(x =>
      x === who
        ? '<div class="sc-counting-one away"></div>'
        : tap(`who:${x}`, seating && !off.includes(x), `sc-counting-one ${used.includes(x) ? 'used' : ''}`, PEOPLE[x][0], `${placed(`who-${x}`, PEOPLE[x][1])}<b>${PEOPLE[x][0]}</b>`),
    ).join('')}</div>`;
    const seat = (id, label, inside) =>
      tap(`seat:${id}`, p === 'seat' && !(id === 'side' && bad.length), `sc-counting-seat ${p === 'rule' && id === 'wheel' ? 'glow' : ''} ${id === 'side' && bad.length ? 'used' : ''}`, label, inside);
    const car = `<div class="sc-counting-car">${CAR}<div>${seat('wheel', 'Место за рулём', `${SEAT}<span class="wheel">${WHEEL}</span>`)}${seat('side', 'Место рядом', SEAT)}</div></div>`;
    const column = (driver, full) =>
      `<div class="sc-counting-column">${RIDERS(driver).map(x => photo(driver, full || used.includes(x) ? x : null, `photo-${driver}-${x}`)).join('')}</div>`;
    const photos = album
      ? `<div class="sc-counting-album">${column('mom', p !== 'mom')}${p === 'mom' ? '' : p === 'ask' ? numbers([3, 4, 5], bad, 'sc-counting-column ask') : column('dad', p !== 'dad')}</div>`
      : '';
    return {
      at: { intro: 1, seat: 2, rule: 3, mom: 4, ask: 5, dad: 5, all: 6, end: 7 }[p], of: 7, last: p === 'end', key: p === 'rule' || p === 'all', once: true,
      say: {
        intro: 'Снимем все разные фото: двое в машине. Водит мама или папа.',
        seat: bad.length ? 'Рядом сядет кто угодно. Проще начать с правила!' : 'С какого места начнём? Нажми на него!',
        rule: 'Начинай с места, где есть правило. Это руль!',
        mom: again ? PHOTO_AGAIN : 'За рулём мама. Кто сядет рядом? Перебери всех!',
        ask: wrong === 5 ? 'Папа уже за рулём. Рядом он не сядет!' : wrong === 3 ? 'Папа за рулём, мама рядом\u00a0— тоже новое фото!' : 'Теперь за рулём папа. Сколько выйдет фото?',
        dad: again ? PHOTO_AGAIN : 'Верно! Сделай эти фото.',
        all: 'Водителей двое, и с каждым четыре фото!',
        end: 'Сначала место с правилом, потом все остальные!',
      }[p],
      go: { intro: 'Начнём!', rule: 'Дальше', all: 'Сколько всего?', end: 'К задачам!' }[p] ?? null,
      acts: seating
        ? RIDERS(who).filter(x => !off.includes(x)).map(x => `who:${x}`)
        : p === 'seat' ? (bad.length ? ['seat:wheel'] : ['seat:wheel', 'seat:side'])
          : p === 'ask' ? [3, 4, 5].filter(n => !bad.includes(n)).map(n => `num:${n}`) : [],
      fly: put && { from: `who-${put[1]}`, to: put[2] ? `photo-${put[0]}-${put[2]}-wheel` : `photo-${put[0]}-${put[1]}` },
      art: p === 'end' ? photos + sum('4 + 4 = 8') : album ? row + photos : car + row,
    };
  },
  next(state, act) {
    const { p, used, off, bad } = state;
    const v = ride.view(state);
    const fresh = { used: [], off: [], bad: [], put: null };
    if (act === 'go') return !v.go || v.last ? null : { ...fresh, p: { intro: 'seat', rule: 'mom', all: 'end' }[p], put: p === 'rule' ? ['mom', 'mom', 'dad'] : null };
    if (!v.acts.includes(act)) return null;
    const x = act.split(':')[1];
    if (p === 'seat') return x === 'wheel' ? { ...fresh, p: 'rule' } : { ...state, bad: [x] };
    if (p === 'ask') return x === '4' ? { ...fresh, p: 'dad' } : { ...state, bad: [...bad, Number(x)], put: null };
    if (used.includes(x)) return { ...state, off: add(off, x), put: null };
    const now = { ...state, used: add(used, x), put: [p, x] };
    return now.used.length < 4 ? now : { ...now, p: p === 'mom' ? 'ask' : 'all', used: [], off: [] };
  },
};

// ---------- «Сколько дорог»: лягушонок прыгает к маме по стрелкам ----------
// frog — где лягушонок; got — собранные кувшинки; bad — на что нажали зря (кувшинки или числа); oops — последнее нажатие было таким.
const PADS = { S: [34, 118], A: [120, 33], B: [120, 118], V: [120, 203], C: [206, 75], D: [206, 161], M: [292, 118] };
const JUMPS = ['SA', 'SB', 'SV', 'AC', 'BC', 'BD', 'VD', 'CM', 'DM'];
const PAD_NAMES = { A: 'Верхняя кувшинка', B: 'Средняя кувшинка', V: 'Нижняя кувшинка', C: 'Дальняя верхняя кувшинка', D: 'Дальняя нижняя кувшинка' };
const into = pad => JUMPS.filter(j => j[1] === pad).map(j => j[0]);
const LILY = svg('0 0 60 60', '<path d="M30 30L55 15A29 29 0 1 0 59 30z" fill="#3f9f5c"/><path d="M30 30L10 16M30 30L5 36M30 30L20 55M30 30l16 24" stroke="#5cb978" stroke-width="3" stroke-linecap="round"/>');
const frog = (extra = '') =>
  svg(
    '0 0 60 56',
    `<ellipse cx="30" cy="35" rx="26" ry="19" fill="#8fd14f"/><circle cx="16" cy="16" r="11" fill="#8fd14f"/><circle cx="44" cy="16" r="11" fill="#8fd14f"/><circle cx="16" cy="15" r="7" fill="#fff"/><circle cx="44" cy="15" r="7" fill="#fff"/><circle cx="17" cy="16" r="3.6" fill="#272042"/><circle cx="43" cy="16" r="3.6" fill="#272042"/><path d="M17 37c7 9 19 9 26 0" stroke="#2f6b1f" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="10" cy="35" r="3.5" fill="#f5a3a3"/><circle cx="50" cy="35" r="3.5" fill="#f5a3a3"/>${extra}`,
  );
const FROG = frog();
const MOM_FROG = frog('<path d="M30 9L17 1v15zM30 9l13-8v15z" fill="#e0457b"/><circle cx="30" cy="9" r="4.5" fill="#b52f62"/>');
const arrow = ([a, b], lit) => {
  const [[x1, y1], [x2, y2]] = [PADS[a], PADS[b]];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [(x2 - x1) / len, (y2 - y1) / len];
  const p = (t, side = 0) => `${(x1 + dx * t - dy * side).toFixed(1)} ${(y1 + dy * t + dx * side).toFixed(1)}`;
  const color = lit ? '#e8730c' : '#5f8fae';
  return `<path d="M${p(33)}L${p(len - 42)}" stroke="${color}" stroke-width="${lit ? 7 : 5}" stroke-linecap="round"/><path d="M${p(len - 31)}L${p(len - 45, 9)}L${p(len - 45, -9)}z" fill="${color}"/>`;
};
const NO_ARROW = 'Отсюда стрелки нет. Посмотри ещё!';
const pond = {
  answer: 4,
  same: ['cnt2-08', 'cnt2-09'],
  start: () => ({ p: 'hop', got: [], bad: [], oops: false, put: null, frog: 'S' }),
  view({ p, got, bad, oops, put, frog }) {
    const step = ['hop', 'C', 'rule', 'D', 'M', 'all', 'end'].indexOf(p);
    const goal = p === 'rule' ? 'C' : ['C', 'D', 'M'].includes(p) ? p : null;
    const ready = p === 'hop' ? got.length === 3 : (p === 'C' || p === 'D') && got.length === 2;
    const choice = ready ? [] : ({ hop: ['A', 'B', 'V', 'C', 'D'], C: ['A', 'B', 'V'], D: ['A', 'B', 'V', 'C'] }[p] ?? []);
    const free = choice.filter(x => !got.includes(x) && !bad.includes(x));
    const count = { S: null, A: 1, B: 1, V: 1, C: step >= 2 ? 2 : null, D: step >= 4 ? 2 : null, M: step >= 5 ? 4 : null };
    const lit = j => (p === 'hop' ? j[0] === 'S' && got.includes(j[1]) : j[1] === goal && (p === 'M' || p === 'rule' || got.includes(j[0])));
    const frogAt = p === 'end' ? 'M' : frog;
    const pad = x => {
      const [left, top] = PADS[x];
      const n = p === 'hop' ? (got.includes(x) ? 1 : null) : count[x];
      const here = frogAt === x && x !== 'S';
      const inside =
        x === 'S' ? `<span class="${frogAt === 'S' ? 'frog' : 'frog shadow'}">${placed('start', FROG)}</span>`
          : x === 'M' ? `<span class="frog">${MOM_FROG}</span>${here ? `<span class="kid">${placed('frog-M', FROG)}</span>` : ''}${n ? `<span class="badge">${digit(n, 'n-M')}</span>` : ''}`
            : `${here ? `<span class="frog">${placed(`frog-${x}`, FROG)}</span>` : ''}${n ? `<span class="${here ? 'badge' : 'count'}">${digit(n, `n-${x}`)}</span>` : x === goal ? '<span class="count">?</span>' : ''}`;
      const on = free.includes(x);
      return tap(
        `pad:${x}`, on, `sc-counting-pad ${x === 'S' || x === goal ? 'over' : ''} ${x === goal ? 'goal' : ''} ${bad.includes(x) ? 'used' : ''}`, `${PAD_NAMES[x]}${n ? `, путей: ${n}` : ''}`,
        `${LILY}${inside}`, `left:${((left / 328) * 100).toFixed(2)}%;top:${((top / 236) * 100).toFixed(2)}%`,
      );
    };
    // строка для сложения: числа прилетают с кувшинок, сумма потом улетает на свою кувшинку
    const from = p === 'rule' ? into('C') : p === 'C' || p === 'D' ? into(p) : [];
    const slot = x => `<span class="slot">${got.includes(x) || p === 'rule' ? digit(1, `add-${x}`) : ''}</span>`;
    const done = ready || p === 'rule';
    const line = {
      hop: '', M: numbers([2, 3, 4], bad), all: sum('2 + 2 = 4'), end: sum('2 + 2 = 4'),
    }[p] ?? `<div class="sc-counting-add">${from.map(slot).join('<span>+</span>')}<span>=</span><span class="slot">${done ? digit(2, 'sum') : ''}</span></div>`;
    const wrong = bad.at(-1);
    return {
      at: step + 1, of: 7, last: p === 'end', key: p === 'rule' || p === 'all',
      say: {
        hop: ready ? 'До каждой из трёх\u00a0— один путь!' : oops ? 'Со старта туда стрелки нет!' : got.length ? 'Куда ещё можно прыгнуть со старта?' : 'Лягушонок прыгает к маме по стрелкам. Куда он прыгнет сначала?',
        C: ready ? '1 + 1 = 2. Сюда два пути!' : oops ? NO_ARROW : 'Сколько путей сюда? Нажми, откуда ведут стрелки!',
        rule: 'Складывай числа тех мест, откуда ведут стрелки!',
        D: ready ? 'И сюда два пути!' : oops ? NO_ARROW : 'Теперь сюда. Нажми, откуда ведут стрелки!',
        M: wrong === 2 ? 'Стрелок две, а путей больше. Сложи числа!' : wrong === 3 ? 'Сложи числа там, откуда ведут стрелки!' : 'Сколько путей до мамы? Нажми на число!',
        all: 'До мамы два пути и ещё два. Всего четыре!',
        end: 'Подписывай числа и складывай. Ни один путь не потеряется!',
      }[p],
      go: ready ? (p === 'D' ? 'К маме!' : 'Дальше') : ({ rule: 'Дальше', all: 'Дальше', end: 'К задачам!' }[p] ?? null),
      acts: p === 'M' ? [2, 3, 4].filter(n => !bad.includes(n)).map(n => `num:${n}`) : free.map(x => `pad:${x}`),
      fly: {
        hop: put && { from: 'start', to: `frog-${put}` },
        C: put && (put[0] === '-' ? { from: `frog-${put[1]}`, to: 'start' } : { from: `n-${put}`, to: `add-${put}` }),
        rule: { from: 'sum', to: 'n-C' },
        D: put && { from: `n-${put}`, to: `add-${put}` },
        M: put && { from: 'sum', to: 'n-D' },
        all: { from: 'num-4', to: 'n-M' },
        end: { from: 'start', to: 'frog-M' },
      }[p],
      art: `<div class="sc-counting-pond"><svg viewBox="0 0 328 236" aria-hidden="true">${JUMPS.map(j => arrow(j, lit(j))).join('')}</svg>${Object.keys(PADS).map(pad).join('')}</div><div class="sc-counting-under">${line}</div>`,
    };
  },
  next(state, act) {
    const { p, got, bad, frog } = state;
    const v = pond.view(state);
    const fresh = { got: [], bad: [], oops: false, put: null, frog: 'S' };
    if (act === 'go') return !v.go || v.last ? null : { ...fresh, p: { hop: 'C', C: 'rule', rule: 'D', D: 'M', all: 'end' }[p], put: p === 'hop' ? `-${frog}` : p === 'D' ? 'D' : null };
    if (!v.acts.includes(act)) return null;
    const x = act.split(':')[1];
    if (p === 'M') return x === '4' ? { ...fresh, p: 'all' } : { ...state, bad: [...bad, Number(x)], put: null };
    const right = p === 'hop' ? ['A', 'B', 'V'].includes(x) : into(p).includes(x);
    return right ? { ...state, got: add(got, x), oops: false, put: x, frog: p === 'hop' ? x : 'S' } : { ...state, bad: add(bad, x), oops: true, put: null };
  },
};

// ---------- «Задачи со звёздочкой»: 7 орешков в 3 одинаковые миски ----------
// bowls — сколько в мисках; hand — орешек взят; from — откуда взят на пятом экране; rec — записанные способы;
// done — ход сделан, ждём кнопку; bad — миски, на которые нажали зря.
const NUT = svg('0 0 40 40', `<path d="M20 2c6 6 17 10 17 21 0 10-8 15-17 15S3 33 3 23C3 12 14 8 20 2z" fill="#b8733a"/><path d="M5 29c3 6 9 9 15 9s12-3 15-9c-8-5-22-5-30 0z" fill="#e6c08c"/><path d="M20 9v16M28 14l2 11" stroke="#96572a" stroke-width="2.5" stroke-linecap="round"/>${shine('M10 22c0-4 2-7 5-9')}`);
const BOWL = svg('0 0 100 44', '<path d="M4 6h92c0 22-14 34-30 36H34C18 40 4 28 4 6z" fill="#6fb7e6"/><rect x="1" y="1" width="98" height="10" rx="5" fill="#4a94c9"/><path d="M18 20c2 7 6 11 11 14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>');
const ROW = [[5, 52], [35, 52], [65, 52]]; // нижний ряд кучки: отступы слева и сверху, %
const HEAPS = [[], [[35, 52]], [[20, 52], [50, 52]], ROW, [...ROW, [20, 14]], [...ROW, [20, 14], [50, 14]]];
const PLACE = ['Первая миска', 'Вторая миска', 'Третья миска'];
const sorted = bowls => [...bowls].sort((a, b) => b - a).join(' ');
const nuts = {
  answer: 4,
  same: ['cnt2-11', 'cnt2-13', 'cnt2-15'],
  start: () => ({ p: 'last', bowls: [5, 1, 0], hand: true, from: null, rec: [], done: false, bad: [], put: null }),
  view({ p, bowls, hand, from, rec, done, bad, put }) {
    const step = ['last', 'four', 'same', 'three', 'other', 'two', 'stop', 'end'].indexOf(p);
    const last = p === 'end';
    const open = done || p === 'same' || p === 'stop' || last ? [] : hand ? { last: [0, 1, 2], other: [1, 2] }[p] ?? [1, 2] : p === 'other' ? [1, 2] : [0];
    const free = open.filter(i => !bad.includes(i) && !(hand && i === from));
    const verb = hand ? 'put' : 'take';
    const bowl = i =>
      tap(
        `${verb}:${i}`, free.includes(i), `sc-counting-bowl ${bad.includes(i) ? 'used' : ''}`, `${PLACE[i]}, орешков: ${bowls[i]}`,
        `<span class="heap">${range(bowls[i]).map(k => `<span style="left:${HEAPS[bowls[i]][k][0]}%;top:${HEAPS[bowls[i]][k][1]}%">${placed(`bowl-${i}-${k}`, NUT)}</span>`).join('')}</span>${BOWL}<b>${bowls[i]}</b>`,
      );
    const repeat = p === 'two' && done ? sorted(bowls) : null;
    const ways = first => rec.filter(x => x.startsWith(first));
    const list = ['5', '4', '3'].filter(x => ways(x).length).map(x =>
      `<div>${ways(x).map(w => `<span class="${w === repeat ? 'glow' : ''}"><b>${w[0]}</b> ${w.slice(2).replace(' ', '&nbsp;')}</span>`).join('')}${last ? `<i>${ways(x).length}</i>` : ''}</div>`,
    ).join('');
    return {
      at: step + 1, of: 8, last, key: p === 'same' || p === 'stop',
      say: {
        last: bad.length ? 'Одна миска осталась пустой. Так нельзя!' : '7 орешков, 3 миски. Положи последний! Пустых не оставляй.',
        four: done ? `${bowls[0]}, ${bowls[1]} и ${bowls[2]}\u00a0— новый способ!` : hand ? 'Положи его в другую миску!' : 'Возьми орешек из первой миски!',
        same: 'Миски одинаковые. Пиши от большего к меньшему!',
        three: hand ? 'Куда его положишь?' : 'Возьми из первой ещё один!',
        other: bad.length ? 'Миска станет пустой! Возьми из другой.' : hand ? 'Положи в соседнюю миску!' : 'Есть ещё способ! Первую миску не трогай.',
        two: done ? `Это ${repeat?.replaceAll(' ', ', ')}. Такой уже есть!` : hand ? 'Положи в любую другую!' : 'Возьми из первой ещё раз. Выйдет новый?',
        stop: 'Большая кучка не меньше трёх: 2\u00a0+\u00a02\u00a0+\u00a02\u00a0— только шесть!',
        end: 'Сначала 5, потом 4, потом 3. Всё нашли!',
      }[p],
      go: done ? (p === 'four' ? 'А если наоборот?' : 'Почему?') : ({ same: 'Дальше', stop: 'Сколько всего?', end: 'К задачам!' }[p] ?? null),
      acts: free.map(i => `${verb}:${i}`),
      fly: put,
      art: last
        ? `<div class="sc-counting-list big">${list}</div>${sum('1 + 1 + 2 = 4')}`
        : `<div class="sc-counting-table"><div class="hand">${hand ? placed('hand', NUT) : ''}</div><div class="bowls">${range(3).map(bowl).join('')}</div></div><div class="sc-counting-list">${list}</div>`,
    };
  },
  next(state, act) {
    const { p, bowls, hand, rec, bad } = state;
    const v = nuts.view(state);
    if (act === 'go') return !v.go || v.last ? null : { ...state, p: { four: 'same', same: 'three', two: 'stop', stop: 'end' }[p], done: false, put: null };
    if (!v.acts.includes(act)) return null;
    const i = Number(act.split(':')[1]);
    const move = d => bowls.map((n, j) => (j === i ? n + d : n));
    if (!hand) {
      if (bowls[i] === 1) return { ...state, bad: [i], put: null };
      return { ...state, bowls: move(-1), hand: true, from: i, bad: [], put: { from: `bowl-${i}-${bowls[i] - 1}`, to: 'hand' } };
    }
    const now = move(1);
    if (now.includes(0)) return { ...state, bad: add(bad, i), put: null };
    const way = sorted(now);
    const after = { ...state, bowls: now, hand: false, from: null, bad: [], rec: rec.includes(way) ? rec : [...rec, way].sort().reverse(), put: { from: 'hand', to: `bowl-${i}-${bowls[i]}` } };
    return p === 'four' || p === 'two' ? { ...after, done: true } : { ...after, p: { last: 'four', three: 'other', other: 'two' }[p] };
  },
};

export default {
  'counting-2kl-1': houses,
  'counting-2kl-2': ride,
  'counting-2kl-3': pond,
  'counting-2kl-4': nuts,
};
