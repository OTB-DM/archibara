// Кнопка «Назад» телефона (и браузера): закрывает верхнюю шторку, иначе уходит с экрана, иначе — подсказка о выходе.
//
// Под приложением в истории браузера лежат две записи с одним адресом: base и над ней guard. «Назад»
// переводит с guard на base — страница остаётся, приходит popstate, приложение делает своё и возвращается
// на guard. С base следующее «Назад» выходит из приложения: так работает второе нажатие на главной.
// Chrome пропускает кнопкой «Назад» записи, добавленные без действия пользователя, поэтому guard появляется
// по первому нажатию, а не при запуске, и возвращаемся мы на неё через forward(), а не новой записью.

import { go, screenNow } from './nav.js';
import { closeTopSheet, sheetOpen } from './ui.js';
import { toast } from './fx.js';

const EXIT_MS = 2400; // сколько ждём второго «Назад»; столько же висит подсказка
const ROOTS = ['home', 'welcome']; // отсюда уходить некуда — только из приложения

const canStepBack = () => sheetOpen() || !ROOTS.includes(screenNow()?.name);

/** Сделать шаг назад внутри приложения. */
function stepBack() {
  if (closeTopSheet()) return;
  // У экрана есть своя кнопка выхода (урок спросит, форма пробы напомнит о несохранённом) — «Назад» нажимает её.
  const exit = document.querySelector('#app [data-back]');
  if (exit) exit.click();
  else go('home');
}

export function watchBack() {
  const at = () => history.state?.archibara;
  let guardAhead = false; // стоим на base, guard — следующая запись
  let timer = 0;

  function arm() {
    clearTimeout(timer);
    if (at() === 'guard') return;
    if (guardAhead) return history.forward();
    history.replaceState({ archibara: 'base' }, '');
    history.pushState({ archibara: 'guard' }, '');
  }

  addEventListener('popstate', () => {
    guardAhead = at() === 'base';
    if (!guardAhead) return;
    if (canStepBack()) {
      arm(); // сначала вернуться на guard: пока рисуется экран, быстрое второе «Назад» вышло бы из приложения
      return stepBack();
    }
    toast('Чтобы выйти, нажми «Назад» ещё раз', EXIT_MS);
    clearTimeout(timer);
    timer = setTimeout(arm, EXIT_MS);
  });
  // capture: запись должна стоять до того, как нажатие откроет окно или экран
  addEventListener('click', arm, true);
  // Alt+← и Cmd+[ — это само «Назад» с клавиатуры: на нём защиту не включаем, иначе с главной не выйти
  addEventListener('keydown', e => {
    if (!e.altKey && !e.metaKey && !e.ctrlKey) arm();
  }, true);
}
