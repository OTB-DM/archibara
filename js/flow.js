// Запуск занятий: собрать задачи, создать Session и открыть экран урока.

import { tracks, trackById, pickTasks, pickWarmup, warmupPools, WARMUP, resolve } from '../content/index.js';
import { sceneOf, cardsKey } from '../content/scenes.js';
import { state, dueReview, isDone, save, setQuests, settleQuest, swapQuest, todayXp, questsNow, finishLesson } from './store.js';
import { Session } from './session.js';
import { go } from './nav.js';
import { QUESTS, needOf, pickQuests } from './quests.js';
import { todayStr } from './util.js';

export const BOSS_HEARTS = 3;
export const REVIEW_SIZE = 8;

/** Выбранная линия уроков. Единственное место, где читается настройка: экраны берут линию отсюда.
 *  Это функция, а не значение: state заменяется при загрузке файла и при сбросе прогресса. */
export const currentTrack = () => trackById(state.settings.track);

/** Урок по id: сначала в выбранной линии, затем в остальных, когда они появятся. */
export function lessonById(id) {
  const current = currentTrack();
  for (const t of [current, ...Object.values(tracks).filter(x => x !== current)]) {
    const l = t.lessons.find(x => x.id === id);
    if (l) return l;
  }
  return undefined;
}

export function startLesson(lesson) {
  go('lesson', {
    session: new Session({
      kind: lesson.boss ? 'boss' : 'lesson',
      lessonId: lesson.id,
      title: lesson.title,
      items: pickTasks(lesson, state.tasks),
      hearts: lesson.boss ? BOSS_HEARTS : null,
    }),
  });
}

/** Сцену урока досмотрели, или урок пройден ещё до того, как она появилась. */
export const sceneSeen = lessonId => !!state.seenTheory[cardsKey(lessonId)] || isDone(lessonId);
/** Обязательна ли сцена перед уроком: она есть, и ребёнок её ещё не видел. */
export const needsScene = lesson => !!sceneOf(lesson.id) && !sceneSeen(lesson.id);
/** Начать урок с карты: сначала сцена, если её ещё не видели. */
export const beginLesson = lesson => (needsScene(lesson) ? go('scene', { lesson }) : startLesson(lesson));

/** Задачи для «работы над ошибками»: первые восемь из очереди. От линии не зависит: задача, которую
 *  уроки линии не берут (ошибка на прежнем «полном курсе»), остаётся в очереди. */
export function reviewItems() {
  const items = [];
  for (const key of dueReview()) {
    const item = resolve(key);
    if (!item) {
      // задачу удалили из контента — убираем её и из очереди
      delete state.review[key];
      continue;
    }
    if (items.length < REVIEW_SIZE) items.push(item);
  }
  return items;
}

/** Сколько задач ждёт повторения — без снятых из курса (их уберёт reviewItems при первом повторении). */
export const dueCount = () => dueReview().filter(key => resolve(key)).length;

export function startReview() {
  const items = reviewItems();
  save();
  if (!items.length) return false;
  go('lesson', { session: new Session({ kind: 'review', title: 'Работа над ошибками', items }) });
  return true;
}

// ---------- разминка вперемешку ----------

const passedLessons = () => currentTrack().lessons.filter(l => isDone(l.id));

/** Разминка на сегодня: 'ready' — можно начать, 'done' — уже была, null — пройдено меньше трёх разделов. */
export function warmupToday() {
  if (state.days[todayStr()]?.warmup) return 'done';
  return warmupPools(passedLessons()).size >= WARMUP.topics ? 'ready' : null;
}

/** Начать разминку; false — сегодня её нет. В прогресс здесь ничего не пишется: день отмечает итог (finishLesson). */
export function startWarmup() {
  if (warmupToday() !== 'ready') return false;
  go('lesson', { session: new Session({ kind: 'warmup', title: 'Разминка', items: pickWarmup(passedLessons(), state, todayStr()) }) });
  return true;
}

// ---------- поручения дня ----------

/** Следующий на карте урок или испытание; undefined — всё пройдено. */
export function nextLesson() {
  const { order, lessons } = currentTrack();
  const id = order.find(x => !isDone(x));
  return lessons.find(l => l.id === id);
}

