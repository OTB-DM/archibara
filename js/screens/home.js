// Главный экран: дорожка уроков к кадке Архимеда — испытанию в конце раздела.

import { state, save, currentStreak, practicedToday, todayXp, isUnlocked, allParts, COINS, HINT_COST } from '../store.js';
import { startLesson, beginLesson, needsScene, startReview, dueCount, currentTrack, nextLesson, questsToday, questLesson, BOSS_HEARTS } from '../flow.js';
import { sceneOf, hasScenes } from '../../content/scenes.js';
import { go } from '../nav.js';
import { topbar, tabbar, openSheet, stars, drops, shade, MASCOT } from '../ui.js';
import { toast, sfx } from '../fx.js';
import { esc, plural } from '../util.js';
import { paperCardHtml } from './paper.js';
import { questsCard, questsBadge, showChest } from './quests.js';
import { QUESTS } from '../quests.js';
import { FEATURES } from '../edition.js';

// Отрезок дорожки от плитки до следующей. Плитки стоят по сторонам через одну, поэтому рисунок один,
// справа налево он отражён. Растягивается стилями: концы всегда в центрах плиток (раздел «карта» в css).
const CURVE = 'M0 0C0 75 100 25 100 100';
const ROAD = `<svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${CURVE}"/><path class="dots" d="${CURVE}"/></svg>`;

/** at: 'quests' — открыть карту на поручениях, а не на текущем уроке (ссылка из мастерской);
 *  still — карта перерисована на месте (refresh в js/nav.js): никуда не прокручивать. */
