// Награды и цены (FEATURES.parentRewards; оба издания с 10.12.2026): родитель задаёт список наград, рядом —
// подсказка, сколько монет ребёнок получает и сколько дней занятий стоит награда. Экран сам проверяет
// PIN, как журнал проб: по ссылке data-go без PIN не открывается.

import { rewards as family, suggested } from '../../content/rewards.js';
import {
  checkPin,
  COINS,
  COIN_HINT,
  typicalDay,
  REWARD_ICONS,
  REWARDS_MAX,
  REWARD_TITLE_MAX,
  REWARD_PRICE_MAX,
  shopRewards,
  saveReward,
  addRewards,
  removeReward,
  rewardProblem,
} from '../store.js';
import { go, refresh } from '../nav.js';
import { openSheet, confirmSheet, COIN } from '../ui.js';
import { toast } from '../fx.js';
import { esc, plural } from '../util.js';

const coinsWord = n => plural(n, 'монета', 'монеты', 'монет');
const daysText = price => {
  const d = Math.max(1, Math.round(price / typicalDay()));
  return `≈ ${d} ${plural(d, 'день', 'дня', 'дней')} занятий`;
};

const rewardHtml = (r, button = '') => `
              <div class="reward">
                <div class="reward-icon">${esc(r.icon)}</div>
                <div class="reward-text">
                  <b>${esc(r.title)}</b>
                  <small class="reward-price"><span>${COIN} ${r.price}</span><span>${daysText(r.price)}</span></small>
                </div>
                ${button}
              </div>`;

/** Пустой список: готовые награды для начала, если они есть в издании. В магазин они попадают только кнопкой. */
const emptyHtml = () =>
  suggested.length
    ? `<div class="rewards-offer">
         <h4>Готовый список для начала</h4>
         <p class="muted small">Ребёнок его пока не видит. Добавьте список — потом любую награду можно изменить или удалить.</p>
         <div class="rewards">${suggested.map(r => rewardHtml(r)).join('')}</div>
         <button class="btn" data-act="add-suggested">Добавить этот список</button>
       </div>`
    : '<p class="rewards-none">Наград пока нет — добавьте первую.</p>';