/** Урок или испытание, которые двигают дневную цель, пока на карте есть новое: повтор пройденного на три звезды её не двигает.
 *  undefined — всё пройдено на три звезды: нового нет, и цель двигают любые повторы. */
export const goalLesson = () => nextLesson() ?? currentTrack().lessons.find(l => state.lessons[l.id].stars < 3);

/** Уроки, которые сегодня двигают «Пройди 2 урока»: новые до ближайшего испытания, за ними — пройденные без трёх звёзд. */
function freshLessons() {
  const { order, lessons } = currentTrack();
  const ahead = order.filter(id => !isDone(id)).map(id => lessons.find(l => l.id === id));
  const boss = ahead.findIndex(l => l.boss);
  return [...(boss < 0 ? ahead : ahead.slice(0, boss)), ...lessons.filter(l => !l.boss && isDone(l.id) && state.lessons[l.id].stars < 3)];
}

/** Урок, с которого поручение можно начать сегодня; undefined — такого нет. Для «Исправь ошибки» урок не нужен. */
export function questLesson(id) {
  const next = nextLesson();
  const daily = list => list[Number(todayStr().replaceAll('-', '')) % list.length]; // повторять: каждый день — другой урок
  if (id === 'lessons') return freshLessons()[0];
  if (id === 'goal') return goalLesson() ?? daily(currentTrack().lessons.filter(l => !l.boss));
  if (id === 'lesson') return next?.boss ? undefined : next;
  if (id === 'boss') return next?.boss ? next : undefined;
  // в уроке с задачами первого уровня трудной может и не попасться, а в коротком не ответить верно пять раз подряд
  const fits = l => !l.boss && l.size >= (QUESTS[id].tasks ?? 0) && (id !== 'hard' || !l.levels.includes(1));
  const passed = currentTrack().lessons.filter(l => isDone(l.id) && fits(l));
  const weak = passed.find(l => state.lessons[l.id].stars < 3);
  if (id === 'stars' && weak) return weak;
  if (next && fits(next)) return next;
  return weak ?? daily(passed);
}

/** Можно ли дать поручение сегодня. Дневная цель — замена ошибкам, когда их не набирается на поручение. */
export function possible(id) {
  const enough = dueCount() >= needOf('fix');
  if (id === 'fix') return enough;
  if (id === 'goal') return !enough;
  if (id === 'lessons') return freshLessons().length >= needOf('lessons'); // испытание может и не выйти: на него не рассчитываем
  return !QUESTS[id].retired && !!questLesson(id);
}

/** Составить набор на сегодня, если его ещё нет. Нужен и до итога занятия: начатое до полуночи считается новому дню. */
export function ensureQuests() {
  if (state.quests.date !== todayStr()) setQuests(pickQuests(todayStr(), Object.keys(QUESTS).filter(possible), state.quests.ids));
}

/** Подвести итог занятия (Session.summary). Карту хранилище не знает: набор поручений и есть ли на карте новое, оно узнаёт отсюда. */
export function endSession(summary) {
  ensureQuests();
  return finishLesson(summary, { nothingNew: !goalLesson() });
}

/** Готовых ошибок больше нет, а поручение о них не сделано. Исправлена хоть одна — засчитать; ни одной — дневная цель
 *  вместо него: снова эти задачи придут только через сутки, а набор должен выполняться сегодня. Цель уже набрана — сначала
 *  другое поручение: иначе замена была бы выполнена сразу. */
function closeFix() {
  if (dueCount() || questsNow().chest !== 'closed') return;
  const others = Object.keys(QUESTS).filter(x => x !== 'goal');
  const order = todayXp() >= state.dailyGoal ? [...others, 'goal'] : ['goal', ...others];
  for (const { id, n, done } of questsNow().list) {
    if (!['fix', 'review'].includes(id) || done) continue;
    if (n) settleQuest(id);
    else swapQuest(id, order.find(x => !state.quests.ids.includes(x) && possible(x)));
  }
}

/** Поручения для главной. */
export function questsToday() {
  ensureQuests();
  closeFix();
  if (todayXp() >= state.dailyGoal) settleQuest('goal'); // набрана и без занятия: цель в настройках уменьшили
  return questsNow();
}
