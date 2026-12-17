// Theme toggle with a circular "wipe" reveal from the button.
// Uses the View Transitions API where available; otherwise, or when the
// visitor prefers reduced motion, the theme simply switches.
import { prefersReducedMotion } from './motion';

type Theme = 'light' | 'dark';
const KEY = 'tafano-theme';

const current = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(theme: Theme, button: HTMLButtonElement) {
  document.documentElement.dataset.theme = theme;
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#5e1b54' : '#8e297f');
}

export function initThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!button) return;
  button.hidden = false;
  apply(current(), button);

  button.addEventListener('click', async () => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage blocked: the choice lasts for this page view only.
    }

    if (!document.startViewTransition || prefersReducedMotion()) {
      apply(next, button);
      return;
    }

    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.classList.add('theme-wipe');
    const t = document.startViewTransition(() => apply(next, button));
    try {
      await t.ready;
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
      await t.finished;
    } finally {
      root.classList.remove('theme-wipe');
    }
  });
}
