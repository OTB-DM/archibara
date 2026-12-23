// Поручения дня на экранах: карточка на главной, строки в итоге занятия и сундучок, который открывают нажатием.
// Правила — js/quests.js, счёт — js/store.js, рисунок — js/chest.js.

import { questsNow, openChest } from '../store.js';
import { QUESTS, QUEST_TEXTS as T, SIZE } from '../quests.js';
import { chest, chestLayers } from '../chest.js';
import { MECHS, drawings } from '../workshop.js';
import { openSheet, COIN } from '../ui.js';
import { sfx, confetti } from '../fx.js';
import { plural } from '../util.js';

const progress = q => (q.need > 1 ? `${q.n} из ${q.need}` : '');

/** Кнопка готового сундучка: на главной и в итоге занятия. */
export const chestButton = () => `
  <button class="chest-card" data-chest>
    <span class="chest-card-pic">${chest('ready')}</span>
    <span><b>${T.ready}</b><small>${T.tap}</small></span>
  </button>`;

function rowHtml(q) {
  const { icon, text } = QUESTS[q.id];
  const small = q.done ? '' : progress(q);
  const body = `<span class="quest-icon" aria-hidden="true">${q.done ? '✓' : icon}</span>
    <span class="quest-text">${text}${small ? `<small>${small}</small>` : ''}</span>`;
  return q.done
    ? `<li class="quest done">${body}<span class="sr-only">— сделано</span></li>`
    : `<li><button class="quest" data-quest="${q.id}">${body}<span class="quest-go" aria-hidden="true">›</span></button></li>`;
}

/** Карточка на главной. Вчерашний неоткрытый сундучок стоит над сегодняшними поручениями. */
export function questsCard(now) {
  const head =
    now.chest === 'ready'
      ? ''
      : `<div class="quests-head">
          <span class="quests-chest">${chest(now.chest, now.done)}</span>
          <div><h2>${T.title}</h2><p>${now.chest === 'open' ? T.opened : now.coins ? T.coins : T.part}</p></div>
        </div>`;
  return `<section class="quests" aria-label="${T.title}" tabindex="-1">
    ${now.ready ? chestButton() : ''}
    ${head}
    <ul class="quest-list">${now.list.map(rowHtml).join('')}</ul>
  </section>`;
}

/** Сундучок в углу карты: карта прокручена к уроку, и карточки наверху не видно. Всё сделано — его нет. */
export function questsBadge(now) {
  if (!now.ready && now.done === SIZE) return '';
  const label = now.ready ? `${T.ready} ${T.tap}` : `${T.title}: сделано ${now.done} из ${SIZE}`;
  return `<button class="quests-badge ${now.ready ? 'ready' : ''}" ${now.ready ? 'data-chest' : 'data-to-quests'} aria-label="${label}" hidden>
    ${now.ready ? chest('ready') : chest('closed', now.done)}<span aria-hidden="true">${now.ready ? '!' : `${now.done}/${SIZE}`}</span>
  </button>`;
}

/** Итог занятия: что продвинулось. ids — поручения, в которых стало больше сделано. */
export function questsMoved(ids) {
  if (!ids?.length) return '';
  const now = questsNow();
  const row = q => `<li class="${q.done ? 'done' : ''}"><i aria-hidden="true">${q.done ? '✓' : '…'}</i><span>${QUESTS[q.id].text}</span><b>${q.done ? 'сделано' : progress(q)}</b></li>`;
  return `<section class="moved" aria-label="${T.title}">
    <h2>Поручения: ${now.done} из ${SIZE}</h2>
    <ul>${now.list.filter(q => ids.includes(q.id)).map(row).join('')}</ul>
  </section>`;
}

/** Открыть сундучок и показать, что внутри. Подарок записан до показа: закрытая вкладка его не отнимет.
 *  then — после закрытия окна; если открывать уже нечего (открыла вторая вкладка) — сразу. */
export function showChest(then) {
  const gift = openChest();
  if (!gift) return then();
  const { part, coins } = gift;
  const [back, front] = chestLayers();
  const mech = part && MECHS.find(m => m.id === part.mech);
  const [what, name] = part ? ['Новая деталь', part.name] : ['В сундучке', `${coins} ${plural(coins, 'монета', 'монеты', 'монет')}`];
  const sheet = openSheet(
    `
    <div class="gift-rays" aria-hidden="true"></div>
    <div class="gift-show">
      <div class="gift-layer">${back}</div>
      <div class="gift-prize ${part ? '' : 'coins'}" aria-hidden="true">${part ? '' : COIN.repeat(coins)}</div>
      <div class="gift-layer front">${front}</div>
    </div>
    <div class="gift-text">
      <small>${what}</small>
      <h3>${name}</h3>
      ${part ? `<p>${mech.name}: ${part.n} из ${part.of}</p>` : ''}
    </div>
    <div class="sheet-actions">
      ${part ? '<button class="btn" data-go="workshop">В мастерскую</button><button class="btn ghost" data-close>Потом</button>' : '<button class="btn" data-close>Ура!</button>'}
    </div>`,
    { cls: 'gift', onClose: then },
  );
  sheet.el.setAttribute('aria-label', `${what}: ${name}`);
  sheet.el.querySelector('.btn').focus({ preventScroll: true });
  // рисунок детали грузится отдельно: место под него занято, а название видно и без него
  if (part)
    drawings()
      .then(M => void (sheet.el.querySelector('.gift-prize').innerHTML = M.picture(M.MECHANISMS.find(m => m.id === part.mech), { view: part.id })))
      .catch(() => {});
  // праздник — когда крышка откинулась; без анимации она открыта сразу
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  sfx(calm ? 'win' : 'tap');
  if (!calm)
    setTimeout(() => {
      if (!sheet.el.isConnected) return;
      sfx('win');
      confetti();
    }, 900);
}
