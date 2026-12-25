// Прогресс ученика: очки, серия дней, пройденные уроки, очередь ошибок, достижения.
// Хранится в localStorage браузера (в node — в памяти, чтобы работали проверки).

import { todayStr, addDays } from './util.js';
import { isComplete, entryProblem, rowOf } from './journal.js';
import { STORAGE_KEY, FEATURES } from './edition.js';
import { PARTS, countGot, overview, readWorkshop } from './workshop.js';
import { advance, allDone, isDone as questDone, needOf, readQuests } from './quests.js';

const KEY = STORAGE_KEY; // у каждого издания свой (js/edition.js)

const mem = new Map();
const storage =
  typeof localStorage !== 'undefined'
    ? localStorage
    : {
        getItem: k => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => void mem.set(k, v),
        removeItem: k => void mem.delete(k),
      };

const fresh = () => ({
  v: 1,
  name: '',
  xp: 0,
  coins: 0,
  dailyGoal: 50,
  days: {}, // '2026-12-06': { xp, lessons, paperXp?, review?, goal?, chest?, warmup? } — paperXp: очки за отметки родителя, в дневную цель
  // не входят; review: монеты за «работу над ошибками» в этот день уже получены; goal: за дневную цель — тоже; chest: сундучок за три поручения — 'ready'
  // или 'open'; warmup: разминка в этот день уже была. Запись дня заводит только занятие: по ней считают дни занятий
  streak: { count: 0, best: 0, last: null },
  lessons: {}, // lessonId: { stars, runs, part?, owed? } — part: за испытание, пройденное впервые, получена деталь мастерской;
  // owed: монеты за урок ещё не получены, решено было меньше половины. Нет отметки — получены
  tasks: {}, // taskId: { seen, ok } — чтобы в уроках сначала давать нерешённое
  topics: {}, // topicId: { n, ok, last? } — точность по темам; last — день последнего ответа (в старых файлах его нет)
  review: {}, // key: { box, due, topic, at? } — очередь «работы над ошибками»; at — когда ошиблись, мс: сутки после этого задача отдыхает
  achievements: {}, // id: дата получения
  purchases: [],
  seenTheory: {},
  // track — линия уроков на карте: пока одна, 'grade2' (2 класс); в старых файлах бывает 'all' (полный курс,
  // убран 22.12.2026) — читается как 'grade2'; читает настройку только js/flow.js
  settings: { sound: true, unlockAll: false, track: 'grade2' },
  stats: { answers: 0, correct: 0, bestCombo: 0, perfect: 0, bosses: 0, fixed: 0 },
  // Письменные задачи: PIN родителя, id недель, которые он открыл, и записи по ключам карточек:
  // { tries: ['7'], date, ok, xp, marks: { order, because, check, right }, paid: [] }
  paper: { pin: '', weeks: [], cards: {} },
  // Журнал проб. Новые ключи — только в конец: прежние сборки дописывают незнакомые ключи в конец и не теряют
  // их, и файл проходит круг через старую сборку с тем же порядком ключей.
  // trials — записи по id проб: { date, rows: [восемь id строк шкалы или ''], note, redo: [номера разобранных задач] };
  // paid — id проб, за которые очки уже начислены: удаление записи их не возвращает. Баллы не хранятся.
  journal: { trials: {}, paid: [] },
  // Награды от родителей (FEATURES.parentRewards): null — список ещё не заполняли (магазин показывает
  // начальный список издания), иначе [{ id, icon, title, price }].
  rewards: null,
  // Мастерская: from — сколько уроков было пройдено, когда она появилась; on — поставленные детали; base — детали,
  // полученные по прежнему правилу. Остальное считается (js/workshop.js).
  workshop: { from: 0, on: [], base: 0 },
  // Поручения дня (js/quests.js): date — чей набор, ids — три поручения, n — сколько в каждом сделано.
  quests: { date: '', ids: [], n: {} },
  // Разминка вперемешку (pickWarmup в content/index.js), по темам: keys — какие задачи были в ней в последний раз, last — в какой
  // день. Последний ключ — см. выше.
  warmup: { keys: {}, last: {} },
});

const NESTED = ['streak', 'settings', 'stats', 'paper', 'journal'];

