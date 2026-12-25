// Похвала за дело: что именно сказать за решённую задачу, — и спокойные слова, когда решить не вышло. Без DOM — экран рисует js/screens/lesson.js, а таблицу
// целиком проходит npm run check. Хвалим за сделанное (трудное, упорство, исправленная ошибка), а не за ум; слова не
// зависят от того, мальчик занимается или девочка.

import { plural } from './util.js';

/** Большая похвала — экран, в занятии не больше одной за трудность (hard) и одной за упорство (grit). */
const BIG = {
  hard: { title: 'Трудная задача решена!', text: 'Тут надо было хорошенько подумать, и всё сошлось.' },
  peak: { title: 'Самая трудная в уроке!', text: 'И она решена. Есть чем гордиться!' },
  grit: { title: 'Упорство победило!', text: 'С первого раза не вышло, но поиск продолжился. И ответ нашёлся!' },
  old: { title: 'Ошибка побеждена!', text: 'Раньше эта задача не получалась. А теперь решена уже три раза!' },
};
/** Те же поводы строкой результата, когда большая похвала в этом занятии уже была. */
const AGAIN = { hard: 'И эта трудная решена!', grit: 'Упорство победило снова!', old: 'И эта ошибка побеждена!' };
const FOUND = 'Ответ нашёлся!';
const LATER = 'Получилось! Проверим ещё раз позже';

/**
 * @param {object} o
 * @param {'lesson'|'boss'|'review'|'warmup'} o.kind
 * @param {object|null} o.feat  что сделано: поле feat ответа Session.answer(); null — хвалить особо не за что
 * @param {boolean} o.gone  задача ушла из «Работы над ошибками» насовсем
 * @param {string[]} o.given  какие большие похвалы (slot) в этом занятии уже были
 * @returns {{slot, title, text, chips}|{title}|null}  большая похвала, фраза или null — обычное короткое «Верно!»
 */
export function pickPraise({ kind, feat, gone = false, given = [] }) {
  if (!feat) return null;
  let slot = null;
  let why = null;
  if (kind === 'review' && !feat.retried) {
    if (!gone) return { title: LATER };
    slot = 'old';
  } else if (feat.retried) {
    // в выборе варианта вторая попытка — почти угадывание, а в лёгкой задаче бывает и опечатка: экрана не заслуживают
    if (!['lesson', 'warmup'].includes(kind) || feat.level < 2 || feat.guessed) return { title: FOUND };
    slot = 'grit';
  } else if (feat.level === 3) slot = 'hard';
  else if (feat.peak) [slot, why] = ['hard', 'peak'];
  else return null;
  if (given.includes(slot)) return { title: AGAIN[slot] };
  const chips = [];
  if (slot === 'grit' && feat.level === 3) chips.push('Трудная задача');
  if (!feat.hinted) chips.push('Без подсказок');
  return { slot, ...BIG[why ?? slot], chips };
}

/** «Пока не знаю»: кнопка и заголовок разбора после неё. */
export const GIVE_UP = { button: 'Пока не знаю', title: 'Разберём вместе' };

/** Итог урока, где решено меньше половины: что придёт (xp очков и ещё не полученные coins монет) и когда.
 *  second — до половины не хватило только задач, где вариант выбран со второй попытки. */
export const bonusNote = ({ xp, coins, second }) =>
  `Бонус ждёт: ещё <b>${xp}</b> ${plural(xp, 'очко', 'очка', 'очков')}${coins ? ` и <b>${coins}</b> ${plural(coins, 'монета', 'монеты', 'монет')}` : ''} — когда решена хотя бы половина задач.${second ? ' Выбор со второй попытки сюда не входит.' : ''}`;

/** Когда вернутся задачи с ошибкой: раньше чем через сутки «Работа над ошибками» их не даёт (dueReview в js/store.js). */
export const comeBack = n => `${n === 1 ? 'Эта задача придёт' : 'Эти задачи придут'} завтра в «Работу над ошибками».`;

/** Урок, где решено меньше половины: праздника нет, слова спокойные. */
export const QUIET = { title: 'Урок пройден', text: 'Задачи попались трудные, и это нормально. Завтра они придут в «Работу над ошибками».' };

/** Разминка вперемешку: карточка на главной, выход и итог. Раздел не называем нигде: способ решения ребёнок ищет сам. */
export const WARMUP_TEXTS = {
  title: 'Разминка',
  ready: 'Пять задач из разных разделов',
  rest: 'Если захочется — она здесь', // сундучок открыт: не зовём
  done: 'Разминка сделана',
  next: 'Завтра будут новые задачи',
  quit: 'Выйти из разминки?',
  quitText: 'Очки за неё не сохранятся, но начать можно снова.',
  result: 'Разминка сделана!',
  mixed: 'Решать вперемешку труднее, и это отличная тренировка!',
  again: 'Разминка сегодня уже была: эти очки — в общий счёт',
};

/**
 * Что Архибара говорит на главной: { title?, text, bar } — bar: показать полосу дневной цели.
 * @param {object} o
 * @param {boolean} o.done    три поручения сделаны и сундучок открыт: дальше сегодня не зовём
 * @param {boolean} o.fresh   на карте есть новое; нет — всё пройдено на три звезды, и цель двигают разминка и повторы
 * @param {boolean} o.warm    сегодняшняя разминка ещё ждёт
 * @param {boolean} o.today   сегодня занятие уже было
 * @param {number} o.xp  @param {number} o.goal  очки дня и цель
 * @param {number} o.streak   дней подряд
 */
export function homeWords({ done, fresh, warm, today, xp, goal, streak }) {
  if (done) return { title: 'На сегодня всё сделано', text: 'Поручения выполнены, сундучок открыт. Можно отдыхать — до завтра!', bar: false };
  const say = text => ({ text, bar: true });
  if (xp >= goal) return say('Цель на сегодня выполнена. Здорово! 🎉');
  if (!fresh) return say(`Весь путь пройден на три звезды! ${warm ? 'А в разминке каждый день новые задачи. Начнём с неё?' : `До цели дня — ${goal - xp} XP: подойдёт любой урок.`}`);
  if (!today && streak > 1) return say(`Серия — ${streak} ${plural(streak, 'день', 'дня', 'дней')} подряд. Продолжим?`);
  if (!today && streak) return say('Серия началась. Продолжим?');
  if (xp > 0) return say(`Хорошее начало! До цели дня — ${goal - xp} XP.`);
  return say(today ? 'Отличная тренировка! А к цели дня ведут новые задачи.' : 'Начнём? Один урок — и день прошёл не зря.');
}

/** Все тексты похвалы — для проверки слов. */
export const PRAISE_TEXTS = [...Object.values(BIG).flatMap(b => [b.title, b.text]), ...Object.values(AGAIN), FOUND, LATER];
