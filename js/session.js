// Движок одного занятия (урок / испытание / работа над ошибками).
// Ничего не знает про DOM и про хранилище: получает список задач, принимает ответы,
// отдаёт результат. Поэтому его можно целиком проверять в node (tools/check.mjs).

export const XP = {
  first: 10, // верно с первой попытки
  hinted: 6, // верно, но с подсказкой
  retry: 3, // верно со второй попытки (задача вернулась в конец урока)
  step: 3, // верный шаг в задаче «по шагам»
  stepHinted: 2,
  lessonBonus: 10,
  bossBonus: 30,
  perfectBonus: 5,
};

export function parseNumber(raw) {
  const s = String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.')
    .replace(/[−–]/g, '-');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

/** Несколько целых чисел из одного поля: через пробел, запятую или точку с запятой. Не числа — null.
 *  Точка перед пробелом — тоже разделитель: iPhone превращает двойной пробел в «. ». */
export function parseNumbers(raw) {
  const parts = String(raw ?? '')
    .replace(/\.(?=\s|$)/g, ' ')
    .split(/[\s,;]+/)
    .filter(Boolean);
  return parts.length && parts.every(p => /^\d+$/.test(p)) ? parts.map(Number) : null;
}

const sorted = list => [...list].sort((a, b) => a - b);

/** Правильный ответ так, как его показывают ученику. */
export const answerText = q => (q.type === 'numbers' ? q.answer.join(' ') : String(q.answer));

export function isCorrect(q, value) {
  if (q.type === 'choice') return value === q.answer;
  if (q.type === 'number') return parseNumber(value) === q.answer;
  if (q.type === 'numbers') {
    const got = parseNumbers(value);
    if (!got) return false;
    const [a, b] = q.anyOrder ? [sorted(got), sorted(q.answer)] : [got, q.answer];
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }
  return false;
}

export class Session {
  /**
   * @param {object} o
   * @param {'lesson'|'boss'|'review'} o.kind
   * @param {{key:string, topic:string, task:object}[]} o.items
   * @param {number|null} o.hearts  число жизней (только для испытаний), null — без жизней
   */
  constructor({ kind = 'lesson', lessonId = null, title = '', items, hearts = null }) {
    this.kind = kind;
    this.lessonId = lessonId;
    this.title = title;
    this.queue = items.map(it => ({ ...it, attempts: 0, step: 0, hintIdx: 0, stepFail: false }));
    this.total = this.queue.length;
    this.done = 0;
    this.hearts = hearts;
    this.maxHearts = hearts;
    this.xp = 0;
    this.mistakes = 0; // задач, не решённых с первого раза
    this.firstTryOk = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.startedAt = Date.now();
    this.state = this.total ? 'active' : 'finished';
    this.pending = null;
  }

  get item() {
    return this.queue[0] ?? null;
  }

  /** Вопрос, который сейчас надо показать (для задач «по шагам» — текущий шаг). */
  get view() {
    const it = this.item;
    if (!it) return null;
    const t = it.task;
    if (t.type !== 'steps') return t;
    return { ...t.steps[it.step], context: t.q, stepNo: it.step + 1, stepCount: t.steps.length };
  }

  /** Доля пройденного: шаги внутри задачи тоже двигают полоску. */
  get progress() {
    if (!this.total) return 1;
    const it = this.item;
    const part = it && it.task.type === 'steps' ? it.step / it.task.steps.length : 0;
    return Math.min(1, (this.done + part) / this.total);
  }

  get hintsLeft() {
    const it = this.item;
    return it ? (this.view.hints?.length ?? 0) - it.hintIdx : 0;
  }

  hint() {
    const it = this.item;
    const hints = this.view?.hints ?? [];
    if (!it || it.hintIdx >= hints.length) return null;
    return hints[it.hintIdx++];
  }

  /**
   * Принять ответ. Возвращает всё, что нужно интерфейсу для обратной связи.
   * `record` заполнен, только когда результат надо записать в статистику
   * (первая попытка задачи; для задач по шагам — после последнего шага).
   */
  answer(value) {
    if (this.state !== 'active' || this.pending) return null;
    const it = this.item;
    const q = this.view;
    const ok = isCorrect(q, value);
    const isSteps = it.task.type === 'steps';
    const first = it.attempts === 0;
    const hinted = it.hintIdx > 0;
    let gained = 0;
    let record = null;
    let requeue = false;
    let finishItem = true;
    let lostHeart = false;

    if (ok) {
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (isSteps) gained = hinted ? XP.stepHinted : XP.step;
      else gained = !first ? XP.retry : hinted ? XP.hinted : XP.first;
    } else {
      this.combo = 0;
      if (this.hearts !== null) {
        this.hearts = Math.max(0, this.hearts - 1);
        lostHeart = true;
      }
    }

    if (isSteps) {
      if (!ok) it.stepFail = true;
      const last = it.step === it.task.steps.length - 1;
      finishItem = last;
      if (last) {
        record = { key: it.key, topic: it.topic, ok: !it.stepFail };
        if (it.stepFail) this.mistakes++;
        else this.firstTryOk++;
      }
    } else {
      if (first) {
        record = { key: it.key, topic: it.topic, ok };
        if (ok) this.firstTryOk++;
        else this.mistakes++;
      }
      // Без жизней ошибка не наказывается: задача один раз возвращается в конец урока.
      requeue = !ok && this.hearts === null && first;
      finishItem = !requeue;
    }

    this.xp += gained;
    this.pending = { advanceStep: isSteps && !finishItem, requeue };
    return {
      ok,
      gained,
      record,
      requeue,
      lostHeart,
      combo: this.combo,
      correct: answerText(q),
      solution: q.solution ?? '',
      // общий вывод задачи «по шагам» показываем после последнего шага
      outro: isSteps && finishItem ? it.task.solution ?? '' : '',
    };
  }

  /** Перейти дальше после показа обратной связи. Возвращает состояние занятия. */
  next() {
    const p = this.pending;
    if (!p) return this.state;
    this.pending = null;
    const it = this.queue[0];
    it.hintIdx = 0;
    if (p.advanceStep) {
      it.step++;
    } else {
      this.queue.shift();
      if (p.requeue) {
        it.attempts++;
        this.queue.push(it);
      } else {
        this.done++;
      }
    }
    if (this.hearts === 0) this.state = 'failed';
    else if (!this.queue.length) this.state = 'finished';
    return this.state;
  }

  summary() {
    const passed = this.state === 'finished';
    const stars = !passed ? 0 : this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    const bonus = passed
      ? (this.kind === 'boss' ? XP.bossBonus : XP.lessonBonus) + (this.mistakes === 0 ? XP.perfectBonus : 0)
      : 0;
    return {
      kind: this.kind,
      lessonId: this.lessonId,
      title: this.title,
      passed,
      stars,
      xp: this.xp + bonus,
      bonus,
      mistakes: this.mistakes,
      total: this.total,
      accuracy: this.total ? Math.round((100 * this.firstTryOk) / this.total) : 0,
      maxCombo: this.maxCombo,
      seconds: Math.round((Date.now() - this.startedAt) / 1000),
    };
  }
}