/** Привести запись о разминке из файла к рабочему виду: негодное пропадает, исключений нет. */
function readWarmup(saved) {
  const was = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const good = (list, fits) => Object.fromEntries(Object.entries(list && typeof list === 'object' ? list : {}).filter(([, x]) => fits(x)));
  return {
    ...was,
    keys: good(was.keys, x => Array.isArray(x) && x.every(key => typeof key === 'string')),
    last: good(was.last, x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x)),
  };
}

function merge(base, saved) {
  const out = { ...base, ...saved };
  for (const k of NESTED) out[k] = { ...base[k], ...(saved[k] ?? {}) };
  // покупки из файла — чужие данные: только список объектов, иначе магазин падает, а покупка списывает монеты впустую
  out.purchases = Array.isArray(out.purchases) ? out.purchases.filter(p => p && typeof p === 'object' && !Array.isArray(p)) : [];
  out.workshop = readWorkshop(saved.workshop, Object.keys(out.lessons ?? {}).length);
  out.quests = readQuests(saved.quests);
  out.warmup = readWarmup(saved.warmup);
  return out;
}

function load() {
  try {
    const raw = storage.getItem(KEY);
    if (raw) return merge(fresh(), JSON.parse(raw));
  } catch {
    /* битые данные — начинаем заново */
  }
  return fresh();
}

export let state = load();

export function save() {
  storage.setItem(KEY, JSON.stringify(state));
}

// ---------- вторая вкладка ----------

/**
 * Принять состояние, сохранённое другой вкладкой: заменить своё в памяти тем же merge, что при загрузке.
 * Ничего не сохраняет — иначе две вкладки отвечали бы друг другу без конца. Битые данные и чужая
 * версия не принимаются. Без этого вкладка, открытая раньше, при следующем сохранении затирала бы
 * то, что записала другая, — например внесённую пробу.
 */
export function adoptSaved(raw) {
  if (!raw) return false;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!data || data.v !== 1) return false;
  state = merge(fresh(), data);
  return true;
}

/** Следить за сохранениями других вкладок (событие storage приходит только в них, не в ту, что сохранила). */
export function watchOtherTabs(onChange) {
  window.addEventListener('storage', e => {
    if (e.key === KEY && adoptSaved(e.newValue)) onChange();
  });
}

// ---------- чтение ----------

export function currentStreak() {
  const { count, last } = state.streak;
  const t = todayStr();
  return last === t || last === addDays(t, -1) ? count : 0;
}

export const practicedToday = () => state.streak.last === todayStr();
export const todayXp = () => state.days[todayStr()]?.xp ?? 0;
export const level = () => Math.floor(state.xp / 100) + 1;
export const isDone = id => !!state.lessons[id];

/** Открыт ли урок. Пройденный открыт всегда: новый урок, вставленный перед ним, его не запирает. */
export function isUnlocked(id, order) {
  if (state.settings.unlockAll || isDone(id)) return true;
  const i = order.indexOf(id);
  return i <= 0 || isDone(order[i - 1]);
}

// ---------- мастерская ----------
const partsGot = () => countGot(state);
export const workshopNow = () => overview(state.workshop, partsGot());
/** Все детали получены: в сундучке теперь монеты, за испытание детали нет. */
export const allParts = () => partsGot() === PARTS.length;
/** Поставить деталь на место. Ещё не полученная или уже поставленная — ничего не меняет. */
export function placePart(key) {
  if (!workshopNow().waiting.some(p => p.key === key)) return false;
  state.workshop.on.push(key);
  save();
  return true;
}

// ---------- поручения дня и сундучок ----------

/** Записать набор на сегодня. Составляет его js/flow.js: хранилище не знает ни карты уроков, ни снятых задач. */
export function setQuests(ids) {
  state.quests = { date: todayStr(), ids, n: {} };
  save();
}

/** Засчитать сделанное сегодняшним поручениям. Вместе с третьим появляется сундучок — один за дату. */
function moveQuests(sum) {
  const quests = state.quests.date === todayStr() ? advance(state.quests, sum) : [];
  return { quests, chest: quests.length > 0 && readyIfDone() };
}

/** Все поручения сделаны — сундучок готов. true — появился только что. */
function readyIfDone() {
  const today = todayStr();
  if (!allDone(state.quests) || state.days[today]?.chest) return false;
  (state.days[today] ??= { xp: 0, lessons: 0 }).chest = 'ready';
  return true;
}

/** Ошибка из очереди исправлена (с любой попытки): поручение двигается сразу, а не в итоге занятия. Решённая не с первой
 *  попытки остаётся в очереди, поэтому ключи засчитанных за день хранятся: одна задача — один раз. */