export function homeScreen(root, { at, still } = {}) {
  // Карта, порядок открытия и «Начать» — по выбранной линии уроков.
  const track = currentTrack();
  const currentId = nextLesson()?.id ?? null;
  const due = dueCount();

  const nodeHtml = (l, i, lessons, u) => {
    const rec = state.lessons[l.id];
    const cls = rec ? 'done' : l.id === currentId ? 'current' : isUnlocked(l.id, track.order) ? 'open' : 'locked';
    const icon = { done: '✓', current: '★', open: '★', locked: '🔒' }[cls];
    const status = {
      done: l.boss ? 'пройдено' : `пройден, звёзд: ${rec?.stars} из 3`,
      current: l.boss ? 'открыто, следующее' : 'открыт, следующий',
      open: l.boss ? 'открыто' : 'открыт',
      locked: l.boss ? 'закрыто' : 'закрыт',
    }[cls];
    let note;
    if (rec) note = l.boss ? 'Вода в кадке осталась!' : stars(rec.stars);
    else if (l.boss) note = `${BOSS_HEARTS} ${plural(BOSS_HEARTS, 'капля', 'капли', 'капель')} воды`;
    else if (cls !== 'locked') note = `${l.size} ${plural(l.size, 'задача', 'задачи', 'задач')}`;
    else note = i > 0 ? `после урока ${lessons[i - 1].no}` : `после раздела ${u.no - 1}`;
    return `
      <div class="node-wrap ${i % 2 ? 'r' : ''}">
        ${i < lessons.length - 1 ? ROAD : ''}
        <button class="node ${cls} ${l.boss ? 'boss' : ''}" data-lesson="${l.id}" aria-label="${esc(l.title)} — ${status}">${
          l.boss ? `${MASCOT}${cls === 'done' || cls === 'locked' ? `<span class="node-badge">${icon}</span>` : ''}` : icon
        }</button>
        <div class="node-label">
          <div class="node-title">${esc(l.title)}</div>
          <div class="node-note">${note}</div>
          ${cls === 'current' ? '<div class="node-go">Начать</div>' : ''}
        </div>
      </div>`;
  };

  const unitHtml = u => `
    <section class="unit" style="--c:${u.color}">
      <div class="unit-head">
        <div class="unit-icon">${u.icon}</div>
        <div class="unit-text">
          <div class="unit-kicker">Раздел ${u.no}</div>
          <h2>${esc(u.title)}</h2>
          <p>${esc(u.subtitle)}</p>
        </div>
        <button class="unit-theory ${hasScenes(u) ? 'for-parents' : ''}" data-theory="${u.id}">📖<span>${hasScenes(u) ? 'Теория для родителей' : 'Теория'}</span></button>
      </div>
      <div class="nodes">${u.lessons.map((l, i, all) => nodeHtml(l, i, all, u)).join('')}</div>
    </section>`;

  root.innerHTML = `
    ${topbar()}
    <main class="page">
      ${helloHtml()}
      <div class="quests-box"></div>
      ${
        due
          ? `<button class="review-card" data-act="review">
               <span class="review-icon">🔁</span>
               <span class="review-text"><b>Работа над ошибками</b><small>${due} ${plural(due, 'задача ждёт', 'задачи ждут', 'задач ждут')} повторения</small></span>
               <span class="review-go">▶</span>
             </button>`
          : ''
      }
      ${FEATURES.paper ? paperCardHtml() : ''}
      ${track.units.map(unitHtml).join('')}
      <div class="path-end">🚧 Новые разделы появятся позже</div>
    </main>
    <div class="badge-box"></div>
    ${tabbar('home')}`;

  // Сундучок в углу виден, только пока карточка поручений за краем экрана.
  const box = root.querySelector('.quests-box');
  const watch = new IntersectionObserver(
    ([entry]) => {
      const badge = root.querySelector('.quests-badge');
      if (badge) badge.hidden = entry.isIntersecting;
    },
    { rootMargin: '-70px 0px -90px' }, // под шапкой и нижней панелью карточки тоже не видно
  );
  function drawQuests() {
    const now = questsToday();
    box.innerHTML = questsCard(now);
    root.querySelector('.badge-box').innerHTML = questsBadge(now);
    watch.disconnect(); // наблюдение начинается заново и сразу говорит, видна ли карточка
    watch.observe(box);
  }
  const toQuests = () => {
    box.scrollIntoView({ block: 'center' });
    box.firstElementChild.focus({ preventScroll: true });
  };
  drawQuests();

  root.onclick = e => {
    if (e.target.closest('[data-chest]'))
      // карта остаётся на месте: меняются только поручения, монеты и отметка на вкладке мастерской
      return showChest(() => {
        drawQuests();
        root.querySelector('.topbar').outerHTML = topbar();
        root.querySelector('.tabbar').outerHTML = tabbar('home');
        box.firstElementChild.focus({ preventScroll: true });
      });
    if (e.target.closest('[data-to-quests]')) return toQuests();
    const quest = e.target.closest('[data-quest]')?.dataset.quest;
    const fixing = quest === 'fix' || quest === 'review';
    if (quest && !fixing) {
      const lesson = questLesson(quest) ?? nextLesson();
      return lesson && openLesson(track, lesson, QUESTS[quest].text);
    }
    // Подпись у плитки — та же кнопка: в название и «Начать» попасть легче, чем в плитку.
    const node = e.target.closest('.node-label')?.parentElement.querySelector('.node') ?? e.target.closest('[data-lesson]');
    if (node) return openLesson(track, track.lessons.find(l => l.id === node.dataset.lesson));
    const theory = e.target.closest('[data-theory]');
    if (theory) return showTheory(track.units.find(u => u.id === theory.dataset.theory));
    // В очереди могли остаться только снятые задачи: тогда очередь пустеет — перерисовываем карту.
    if ((quest || e.target.closest('[data-act="review"]')) && !startReview()) go('home');
  };

  // К текущему уроку прокручиваем, только если он не помещается на первом экране: иначе приветствие, поручения
  // и «работа над ошибками» наверху остались бы за кадром. Урок чуть ниже края — сдвигаем ровно настолько, чтобы его было видно.
  requestAnimationFrame(() => {
    if (still) return;
    if (at === 'quests') return toQuests();
    const node = root.querySelector('.node.current');
    if (!node) return;
    const below = node.getBoundingClientRect().bottom + 24 - innerHeight + (root.querySelector('.tabbar')?.offsetHeight ?? 0);
    if (below > innerHeight / 3) node.scrollIntoView({ block: 'center' });
    else if (below > 0) scrollBy(0, below);
  });
  return () => watch.disconnect();
}

function helloHtml() {
  const xp = todayXp();
  const goal = state.dailyGoal;
  const streak = currentStreak();
  let msg;
  if (xp >= goal) msg = 'Цель на сегодня выполнена. Ты молодец! 🎉';
  else if (!practicedToday() && streak > 0)
    msg = `Серия — ${streak} ${plural(streak, 'день', 'дня', 'дней')} подряд. Пройди урок, чтобы она не сгорела!`;
  else if (xp === 0 && practicedToday()) msg = 'Отличная тренировка! А к цели дня ведут новые задачи.';
  else if (xp > 0) msg = `До цели осталось ${goal - xp} XP. Ещё немного!`;
  else msg = 'Разомнёмся? Один урок — и день прошёл не зря.';
  return `
    <section class="hello">
      <div class="hello-mascot">${MASCOT}</div>
      <div class="hello-bubble">
        <b>Привет, ${esc(state.name)}!</b> ${msg}
        <div class="goal">
          <div class="goal-bar"><div style="width:${Math.min(100, Math.round((100 * xp) / goal))}%"></div></div>
          <span>${xp} / ${goal} XP</span>
        </div>
      </div>
    </section>`;
}

