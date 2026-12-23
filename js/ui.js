// Общие кусочки интерфейса: талисман, шапка, нижняя панель, всплывающие «шторки», загрузка файла прогресса.

import { state, currentStreak, practicedToday, importData, workshopNow } from './store.js';
import { toast } from './fx.js';
import { plural } from './util.js';

/** Ставить ли курсор в поле ответа при отрисовке экрана. На телефоне и планшете — нет: выехавшая клавиатура
 *  закрывает условие, её открывает нажатие на поле. typing — поле уже было в фокусе (ошибка, подсказка): ввод продолжается. */
export const focusAnswer = typing => typing || !matchMedia('(pointer: coarse)').matches;
/** Ребёнок сейчас в поле ответа. Спрашивать до перерисовки: она заменяет поле новым. */
export const typingAnswer = () => !!document.activeElement?.matches('.num-input');

/** Талисман — капибара Архибара, Архимед в кадке. Картинки, а не встроенный SVG: у рисунка свои id
 *  градиентов, а на главной два талисмана сразу. Размер задаёт font-size контейнера (1em). */
const mascotImg = (src, label) =>
  `<img class="mascot-img" src="${src}" alt="${label}" width="96" height="96" draggable="false" />`;
export const MASCOT = mascotImg('img/mascot.svg', 'Архибара');
export const MASCOT_JOY = mascotImg('img/mascot-joy.svg', 'Архибара радуется');
/** Архибара в уроке по ходу задачи: think — думает, care — поддерживает после ошибки, joy — радуется.
 *  Подпись одна: результат ответа диктор и так читает рядом. Рисунки — из tools/mascot.mjs. */
const MOOD_SRC = { think: 'img/mascot-think.svg', care: 'img/mascot-care.svg', joy: 'img/mascot-joy.svg' };
export const mascotMood = mood => mascotImg(MOOD_SRC[mood], 'Архибара');
/** Загрузить настроения заранее: смена картинки в момент ответа не должна мигнуть пустым местом. */
export function preloadMoods() {
  for (const src of Object.values(MOOD_SRC)) new Image().src = src;
}
/** Кадка, из которой расплескалась вода, — итог проваленного испытания. */
export const TUB_EMPTY = mascotImg('img/tub-empty.svg', 'Пустая кадка');

/** Поле выбора файла прогресса — скрытое, его открывает кнопка экрана. */
export const PROGRESS_FILE_INPUT = '<input type="file" id="import-file" accept="application/json,.json" hidden />';

/** Загрузить прогресс из выбранного файла: при успехе — всплывашка и then(), при ошибке — всплывашка
 *  с причиной, экран остаётся. Общая для приветствия и профиля. */
export function bindProgressFile(input, then) {
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    let loaded = false;
    try {
      importData(await file.text());
      loaded = true;
    } catch {
      toast('⚠️ Не получилось прочитать файл');
    } finally {
      input.value = '';
    }
    // переход — вне try: его сбой не должен выглядеть как «файл не прочитан», прогресс уже сохранён
    if (loaded) {
      toast('✅ Прогресс загружен');
      then();
    }
  };
}

/** Монета нарисована стилями: эмодзи 🪙 на Mac серебряное, а на старых Android его нет вовсе. */
export const COIN = '<span class="coin" aria-hidden="true"></span>';

/** Тёмный оттенок цвета — для «объёмной» нижней грани кнопок. */
export const shade = c => `color-mix(in srgb, ${c} 72%, #000)`;

const sheets = new Set();
let whenClosed = null;

/** Вызвать fn после того, как пользователь закрыл последнюю шторку (обработчик один на приложение). */
export const onSheetsClosed = fn => {
  whenClosed = fn;
};

/** Шторка снизу (модальное окно). Закрывается по клику мимо, по Esc и по элементам с data-close. */
export function openSheet(html, { onClose, cls = '' } = {}) {
  const back = document.createElement('div');
  back.className = 'sheet-back';
  back.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(back);

  const sheet = {
    el: back.firstElementChild,
    close(silent = false) {
      if (!sheets.has(sheet)) return;
      sheets.delete(sheet);
      document.removeEventListener('keydown', onKey, true);
      back.remove();
      if (!silent) onClose?.();
      // Микрозадачей: сначала отработает то, ради чего шторку закрыли (переход, запись), потом — отложенная перерисовка.
      if (!silent && sheets.size === 0 && whenClosed) queueMicrotask(whenClosed);
    },
  };
  const onKey = e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      sheet.close();
    }
  };
  document.addEventListener('keydown', onKey, true);
  back.addEventListener('click', e => {
    if (e.target === back || e.target.closest('[data-close]')) sheet.close();
  });
  sheets.add(sheet);
  requestAnimationFrame(() => back.classList.add('open'));
  return sheet;
}