export function countFixed(key) {
  const { quests } = state;
  const fixed = Array.isArray(quests.fixed) ? quests.fixed : [];
  if (fixed.includes(key)) return { quests: [], chest: false };
  quests.fixed = [...fixed, key];
  const moved = moveQuests({ fixed: 1 });
  save();
  return moved;
}

/** Отметить поручение сделанным, когда выполнять его больше не на чем (решает js/flow.js). */
export function settleQuest(id) {
  if (!state.quests.ids.includes(id) || questDone(state.quests, id)) return;
  state.quests.n[id] = needOf(id);
  readyIfDone();
  save();
}

/** Дать вместо поручения другое: сегодня его уже не выполнить (решает js/flow.js). */
export function swapQuest(id, other) {
  state.quests.ids = state.quests.ids.map(x => (x === id ? other : x));
  save();
}

/** Самый ранний сундучок, который можно открыть: вчерашний не пропадает. */
const readyChest = () => Object.keys(state.days).sort().find(d => state.days[d]?.chest === 'ready');

/** Поручения для экранов. chest — сундучок сегодняшнего дня: 'closed', 'ready' или 'open'; ready — есть что открыть,
 *  хотя бы и вчерашнее; coins — внутри монеты: все детали уже получены. */
export function questsNow() {
  const { quests } = state;
  const list = quests.ids.map(id => ({ id, n: quests.n[id] ?? 0, need: needOf(id), done: questDone(quests, id) }));
  return { list, done: list.filter(q => q.done).length, chest: state.days[quests.date]?.chest ?? 'closed', ready: !!readyChest(), coins: allParts() };
}

/** Открыть сундучок: следующая деталь, а когда все получены — монеты. Открывать нечего — null, поэтому второе нажатие,
 *  вторая вкладка и перезагрузка ничего не добавляют. */
export function openChest() {
  const date = readyChest();
  if (!date) return null;
  const part = PARTS[partsGot()] ?? null;
  const coins = part ? 0 : COINS.chest;
  state.days[date].chest = 'open';
  state.coins += coins;
  save();
  return { part, coins };
}

const REST = 24 * 60 * 60 * 1000;
/** Ошибки, которые можно исправлять сейчас: срок наступил, и после ошибки прошли сутки. Без at (старый файл) и с негодным at решает срок.
 *  Время ошибки далеко в будущем — часы переводили назад: срок тоже оттуда, и ждать его нельзя. */
export function dueReview() {
  const t = todayStr();
  const now = Date.now();
  return Object.keys(state.review).filter(k => {
    const { due, at } = state.review[k];
    if (at - now >= REST) return true;
    return due <= t && !(Math.abs(now - at) < REST);
  });
}

export function lastDays(n = 7) {
  const t = todayStr();
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(t, i - n + 1);
    return { date, xp: state.days[date]?.xp ?? 0 };
  });
}

// ---------- достижения ----------

// retired — больше не выдаётся: видно только тем, кто успел получить. Новое не должно брать прежний id.
export const ACHIEVEMENTS = [
  { id: 'first', icon: '🚀', title: 'Старт!', desc: 'Пройди первый урок', test: s => Object.keys(s.lessons).length >= 1 },
  { id: 'perfect', icon: '💎', title: 'Чистая работа', desc: 'Пройди урок без единой ошибки', test: s => s.stats.perfect >= 1 },
  { id: 'combo10', icon: '⚡', title: 'Молния', desc: '10 верных ответов подряд', test: s => s.stats.bestCombo >= 10 },
  { id: 'streak3', icon: '🔥', title: 'Три дня подряд', desc: 'Занимайся 3 дня подряд', test: s => s.streak.best >= 3 },
  { id: 'streak7', icon: '🌋', title: 'Неделя без пропусков', desc: 'Занимайся 7 дней подряд', test: s => s.streak.best >= 7 },
  { id: 'xp100', icon: '⭐', title: 'Первая сотня', desc: 'Набери 100 XP', test: s => s.xp >= 100 },
  { id: 'xp500', icon: '🌟', title: 'Пятьсот!', desc: 'Набери 500 XP', retired: true },
  { id: 'xp1000', icon: '🏅', title: 'Тысячник', desc: 'Набери 1000 XP', test: s => s.xp >= 1000 },
  { id: 'boss1', icon: '🏆', title: 'Победитель', desc: 'Пройди первое испытание', test: s => s.stats.bosses >= 1 },
  { id: 'fixer', icon: '🔧', title: 'Мастер исправлений', desc: 'Исправь 10 своих ошибок', test: s => s.stats.fixed >= 10 },
  {
    id: 'course',
    icon: '👑',
    title: 'Весь курс',
    desc: 'Все уроки прежнего курса пройдены',
    // Итоговое достижение линии появится, когда выложены все её разделы: линия растёт, а выданное не отзывается.
    retired: true,
  },
];