/** Что даст повтор пройденного. У испытания звёзд на экране нет, поэтому о них здесь не говорим. */
function againText(l, rec) {
  if (rec.stars === 3) return `${l.boss ? 'Уже пройдено без ошибок' : 'Здесь уже три звезды'}: повтор — для тренировки, монеты и дневная цель — за новое.`;
  if (l.boss) return ''; // о каплях сказано отдельно, и до первой победы тоже
  const n = COINS.threeStars;
  return `Пройдёшь без ошибок — ещё ${n} ${plural(n, 'монета', 'монеты', 'монет')}.`;
}

/** quest — поручение, с которого пришли: напоминаем, что в этом уроке делать. */
function openLesson(track, l, quest) {
  const u = track.units.find(x => x.id === l.unit);
  if (!isUnlocked(l.id, track.order)) {
    toast('🔒 Сначала пройди предыдущие уроки');
    return;
  }
  sfx('tap');
  const rec = state.lessons[l.id];
  const about = l.boss
    ? `${l.size} ${plural(l.size, 'задача', 'задачи', 'задач')} посложнее. У Архибары ${BOSS_HEARTS} ${plural(BOSS_HEARTS, 'капля', 'капли', 'капель')} воды ${drops(BOSS_HEARTS)}. Каждая ошибка — одна капля проливается. Сбереги хотя бы одну!`
    : `${l.size} ${plural(l.size, 'задача', 'задачи', 'задач')}. Ошибаться можно: почти везде есть вторая попытка.`;
  // В разделе со сценами теорию ребёнку не показываем: у урока своя сцена, а текст — для родителей.
  const onScenes = hasScenes(u);
  const first = needsScene(l);
  const extra = !onScenes
    ? '<button class="btn ghost" data-open-theory>📖 Теория</button>'
    : sceneOf(l.id) && !first
      ? '<button class="btn ghost" data-open-scene>Показать карточки</button>'
      : '';
  const sheet = openSheet(`
    <div class="sheet-kicker" style="color:${u.color}">Раздел ${u.no} · ${l.boss ? 'Испытание' : `Урок ${l.no}`}</div>
    <h3>${esc(l.boss ? `Испытание: ${u.title}` : l.title)}</h3>
    <p class="muted">${first ? 'Сначала Архибара кое-что покажет. Потом — ' : ''}${about}</p>
    ${quest ? `<p class="sheet-quest">Поручение: <b>${quest}</b></p>` : ''}
    ${l.boss && !rec && !allParts() ? '<p class="sheet-part">🛠️ За первую победу — деталь для мастерской</p>' : ''}
    ${rec && !l.boss ? `<div class="sheet-stars">${stars(rec.stars)}</div>` : ''}
    ${l.boss && rec?.stars !== 3 ? `<p class="sheet-drops">💧 Сохранишь все капли — ещё ${COINS.bossStars} ${plural(COINS.bossStars, 'монета', 'монеты', 'монет')}. Каждая подсказка — минус ${HINT_COST}</p>` : ''}
    ${rec && againText(l, rec) ? `<p class="muted small">${againText(l, rec)}</p>` : ''}
    <div class="sheet-actions">
      ${extra}
      <button class="btn" data-start style="--btn:${u.color}; --btn-d:${shade(u.color)}">${rec ? 'Пройти ещё раз' : 'Начать'}</button>
    </div>`);
  const begin = () => {
    sheet.close();
    // Перед первым уроком раздела показываем теорию.
    if (onScenes) beginLesson(l);
    else if (state.seenTheory[u.theoryId]) startLesson(l);
    else showTheory(u, () => startLesson(l));
  };
  sheet.el.querySelector('[data-start]').onclick = begin;
  sheet.el.querySelector('[data-open-theory]')?.addEventListener('click', () => {
    sheet.close();
    showTheory(u);
  });
  sheet.el.querySelector('[data-open-scene]')?.addEventListener('click', () => go('scene', { lesson: l }));
  sheet.el.querySelector('[data-start]').focus();
}

function showTheory(u, then) {
  const sheet = openSheet(
    `
    <button class="icon-btn sheet-x" data-close aria-label="Закрыть">✕</button>
    <div class="sheet-kicker" style="color:${u.color}">${hasScenes(u) ? 'Теория для родителей' : 'Теория'} · Раздел ${u.no}</div>
    <h3>${u.icon} ${esc(u.title)}</h3>
    <div class="theory">${u.theory}</div>
    <div class="sheet-actions">
      <button class="btn" data-ok style="--btn:${u.color}; --btn-d:${shade(u.color)}">${then ? 'Понятно, к задачам!' : 'Понятно'}</button>
    </div>`,
    { cls: 'tall' },
  );
  sheet.el.querySelector('[data-ok]').onclick = () => {
    state.seenTheory[u.theoryId] = true;
    save();
    sheet.close();
    then?.();
  };
}
