// «Клетки и фигуры»: уроки раздела линии 2 класса. Раздел — в content/grade2.js, задачи — в content/grade2/cells.js.
// Списки уроков 1–5 не пересекаются, в них задачи уровней 1–2. Задачи уровня 3 — только в испытании: так за один
// проход раздела готовая задача не повторяется. id уроков после выкладки не меняются: по ним хранится прогресс.

const AREA = ['cel2-01', 'cel2-02', 'cel2-03', 'cel2-04', 'cel2-05', 'cel2-06', 'cel2-g-area'];
const LENGTH = ['cel2-08', 'cel2-09', 'cel2-10', 'cel2-11', 'cel2-12', 'cel2-g-border'];
const COUNT = ['cel2-14', 'cel2-15', 'cel2-16', 'cel2-17', 'cel2-18', 'cel2-g-count'];
const CUBES = ['cel2-20', 'cel2-21', 'cel2-26', 'cel2-g-cubes'];
const CUT = ['cel2-27', 'cel2-28', 'cel2-30', 'cel2-34', 'cel2-g-tiles'];
const BOSS = [
  'cel2-07', 'cel2-35', 'cel2-13', 'cel2-19', 'cel2-36', 'cel2-22', 'cel2-23', 'cel2-24', 'cel2-25', 'cel2-29', 'cel2-31', 'cel2-32', 'cel2-33',
  'cel2-g-border', 'cel2-g-count', 'cel2-g-cubes', 'cel2-g-tiles',
];

export const CELLS_LESSONS = [
  { id: 'cells-2kl-1', title: 'Считаем клетки', levels: [1, 2], size: 5, only: AREA },
  { id: 'cells-2kl-2', title: 'Длина по клеткам', levels: [1, 2], size: 5, only: LENGTH },
  { id: 'cells-2kl-3', title: 'Сколько фигур', levels: [1, 2], size: 5, only: COUNT },
  { id: 'cells-2kl-4', title: 'Кубики', levels: [1, 2], size: 5, only: CUBES },
  { id: 'cells-2kl-5', title: 'Разрежь и сложи', levels: [1, 2], size: 5, only: CUT },
  { id: 'cells-2kl-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7, only: BOSS },
];