/** Достижения для профиля: действующие и те из снятых, что уже получены. */
export const shownAchievements = () => ACHIEVEMENTS.filter(a => !a.retired || state.achievements[a.id]);

function checkAchievements() {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (!a.retired && !state.achievements[a.id] && a.test(state)) {
      state.achievements[a.id] = todayStr();
      got.push(a);
    }
  }
  return got;
}

// ---------- запись ----------

// Через сколько дней ошибка снова придёт на повторение после каждого верного ответа.
// После последнего интервала задача считается усвоенной и уходит из очереди.
const REVIEW_STEPS = [1, 3];

/** Записать ответ. Возвращает, сколько монет он принёс: монету даёт задача, которая ушла из очереди насовсем. */
export function recordAnswer({ key, topic, ok, review = false }) {
  const s = state;
  let coins = 0;
  const today = todayStr();
  s.stats.answers++;
  if (ok) s.stats.correct++;
  if (topic) {
    const t = (s.topics[topic] ??= { n: 0, ok: 0 });
    t.n++;
    if (ok) t.ok++;
    t.last = today;
  }
  if (!key.startsWith('gen:')) {
    const r = (s.tasks[key] ??= { seen: 0, ok: 0 });
    r.seen++;
    if (ok) r.ok++;
  }
  const item = s.review[key];
  if (!ok) {
    s.review[key] = { box: 0, due: today, topic, at: Date.now() };
  } else if (item && review) {
    s.stats.fixed++;
    if (item.box >= REVIEW_STEPS.length) {
      delete s.review[key];
      coins = COINS.mastered;
      s.coins += coins;
    } else {
      item.due = addDays(today, REVIEW_STEPS[item.box]);
      item.box++;
      delete item.at;
    }
  }
  save();
  return coins;
}

// Монеты — только за новое: каждая награда за урок и испытание приходит один раз, иначе их собирают повторами.
// chest — в сундучке за три поручения, когда деталей мастерской в нём больше нет.
export const COINS = { lesson: 5, threeStars: 3, boss: 20, bossStars: 10, review: 3, warmup: 3, mastered: 1, dailyGoal: 10, achievement: 10, chest: 5 };
/** Каждая подсказка в испытании уменьшает награду bossStars на столько монет, но не ниже нуля. */
export const HINT_COST = 2;

// Подсказка цен для родителя (экран «Награды и цены»): строка на каждый ключ COINS — новый ключ без строки
// не проходит npm run check. Число берётся только из c, в подписях цифр нет: подсказка не разойдётся
// с начислением в finishLesson.
export const COIN_HINT = {
  lesson: c => ({ label: 'Урок', coins: c.lesson, note: 'за первое прохождение, где решена хотя бы половина задач; повторы — без монет' }),
  threeStars: c => ({ label: 'Три звезды', coins: c.threeStars, note: 'ещё — когда урок впервые пройден без ошибок' }),
  boss: c => ({ label: 'Испытание раздела', coins: c.boss, note: 'за первое прохождение' }),
  bossStars: c => ({ label: 'Испытание: все капли целы', coins: c.bossStars, note: 'ещё — когда так вышло впервые; каждая подсказка уменьшает эту награду' }),
  review: c => ({ label: 'Работа над ошибками', coins: c.review, note: 'раз в день, если решена хоть одна задача; выбор со второй попытки не в счёт' }),
  warmup: c => ({ label: 'Разминка', coins: c.warmup, note: 'раз в день, если решена хотя бы половина задач' }),
  mastered: c => ({ label: 'Задача усвоена', coins: c.mastered, note: 'решена в повторениях трижды и ушла из них' }),
  dailyGoal: c => ({ label: 'Дневная цель', coins: c.dailyGoal, note: 'раз в день, когда набраны очки цели' }),
  achievement: c => ({ label: 'Достижение', coins: c.achievement, note: 'за каждое новое' }),
  chest: c => ({ label: 'Сундучок за поручения', coins: c.chest, note: 'раз в день, когда все детали мастерской получены; до этого в нём деталь' }),
};

