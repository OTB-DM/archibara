// Движок одного занятия (урок / испытание / работа над ошибками).
// Ничего не знает про DOM и про хранилище: получает список задач, принимает ответы,
// отдаёт результат. Поэтому его можно целиком проверять в node (tools/check.mjs).

export const XP = {
  first: 10, // верно с первой попытки
  hinted: 6, // верно, но с подсказкой
  second: 5, // верно со второй попытки (подсказка после ошибки очков уже не отнимает)
  third: 3, // верно с третьей попытки
  step: 3, // верный шаг в задаче «по шагам»
  stepHinted: 2,
  stepSecond: 2,
  stepThird: 1,
  hard: 5, // надбавка за решённую задачу 3-го уровня, с любой попытки; в «по шагам» — один раз, в конце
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
 *  Точка перед пробелом — тоже разделитель: iPhone превращает двойной пробел в «. ».
 *  clock — это время: часы и минуты разделяет ещё и двоеточие, «9:05». */
export function parseNumbers(raw, clock = false) {
  const parts = String(raw ?? '')
    .replace(/:/g, clock ? ' ' : ':')
    .replace(/\.(?=\s|$)/g, ' ')
    .split(/[\s,;]+/)
    .filter(Boolean);
  return parts.length && parts.every(p => /^\d+$/.test(p)) ? parts.map(Number) : null;
}

const sorted = list => [...list].sort((a, b) => a - b);

/** Сколько попыток даётся на вопрос. У выбора — меньше, чем вариантов: иначе последняя попытка сама выдаёт ответ. */
export const triesFor = q => (q.type === 'choice' ? Math.max(1, Math.min(3, q.options.length - 1)) : 3);

/** Ответ в одном виде, чтобы узнать повтор: «7» и « 07 » — один и тот же. */
function plain(q, value) {
  if (q.type === 'number') return String(parseNumber(value));
  if (q.type === 'numbers') {
    const got = parseNumbers(value, q.clock);
    return String(got && q.anyOrder ? sorted(got) : got);
  }
  return String(value);
}

/** Правильный ответ так, как его показывают ученику. */
export const answerText = q =>
  q.type !== 'numbers' ? String(q.answer) : q.clock ? `${q.answer[0]}:${String(q.answer[1]).padStart(2, '0')}` : q.answer.join(' ');

export function isCorrect(q, value) {
  if (q.type === 'choice') return value === q.answer;
  if (q.type === 'number') return parseNumber(value) === q.answer;
  if (q.type === 'numbers') {
    const got = parseNumbers(value, q.clock);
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
    this.queue = items.map(it => ({ ...it, tried: [], step: 0, hintIdx: 0, stepFail: false }));
    this.total = this.queue.length;
    this.done = 0;
    this.hearts = hearts;
    this.maxHearts = hearts;
    this.xp = 0;
    this.mistakes = 0; // задач, не решённых с первого раза
    this.firstTryOk = 0;
    this.solved = 0; // задач, решённых с любой попытки (у задачи «по шагам» — все шаги)
    this.clean = 0; // из них — без подсказок
    this.hints = 0; // сколько подсказок открыто
    this.combo = 0;
    this.maxCombo = 0;
    this.startedAt = Date.now();
    this.state = this.total ? 'active' : 'finished';
    this.pending = null;
    // Самая трудная задача урока: в большинстве уроков 3-го уровня нет, тогда это последняя 2-го — если были и легче.
    const levels = this.queue.map(it => it.task.level ?? 1);
    this.peak = kind === 'lesson' && Math.max(...levels) === 2 && levels.includes(1) ? this.queue[levels.lastIndexOf(2)] : null;
    this.hardest = null; // самая трудная из решённых (2-й уровень и выше, при равенстве — последняя): { level, q }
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
    this.hints++;
    it.hinted = true; // hintIdx обнуляется на каждом шаге, а «без подсказок» — про всю задачу
    return hints[it.hintIdx++];
  }

  /** Такой ответ на этот вопрос уже был и не подошёл. */
  wasTried(value) {
    return !!this.item && this.item.tried.includes(plain(this.view, value));
  }

  /**
   * Принять ответ. Возвращает всё, что нужно интерфейсу для обратной связи; повтор неверного ответа — null.
   * `retry` — неверно, но попытки остались (`left`): вопрос тот же, ответ и разбор не раскрываются, next() не нужен.
   * `record` заполнен, только когда результат надо записать в статистику
   * (первая попытка задачи; для задач по шагам — после последнего шага).
   * `feat` заполнен, когда задача решена целиком и ни один ответ не раскрыт: по нему js/praise.js выбирает похвалу.
   */
  answer(value) {
    if (this.state !== 'active' || this.pending || this.wasTried(value)) return null;
    const it = this.item;
    const q = this.view;
    const ok = isCorrect(q, value);
    const isSteps = it.task.type === 'steps';
    const tryNo = it.tried.length; // 0 — первая попытка
    const first = tryNo === 0;
    const hinted = it.hintIdx > 0;
    let gained = 0;
    let record = null;
    let lostHeart = false;

    if (ok) {
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (isSteps) gained = first ? (hinted ? XP.stepHinted : XP.step) : tryNo === 1 ? XP.stepSecond : XP.stepThird;
      else gained = first ? (hinted ? XP.hinted : XP.first) : tryNo === 1 ? XP.second : XP.third;
    } else {
      it.tried.push(plain(q, value));
      this.combo = 0;
      if (this.hearts !== null) {
        this.hearts = Math.max(0, this.hearts - 1);
        lostHeart = true;
      }
    }

    // В испытании попытка одна: там ошибку считают капли.
    const left = ok || this.hearts !== null ? 0 : triesFor(q) - it.tried.length;
    const retry = left > 0;
    const finishItem = !retry && (!isSteps || it.step === it.task.steps.length - 1);

    if (isSteps) {
      if (!ok) it.stepFail = true;
      if (!ok && !retry) it.unsolved = true;
      if (finishItem) {
        if (!it.unsolved) this.solved++;
        record = { key: it.key, topic: it.topic, ok: !it.stepFail };
        if (it.stepFail) this.mistakes++;
        else this.firstTryOk++;
      }
    } else {
      if (ok) this.solved++;
      if (first) {
        record = { key: it.key, topic: it.topic, ok };
        if (ok) this.firstTryOk++;
        else this.mistakes++;
      }
    }

    let feat = null;
    if (ok && finishItem && !it.unsolved) {
      const level = it.task.level ?? 1;
      if (level === 3) gained += XP.hard;
      if (!it.hinted) this.clean++;
      feat = { level, peak: it === this.peak, retried: isSteps ? it.stepFail : !first, hinted: !!it.hinted, choice: it.task.type === 'choice' };
      if (level > 1 && level >= (this.hardest?.level ?? 0)) this.hardest = { level, q: it.task.q };
    }

    this.xp += gained;
    if (!retry) this.pending = { advanceStep: !finishItem };
    return {
      ok,
      gained,
      feat,
      record,
      retry,
      left,
      lostHeart,
      combo: this.combo,
      correct: retry ? null : answerText(q),
      solution: retry ? '' : q.solution ?? '',
      // общий вывод задачи «по шагам» показываем после последнего шага
      outro: isSteps && finishItem ? it.task.solution ?? '' : '',
    };
  }

  /** Перейти дальше после показа разбора. Пока попытки остались, ничего не делает. Возвращает состояние занятия. */
  next() {
    const p = this.pending;
    if (!p) return this.state;
    this.pending = null;
    const it = this.queue[0];
    it.hintIdx = 0;
    it.tried = [];
    if (p.advanceStep) {
      it.step++;
    } else {
      this.queue.shift();
      this.done++;
    }
    if (this.hearts === 0) this.state = 'failed';
    else if (!this.queue.length) this.state = 'finished';
    return this.state;
  }

  /** Закончить «работу над ошибками» раньше: решённое остаётся. true — есть что подытожить, иначе занятие просто закрывают. */
  leave() {
    if (this.kind !== 'review') return false;
    if (this.next() !== 'active') return true; // отвечено на последний вопрос: занятие пройдено до конца
    if (!this.solved && !this.xp) return false;
    this.state = 'left';
    this.total = this.firstTryOk + this.mistakes; // точность — по задачам, до которых дошли
    return true;
  }

  summary() {
    const passed = this.state === 'finished';
    const stars = !passed ? 0 : this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    // «Работа над ошибками», где не решено ничего, очков не даёт: иначе дневную цель можно набрать наугад
    const bonus = passed && !(this.kind === 'review' && !this.solved)
      ? (this.kind === 'boss' ? XP.bossBonus : XP.lessonBonus) + (this.mistakes === 0 ? XP.perfectBonus : 0)
      : 0;
    return {
      kind: this.kind,
      lessonId: this.lessonId,
      title: this.title,
      passed,
      left: this.state === 'left',
      stars,
      xp: this.xp + bonus,
      bonus,
      mistakes: this.mistakes,
      solved: this.solved,
      clean: this.clean,
      hints: this.hints,
      total: this.total,
      accuracy: this.total ? Math.round((100 * this.firstTryOk) / this.total) : 0,
      maxCombo: this.maxCombo,
      hardest: this.hardest?.q ?? null,
      seconds: Math.round((Date.now() - this.startedAt) / 1000),
    };
  }
}
