// Похвала за дело: что именно сказать за решённую задачу. Без DOM — экран рисует js/screens/lesson.js, а таблицу
// целиком проходит npm run check. Хвалим за сделанное (трудное, упорство, исправленная ошибка), а не за ум; слова не
// зависят от того, мальчик занимается или девочка.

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
 * @param {'lesson'|'boss'|'review'} o.kind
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
    if (kind !== 'lesson' || feat.level < 2 || feat.choice) return { title: FOUND };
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

/** Все тексты похвалы — для проверки слов. */
export const PRAISE_TEXTS = [...Object.values(BIG).flatMap(b => [b.title, b.text]), ...Object.values(AGAIN), FOUND, LATER];