/** Обычный день занятий: дневная цель и два новых урока. Подсказка считает цену награды в таких днях. */
export const typicalDay = (c = COINS) => c.dailyGoal + 2 * c.lesson;

/** Отметки о дневной цели в этом дне ещё нет: его могла начать прежняя сборка, а она за набранную цель уже заплатила. */
function markGoal() {
  const day = state.days[todayStr()];
  if (day) day.goal ??= todayXp() >= state.dailyGoal;
}

/** Сменить дневную цель. После выплаты новая цель в тот же день монет уже не даст; не было её — заплатит ближайший итог. */
export function setDailyGoal(n) {
  markGoal(); // по прежней цели: по новой не узнать, платили ли за неё
  state.dailyGoal = n;
  save();
}

/** Подвести итог занятия: очки, монеты, серия, достижения, поручения, деталь за испытание.
 *  Повтор того, что уже пройдено на три звезды (`practice`), — тренировка: очки идут в общий счёт,
 *  но дневную цель не двигают; монет за него нет. Нового на карте не осталось (nothingNew, знает js/flow.js) — двигают и повторы.
 *  Разминка — одна в день: вторая (`again` — начата до полуночи или в другой вкладке) не даёт ни монет, ни очков в цель. */
export function finishLesson(sum, { nothingNew = false } = {}) {
  const today = todayStr();
  markGoal();
  const streakBefore = currentStreak();
  const partsBefore = partsGot();
  let coins = 0;
  let dropsBonus = null; // монеты за все целые капли; null — награды не было
  const onMap = sum.kind === 'lesson' || sum.kind === 'boss'; // остальные занятия записи об уроке не заводят
  const before = onMap ? state.lessons[sum.lessonId] : undefined;
  const practice = before?.stars === 3;
  const again = sum.kind === 'warmup' && !!state.days[today]?.warmup;

  state.xp += sum.xp;
  const day = (state.days[today] ??= { xp: 0, lessons: 0 });
  if (!again && (!practice || nothingNew)) day.xp += sum.xp;

  // Серия считается за любое занятие с итогом, даже за проваленное испытание и досрочный выход из «работы над ошибками»:
  // важно, что ребёнок сегодня занимался.
  if (state.streak.last !== today) {
    state.streak.count = state.streak.last === addDays(today, -1) ? state.streak.count + 1 : 1;
    state.streak.last = today;
    state.streak.best = Math.max(state.streak.best, state.streak.count);
  }

  // «Работу над ошибками» можно закончить раньше (sum.left): награда та же — за решённое
  if (sum.kind === 'review' && (sum.passed || sum.left) && sum.earned && !day.review) {
    coins += COINS.review;
    day.review = true;
  }
  if (sum.kind === 'warmup') {
    if (!again && sum.half) coins += COINS.warmup;
    day.warmup = true;
    const { keys, last } = state.warmup;
    for (const topic of new Set(sum.tasks.map(t => t.topic))) {
      keys[topic] = sum.tasks.filter(t => t.topic === topic).map(t => t.key);
      last[topic] = today;
    }
  }
  if (sum.passed) {
    day.lessons++;
    if (onMap) {
      const rec = (state.lessons[sum.lessonId] ??= { stars: 0, runs: 0 });
      rec.runs++;
      rec.stars = Math.max(rec.stars, sum.stars);
      const boss = sum.kind === 'boss';
      if (boss) coins += rec.runs === 1 ? COINS.boss : 0;
      else if (!sum.half) {
        if (rec.runs === 1) rec.owed = true; // монеты не пропадают: придут, когда решена половина
      } else if (rec.runs === 1 || rec.owed === true) {
        coins += COINS.lesson;
        delete rec.owed;
      }
      if (rec.runs === 1 && boss && !allParts()) rec.part = true;
      if (sum.stars === 3 && !practice) {
        // три звезды в испытании — ни одной ошибки, то есть все капли целы
        if (boss) dropsBonus = Math.max(0, COINS.bossStars - HINT_COST * (sum.hints ?? 0));
        coins += boss ? dropsBonus : COINS.threeStars;
      }
      if (sum.mistakes === 0) state.stats.perfect++;
      if (sum.kind === 'boss') state.stats.bosses++;
    }
  }
  state.stats.bestCombo = Math.max(state.stats.bestCombo, sum.maxCombo);

  const goalReached = !day.goal && todayXp() >= state.dailyGoal;
  if (goalReached) {
    day.goal = true;
    coins += COINS.dailyGoal;
  }
  const newAchievements = checkAchievements();
  coins += newAchievements.length * COINS.achievement;
  state.coins += coins;
  // Повтор на три звезды и проваленное испытание поручения двигают: задачи в них решены. Письменные задачи — нет.
  const moved = sum.kind === 'paper' ? { quests: [], chest: false } : moveQuests({ ...sum, first: sum.passed && !before, practice, goal: todayXp() >= state.dailyGoal });
  save();

  const streak = currentStreak();
  const part = partsGot() > partsBefore ? PARTS[partsBefore] : null; // за испытание, пройденное впервые
  const owed = sum.kind === 'lesson' && state.lessons[sum.lessonId]?.owed === true ? COINS.lesson : 0; // монеты, которые ждут повтора
  return { coins, owed, dropsBonus, part, ...moved, practice, again, nothingNew, goalReached, newAchievements, streak, streakGrew: streak > streakBefore };
}

