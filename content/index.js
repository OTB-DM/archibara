// Реестр контента: собирает темы и карту курса, умеет подобрать задачи для урока.

import { mulberry32, shuffle } from '../js/util.js';
import { course } from './course.js';
import { grade2, GRADE2_ONLY } from './grade2.js';
import parity from './topics/parity.js';
import pigeonhole from './topics/pigeonhole.js';
import knights from './topics/knights.js';
import counting from './topics/counting.js';
import numbers from './topics/numbers.js';
import motion from './topics/motion.js';
import patterns from './topics/patterns.js';
import sets from './topics/sets.js';
import g2Knights from './grade2/knights.js';
import g2Counting from './grade2/counting.js';
import g2Pigeonhole from './grade2/pigeonhole.js';
import g2Parity from './grade2/parity.js';
import g2Equalize from './grade2/equalize.js';
import g2Cells from './grade2/cells.js';
import g2Tricks from './grade2/tricks.js';
import g2Arrange from './grade2/arrange.js';
import g2Space from './grade2/space.js';
import g2Measures from './grade2/measures.js';
import clsParity from './class/parity.js';
import clsPigeonhole from './class/pigeonhole.js';
import clsKnights from './class/knights.js';
import clsCounting from './class/counting.js';
import clsNumbers from './class/numbers.js';
import clsMotion from './class/motion.js';
import clsPatterns from './class/patterns.js';
import clsSets from './class/sets.js';
import clsEqualize from './class/equalize.js';
import clsCells from './class/cells.js';
import clsTricks from './class/tricks.js';
import clsArrange from './class/arrange.js';
import clsSpace from './class/space.js';
import clsMeasures from './class/measures.js';

// Задачи только для версии для класса (content/class/<тема>.js). В проекте модули пустые, и всё ниже
// ничего не меняет: темы — те же объекты, белые списки и уроки — прежние. В сборке для класса модули
// подменены настоящими (ADR «Версия для класса: одна кодовая база, издание выбирается при сборке»).
const CLASS = {
  parity: clsParity,
  pigeonhole: clsPigeonhole,
  knights: clsKnights,
  counting: clsCounting,
  numbers: clsNumbers,
  motion: clsMotion,
  patterns: clsPatterns,
  sets: clsSets,
  equalize: clsEqualize,
  cells: clsCells,
  tricks: clsTricks,
  arrange: clsArrange,
  space: clsSpace,
  measures: clsMeasures,
};
const OWN = { parity, pigeonhole, knights, counting, numbers, motion, patterns, sets };

// Свои задачи линии 2 класса (content/grade2/<тема>.js) — в обоих изданиях. Урок без списка only их не берёт,
// поэтому прежние уроки от них не меняются (ADR «Линия 2 класса…», поправка 20.12.2026).
export const GRADE2_OWN = { knights: g2Knights, counting: g2Counting, pigeonhole: g2Pigeonhole, parity: g2Parity, equalize: g2Equalize, cells: g2Cells, tricks: g2Tricks, arrange: g2Arrange, space: g2Space, measures: g2Measures };
const lineOnly = new Set(Object.values(GRADE2_OWN).flatMap(m => [...m.tasks, ...m.generators]).map(x => x.id));

/** Тема со своими задачами линии и задачами для класса — новым объектом; без них — та же тема. */
const withExtra = (name, t) => {
  const extra = [GRADE2_OWN[name], CLASS[name]].filter(m => m && (m.tasks.length || m.generators.length));
  return extra.length ? { ...t, tasks: [t, ...extra].flatMap(m => m.tasks), generators: [t, ...extra].flatMap(m => m.generators) } : t;
};
// Темы линии: в content/topics/ их нет, вся тема — модуль content/grade2/<тема>.js с теорией (вторая поправка 20.12.2026).
const LINE_TOPICS = Object.entries(GRADE2_OWN)
  .filter(([name]) => !OWN[name])
  .map(([name, m]) => [name, { theory: m.theory, tasks: [], generators: [] }]);
export const topics = Object.fromEntries([...Object.entries(OWN), ...LINE_TOPICS].map(([name, t]) => [name, withExtra(name, t)]));

