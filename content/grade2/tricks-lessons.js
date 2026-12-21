// «Хитрый счёт»: уроки раздела линии 2 класса. Раздел — в content/grade2.js, задачи — в content/grade2/tricks.js.
// Списки уроков 1–5 не пересекаются, в них задачи уровней 1–2. Задачи уровня 3 — только в испытании: так за один
// проход раздела готовая задача не повторяется. id уроков после выкладки не меняются: по ним хранится прогресс.

const PAIRS = ['trk2-01', 'trk2-02', 'trk2-03', 'trk2-04', 'trk2-05', 'trk2-06', 'trk2-g-pairs'];
const LONG = ['trk2-08', 'trk2-09', 'trk2-10', 'trk2-11', 'trk2-12', 'trk2-g-row'];
const PICK = ['trk2-15', 'trk2-16', 'trk2-17', 'trk2-18', 'trk2-19', 'trk2-g-pick'];
const SIGNS = ['trk2-23', 'trk2-24', 'trk2-25', 'trk2-26', 'trk2-27', 'trk2-g-minus'];
const MACHINES = ['trk2-30', 'trk2-31', 'trk2-32', 'trk2-33', 'trk2-34', 'trk2-g-chain'];
const BOSS = [
  'trk2-07', 'trk2-13', 'trk2-14', 'trk2-20', 'trk2-21', 'trk2-22', 'trk2-28', 'trk2-29', 'trk2-35', 'trk2-36',
  'trk2-g-row', 'trk2-g-pick', 'trk2-g-minus', 'trk2-g-chain',
];

export const TRICKS_LESSONS = [
  { id: 'tricks-2kl-1', title: 'Удобные пары', levels: [1, 2], size: 5, only: PAIRS },
  { id: 'tricks-2kl-2', title: 'Длинные суммы', levels: [1, 2], size: 5, only: LONG },
  { id: 'tricks-2kl-3', title: 'Набери сумму', levels: [1, 2], size: 5, only: PICK },
  { id: 'tricks-2kl-4', title: 'Плюс или минус', levels: [1, 2], size: 5, only: SIGNS },
  { id: 'tricks-2kl-5', title: 'Числовые машины', levels: [1, 2], size: 5, only: MACHINES },
  { id: 'tricks-2kl-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7, only: BOSS },
];
