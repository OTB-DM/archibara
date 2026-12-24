// Итог занятия: звёзды, очки, монеты, серия, новые достижения.

import { go } from '../nav.js';
import { startLesson, startReview, dueCount, lessonById, currentTrack } from '../flow.js';
import { hasScenes } from '../../content/scenes.js';
import { stars, sheetOpen, MASCOT, MASCOT_JOY, TUB_EMPTY, COIN } from '../ui.js';
import { sfx, confetti } from '../fx.js';
import { plural, plainStart } from '../util.js';
import { MECHS, drawings } from '../workshop.js';
import { questsMoved, chestButton, showChest } from './quests.js';
import { questsNow } from '../store.js';

export function resultScreen(root, { summary: s, reward: r }) {
  const failed = !s.passed && !s.left;
  const due = dueCount();
  const title = failed
    ? 'Вода расплескалась'
    : s.kind === 'boss'
      ? 'Испытание пройдено!'
      : s.kind === 'review'
        ? s.solved
          ? s.left
            ? 'Хорошая работа!'
            : 'Ошибки разобраны!'
          : s.left
            ? 'Хорошее начало!'
            : 'Пока не вышло'
        : s.stars === 3
          ? 'Идеально!'
          : 'Урок пройден!';
  const unit = failed && currentTrack().units.find(u => u.id === lessonById(s.lessonId)?.unit);
  const subtitle = failed
    ? `Испытания и должны быть трудными. Повтори уроки раздела, ${unit && hasScenes(unit) ? 'посмотри карточки' : 'загляни в теорию'} — и попробуй ещё раз!`
    : s.left
      ? `${s.solved ? 'Всё сделанное сохранено.' : 'Очки сохранены.'} ${due ? `${due} ${plural(due, 'задача ждёт', 'задачи ждут', 'задач ждут')} — вернись к ним, когда захочешь.` : 'Больше ничего не ждёт!'}`
    : s.mistakes === 0
      ? 'Ни одной ошибки — вот это уровень!'
      : `Ошибок: ${s.mistakes}. Они попали в «работу над ошибками» — там их можно закрепить.`;
  const time = `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`;

  const perks = [];
  if (r.coins) perks.push(`<div class="perk">${COIN} <b>+${r.coins}</b> ${plural(r.coins, 'монета', 'монеты', 'монет')}</div>`);
  if (r.dropsBonus) perks.push(`<div class="perk">💧 Все капли целы: из них <b>${r.dropsBonus}</b> — бонус${s.hints ? ` (подсказок: ${s.hints})` : ''}</div>`);
  else if (r.dropsBonus === 0) perks.push('<div class="perk">💧 Все капли целы! Бонус ушёл на подсказки</div>');
  if (r.streakGrew) perks.push(`<div class="perk">🔥 Серия: <b>${r.streak}</b> ${plural(r.streak, 'день', 'дня', 'дней')} подряд</div>`);
  if (r.goalReached) perks.push('<div class="perk">🎯 Дневная цель выполнена!</div>');
  if (r.practice) perks.push(`<div class="perk">🔁 ${s.kind === 'boss' ? 'Испытание уже было пройдено без ошибок' : 'Здесь уже были три звезды'}: монеты и дневная цель — за новое</div>`);
  for (const a of r.newAchievements)
    perks.push(`<div class="perk ach">${a.icon} Достижение: <b>${a.title}</b></div>`);

  const more = !failed && s.kind !== 'review' && s.mistakes > 0 && due > 0;

  root.innerHTML = `
    <main class="result ${failed ? 'failed' : ''}">
      <div class="result-mascot">${failed ? TUB_EMPTY : s.kind === 'review' && !s.solved ? MASCOT : MASCOT_JOY}</div>
      <h1>${title}</h1>
      ${!failed && s.kind === 'lesson' ? `<div class="result-stars">${stars(s.stars)}</div>` : ''}
      <p class="muted">${subtitle}</p>
      ${s.hardest ? `<div class="hardest"><small>Самая трудная из решённых</small><b>${plainStart(s.hardest)}</b></div>` : ''}
      <div class="tiles">
        <div class="tile xp"><span>Очки</span><b>+${s.xp} XP</b></div>
        <div class="tile acc"><span>Точность</span><b>${s.left && !s.total ? '—' : `${s.accuracy}%`}</b></div>
        <div class="tile time"><span>Время</span><b>${time}</b></div>
      </div>
      <div class="perks">${perks.join('')}</div>
      ${
        r.part
          ? `<button class="part-card" data-go="workshop">
               <span class="part-card-pic" aria-hidden="true"></span>
               <span><small>Новая деталь</small><b>${r.part.name}</b><small>${MECHS.find(m => m.id === r.part.mech).name}: ${r.part.n} из ${r.part.of}</small></span>
               <span class="part-card-go">В мастерскую ›</span>
             </button>`
          : ''
      }
      ${questsMoved(r.quests)}
      ${r.chest ? chestButton() : ''}
      <div class="result-actions ${failed ? 'pair' : ''}">
        ${
          failed
            ? '<button class="btn ghost" data-act="home">На карту</button><button class="btn" data-act="retry">Ещё раз</button>'
            : `<button class="btn big" data-act="home">Продолжить</button>
               ${more ? '<button class="btn ghost" data-act="review">🔁 Исправить ошибки сейчас</button>' : ''}`
        }
      </div>
    </main>`;

  // рисунок детали грузится отдельно: место под него занято, а без рисунка карточка тоже понятна
  const pic = root.querySelector('.part-card-pic');
  if (pic)
    drawings()
      .then(M => void (pic.innerHTML = M.picture(M.MECHANISMS.find(m => m.id === r.part.mech), { view: r.part.id })))
      .catch(() => {});

  root.onclick = e => {
    if (e.target.closest('[data-chest]'))
      return showChest(() => {
        // мог ждать ещё и вчерашний: открываются они по одному
        if (!questsNow().ready) root.querySelector('.chest-card')?.remove();
        root.querySelector('.chest-card, .result-actions .btn').focus();
      });
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'home') go('home');
    else if (act === 'retry') startLesson(lessonById(s.lessonId));
    else if (act === 'review' && !startReview()) go('home');
  };

  const onKey = e => {
    // Enter на карточке детали открывает мастерскую, на сундучке — сундучок, а не карту
    if (e.key === 'Enter' && !e.repeat && !sheetOpen() && !e.target.closest?.('.part-card, .chest-card')) {
      e.preventDefault();
      failed ? startLesson(lessonById(s.lessonId)) : go('home');
    }
  };
  document.addEventListener('keydown', onKey);

  if (failed) sfx('fail');
  else if (s.kind === 'review' && !s.solved) sfx('tap');
  else {
    sfx('win');
    confetti();
  }
  return () => document.removeEventListener('keydown', onKey);
}