// Записи белого списка: дописываются в те же массивы GRADE2_ONLY — на них ссылаются уроки линии (only).
for (const [name, c] of Object.entries(CLASS)) {
  if (!c.only.length) continue;
  if (!GRADE2_ONLY[name]) throw new Error(`задачи для класса: у темы «${name}» в линии 2 класса нет белого списка`);
  GRADE2_ONLY[name].push(...c.only);
}

// Уроки для класса: по разделу (`unit`), перед уроком `before`; без `before` — перед испытанием раздела.
// Куда урок попадает, решает раздел:
//   - раздел курса, взятый линией целиком (`numbers`), и свой раздел линии (`counting-2kl`) — урок встаёт в него;
//   - раздел, из которого линия берёт поимённые уроки (`knights`), урок получить не может.
// Такой раздел, неизвестный раздел, урок `before` не из раздела, раздел другой темы — ошибка при загрузке:
// иначе урок молча пропал бы или встал не туда.
const CLASS_LESSONS = Object.entries(CLASS).flatMap(([topic, c]) => c.lessons.map(l => ({ ...l, topic })));
const UNITS = new Map([...course, ...grade2.filter(e => e.id)].map(u => [u.id, u]));
const NAMED = new Set(grade2.filter(e => e.unit && e.lessons).map(e => e.unit));
for (const l of CLASS_LESSONS) {
  const u = UNITS.get(l.unit);
  if (!u) throw new Error(`урок для класса ${l.id}: нет раздела «${l.unit}»`);
  if (NAMED.has(l.unit)) throw new Error(`урок для класса ${l.id}: из раздела «${l.unit}» линия берёт поимённые уроки`);
  // тема урока — тема раздела: урок модуля одной темы в разделе другой брал бы чужие задачи
  if (u.topic !== l.topic) throw new Error(`урок для класса ${l.id}: раздел «${l.unit}» другой темы`);
  if (l.before && !u.lessons.some(x => x.id === l.before)) throw new Error(`урок для класса ${l.id}: в разделе «${l.unit}» нет урока «${l.before}»`);
}

/** Уроки раздела вместе с уроками для класса: перед `before`, без него — перед испытанием, без испытания — в конец. */
function withClassLessons(unitId, list) {
  const out = [...list];
  for (const { unit, before, topic, ...l } of CLASS_LESSONS) {
    if (unit !== unitId) continue;
    const i = before ? out.findIndex(x => x.id === before) : out.findIndex(x => x.boss);
    out.splice(i < 0 ? out.length : i, 0, l);
  }
  return out;
}

const taskIndex = new Map(); // id задачи → { task, topic }
const genIndex = new Map(); // id генератора → { gen, topic }
for (const [topic, t] of Object.entries(topics)) {
  for (const task of t.tasks) taskIndex.set(task.id, { task, topic });
  for (const gen of t.generators) genIndex.set(gen.id, { gen, topic });
}

/** Разделы для карты: номера по порядку, теория (своя у раздела или теория темы), уроки со ссылкой на раздел и тему. */
const build = list =>
  list.map(({ named, ...u }, i) => ({
    ...u,
    no: i + 1,
    theory: u.theory ?? topics[u.topic].theory,
    theoryId: u.theoryId ?? u.id, // по этому ключу помним, что теорию уже показывали
    // раздел с поимённо взятыми уроками уроков для класса не получает (см. выше)
    lessons: (named ? u.lessons : withClassLessons(u.id, u.lessons)).map((l, j) => ({ ...l, unit: u.id, topic: u.topic, no: j + 1 })),
  }));

/** Раздел линии: объект с id берётся как есть; { unit, lessons?, … } — раздел курса: целиком или с перечнем уроков.
 *  В перечне строка — урок курса, объект — урок линии. Остальные поля (title, theory, theoryId…) — вместо полей курса. */
