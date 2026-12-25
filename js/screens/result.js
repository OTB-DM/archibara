// Итог занятия: звёзды, очки, монеты, серия, новые достижения.

import { go } from '../nav.js';
import { startLesson, dueCount, lessonById, currentTrack } from '../flow.js';
import { hasScenes } from '../../content/scenes.js';
import { stars, sheetOpen, MASCOT, MASCOT_JOY, TUB_EMPTY, COIN } from '../ui.js';
import { sfx, confetti } from '../fx.js';
import { plural, plainStart } from '../util.js';
import { bonusNote, comeBack, QUIET, WARMUP_TEXTS } from '../praise.js';
import { XP } from '../session.js';
import { MECHS, drawings } from '../workshop.js';
import { questsMoved, chestButton, showChest } from './quests.js';
import { questsNow } from '../store.js';

export function resultScreen(root, { summary: s, reward: r }) {
  const failed = !s.passed && !s.left;
  const warmup = s.kind === 'warmup';
  const quiet = (s.kind === 'lesson' || warmup) && !s.half; // решено меньше половины: занятие пройдено, но праздника нет
  const due = dueCount();
  const title = failed
    ? 'Вода расплескалась'
    : s.kind === 'boss'
      ? 'Испытание пройдено!'
      : s.kind === 'review'
        ? s.earned
          ? s.left
            ? 'Хорошая работа!'
            : 'Ошибки разобраны!'
          : s.left
            ? 'Хорошее начало!'
            : 'Пока не вышло'
        : s.stars === 3
          ? 'Идеально!'
          : warmup
            ? WARMUP_TEXTS[quiet ? 'done' : 'result']
            : quiet
              ? QUIET.title
              : 'Урок пройден!';
  const unit = failed && currentTrack().units.find(u => u.id === lessonById(s.lessonId)?.unit);
  const subtitle = failed
    ? `Испытания и должны быть трудными. ${comeBack(s.mistakes)} Повтори уроки раздела, ${unit && hasScenes(unit) ? 'посмотри карточки' : 'загляни в теорию'} — и попробуй ещё раз!`
    : s.left
      ? `${s.solved ? 'Всё сделанное сохранено.' : 'Очки сохранены.'} ${due ? `${due} ${plural(due, 'задача ждёт', 'задачи ждут', 'задач ждут')} — вернись к ним, когда захочешь.` : s.mistakes ? comeBack(s.mistakes) : 'Больше ничего не ждёт!'}`
    : s.mistakes === 0
      ? 'Ни одной ошибки — вот это уровень!'
      : quiet
        ? QUIET.text
        : `${warmup ? `${WARMUP_TEXTS.mixed} ` : ''}Ошибок: ${s.mistakes}. ${comeBack(s.mistakes)}`;
  const [countLabel, count] = failed ? ['Решено задач', s.solved] : ['Без подсказок', s.clean];

  const perks = [];
  if (r.coins) perks.push(`<div class="perk">${COIN} <b>+${r.coins}</b> ${plural(r.coins, 'монета', 'монеты', 'монет')}</div>`);
  if (s.kind === 'lesson' && !s.half) perks.push(`<div class="perk">🎁 ${bonusNote({ xp: XP.lessonBonus, coins: r.owed, second: s.solved * 2 >= s.total })}</div>`);
  if (r.dropsBonus) perks.push(`<div class="perk">💧 Все капли целы: из них <b>${r.dropsBonus}</b> — бонус${s.hints ? ` (подсказок: ${s.hints})` : ''}</div>`);
  else if (r.dropsBonus === 0) perks.push('<div class="perk">💧 Все капли целы! Бонус ушёл на подсказки</div>');
  if (r.streakGrew) perks.push(`<div class="perk">🔥 Серия: <b>${r.streak}</b> ${plural(r.streak, 'день', 'дня', 'дней')} подряд</div>`);
  if (r.goalReached) perks.push('<div class="perk">🎯 Дневная цель выполнена!</div>');
  if (r.practice) perks.push(`<div class="perk">🔁 ${s.kind === 'boss' ? 'Испытание уже было пройдено без ошибок' : 'Здесь уже были три звезды'}: ${r.nothingNew ? 'монет за повтор нет, а очки идут в дневную цель' : 'монеты и дневная цель — за новое'}</div>`);
  if (r.again) perks.push(`<div class="perk">🔁 ${WARMUP_TEXTS.again}</div>`);
  for (const a of r.newAchievements)
    perks.push(`<div class="perk ach">${a.icon} Достижение: <b>${a.title}</b></div>`);

  root.innerHTML = `
    <main class="result ${failed ? 'failed' : ''}">
      <div class="result-mascot">${failed ? TUB_EMPTY : quiet || (s.kind === 'review' && !s.earned) ? MASCOT : MASCOT_JOY}</div>
      <h1>${title}</h1>
      ${!failed && s.kind === 'lesson' ? `<div class="result-stars">${stars(s.stars)}</div>` : ''}
      <p class="muted">${subtitle}</p>
      ${s.hardest ? `<div class="hardest"><small>Самая трудная из решённых</small><b>${plainStart(s.hardest)}</b></div>` : ''}
      <div class="tiles">
        <div class="tile xp"><span>Очки</span><b>+${s.xp} XP</b></div>
        <div class="tile acc"><span>Точность</span><b>${s.left && !s.total ? '—' : `${s.accuracy}%`}</b></div>
        <div class="tile count"><span>${countLabel}</span><b>${s.total ? `${count} из ${s.total}` : '—'}</b></div>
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
            : '<button class="btn big" data-act="home">Продолжить</button>'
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
    run(e.target.closest('[data-act]')?.dataset.act);
  };
  function run(act) {
    if (act === 'home') go('home');
    else if (act === 'retry') startLesson(lessonById(s.lessonId));
  }

  const onKey = e => {
    // Enter на карточке детали открывает мастерскую, на сундучке — сундучок, а не карту
    if (e.key === 'Enter' && !e.repeat && !sheetOpen() && !e.target.closest?.('.part-card, .chest-card')) {
      e.preventDefault();
      run(failed ? 'retry' : 'home'); // то же, что главная кнопка
    }
  };
  document.addEventListener('keydown', onKey);

  if (failed) sfx('fail');
  else if (quiet || (s.kind === 'review' && !s.earned)) sfx('tap');
  else {
    sfx('win');
    confetti();
  }
  return () => document.removeEventListener('keydown', onKey);
}
