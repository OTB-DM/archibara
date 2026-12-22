// Запуск занятий: собрать задачи, создать Session и открыть экран урока.

import { tracks, trackById, pickTasks, resolve } from '../content/index.js';
import { sceneOf, cardsKey } from '../content/scenes.js';
import { state, dueReview, isDone, save } from './store.js';
import { Session } from './session.js';
import { go } from './nav.js';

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
/** Начать урок с карты. Session создаётся только после сцены: иначе её время вошло бы в итог урока. */
export const beginLesson = lesson => (needsScene(lesson) ? go('scene', { lesson }) : startLesson(lesson));

/** Задачи для «работы над ошибками». От линии не зависит: задача, которую уроки линии
 *  не берут (ошибка на прежнем «полном курсе»), остаётся в очереди. */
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