function lineUnit(entry) {
  if (entry.id) return entry;
  const { unit, ...own } = entry;
  const u = course.find(x => x.id === unit);
  if (!u) throw new Error(`линия: в курсе нет раздела «${unit}»`);
  if (!own.lessons) return { ...u, ...own };
  return {
    ...u,
    ...own,
    named: true,
    lessons: own.lessons.map(id => {
      if (typeof id === 'object') return id;
      const l = u.lessons.find(x => x.id === id);
      if (!l) throw new Error(`линия: в разделе «${unit}» нет урока «${id}»`);
      return l;
    }),
  };
}

function line(id, title, list) {
  const lineUnits = build(list.map(lineUnit));
  const lineLessons = lineUnits.flatMap(u => u.lessons);
  return { id, title, units: lineUnits, lessons: lineLessons, order: lineLessons.map(l => l.id) };
}

/** Линии — что показывает карта. Пока одна; следующий класс — ещё одна строка (и выбор линии у родителя). */
export const tracks = {
  grade2: line('grade2', '2 класс', grade2),
};
/** Линия по значению настройки; неизвестное значение и прежнее 'all' (полный курс, убран 22.12.2026) — линия 2 класса. */
export const trackById = id => (Object.hasOwn(tracks, id) ? tracks[id] : tracks.grade2);

/** Подходит ли задача или генератор уроку: по уровню и списку only. Без списка — всё, кроме своих задач линии. */
export const fitsLesson = (lesson, x) => lesson.levels.includes(x.level) && (lesson.only ? lesson.only.includes(x.id) : !lineOnly.has(x.id));

/** В испытании ошибка проливает каплю воды, поэтому туда не идут длинные задачи: «по шагам» и письменные. */
export const notForBoss = t => t.type === 'steps' || !!t.written;

/** Сгенерированная задача однозначно задаётся генератором и числом seed —
 *  это позволяет вернуть ту же самую задачу в «работе над ошибками». */
export function makeGenerated(genId, seed) {
  const e = genIndex.get(genId);
  if (!e) return null;
  return { key: `gen:${genId}:${seed}`, topic: e.topic, task: { level: e.gen.level, ...e.gen.make(mulberry32(seed)) } };
}

/** Найти задачу по ключу из статистики: либо id готовой задачи, либо 'gen:<генератор>:<seed>'. */
export function resolve(key) {
  if (key.startsWith('gen:')) {
    const [, genId, seed] = key.split(':');
    return makeGenerated(genId, Number(seed));
  }
  const e = taskIndex.get(key);
  return e ? { key, topic: e.topic, task: e.task } : null;
}

/**
 * Подобрать задачи для одного прохождения урока.
 * Сначала идут готовые задачи, которые ученик ещё не решал (или решал хуже всего),
 * примерно треть урока — свежесгенерированные, так что урок можно проходить повторно.
 */
export function pickTasks(lesson, taskStats = {}, rnd = Math.random) {
  const topic = topics[lesson.topic];
  const fits = x => fitsLesson(lesson, x);
  const statics = topic.tasks.filter(t => fits(t) && !(lesson.boss && notForBoss(t)));
  const gens = shuffle(topic.generators.filter(fits), rnd);
  const stat = t => taskStats[t.id] ?? { seen: 0, ok: 0 };
  const ranked = shuffle(statics, rnd).sort((a, b) => stat(a).ok - stat(b).ok || stat(a).seen - stat(b).seen);

  const wantGen = gens.length ? Math.max(1, Math.round(lesson.size / 3)) : 0;
  const items = ranked.slice(0, lesson.size - wantGen).map(task => ({ key: task.id, topic: lesson.topic, task }));

  const seen = new Set();
  for (let i = 0, tries = 0; items.length < lesson.size && gens.length && tries < 60; tries++) {
    const item = makeGenerated(gens[i % gens.length].id, Math.floor(rnd() * 2 ** 31));
    if (seen.has(item.task.q)) continue;
    seen.add(item.task.q);
    items.push(item);
    i++;
  }
  // От простого к сложному, внутри одного уровня — в случайном порядке.
  return shuffle(items, rnd).sort((a, b) => a.task.level - b.task.level);
}

/** Разминка вперемешку: сколько в ней задач и из скольких разделов — не меньше. */
export const WARMUP = { size: 5, topics: 3 };

