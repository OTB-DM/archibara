// Сцены перед уроками: короткий показ одной идеи, где ребёнок всё делает сам (ADR «Теория раздела: короткие
// интерактивные карточки перед уроком вместо длинного текста»). Ребёнок видит их под именем «карточки»; в коде
// это scene — слово cards занято письменными задачами.
//
// Раздел переведён на сцены, когда они есть у всех его уроков, кроме испытания и уроков для класса (cls-*);
// отдельного флага нет, а часть сцен — ошибка npm run check. Непереведённый раздел показывает текст теории.
//
// Сцена не знает про страницу, время и прогресс — этим занят js/screens/scene.js:
//   answer          ответ, к которому приводит сцена;
//   same            id готовых задач урока на тот же приём: их ответы не должны совпадать с answer;
//   start()         начальное состояние — простой объект, его никто не меняет на месте;
//   view(state)     что показать: { at, of, say, key, art, go, acts, fly, last }
//                     at, of — номер экрана и сколько их; say — реплика; art — рисунок (HTML);
//                     key — главная реплика: выходит в центр затемнённого экрана и ждёт нажатия. Таких одна-две
//                     на сцену: ребёнок смотрит на свой палец и смену текста наверху не замечает;
//                     go — надпись нижней кнопки или null; acts — какие data-act в рисунке можно нажать;
//                     fly — какой предмет перелетел: { from, to } — его data-at на прежнем и новом рисунке;
//                     last — последний экран: его кнопка ведёт к задачам;
//   next(state, act) новое состояние или null, если так нельзя. Нижняя кнопка — действие 'go'.
// То, откуда тянут (ящик, мешок), — тоже кнопка, действие 'pull': ребёнок нажимает на сам предмет.

import counting from './scenes/counting.js';
import knights from './scenes/knights.js';
import measures from './scenes/measures.js';
import motion from './scenes/motion.js';
import numbers from './scenes/numbers.js';
import patterns from './scenes/patterns.js';
import pigeonhole from './scenes/pigeonhole.js';
import sets from './scenes/sets.js';

/** Сцены по id урока. */
export const scenes = { ...knights, ...numbers, ...counting, ...motion, ...patterns, ...sets, ...measures, ...pigeonhole };

export const sceneOf = lessonId => (Object.hasOwn(scenes, lessonId) ? scenes[lessonId] : null);

/** Переведён ли раздел на сцены. */
export const hasScenes = unit => unit.lessons.some(l => sceneOf(l.id));

/** Ключ в seenTheory: сцену урока досмотрели. После публикации не менять; новая идея урока — новое окончание. */
export const cardsKey = lessonId => `cards:${lessonId}`;
