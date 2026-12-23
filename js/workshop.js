// Мастерская Архимеда: какие детали бывают, сколько их получено и какие ждут установки. Без DOM.
//
// Деталь дают двое: испытание, пройденное впервые, и сундучок за три поручения дня (js/quests.js). Идут детали по
// порядку каталога. Полученное не хранится, а считается по отметкам прогресса, поэтому повтор, провал и вторая
// вкладка лишней детали не дают. Отметки: lessons[испытание].part и days[дата].chest === 'open'. В state.workshop:
//   base — сколько деталей пришло по прежнему правилу, «за каждый новый урок» (до 24.12.2026);
//   from — сколько уроков было пройдено, когда мастерская появилась: нужно прежним сборкам и для расчёта base;
//   on   — какие детали уже поставлены.
//
// Названия — здесь, а рисунки — в js/mechanisms.js: он большой и грузится, только когда нужен.
// Совпадение каталога с рисунками сверяет tools/check.mjs.

export const MECHS = [
  { id: 'screw', name: 'Винт', parts: { trestle: 'Козлы', tub: 'Кадка', pipe: 'Труба', screw: 'Винт', crank: 'Ручка' } },
  { id: 'lever', name: 'Рычаг', parts: { stone: 'Камень', axis: 'Опора', beam: 'Балка', planet: 'Планета', orange: 'Апельсин' } },
  { id: 'catapult', name: 'Катапульта', parts: { wheels: 'Колёса', frame: 'Рама', rope: 'Канат', lever: 'Рычаг', cup: 'Чаша', winch: 'Лебёдка' } },
  { id: 'pulleys', name: 'Блоки', parts: { frame: 'Рама', top: 'Верхний блок', load: 'Камень', low: 'Нижний блок', rope: 'Верёвка' } },
  { id: 'ship', name: 'Корабль', parts: { hull: 'Корпус', towers: 'Башни', masts: 'Мачты', sails: 'Паруса', rudder: 'Руль', oars: 'Вёсла' } },
  { id: 'sphere', name: 'Небесный шар', parts: { stand: 'Подставка', gears: 'Шестерёнки', sky: 'Звёздное небо', earth: 'Земля', lights: 'Светила', crank: 'Ручка' } },
];

/** Все детали по порядку выдачи: { key, mech, id, name, n, of } — n-я из of у своего механизма. */
export const PARTS = MECHS.flatMap(m =>
  Object.entries(m.parts).map(([id, name], i, all) => ({ key: `${m.id}-${id}`, mech: m.id, id, name, n: i + 1, of: all.length })),
);

/** Привести мастерскую из файла прогресса к рабочему виду. Нет её — все начинают с нуля: прошлые уроки не в счёт.
 *  Нет base — файл прежней сборки: полученное за уроки остаётся. Исключений не бросает: ошибка при загрузке стоила бы
 *  ребёнку всего прогресса. */
export function readWorkshop(saved, lessonsDone) {
  const good = x => Number.isInteger(x) && x >= 0;
  if (!saved || typeof saved !== 'object') return { from: lessonsDone, on: [], base: 0 };
  // from больше числа уроков или негодный бывает только в испорченном файле; уцелевший base детали сохраняет
  const from = good(saved.from) ? Math.min(saved.from, lessonsDone) : lessonsDone;
  const base = Math.min(PARTS.length, good(saved.base) ? saved.base : lessonsDone - from);
  return { ...saved, from, on: Array.isArray(saved.on) ? saved.on.filter(x => typeof x === 'string') : [], base };
}

const marked = (records, test) => Object.values(records ?? {}).filter(test).length;
/** Сколько деталей получено. */
export const countGot = ({ workshop, lessons, days }) =>
  Math.min(PARTS.length, workshop.base + marked(lessons, l => l?.part === true) + marked(days, d => d?.chest === 'open'));

/** Как стоят дела: got — полученные детали (их count), waiting — ещё не поставленные, mechs — механизмы для полки.
 *  Незнакомые и ещё не полученные ключи в on пропускаются. */
export function overview(workshop, count) {
  const got = PARTS.slice(0, count);
  const on = new Set(workshop.on);
  const mechs = MECHS.map(m => {
    const mine = got.filter(p => p.mech === m.id);
    const placed = mine.filter(p => on.has(p.key));
    const of = Object.keys(m.parts).length;
    return { ...m, got: mine, placed, of, built: placed.length === of, open: mine.length > 0 };
  });
  return { got, waiting: got.filter(p => !on.has(p.key)), mechs };
}

/** Какой механизм показать первым: ждёт деталь → начатый → последний собранный → первый. */
export function mechToShow({ waiting, mechs }) {
  return waiting[0]?.mech ?? (mechs.find(m => m.open && !m.built) ?? mechs.filter(m => m.built).at(-1) ?? mechs[0]).id;
}

export const TEXTS = {
  empty: 'Первая деталь — за испытание или в сундучке за поручения',
  place: 'Нажми на деталь, и она встанет на место',
  next: 'Следующая деталь — за испытание или в сундучке',
  chest: 'Сундучок готов! В нём следующая деталь',
  slot: 'испытание или сундучок',
  // все испытания пройдены: повтор детали не даёт, остаётся сундучок
  emptyChest: 'Первая деталь — в сундучке за поручения',
  nextChest: 'Следующая деталь — в сундучке за поручения',
  slotChest: 'сундучок',
  toQuests: 'К поручениям',
  toChest: 'К сундучку',
  built: 'Собрано! Теперь можно запустить',
  all: 'Вся коллекция собрана!',
  ahead: 'Впереди',
  done: 'Собрано',
  broken: 'Рисунки не загрузились',
};

// ---------- рисунки ----------
let loaded = null;
/** Рисунки, если уже загружены: тогда экран рисуется сразу. */
export const drawingsNow = () => loaded;
export async function drawings() {
  return (loaded ??= await import('./mechanisms.js'));
}
