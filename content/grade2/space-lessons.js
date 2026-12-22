// «Взгляд и пространство»: уроки раздела линии 2 класса. Раздел — в content/grade2.js, задачи — в content/grade2/space.js.
// Списки уроков 1–5 не пересекаются, в них задачи уровней 1–2. Задачи уровня 3 — только в испытании: так за один
// проход раздела готовая задача не повторяется. id уроков после выкладки не меняются: по ним хранится прогресс.

const LOOK = ['spc2-01', 'spc2-02', 'spc2-03', 'spc2-04', 'spc2-05', 'spc2-06', 'spc2-g-diff'];
const MIRROR = ['spc2-09', 'spc2-10', 'spc2-11', 'spc2-12', 'spc2-13', 'spc2-g-fill'];
const TURN = ['spc2-16', 'spc2-17', 'spc2-18', 'spc2-19', 'spc2-20', 'spc2-g-turn'];
const PARTS = ['spc2-23', 'spc2-24', 'spc2-25', 'spc2-26', 'spc2-27', 'spc2-g-part'];
const LAYERS = ['spc2-30', 'spc2-31', 'spc2-32', 'spc2-34', 'spc2-35', 'spc2-g-sheets'];
const BOSS = [
  'spc2-07', 'spc2-08', 'spc2-14', 'spc2-15', 'spc2-21', 'spc2-22', 'spc2-28', 'spc2-29', 'spc2-33', 'spc2-36',
  'spc2-g-diff', 'spc2-g-fill', 'spc2-g-turn', 'spc2-g-part', 'spc2-g-sheets',
];

export const SPACE_LESSONS = [
  { id: 'space-2kl-1', title: 'Смотри внимательно', levels: [1, 2], size: 5, only: LOOK },
  { id: 'space-2kl-2', title: 'Зеркало', levels: [1, 2], size: 5, only: MIRROR },
  { id: 'space-2kl-3', title: 'Поворот', levels: [1, 2], size: 5, only: TURN },
  { id: 'space-2kl-4', title: 'Собери из частей', levels: [1, 2], size: 5, only: PARTS },
  { id: 'space-2kl-5', title: 'Что поверх чего', levels: [1, 2], size: 5, only: LAYERS },
  { id: 'space-2kl-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7, only: BOSS },
];
