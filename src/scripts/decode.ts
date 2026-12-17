// Text decode: letters cycle through random glyphs, then settle left to right.
import { prefersReducedMotion } from './motion';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const SYMBOLS = '#%&*+/<>=?';
const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
const glyphFor = (ch: string) =>
  Math.random() < 0.15 ? pick(SYMBOLS) : ch === ch.toUpperCase() && ch !== ch.toLowerCase() ? pick(UPPER) : pick(LOWER);

function run(root: HTMLElement): void {
  const chars = [...root.querySelectorAll<HTMLElement>('.c')];
  delete root.dataset.pending;
  if (prefersReducedMotion() || chars.length === 0) return;

  const total = 900; // ms for the sweep across the whole line
  const settleAt = chars.map((_, i) => 150 + (i / chars.length) * total + Math.random() * 180);
  chars.forEach((c) => {
    c.classList.add('s');
    c.dataset.g = glyphFor(c.textContent ?? '');
  });

  const start = performance.now();
  let lastSwap = 0;
  const frame = (now: number) => {
    const t = now - start;
    const swap = now - lastSwap > 55;
    if (swap) lastSwap = now;
    let left = 0;
    chars.forEach((c, i) => {
      if (!c.classList.contains('s')) return;
      if (t >= settleAt[i]) c.classList.remove('s');
      else {
        left++;
        if (swap) c.dataset.g = glyphFor(c.textContent ?? '');
      }
    });
    if (left) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function initDecode(): void {
  document.querySelectorAll<HTMLElement>('[data-decode]').forEach(run);
}
