// «Расстановки по правилам»: уроки раздела линии 2 класса. Раздел — в content/grade2.js, задачи — в content/grade2/arrange.js.
// Списки уроков 1–5 не пересекаются, в них задачи уровней 1–2. Задачи уровня 3 — только в испытании: так за один
// проход раздела готовая задача не повторяется. id уроков после выкладки не меняются: по ним хранится прогресс.

const ORDER = ['arr2-01', 'arr2-02', 'arr2-03', 'arr2-04', 'arr2-05', 'arr2-g-order'];
const MATCH = ['arr2-08', 'arr2-09', 'arr2-10', 'arr2-11', 'arr2-12', 'arr2-g-match'];
const SQUARE = ['arr2-15', 'arr2-16', 'arr2-17', 'arr2-18', 'arr2-19', 'arr2-g-square'];
const SUMS = ['arr2-22', 'arr2-23', 'arr2-24', 'arr2-25', 'arr2-26', 'arr2-g-sides'];
const MOVES = ['arr2-29', 'arr2-30', 'arr2-31', 'arr2-32', 'arr2-33', 'arr2-34', 'arr2-g-jumps'];
const BOSS = [
  'arr2-06', 'arr2-07', 'arr2-13', 'arr2-14', 'arr2-20', 'arr2-21', 'arr2-27', 'arr2-28', 'arr2-35', 'arr2-36',
  'arr2-g-order', 'arr2-g-match', 'arr2-g-square', 'arr2-g-sides', 'arr2-g-jumps',
];

export const ARRANGE_LESSONS = [
  { id: 'arrange-2kl-1', title: 'Кто за кем', levels: [1, 2], size: 5, only: ORDER },
  { id: 'arrange-2kl-2', title: 'Кому что', levels: [1, 2], size: 5, only: MATCH },
  { id: 'arrange-2kl-3', title: 'Без повторов', levels: [1, 2], size: 5, only: SQUARE },
  { id: 'arrange-2kl-4', title: 'Числа по местам', levels: [1, 2], size: 5, only: SUMS },
  { id: 'arrange-2kl-5', title: 'Ходы и лабиринты', levels: [1, 2], size: 5, only: MOVES },
  { id: 'arrange-2kl-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7, only: BOSS },
];