// ---------- письменные задачи ----------

// Очки письменной части. Запись решения стоит больше ответа: на основном туре оценивают её.
// first / second — верный ответ с первой и со второй попытки; sheet — «решил на листе» у задачи,
// ответ которой проверяет родитель; mark — каждая из трёх отметок за запись решения;
// right — отметка родителя «ответ верный».
export const PAPER_XP = { first: 15, second: 8, sheet: 5, mark: 10, right: 10 };
export const PAPER_MARKS = ['order', 'because', 'check', 'right'];

/** Очки, которые начисляет родитель: в общий счёт и в отдельное поле дня — в дневную цель, серию и монеты они не входят. */
function parentXp(date, xp) {
  state.xp += xp;
  const day = (state.days[date] ??= { xp: 0, lessons: 0 });
  day.paperXp = (day.paperXp ?? 0) + xp;
}

const paperCard = key => (state.paper.cards[key] ??= { tries: [], date: null, ok: null, xp: 0, marks: {}, paid: [] });

/** Шаг ученика: день, серия, дневная цель и достижения — как за занятие; запись об уроке не создаётся. */
function paperStep(rec, ok, xp) {
  rec.date = todayStr();
  rec.ok = ok;
  rec.xp = xp;
  return finishLesson({ kind: 'paper', passed: false, xp, maxCombo: 0 });
}

/**
 * Попытка ответа на карточку. Попытка сохраняется сразу: перезагрузка страницы её не возвращает.
 * После верного ответа или последней попытки карточка закрыта — повторный вызов вернёт null.
 */
export function paperTry(key, value, ok, limit) {
  const rec = paperCard(key);
  if (rec.date) return null;
  rec.tries.push(String(value));
  if (!ok && rec.tries.length < limit) {
    save();
    return { done: false, ok: false, left: limit - rec.tries.length, xp: 0 };
  }
  const xp = !ok ? 0 : rec.tries.length === 1 ? PAPER_XP.first : PAPER_XP.second;
  return { done: true, ok, left: 0, xp, ...paperStep(rec, ok, xp) };
}

/** «Решил на листе» — для задач, ответ которых проверяет родитель. */
export function paperSheet(key) {
  const rec = paperCard(key);
  if (rec.date) return null;
  return { done: true, ok: null, left: 0, xp: PAPER_XP.sheet, ...paperStep(rec, null, PAPER_XP.sheet) };
}

/**
 * Отметка родителя. Очки идут в общий счёт и в отдельное поле дня ответа (paperXp), которое
 * в дневную цель не входит: отметка не продлевает серию, не даёт монет и не отнимает их у занятия,
 * сделанного в тот же день позже. Каждая отметка оплачивается один раз; снятая очков не отнимает.
 */
export function paperMark(key, mark, on) {
  const rec = state.paper.cards[key];
  if (!rec?.date || !PAPER_MARKS.includes(mark)) return 0;
  rec.marks[mark] = !!on;
  let gained = 0;
  const payable = mark !== 'right' || rec.ok !== true; // ответ, засчитанный приложением, второй раз не оплачивается
  if (on && payable && !rec.paid.includes(mark)) {
    rec.paid.push(mark);
    gained = mark === 'right' ? PAPER_XP.right : PAPER_XP.mark;
    parentXp(rec.date, gained);
  }
  save();
  return gained;
}

