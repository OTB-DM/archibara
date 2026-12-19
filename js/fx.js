// «Сок» интерфейса: звуки (синтезируются на лету, без файлов), конфетти, всплывающие сообщения.

import { state } from './store.js';

let ac = null;

function tone(freq, start, dur, type = 'sine', vol = 0.13) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

const SOUNDS = {
  tap: [[540, 0, 0.05, 'sine', 0.06]],
  ok: [
    [660, 0, 0.12],
    [990, 0.09, 0.22],
  ],
  bad: [
    [233, 0, 0.18, 'triangle', 0.16],
    [175, 0.13, 0.3, 'triangle', 0.16],
  ],
  win: [
    [523, 0, 0.15],
    [659, 0.12, 0.15],
    [784, 0.24, 0.15],
    [1047, 0.36, 0.45],
  ],
  fail: [
    [392, 0, 0.2, 'triangle'],
    [330, 0.18, 0.2, 'triangle'],
    [262, 0.36, 0.45, 'triangle'],
  ],
  coin: [
    [988, 0, 0.08],
    [1319, 0.07, 0.25],
  ],
};

export function sfx(name) {
  if (!state.settings.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    for (const [f, t, d, type, vol] of SOUNDS[name] ?? []) tone(f, t, d, type, vol);
  } catch {
    /* звук — не критично */
  }
}

export function toast(html, ms = 2400) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  box.append(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

export function confetti() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('confetti');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const W = (canvas.width = innerWidth * dpr);
  const H = (canvas.height = innerHeight * dpr);
  const colors = ['#6c4cf1', '#ffb323', '#1fb573', '#ef4f55', '#0fa89a', '#f2762e'];
  const parts = Array.from({ length: 140 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.35,
    vx: (Math.random() - 0.5) * 22 * dpr,
    vy: -(Math.random() * 18 + 6) * dpr,
    size: (Math.random() * 7 + 5) * dpr,
    rot: Math.random() * 6.28,
    vr: (Math.random() - 0.5) * 0.4,
    color: colors[(Math.random() * colors.length) | 0],
  }));
  const started = performance.now();
  let last = started;
  (function frame(now) {
    const t = now - started;
    // Шаг считаем по времени, а не по кадрам: скорости заданы «на кадр при 60 Гц»,
    // и без этого на дисплее 120 Гц конфетти пролетает вдвое быстрее.
    const k = Math.min(3, (now - last) / (1000 / 60));
    last = now;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.55 * dpr * k;
      p.vx *= 0.99 ** k;
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.rot += p.vr * k;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - t / 2600);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (t < 2600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, W, H);
  })(started);
}
