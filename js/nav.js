// Переключение экранов. Экран — функция (root, params), которая рисует себя в root
// и может вернуть функцию очистки (снять обработчики клавиатуры и т.п.).

import { closeSheets } from './ui.js';

const screens = {};
let root = null;
let cleanup = null;
let current = null; // { name, params } — экран, который сейчас на странице

export function initNav(el, map) {
  root = el;
  Object.assign(screens, map);
}

export function go(name, params = {}) {
  // экрана нет в этом издании (письменная часть в версии для класса) — ошибка до того, как что-то стёрто
  if (typeof screens[name] !== 'function') throw new Error(`нет экрана «${name}»`);
  if (typeof cleanup === 'function') cleanup();
  cleanup = null;
  closeSheets();
  root.onclick = null;
  root.oninput = null;
  root.onchange = null;
  root.className = `screen screen-${name}`;
  root.innerHTML = '';
  window.scrollTo(0, 0);
  current = { name, params };
  cleanup = screens[name](root, params) ?? null;
}

export const screenNow = () => current;

/** Нарисовать текущий экран заново с теми же параметрами и той же прокруткой — когда состояние заменила другая вкладка. */
export function refresh() {
  if (!current) return;
  const y = window.scrollY;
  go(current.name, { ...current.params, still: true }); // still: экран не прокручивает себя сам
  window.scrollTo(0, y);
}