export function closeSheets() {
  for (const s of [...sheets]) s.close(true);
}

/** Закрыть верхнюю шторку — как Esc или нажатие мимо; false — открытых нет. */
export function closeTopSheet() {
  const top = [...sheets].at(-1);
  top?.close();
  return !!top;
}

export const sheetOpen = () => sheets.size > 0;

/** Шторка с вопросом и двумя кнопками. */
export function confirmSheet({ title, text = '', yes, no = 'Отмена', danger = false, onYes }) {
  const s = openSheet(`
    <h3>${title}</h3>
    ${text ? `<p class="muted">${text}</p>` : ''}
    <div class="sheet-actions">
      <button class="btn ghost" data-close>${no}</button>
      <button class="btn ${danger ? 'bad' : ''}" data-yes>${yes}</button>
    </div>`);
  s.el.querySelector('[data-yes]').onclick = () => {
    s.close();
    onYes();
  };
  // Фокус на безопасной кнопке: случайный Enter ничего не сломает.
  s.el.querySelector('[data-close]').focus();
  return s;
}

export function topbar() {
  return `
    <header class="topbar">
      <div class="brand"><span class="brand-logo">${mascotImg('img/mascot-head.svg', '')}</span><span class="brand-name">Архибара</span></div>
      <div class="chips">
        <span class="chip ${practicedToday() ? 'hot' : ''}" title="Дней подряд">🔥 ${currentStreak()}</span>
        <span class="chip" title="Монеты">${COIN} ${state.coins}</span>
        <span class="chip" title="Очки опыта">⭐ ${state.xp}</span>
      </div>
    </header>`;
}

export function tabbar(active) {
  const fresh = workshopNow().waiting.length; // детали, которые ещё не поставлены
  const tabs = [
    ['home', '🗺️', 'Путь'],
    ['workshop', '🛠️', 'Мастерская'],
    ['shop', '🎁', 'Награды'],
    ['profile', '👤', 'Профиль'],
  ];
  return `
    <nav class="tabbar">
      ${tabs
        .map(
          ([id, icon, label]) =>
            `<button class="tab ${id === active ? 'on' : ''}" data-go="${id}"${id === 'workshop' && fresh ? ` aria-label="${label}, ${plural(fresh, 'ждёт', 'ждут', 'ждут')} ${fresh} ${plural(fresh, 'деталь', 'детали', 'деталей')}"` : ''}><span class="tab-icon">${icon}</span>${label}${id === 'workshop' && fresh ? `<span class="tab-count">${fresh}</span>` : ''}</button>`,
        )
        .join('')}
    </nav>`;
}

const DROP = 'M12 2C12 2 3 13 3 19a9 9 0 0 0 18 0C21 13 12 2 12 2z';
const dropSvg = cls =>
  `<svg class="${cls}" viewBox="0 0 24 30" aria-hidden="true"><path d="${DROP}"/><ellipse cx="8.5" cy="18.5" rx="2" ry="3.2"/></svg>`;

/** Капли воды — жизни испытания: n полных из max. spilled — последняя потерянная капля только что
 *  пролилась: поверх пустого места падает полная капля. Рисунок без id и градиентов: капель на экране
 *  несколько, цвета — в стилях. Для экранного диктора подпись ставит тот, кто рисует. */
export const drops = (n, max = n, spilled = false) =>
  `<span class="drops">${Array.from({ length: max }, (_, i) =>
    i < n
      ? `<span class="drop">${dropSvg('')}</span>`
      : `<span class="drop empty">${dropSvg('')}${spilled && i === n ? dropSvg('spill') : ''}</span>`,
  ).join('')}</span>`;

export const stars = (n, max = 3) => `<span class="stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(max - n)}</span></span>`;
