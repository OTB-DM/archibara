// Сцены «Рыцарей и лжецов». Устройство сцены — в content/scenes.js.
// Слова жителей — в облачках на рисунке: короткие, их ребёнок читает кроме реплик Архибары.

import { APPLE, PEAR, placed, sum, svg } from './draw.js';

const person = (shirt, hair) =>
  svg(
    '0 0 90 100',
    `<path d="M10 100c0-24 15-34 35-34s35 10 35 34z" fill="${shirt}"/><circle cx="45" cy="40" r="26" fill="#ffd9b8"/>
     <path d="M18 40C16 18 30 8 46 8s30 11 26 32c-5-10-12-15-20-16-10 5-24 5-34 16z" fill="${hair}"/>
     <circle cx="36" cy="43" r="3.2" fill="#272042"/><circle cx="54" cy="43" r="3.2" fill="#272042"/><path d="M37 53c5 5 11 5 16 0" stroke="#272042" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  );
const [VIOLET, ORANGE, KAI, YAN] = [
  person('#8b6be8', '#5e321b'),
  person('#f08a3c', '#3b2a20'),
  person('#3f7fe8', '#7a4a28'),
  person('#1fa971', '#c98a2b'),
];
const SIGNS = {
  knight: svg('0 0 60 60', '<path d="M30 4l23 8v17c0 14-10 23-23 28C17 52 7 43 7 29V12z" fill="#168a5b"/><path d="M19 30l8 8 15-17" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  liar: svg('0 0 60 60', '<circle cx="30" cy="30" r="25" fill="#d43d43"/><path d="M21 21l18 18M39 21L21 39" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
};
const SIGN_NAMES = { knight: 'рыцарь', liar: 'лжец' };

/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
const tap = (act, on, cls, label, inside) =>
  on ? `<button class="${cls}" data-act="${act}" aria-label="${label}">${inside}</button>` : `<div class="${cls}">${inside}</div>`;
/** Житель: облачко со словами, рисунок, имя и знак. on — на него можно нажать; mark — прав он или ошибся. */
const resident = ({ act, on, picture, name, words, sign, at, mark, glow }) =>
  tap(
    act, on, `scene-one ${glow ? 'glow' : ''}`, `${name}${words ? `: ${words}` : ''}`,
    `<span class="scene-words ${words ? '' : 'quiet'} ${mark === undefined ? '' : mark ? 'right' : 'wrong'}">${words ? `«${words}»` : '…'}</span>
     <span class="scene-face">${picture}${sign ? `<span class="scene-sign">${at ? placed(at, SIGNS[sign]) : SIGNS[sign]}</span>` : ''}</span>
     <b>${name}${mark === undefined ? '' : mark ? ' прав' : ' ошибся'}</b>`,
  );
const folk = (people, small) => `<div class="scene-folk ${small ? 'small' : ''}">${people.map(resident).join('')}</div>`;
const thing = picture => `<div class="scene-thing">${picture}</div>`;

// ---------- «Остров правды и лжи»: проверь слова и узнаешь, кто говорит ----------
// step — номер экрана с нуля; heard — кого уже послушали; oops — выбрал лжеца; told — лжец уже сказал своё: его слова
// ребёнок читает до главной реплики, она закрывает рисунок.
const island = {
  answer: 'Ян',
  same: ['kn-05', 'kn-06'],
  start: () => ({ step: 0, heard: [], oops: false, told: false }),
  view({ step, heard, oops, told }) {
    const base = { at: step + 1, of: 7, last: step === 6, key: step === 2 || step === 5, go: null, acts: [], fly: null };
    if (step < 3) {
      const people = [
        { act: 'knight', on: step === 0, picture: VIOLET, name: 'Рыцарь', sign: 'knight', words: step > 0 && 'Это груша' },
        { act: 'liar', on: step === 1 && !told, picture: ORANGE, name: 'Лжец', sign: 'liar', words: told && 'Это мяч' },
      ];
      return {
        ...base,
        say: ['Это рыцарь. Он всегда говорит правду. Нажми на него!', 'А это лжец. Нажми и на него!', 'Лжец сказал неправду. Он врёт всегда!'][step],
        go: step === 2 ? 'Дальше' : told ? 'Это правда?' : null,
        acts: [['knight'], told ? [] : ['liar'], []][step],
        art: folk(people) + thing(PEAR),
      };
    }
    const all = heard.length === 2;
    const can = { kai: step === 3 ? !heard.includes('kai') : step === 4 && !oops, yan: step === 3 ? !heard.includes('yan') : step === 4 };
    const known = step >= 5;
    const people = [
      { act: 'kai', on: can.kai, picture: KAI, name: 'Кай', words: heard.includes('kai') && 'Это груша', sign: known || oops ? 'liar' : null },
      { act: 'yan', on: can.yan, picture: YAN, name: 'Ян', words: heard.includes('yan') && 'Это яблоко', sign: known ? 'knight' : null, glow: known },
    ];
    return {
      ...base,
      say: [
        'По виду их не отличить! Послушай Кая и Яна.',
        oops ? 'Кай сказал неправду. Рыцарь так не может!' : 'Кто из них рыцарь? Нажми на него!',
        'Ян сказал правду. Рыцарь — он!',
        'Проверь слова — и узнаешь, кто перед тобой.',
      ][step - 3],
      go: { 3: all ? 'Кто рыцарь?' : null, 5: 'Дальше', 6: 'К задачам!' }[step] ?? null,
      acts: ['kai', 'yan'].filter(x => can[x]),
      art: folk(people) + thing(APPLE),
    };
  },
  next(state, act) {
    const { step, heard } = state;
    const v = island.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1, oops: false } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'liar') return { ...state, told: true };
    if (step === 3) return { ...state, heard: [...heard, act] };
    if (step === 4 && act === 'kai') return { ...state, oops: true };
    return { ...state, step: step + 1, oops: false };
  },
};

// ---------- «Перебор случаев»: Кай «Ян — рыцарь», Ян «Мы с Каем разные» ----------
// Сходится только «оба лжецы»: если Кай рыцарь, то и Ян рыцарь, а он сказал неправду.
const cases = {
  answer: 'Оба лжецы',
  same: ['kn-07', 'kn-08', 'kn-09', 'kn-12'],
  start: () => ({ step: 0, heard: [], oops: false }),
  view({ step, heard, oops }) {
    const all = heard.length === 2;
    const can = {
      kai: step === 0 ? !heard.includes('kai') : step === 1 || step === 4,
      yan: step === 0 ? !heard.includes('yan') : step === 2,
    };
    const kai = step < 2 ? null : step < 5 ? 'knight' : 'liar';
    const yan = step === 3 || step === 4 ? 'knight' : step >= 6 ? 'liar' : null;
    const people = [
      { act: 'kai', on: can.kai, picture: KAI, name: 'Кай', words: heard.includes('kai') && 'Ян — рыцарь', sign: kai, at: 'kai' },
      { act: 'yan', on: can.yan, picture: YAN, name: 'Ян', words: heard.includes('yan') && 'Мы с Каем разные', sign: yan, at: 'yan' },
    ];
    // знаки лежат внизу всегда: видно, откуда взялся знак жителя; на шестом экране их выбирают
    const signs = ['knight', 'liar'].map(k => {
      const on = step === 5 && !(oops && k === 'knight');
      return tap(`sign:${k}`, on, 'scene-token', `Ян ${SIGN_NAMES[k]}`, `${placed(`tray-${k}`, SIGNS[k])}<b>${SIGN_NAMES[k]}</b>`);
    });
    const acts = [...['kai', 'yan'].filter(x => can[x]), ...(step === 5 ? (oops ? ['sign:liar'] : ['sign:knight', 'sign:liar']) : [])];
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 3 || step === 6, acts,
      fly: { 2: { from: 'tray-knight', to: 'kai' }, 3: { from: 'tray-knight', to: 'yan' }, 5: oops ? null : { from: 'tray-liar', to: 'kai' }, 6: { from: 'tray-liar', to: 'yan' } }[step] ?? null,
      say: [
        'Кто такие Кай и Ян? Послушай обоих!',
        'Пусть Кай рыцарь. Нажми на него!',
        'Тогда Кай сказал правду: Ян — рыцарь. Нажми на Яна!',
        'Оба рыцари, а Ян сказал: «Мы разные». Не сходится!',
        'Значит, Кай не рыцарь, а лжец. Нажми!',
        oops ? 'Тогда Кай сказал правду. А он лжец!' : 'Кай соврал про Яна. Кто же Ян?',
        'Ян тоже соврал: они не разные. Всё сходится!',
        'Предположи и проверь. Не сходится? Пробуй наоборот!',
      ][step],
      go: { 0: all ? 'Проверим!' : null, 3: 'Дальше', 6: 'Дальше', 7: 'К задачам!' }[step] ?? null,
      art: folk(people) + (step === 7 ? sum('Оба лжецы') : `<div class="scene-tray">${signs.join('')}</div>`),
    };
  },
  next(state, act) {
    const { step, heard } = state;
    const v = cases.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1 } : null;
    if (!v.acts.includes(act)) return null;
    if (step === 0) return { ...state, heard: [...heard, act] };
    if (act === 'sign:knight') return { ...state, oops: true };
    return { ...state, step: step + 1, oops: false };
  },
};

// ---------- «Что скажет лжец»: в коробке 3 конфеты, лжец говорит «больше трёх», потом «меньше трёх» ----------
// out — убранные числа, kept — числа, которые ребёнок пробовал убрать зря; oops — последнее нажатие было таким;
// told — лжец ответил, его слова читают до главной реплики.
const NUMBERS = [1, 2, 3, 4, 5];
const CANDY = svg('0 0 80 50', '<path d="M20 25L3 11v28zM60 25l17-14v28z" fill="#f5a3c0"/><ellipse cx="40" cy="25" rx="24" ry="18" fill="#e0457b"/><path d="M31 11c-5 9-5 19 0 28M46 9c-5 11-5 21 0 32" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>');
const BOX = svg('0 0 120 84', '<rect x="12" y="30" width="96" height="50" rx="6" fill="#c98a4b"/><rect x="5" y="16" width="110" height="20" rx="6" fill="#a8653a"/><path d="M53 16h14v64H53z" fill="#ffd45e"/><path d="M60 16c-20-16-30-4-20 0zM60 16c20-16 30-4 20 0z" fill="#ffb323"/>');
const wrongNumber = (step, n) => (step === 2 ? n > 3 : n < 3); // это число лжец исключил
const candies = {
  answer: 3,
  same: ['kn2-02', 'kn2-03', 'kn2-04'],
  start: () => ({ step: 0, out: [], kept: [], oops: false, told: false }),
  view({ step, out, kept, oops, told }) {
    const picking = step === 2 || step === 5;
    const free = picking ? NUMBERS.filter(n => !out.includes(n) && !kept.includes(n)) : [];
    const words = step < 1 && !told ? null : step < 3 || (step === 3 && !told) ? 'Их больше трёх' : 'Их меньше трёх';
    const ask = (step === 0 || step === 3) && !told;
    const liar = `<div class="scene-liar">${resident({ act: 'liar', on: ask, picture: ORANGE, name: 'Лжец', sign: 'liar', words })}</div>`;
    const cards = NUMBERS.map(n => {
      const gone = out.includes(n);
      const cls = `scene-num ${gone ? 'out' : ''} ${step >= 6 && n === 3 ? 'glow' : ''}`;
      return tap(`num:${n}`, free.includes(n), cls, `Убрать число ${n}`, `${n}`);
    });
    const box =
      step === 7 ? `<div class="scene-open">${CANDY.repeat(3)}</div>` : tap('box', step === 6, 'scene-box', 'Открыть коробку', BOX);
    return {
      at: step + 1, of: 8, last: step === 7, key: step === 1 || step === 4, fly: null,
      acts: [...(ask ? ['liar'] : []), ...free.map(n => `num:${n}`), ...(step === 6 ? ['box'] : [])],
      go: told ? 'Это правда?' : ({ 1: 'Дальше', 4: 'Дальше', 7: 'К задачам!' }[step] ?? null),
      say: [
        'В коробке от 1 до 5 конфет. Спроси лжеца!',
        'Лжец соврал! Значит, конфет не больше трёх.',
        oops ? 'Это число не больше трёх. Оставь его!' : 'Убери числа больше трёх. Нажимай на них!',
        'Спроси лжеца ещё раз!',
        'Опять неправда: конфет не меньше трёх!',
        oops ? 'Три — не меньше трёх. Оставь!' : 'Теперь убери числа меньше трёх.',
        'Осталось одно число. Открой коробку!',
        'Лжец врал, а мы узнали правду!',
      ][step],
      art: `${liar}${box}<div class="scene-nums">${cards.join('')}</div>`,
    };
  },
  next(state, act) {
    const { step, out, kept } = state;
    const v = candies.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: step + 1, told: false } : null;
    if (!v.acts.includes(act)) return null;
    if (act === 'liar') return { ...state, told: true };
    if (!act.startsWith('num:')) return { ...state, step: step + 1 };
    const n = Number(act.slice(4));
    if (!wrongNumber(step, n)) return { ...state, kept: [...kept, n].sort(), oops: true };
    const now = [...out, n].sort();
    const done = NUMBERS.every(x => !wrongNumber(step, x) || now.includes(x));
    return { ...state, step: done ? step + 1 : step, out: now, kept: done ? [] : kept, oops: false };
  },
};

// ---------- «Сколько правды?»: Кай «Он под шляпой», Ян «Он не под корзиной», прав ровно один ----------
// seen — проверенные места по порядку: последнее — то, где котёнок сейчас.
const KITTEN = svg('0 0 70 56', '<path d="M12 26L10 4l16 9h18l16-9-2 22z" fill="#f0a04b"/><ellipse cx="35" cy="32" rx="26" ry="21" fill="#f0a04b"/><circle cx="26" cy="29" r="3.4" fill="#272042"/><circle cx="44" cy="29" r="3.4" fill="#272042"/><path d="M31 37h8l-4 4z" fill="#d4576b"/><path d="M20 38L5 36M20 42L7 45M50 38l15-2M50 42l13 3" stroke="#7a4a28" stroke-width="2" stroke-linecap="round"/>');
const PLACES = {
  hat: { name: 'Шляпа', picture: svg('0 0 90 60', '<path d="M24 46V18c0-12 42-12 42 0v28z" fill="#5a4fa8"/><path d="M24 34h42v11H24z" fill="#ffb323"/><ellipse cx="45" cy="48" rx="42" ry="9" fill="#473d8f"/>') },
  bucket: { name: 'Ведро', picture: svg('0 0 90 60', '<path d="M27 8h36l11 48H16z" fill="#3f9ad4"/><ellipse cx="45" cy="8" rx="18" ry="5" fill="#2c78ab"/><path d="M22 34h46" stroke="#bfe3f7" stroke-width="5"/>') },
  basket: { name: 'Корзина', picture: svg('0 0 90 60', '<path d="M22 10h46l12 46H10z" fill="#d6a45c"/><path d="M20 22h50M16 34h58M13 46h64M34 10l-6 46M56 10l6 46M45 10v46" stroke="#9c6b2c" stroke-width="3"/>') },
};
const PLACE_IDS = Object.keys(PLACES);
/** Кто прав, если котёнок здесь: [Кай, Ян]. */
const truth = place => [place === 'hat', place !== 'basket'];
const kitten = {
  answer: 'Под ведром',
  same: ['kn2-06', 'kn2-07'],
  start: () => ({ step: 0, seen: [] }),
  view({ step, seen }) {
    // step: 0 — начало, 1 — проверка мест, 2 — главная реплика, 3 — вывод
    const here = step === 0 ? null : step >= 2 ? 'bucket' : (seen.at(-1) ?? null);
    const all = seen.length === 3;
    const right = here ? truth(here) : [];
    const people = [
      { picture: KAI, name: 'Кай', words: 'Он под шляпой', mark: right[0] },
      { picture: YAN, name: 'Ян', words: 'Он не под корзиной', mark: right[1] },
    ];
    const free = step === 1 ? PLACE_IDS.filter(p => !seen.includes(p)) : [];
    const cells = PLACE_IDS.map(p =>
      tap(
        `place:${p}`, free.includes(p), `scene-place ${step >= 2 && p === 'bucket' ? 'glow' : ''}`, PLACES[p].name,
        `${PLACES[p].picture}<span class="scene-cat">${p === here ? placed(`cat-${p}`, KITTEN) : ''}</span><b>${seen.includes(p) ? `Правы: ${truth(p).filter(Boolean).length}` : PLACES[p].name}</b>`,
      ),
    );
    const result = { hat: 'Правы оба. Не подходит!', basket: 'Ошиблись оба. Не подходит!', bucket: 'Прав ровно один. Подходит!' }[here];
    return {
      at: step === 0 ? 1 : step === 1 ? 2 + seen.length : 4 + step, of: 7, last: step === 3, key: step === 2,
      acts: free.map(p => `place:${p}`),
      fly: step === 1 && seen.length > 1 ? { from: `cat-${seen.at(-2)}`, to: `cat-${here}` } : null,
      go: [`Проверим!`, all ? 'Где котёнок?' : null, 'Дальше', 'К задачам!'][step],
      say: [
        'Котёнок спрятался! Кай и Ян подсказывают. Прав только один.',
        !here ? 'Проверь каждое место. Нажми на любое!' : all ? result : `${result} Проверь другое место.`,
        'Прав один, только если котёнок под ведром!',
        'Проверь все места и сосчитай, кто прав.',
      ][step],
      art: folk(people, true) + `<div class="scene-places">${cells.join('')}</div>` + (step === 3 ? sum('Под ведром') : ''),
    };
  },
  next(state, act) {
    const v = kitten.view(state);
    if (act === 'go') return v.go && !v.last ? { ...state, step: state.step + 1 } : null;
    return v.acts.includes(act) ? { ...state, seen: [...state.seen, act.slice(6)] } : null;
  },
};

export default {
  'knights-1': island,
  'knights-2': cases,
  'knights-2kl-1': candies,
  'knights-2kl-2': kitten,
};
