// Поручения дня: какие дела бывают, какие три просить сегодня и что в них засчитать. Без DOM и без хранилища.
//
// Набор один на день, хранится в state.quests: { date, ids, n } — дата, три поручения и сколько в каждом сделано.
// Составляет его js/flow.js: там видно и карту уроков, и очередь ошибок. Считает js/store.js: finishLesson — в итоге занятия,
// countFixed — исправленную ошибку сразу, поэтому «Работу над ошибками» можно закрыть в любой момент.
// За три поручения — сундучок: отметка days[дата].chest, 'ready' — можно открыть, 'open' — открыт.
// Поручение можно выполнить сегодня же — это условие, а не пожелание: его проверяет npm run check. О вчерашнем не говорим.

import { mulberry32, shuffle } from './util.js';

const CLEAN = 5; // задач без подсказок
const COMBO = 5; // верных ответов подряд

/** need — сколько раз сделать (по умолчанию один); gain — сколько из этого в занятии: итог Session.summary(),
 *  first — урок или испытание пройдены впервые, practice — здесь уже были три звезды, goal — дневная цель набрана; { fixed: 1 } — исправлена одна ошибка.
 *  ahead — есть не в любой день: новое на карте, старые ошибки, а когда их нет — дневная цель.
 *  tasks — сколько задач должно быть в уроке: в версии для класса есть уроки из трёх и четырёх.
 *  retired — больше не выдаётся, но в уже начатом наборе засчитывается. */
export const QUESTS = {
  // повтор пройденного на три звезды не в счёт (practice), как и урок, где решено меньше половины (half);
  // пройденное испытание — тоже шаг по карте
  lessons: { icon: '🗺️', text: 'Пройди 2 урока', need: 2, ahead: true, gain: s => s.passed && !s.practice && ((s.kind === 'lesson' && s.half) || s.kind === 'boss') },
  // проваленное испытание — тоже попытка, если решена хоть одна задача
  boss: { icon: '💧', text: 'Попробуй пройти испытание', ahead: true, gain: s => s.kind === 'boss' && (s.passed || s.solved > 0) },
  fix: { icon: '🔁', text: 'Исправь 2 ошибки', need: 2, ahead: true, gain: s => s.fixed },
  goal: { icon: '🎯', text: 'Выполни дневную цель', ahead: true, gain: s => s.goal }, // когда старых ошибок меньше двух
  clean: { icon: '💡', text: `Реши ${CLEAN} задач без подсказок`, need: CLEAN, tasks: CLEAN, gain: s => s.clean },
  hard: { icon: '⛰️', text: 'Реши задачу потруднее', gain: s => !!s.hardest },
  combo: { icon: '🔥', text: `Ответь верно ${COMBO} раз подряд`, tasks: COMBO, gain: s => s.maxCombo >= COMBO },
  stars: { icon: '⭐', text: 'Пройди урок на три звезды', gain: s => s.kind === 'lesson' && s.stars === 3 },
  lesson: { icon: '🗺️', text: 'Пройди новый урок', retired: true, gain: s => s.kind === 'lesson' && s.first },
  review: { icon: '🔁', text: 'Исправь старую ошибку', retired: true, gain: s => s.fixed },
};
export const SIZE = 3;
export const needOf = id => QUESTS[id].need ?? 1;

export const QUEST_TEXTS = {
  title: 'Поручения на сегодня',
  part: 'За все три — сундучок с\u00a0деталью',
  coins: 'За все три — сундучок с\u00a0монетами',
  ready: 'Сундучок готов!',
  tap: 'Нажми, чтобы открыть',
  opened: 'Сундучок открыт! Завтра будут новые поручения',
};

/**
 * Три поручения на день. Одна дата и одно состояние — один набор, поэтому две вкладки составят его одинаково.
 * @param {string} date
 * @param {string[]} can   что можно сделать сегодня, не меньше четырёх: иначе набор не из чего сменить
 * @param {string[]} prev  прошлый набор: новый от него отличается
 */
export function pickQuests(date, can, prev = []) {
  const order = shuffle(can, mulberry32(Number(date.replaceAll('-', ''))));
  // одно дело — вперёд по карте, старые ошибки или дневная цель, когда они есть: на одних повторах курс бы стоял
  const lead = order.find(id => QUESTS[id].ahead);
  if (lead) order.unshift(...order.splice(order.indexOf(lead), 1));
  const ids = order.slice(0, SIZE);
  if (ids.every(id => prev.includes(id))) ids[SIZE - 1] = order[SIZE];
  return Object.keys(QUESTS).filter(id => ids.includes(id));
}

/** Привести набор из файла прогресса к рабочему виду; негодный — пустой, вместо него составят новый. Исключений не бросает. */
export function readQuests(saved) {
  const ids = Array.isArray(saved?.ids) ? saved.ids : [];
  const good = typeof saved?.date === 'string' && ids.length === SIZE && new Set(ids).size === SIZE && ids.every(id => Object.hasOwn(QUESTS, id));
  if (!good) return { date: '', ids: [], n: {} };
  const n = {};
  for (const id of ids) {
    const done = saved.n?.[id];
    if (Number.isInteger(done) && done > 0) n[id] = Math.min(done, needOf(id));
  }
  return { ...saved, ids, n };
}

export const isDone = (quests, id) => (quests.n[id] ?? 0) >= needOf(id);
export const allDone = quests => quests.ids.length === SIZE && quests.ids.every(id => isDone(quests, id));

/** Засчитать занятие. Меняет quests.n и возвращает поручения, которые продвинулись. */
export function advance(quests, sum) {
  return quests.ids.filter(id => {
    const was = quests.n[id] ?? 0;
    const now = Math.min(needOf(id), was + Number(QUESTS[id].gain(sum) || 0));
    if (now > was) quests.n[id] = now;
    return now > was;
  });
}
