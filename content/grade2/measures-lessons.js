// «Время, деньги и меры»: уроки раздела линии 2 класса. Раздел — в content/grade2.js, задачи — в content/grade2/measures.js.
// Списки уроков 1–5 не пересекаются, в них задачи уровней 1–2. Задачи уровня 3 — только в испытании: так за один
// проход раздела готовая задача не повторяется. id уроков после выкладки не меняются: по ним хранится прогресс.

const CLOCK = ['mea2-01', 'mea2-02', 'mea2-03', 'mea2-04', 'mea2-05', 'mea2-06', 'mea2-g-clock'];
const SPAN = ['mea2-09', 'mea2-10', 'mea2-11', 'mea2-12', 'mea2-13', 'mea2-g-span'];
const DAYS = ['mea2-16', 'mea2-17', 'mea2-18', 'mea2-19', 'mea2-20', 'mea2-g-day'];
const MONEY = ['mea2-23', 'mea2-24', 'mea2-25', 'mea2-26', 'mea2-27', 'mea2-g-change'];
const UNITS = ['mea2-30', 'mea2-31', 'mea2-32', 'mea2-33', 'mea2-34', 'mea2-37', 'mea2-38', 'mea2-g-tape'];
const BOSS = [
  'mea2-07', 'mea2-08', 'mea2-14', 'mea2-15', 'mea2-21', 'mea2-22', 'mea2-28', 'mea2-29', 'mea2-35', 'mea2-36', 'mea2-39',
  'mea2-g-clock', 'mea2-g-span', 'mea2-g-day', 'mea2-g-change', 'mea2-g-tape',
];

export const MEASURES_LESSONS = [
  { id: 'measures-2kl-1', title: 'Который час', levels: [1, 2], size: 5, only: CLOCK },
  { id: 'measures-2kl-2', title: 'Сколько прошло', levels: [1, 2], size: 5, only: SPAN },
  { id: 'measures-2kl-3', title: 'Дни и недели', levels: [1, 2], size: 5, only: DAYS },
  { id: 'measures-2kl-4', title: 'Монеты и покупки', levels: [1, 2], size: 5, only: MONEY },
  { id: 'measures-2kl-5', title: 'Одной меркой', levels: [1, 2], size: 5, only: UNITS },
  { id: 'measures-2kl-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7, only: BOSS },
];