/** Из чего её собрать: тема → генераторы, которые подходят пройденным урокам, а где их нет — готовые задачи.
 *  Тема входит, когда пройден хотя бы один её обычный урок. Задач «по шагам» и письменных в разминке нет, поэтому урок «Как на
 *  олимпиаде», пройденный раньше остальных, темы не даёт: одна готовая задача пришла бы дважды. */
export function warmupPools(passed) {
  const pools = new Map();
  for (const topic of new Set(passed.filter(l => !l.boss).map(l => l.topic))) {
    const mine = passed.filter(l => l.topic === topic);
    const fits = x => !notForBoss(x) && mine.some(l => fitsLesson(l, x));
    const gens = topics[topic].generators.filter(fits);
    const pool = gens.length ? gens : topics[topic].tasks.filter(fits);
    if (gens.length || pool.length > 1) pools.set(topic, pool);
  }
  return pools;
}

const idOf = key => (key.startsWith('gen:') ? key.split(':')[1] : key);

/**
 * Подобрать задачи для разминки; пройдено меньше трёх разделов — null.
 * Три раздела — те, что дольше всех в ней не были: поэтому за две недели приходит каждый. Ещё два — где больше ошибок или
 * давно ничего не решали, по возможности не из прошлой разминки. Разделов три или четыре — идут по кругу.
 * @param {object[]} passed  пройденные уроки линии
 * @param {object} known     состояние (js/store.js): topics, tasks, warmup
 * @param {string} today
 */
export function pickWarmup(passed, { topics: stats, tasks, warmup }, today, rnd = Math.random) {
  const pools = warmupPools(passed);
  if (pools.size < WARMUP.topics) return null;

  const past = date => (typeof date === 'string' && date <= today ? date : ''); // дата впереди — часы переводили: не в счёт
  const shown = topic => past(warmup.last[topic]);
  const need = topic => {
    const { n = 0, ok = 0, last } = stats[topic] ?? {};
    const days = past(last) ? Math.min(14, (Date.parse(today) - Date.parse(last)) / 864e5) : 14;
    return 1 - (ok + 1) / (n + 2) + days / 28;
  };
  const queue = shuffle([...pools.keys()], rnd).sort((a, b) => shown(a).localeCompare(shown(b)) || need(b) - need(a));
  const latest = shown(queue.at(-1));
  const again = topic => (shown(topic) === latest ? 1 : 0);
  const others = queue.splice(WARMUP.topics).sort((a, b) => again(a) - again(b) || need(b) - need(a));
  const names = shuffle([...queue, ...others.slice(0, WARMUP.size - WARMUP.topics)], rnd);

  const items = [];
  for (let i = 0; i < WARMUP.size; i++) {
    const topic = names[i % names.length];
    // задача 3-го уровня — не больше одной и последней
    const easy = pools.get(topic).filter(x => x.level < 3);
    const pool = i === WARMUP.size - 1 || !easy.length ? pools.get(topic) : easy;
    // сначала то, чего в этом разделе не было ни сейчас, ни в прошлый раз; из готовых — ещё и то, что решали реже
    const old = warmup.keys[topic] ?? [];
    const rank = x => (items.some(it => idOf(it.key) === x.id) ? 2 : 0) + (old.some(key => idOf(key) === x.id) ? 1 : 0);
    const seen = x => tasks[x.id]?.seen ?? 0;
    const [best] = shuffle(pool, rnd).sort((a, b) => rank(a) - rank(b) || seen(a) - seen(b));
    let item = resolve(best.id);
    if (best.make) {
      const same = new Set([...old.map(key => resolve(key)?.task.q), ...items.map(it => it.task.q)]);
      let tries = 0;
      do item = makeGenerated(best.id, Math.floor(rnd() * 2 ** 31));
      while (same.has(item.task.q) && ++tries < 60);
    }
    items.push(item);
  }
  // От простого к сложному, если соседние задачи при этом остаются из разных разделов.
  const byLevel = [...items].sort((a, b) => a.task.level - b.task.level);
  return byLevel.some((it, i) => it.topic === byLevel[i - 1]?.topic) ? items : byLevel;
}
