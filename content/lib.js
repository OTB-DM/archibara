// Короткие «конструкторы» задач, чтобы файлы с контентом читались как список задач.
//
// У любой задачи:
//   id       — уникальный идентификатор (по нему хранится статистика, не меняй у готовых задач)
//   level    — сложность: 1 (разминка), 2 (обычная), 3 (со звёздочкой)
//   q        — условие (можно использовать HTML: <b>, <br>, <svg>…)
//   answer   — правильный ответ
//   hints    — подсказки, показываются по одной
//   solution — разбор, показывается после ответа
//   written  — true: над полем ответа строка «Реши письменно»; в испытания такая задача не идёт
// Источник идеи задачи (src) здесь не пишется: он в tools/task-sources.json (см. README), чтобы ключи архива
// не уходили на сайт для класса.

/** Вопрос «Да / Нет». answer: 'Да' или 'Нет'. */
export const yesNo = (id, level, q, answer, rest = {}) => ({
  id,
  level,
  type: 'choice',
  q,
  options: ['Да', 'Нет'],
  keepOrder: true,
  answer,
  ...rest,
});

/** Выбор одного варианта. answer — текст правильного варианта. Варианты перемешиваются,
 *  если не указать keepOrder: true. */
export const choice = (id, level, q, options, answer, rest = {}) => ({
  id,
  level,
  type: 'choice',
  q,
  options,
  answer,
  ...rest,
});

/** Числовой ответ. */
export const number = (id, level, q, answer, rest = {}) => ({ id, level, type: 'number', q, answer, ...rest });

/** Ответ — несколько чисел в одном поле: answer — массив из двух и более целых неотрицательных чисел.
 *  Порядок важен; anyOrder: true — не важен. Условие само называет формат: «через пробел» и порядок.
 *  clock: true — время, два числа: часы и минуты. Их вводят «через двоеточие», на экране вместо «пробел» кнопка «:». */
export const numbers = (id, level, q, answer, rest = {}) => ({ id, level, type: 'numbers', q, answer, ...rest });

/** Задача «по шагам»: одно условие и цепочка маленьких вопросов, ведущих к решению.
 *  Так тренируется рассуждение, а не только ответ. steps — массив вопросов без id и level. */
export const steps = (id, level, q, stepList, rest = {}) => ({ id, level, type: 'steps', q, steps: stepList, ...rest });

export const YES_NO = { type: 'choice', options: ['Да', 'Нет'], keepOrder: true };