export const hasPin = () => !!state.paper.pin;
export const checkPin = pin => !!state.paper.pin && String(pin) === state.paper.pin;

/** Задать PIN родителя (четыре цифры). Сменить можно, только назвав прежний. */
export function setPin(next, prev = '') {
  if (!/^\d{4}$/.test(String(next))) return false;
  if (state.paper.pin && !checkPin(prev)) return false;
  state.paper.pin = String(next);
  save();
  return true;
}

export function openWeek(id) {
  if (state.paper.weeks.includes(id)) return false;
  state.paper.weeks.push(id);
  save();
  return true;
}

// ---------- журнал проб ----------

// Очки за пробу — фиксированные и один раз: за то, что проба написана и внесена, а не за балл.
// Иначе очки давили бы на проверяющего против правила «спорный случай — в пользу более низкого балла».
export const TRIAL_XP = 50;

/**
 * Сохранить запись пробы (можно частично — так вносится первая половина пробы по половинам).
 * trial — проба из content/trials.js: каталог хранилище не знает, его передаёт экран.
 * Когда строка выбрана у всех задач, ученик один раз получает TRIAL_XP — в общий счёт и в день ввода.
 * Возвращает { gained, complete } или null, если запись не годится (см. entryProblem в js/journal.js).
 */
export function journalSave(trial, { date, rows, note = '' }) {
  const today = todayStr();
  const entry = { date: String(date ?? ''), rows: Array.isArray(rows) ? rows.map(r => String(r ?? '')) : rows, note: String(note ?? '').trim().slice(0, 500) };
  if (entryProblem(trial, entry, today)) return null;
  const j = state.journal;
  // Отметка «разобрано» остаётся только у задач, которые по новой записи всё ещё нужно разбирать:
  // если строку подняли до верхней, а потом опустили снова, задача возвращается в список неразобранной.
  entry.redo = (j.trials[trial.id]?.redo ?? []).filter(n => {
    const i = trial.tasks.findIndex(t => t.n === n);
    const row = i < 0 ? null : rowOf(trial.tasks[i], entry.rows[i]);
    return !!row && row.points < trial.tasks[i].max;
  });
  j.trials[trial.id] = entry;
  const complete = isComplete(trial, entry);
  let gained = 0;
  if (complete && !j.paid.includes(trial.id)) {
    j.paid.push(trial.id);
    gained = TRIAL_XP;
    parentXp(today, gained);
  }
  save();
  return { gained, complete };
}

/** Удалить запись пробы. Начисленные очки остаются, и повторный ввод новых не даёт. */
export function journalDelete(id) {
  if (!state.journal.trials[id]) return false;
  delete state.journal.trials[id];
  save();
  return true;
}

/** Отметка «разобрано» у задачи пробы. */
export function journalRedo(id, n, on) {
  const entry = state.journal.trials[id];
  if (!entry) return false;
  const set = new Set(entry.redo ?? []);
  if (on) set.add(n);
  else set.delete(n);
  entry.redo = [...set].sort((a, b) => a - b);
  save();
  return true;
}

export function buy(reward) {
  if (state.coins < reward.price) return false;
  if (!Array.isArray(state.purchases)) state.purchases = [];
  state.purchases.unshift({
    id: reward.id,
    icon: reward.icon,
    title: reward.title,
    price: reward.price,
    date: todayStr(),
    given: false,
  });
  state.coins -= reward.price; // после записи: монеты не списываются без покупки
  save();
  return true;
}

// ---------- награды от родителей (FEATURES.parentRewards) ----------
// Список наград живёт в прогрессе (state.rewards). Каталог хранилище не знает: семейный список
// из content/rewards.js передаёт экран (family). Записи из файла прогресса — чужие данные: магазин
// показывает только годные (rewardProblem), состояние при чтении не меняется.

/** Значки наград: не новее Unicode 10, чтобы были видны и на старых Android. */
export const REWARD_ICONS = ['📺', '🎮', '🍦', '🎲', '🎁', '🎬', '📚', '⚽', '🚲', '🍰', '🍕', '🎨', '🎧', '🎡', '🏊', '🌳', '🎈', '⭐'];
export const REWARDS_MAX = 30;
export const REWARD_TITLE_MAX = 40;
export const REWARD_PRICE_MAX = 9999;

