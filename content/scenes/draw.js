// Общее для сцен: рисунки собираются из строк. Без id и градиентов: одинаковых предметов на экране много.

export const svg = (box, body) => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
/** Рисунок с меткой места: по ней экран находит, откуда и куда перелетел предмет. */
export const placed = (at, picture) => picture.replace('<svg ', `<svg data-at="${at}" `);
export const shine = d => `<path d="${d}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
export const stalk = d => `<path d="${d}" stroke="#7a4a28" stroke-width="5" fill="none" stroke-linecap="round"/>`;
export const PEAR = svg(
  '0 0 70 84',
  `<path d="M35 18c10 0 11 10 14 20 3 9 13 13 13 25 0 13-12 18-27 18S8 76 8 63c0-12 10-16 13-25 3-10 4-20 14-20z" fill="#c5d23f"/>${stalk('M35 19c0-7 2-11 6-15')}${shine('M19 56c1-5 5-8 8-12')}`,
);
export const APPLE = svg(
  '0 0 70 84',
  `<path d="M35 28c8-7 28-5 28 18 0 20-13 34-21 34-4 0-4-2-7-2s-3 2-7 2C20 80 7 66 7 46c0-23 20-25 28-18z" fill="#e5484d"/>${stalk('M35 28c0-8 2-13 6-18')}<path d="M41 18c5-9 14-9 19-7-3 8-11 12-19 7z" fill="#4fa83d"/>${shine('M17 45c1-6 4-9 8-10')}`,
);
export const sum = text => `<div class="scene-sum">${text}</div>`;
