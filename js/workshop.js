// Мастерская Архимеда: какие детали бывают, сколько их получено и какие ждут установки. Без DOM.
//
// Одна деталь — за каждый новый пройденный урок или испытание, по порядку каталога. Полученное не хранится, а
// считается: сколько уроков пройдено с тех пор, как мастерская появилась. Поэтому повтор урока, проваленное
// испытание и вторая вкладка лишней детали не дают. Хранятся две вещи (state.workshop в js/store.js):
//   from — сколько уроков было пройдено, когда мастерская появилась (за них деталей нет);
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
 *  Исключений не бросает: ошибка при загрузке стоила бы ребёнку всего прогресса. */
export function readWorkshop(saved, lessonsDone) {
  if (!Number.isInteger(saved?.from) || saved.from < 0) return { from: lessonsDone, on: [] };
  // from больше числа уроков бывает только в испорченном файле: деталей пришлось бы ждать без объяснений
  return { ...saved, from: Math.min(saved.from, lessonsDone), on: Array.isArray(saved.on) ? saved.on.filter(x => typeof x === 'string') : [] };
}

/** Сколько деталей получено. */
export const countGot = (workshop, lessonsDone) => Math.max(0, Math.min(PARTS.length, lessonsDone - workshop.from));

/** Как стоят дела: got — полученные детали, waiting — ещё не поставленные, mechs — механизмы для полки.
 *  Незнакомые и ещё не полученные ключи в on пропускаются. */
export function overview(workshop, lessonsDone) {
  const got = PARTS.slice(0, countGot(workshop, lessonsDone));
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
  empty: 'Пройди новый урок — получишь первую деталь',
  place: 'Нажми на деталь, и она встанет на место',
  next: 'Следующая деталь — за новый урок',
  built: 'Собрано! Теперь можно запустить',
  all: 'Вся коллекция собрана!',
  over: 'Все уроки пройдены! Новых деталей пока нет',
  slot: 'за новый урок',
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