/** Что не так с наградой; null — годится. Так проверяются и записи редактора, и записи из файла. */
export function rewardProblem(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return 'это не награда';
  if (typeof r.id !== 'string' || !/^[a-z0-9-]{1,24}$/.test(r.id)) return 'у награды нет id';
  if (typeof r.title !== 'string' || !r.title.trim()) return 'Впишите название награды';
  if (r.title.trim().length > REWARD_TITLE_MAX) return `Название — не длиннее ${REWARD_TITLE_MAX} знаков`;
  if (!Number.isInteger(r.price) || r.price < 1 || r.price > REWARD_PRICE_MAX) return `Цена — целое число монет от 1 до ${REWARD_PRICE_MAX}`;
  if (!REWARD_ICONS.includes(r.icon)) return 'Выберите значок';
  return null;
}

/** Награды магазина. Без parentRewards — начальный список издания как есть. С ним — список родителя из
 *  прогресса (пока его не заполняли — family: дома семейный список, у класса он пуст); негодные записи и повторы id пропускаются. */
export function shopRewards(family) {
  if (!FEATURES.parentRewards) return family;
  const list = Array.isArray(state.rewards) ? state.rewards : state.rewards == null ? family : [];
  const seen = new Set();
  return list.filter(r => !rewardProblem(r) && !seen.has(r.id) && seen.add(r.id)).slice(0, REWARDS_MAX);
}

/** id новой награды — от времени создания: id удалённой награды не достанется новой (вторая вкладка с
 *  прежним списком не правит чужую), с наградами из покупок и семейного списка не совпадает. */
let lastRewardTime = 0; // две награды за одну миллисекунду (в проверках) всё равно получают разные id
function nextRewardId(list) {
  const taken = new Set([...list, ...(Array.isArray(state.purchases) ? state.purchases : [])].map(r => r?.id));
  let n = Math.max(Date.now(), lastRewardTime + 1);
  while (taken.has('r' + n.toString(36))) n++;
  lastRewardTime = n;
  return 'r' + n.toString(36);
}

/** Добавить (без id) или изменить (с id) награду родителя. Возвращает сохранённую награду или null. */
export function saveReward(family, { id = null, icon, title, price }) {
  if (!FEATURES.parentRewards) return null;
  const list = shopRewards(family);
  const at = id == null ? -1 : list.findIndex(r => r.id === id);
  if (id != null && at < 0) return null; // награду удалили (например во второй вкладке)
  if (id == null && list.length >= REWARDS_MAX) return null;
  const item = { id: id ?? nextRewardId(list), icon, title: typeof title === 'string' ? title.trim() : title, price };
  if (rewardProblem(item)) return null;
  state.rewards = at < 0 ? [...list, item] : list.map(r => (r.id === id ? item : r));
  save();
  return item;
}

/** Добавить готовый список наград (suggested из content/rewards.js) — только в пустой: второе нажатие
 *  и вторая вкладка повторов не дают. id новые, как у наград родителя. Возвращает, добавлен ли список. */
export function addRewards(family, items) {
  if (!FEATURES.parentRewards || shopRewards(family).length) return false;
  const list = [];
  for (const { icon, title, price } of items) list.push({ id: nextRewardId(list), icon, title, price });
  if (!list.length || list.length > REWARDS_MAX || list.some(rewardProblem)) return false;
  state.rewards = list;
  save();
  return true;
}

/** Удалить награду родителя. Покупки — снимки, их удаление не задевает. */
export function removeReward(family, id) {
  if (!FEATURES.parentRewards) return false;
  const list = shopRewards(family);
  if (!list.some(r => r.id === id)) return false;
  state.rewards = list.filter(r => r.id !== id);
  save();
  return true;
}

/** Убрать PIN — только назвав прежний. */
export function removePin(prev) {
  if (!checkPin(prev)) return false;
  state.paper.pin = '';
  save();
  return true;
}

/** Забытый PIN (версия для класса): сбросить PIN и список наград. Уроки, монеты, покупки, настройки
 *  и записи письменной части остаются — домашний файл, побывавший здесь, вернётся домой без потерь. */
export function forgetPin() {
  if (!FEATURES.pinReset) return false;
  state.paper.pin = '';
  state.rewards = null;
  save();
  return true;
}

export function resetAll() {
  state = fresh();
  save();
}

export const exportData = () => JSON.stringify(state, null, 2);

export function importData(json) {
  const data = JSON.parse(json);
  if (!data || data.v !== 1) throw new Error('Это не файл прогресса Архибары');
  state = merge(fresh(), data);
  save();
}
