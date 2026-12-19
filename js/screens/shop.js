// Магазин наград: монеты меняются на настоящие призы, о которых договорились с родителями.
// Список задаёт родитель (экран «Награды и цены», FEATURES.parentRewards; дома он начинается с семейного
// content/rewards.js, в версии для класса — пустой), выдачу он отмечает за PIN (FEATURES.pinGuardsGiven).

import { rewards as family } from '../../content/rewards.js';
import { state, save, buy, shopRewards } from '../store.js';
import { FEATURES } from '../edition.js';
import { askPin } from './paper.js';
import { go } from '../nav.js';
import { topbar, tabbar, confirmSheet, COIN } from '../ui.js';
import { toast, sfx, confetti } from '../fx.js';
import { esc, plural } from '../util.js';

const coinsWord = n => plural(n, 'монета', 'монеты', 'монет');

// Пустой магазин: если награды задаёт родитель — приглашение к родителям, иначе (наград в файле нет) — нейтрально.
const emptyHtml = () =>
  FEATURES.parentRewards
    ? `<div class="card rewards-empty">
         <div class="rewards-empty-icon">🎁</div>
         <b>Попроси родителей добавить награды</b>
         <p class="muted small">Они добавляют их в «Профиль → Для родителей → Награды и цены». А монеты уже копятся!</p>
         <button class="btn small ghost" data-go="profile">Открыть профиль</button>
       </div>`
    : `<div class="card rewards-empty">
         <div class="rewards-empty-icon">🎁</div>
         <b>Наград пока нет</b>
         <p class="muted small">Монеты копятся — когда здесь появятся награды, их можно будет обменять.</p>
       </div>`;

export function shopScreen(root) {
  const coins = state.coins;
  const rewards = shopRewards(family);
  const purchases = Array.isArray(state.purchases) ? state.purchases : []; // файл прогресса — чужие данные
  root.innerHTML = `
    ${topbar()}
    <main class="page">
      <section class="card balance">
        <div class="balance-coin">${COIN}</div>
        <div>
          <div class="balance-num">${coins} ${coinsWord(coins)}</div>
          <div class="muted small">Монеты дают за уроки, испытания, дневную цель и достижения.</div>
        </div>
      </section>

      <section class="rewards">
        ${rewards.length ? '' : emptyHtml()}
        ${rewards
          .map(r => {
            const can = coins >= r.price;
            return `
              <div class="reward ${can ? '' : 'far'}">
                <div class="reward-icon">${esc(r.icon)}</div>
                <div class="reward-text">
                  <b>${esc(r.title)}</b>
                  <small>${can ? 'Можно получить!' : `Не хватает ${r.price - coins} ${coinsWord(r.price - coins)}`}</small>
                </div>
                <button class="btn small ${can ? 'gold' : ''}" data-buy="${esc(r.id)}" ${can ? '' : 'disabled'}>${COIN} ${esc(r.price)}</button>
              </div>`;
          })
          .join('')}
      </section>

      ${
        purchases.length
          ? `<section class="card">
               <h3>Мои награды</h3>
               ${purchases
                 .map(
                   (p, i) => `
                 <label class="purchase ${p.given ? 'given' : ''}">
                   <span class="purchase-icon">${esc(p.icon ?? '')}</span>
                   <span class="purchase-text"><b>${esc(p.title ?? '')}</b><small>${esc(p.date ?? '')}${Number.isFinite(p.price) ? ` · ${p.price} ${coinsWord(p.price)}` : ''}</small></span>
                   <input type="checkbox" data-given="${i}" ${p.given ? 'checked' : ''} />
                   <span class="purchase-mark">${p.given ? 'Получено ✓' : 'Ждёт'}</span>
                 </label>`,
                 )
                 .join('')}
               <p class="muted small">Родители отмечают галочкой, когда награда выдана${FEATURES.pinGuardsGiven ? ' (за PIN)' : ''}.</p>
             </section>`
          : ''
      }
    </main>
    ${tabbar('shop')}`;

  root.onclick = e => {
    const id = e.target.closest('[data-buy]')?.dataset.buy;
    if (!id) return;
    const r = shopRewards(family).find(x => x.id === id);
    if (!r) return go('shop'); // награду убрали (например во второй вкладке)
    confirmSheet({
      title: `${esc(r.icon)} ${esc(r.title)}`,
      text: `Обменять ${r.price} ${coinsWord(r.price)} на эту награду?`,
      yes: 'Обменять',
      onYes: () => {
        if (!buy(r)) return;
        sfx('coin');
        confetti();
        toast('🎁 Награда твоя! Покажи её родителям');
        go('shop');
      },
    });
  };

  root.querySelectorAll('[data-given]').forEach(box => {
    box.onchange = () => {
      const want = box.checked;
      // покупка запоминается целиком: пока родитель вводит PIN, другая вкладка может добавить новую в начало
      const seen = JSON.stringify(state.purchases[Number(box.dataset.given)]);
      const apply = () => {
        const p = state.purchases.find(x => JSON.stringify(x) === seen);
        if (!p) return go('shop');
        p.given = want;
        save();
        go('shop');
      };
      if (!FEATURES.pinGuardsGiven) return apply(); // издание без защиты выдачи — сразу, без PIN
      box.checked = !want; // до верного PIN галочка стоит как была
      askPin(apply);
    };
  });
}