export function rewardsScreen(root, { pin } = {}) {
  if (!checkPin(pin)) {
    queueMicrotask(() => go('profile'));
    return;
  }
  const list = shopRewards(family);
  const hint = Object.keys(COINS).map(k => ({ k, ...COIN_HINT[k](COINS) }));
  const day = typicalDay();

  root.innerHTML = `
    <header class="paper-top">
      <button class="icon-btn" data-act="back" data-back aria-label="Назад">←</button>
      <div class="paper-top-title">Награды и цены</div>
    </header>
    <main class="page">
      <section class="card">
        <h3>Награды</h3>
        <p class="muted small">Ребёнок видит их в магазине и обменивает на монеты. Что выдано, отмечаете вы — в магазине, за PIN.</p>
        ${
          list.length
            ? `<div class="rewards reward-edit-list">${list
                .map(r =>
                  rewardHtml(r, `<button class="btn small ghost edit-btn" data-edit="${esc(r.id)}" title="Изменить" aria-label="Изменить: ${esc(r.title)}">✏️</button>`),
                )
                .join('')}</div>`
            : emptyHtml()
        }
        ${
          list.length < REWARDS_MAX
            ? `<button class="btn ${!list.length && suggested.length ? 'ghost' : ''}" data-act="add">＋ Добавить ${!list.length && suggested.length ? 'свою ' : ''}награду</button>`
            : `<p class="muted small">Наград уже ${REWARDS_MAX} — больше не поместится.</p>`
        }
      </section>

      <section class="card coin-hint">
        <h3>Сколько монет получает ребёнок</h3>
        ${hint
          .map(
            h => `
          <div class="hint-row" data-coin="${h.k}">
            <span class="hint-text"><b>${esc(h.label)}</b><small>${esc(h.note)}</small></span>
            <span class="hint-coins">${COIN} ${h.coins}</span>
          </div>`,
          )
          .join('')}
        <p class="hint-day" data-day="${day}">Обычный день занятий — около ${COIN} ${day} ${coinsWord(day)}: дневная цель и два новых урока. Цену награды удобно считать в таких днях; когда новых уроков нет, монет меньше.</p>
      </section>
    </main>`;

  root.onclick = e => {
    const edit = e.target.closest('[data-edit]')?.dataset.edit;
    if (edit) {
      const r = shopRewards(family).find(x => x.id === edit);
      return r ? rewardSheet(r) : refresh(); // награду могли удалить во второй вкладке
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') go('profile');
    else if (act === 'add') rewardSheet(null);
    else if (act === 'add-suggested') {
      if (addRewards(family, suggested)) toast('🎁 Список добавлен');
      refresh(); // список мог появиться во второй вкладке — тогда просто показываем его
    }
  };
}

/** Шторка награды: значок, название, цена; у существующей — «Удалить». */
function rewardSheet(r) {
  let icon = r?.icon ?? REWARD_ICONS[0];
  const sheet = openSheet(
    `
    <h3>${r ? 'Изменить награду' : 'Новая награда'}</h3>
    <p class="field-label" aria-hidden="true">Значок</p>
    <div class="icon-grid" role="group" aria-label="Значок">${REWARD_ICONS.map(
      i => `<button class="icon-pick ${i === icon ? 'on' : ''}" data-icon="${i}" aria-label="Значок ${i}">${i}</button>`,
    ).join('')}</div>
    <p class="field-label" aria-hidden="true">Название</p>
    <input class="text-input" data-title maxlength="${REWARD_TITLE_MAX}" autocomplete="off" placeholder="Например: поход в кино" aria-label="Название награды" value="${esc(r?.title ?? '')}" />
    <p class="field-label" aria-hidden="true">Цена</p>
    <div class="price-row">
      <input class="text-input price-input" data-price type="text" inputmode="numeric" maxlength="${String(REWARD_PRICE_MAX).length}" autocomplete="off" placeholder="Цена" aria-label="Цена в монетах" value="${r ? r.price : ''}" />
      <span class="price-days muted small" data-days></span>
    </div>
    ${r ? '<button class="link-btn danger" data-del>Удалить награду</button>' : ''}
    <div class="sheet-actions">
      <button class="btn ghost" data-close>Отмена</button>
      <button class="btn" data-ok>Сохранить</button>
    </div>`,
    { cls: 'reward-form' },
  );
  const title = sheet.el.querySelector('[data-title]');
  const price = sheet.el.querySelector('[data-price]');
  const days = sheet.el.querySelector('[data-days]');
  const showDays = () => {
    price.value = price.value.replace(/\D/g, '');
    const n = Number(price.value);
    days.innerHTML = n ? `${coinsWord(n)} · ${daysText(n)}` : `монет, от 1 до ${REWARD_PRICE_MAX}`;
  };
  price.oninput = showDays;
  showDays();

  sheet.el.querySelector('.icon-grid').onclick = e => {
    const pick = e.target.closest('[data-icon]');
    if (!pick) return;
    icon = pick.dataset.icon;
    sheet.el.querySelectorAll('.icon-pick').forEach(b => b.classList.toggle('on', b === pick));
  };

  const apply = () => {
    const item = { id: r?.id ?? null, icon, title: title.value, price: price.value ? Number(price.value) : NaN };
    const problem = rewardProblem({ ...item, id: item.id ?? 'r0', title: title.value.trim() });
    if (problem) return toast(problem);
    if (!saveReward(family, item)) {
      sheet.close();
      toast(r ? 'Эту награду уже удалили' : `Наград уже ${REWARDS_MAX}`);
      return refresh();
    }
    sheet.close();
    toast(r ? '✏️ Награда изменена' : '🎁 Награда добавлена');
    refresh();
  };
  sheet.el.querySelector('[data-ok]').onclick = apply;
  for (const input of [title, price])
    input.onkeydown = e => {
      if (e.key === 'Enter') apply();
    };

  const del = sheet.el.querySelector('[data-del]');
  if (del)
    del.onclick = () => {
      sheet.close(true);
      confirmSheet({
        title: 'Удалить награду?',
        text: `«${esc(r.title)}» пропадёт из магазина. Уже полученные награды останутся в списке ребёнка.`,
        yes: 'Удалить',
        danger: true,
        onYes: () => {
          removeReward(family, r.id);
          toast('Награда удалена');
          refresh();
        },
      });
    };
  if (!r) title.focus(); // у новой — сразу к названию; у существующей клавиатура не закрывает список значков
}
