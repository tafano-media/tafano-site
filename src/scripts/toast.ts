// Toast stack. Call toast('Message') from any client script.
// - Announced politely to screen readers through the #toasts live region.
// - Stacks up to MAX; the oldest is dismissed when a new one arrives.
// - Auto-dismisses (paused while hovered or focused); the x button closes it.
// - Dismissing collapses the toast's row so the rest of the stack closes up.
import { prefersReducedMotion } from './motion';

const MAX = 3;
const DURATION = 4500;
const SVG = 'http://www.w3.org/2000/svg';

type Kind = 'success' | 'error';

function icon(kind: Kind): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('toast__icon');
  const c = document.createElementNS(SVG, 'circle');
  c.setAttribute('cx', '12');
  c.setAttribute('cy', '12');
  c.setAttribute('r', '12');
  const p = document.createElementNS(SVG, 'path');
  if (kind === 'success') {
    p.setAttribute('d', 'M7 12.5l3.2 3.2L17 9');
    p.classList.add('toast__tick');
  } else {
    p.setAttribute('d', 'M8.5 8.5l7 7M15.5 8.5l-7 7');
  }
  svg.append(c, p);
  return svg;
}

function dismiss(slot: HTMLElement): void {
  if (slot.classList.contains('is-out')) return;
  slot.classList.add('is-out');
  slot.classList.remove('is-in');
  const done = () => slot.remove();
  if (prefersReducedMotion()) done();
  else {
    slot.addEventListener('transitionend', (e) => { if (e.target === slot) done(); });
    setTimeout(done, 700); // safety net if transitionend never fires
  }
}

export function toast(message: string, kind: Kind = 'success'): void {
  const region = document.getElementById('toasts');
  if (!region) return;

  const live = [...region.querySelectorAll<HTMLElement>('.toast-slot:not(.is-out)')];
  live.slice(0, Math.max(0, live.length - MAX + 1)).forEach(dismiss);

  const slot = document.createElement('div');
  slot.className = 'toast-slot';
  const inner = document.createElement('div');
  const el = document.createElement('div');
  el.className = `toast toast--${kind}`;
  const text = document.createElement('span');
  text.textContent = message;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast__close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.textContent = '\u00d7';
  close.addEventListener('click', () => dismiss(slot));
  el.append(icon(kind), text, close);
  inner.append(el);
  slot.append(inner);
  region.append(slot);

  // Next frame so the 0fr -> 1fr transition runs.
  requestAnimationFrame(() => requestAnimationFrame(() => slot.classList.add('is-in')));

  let timer = setTimeout(() => dismiss(slot), DURATION);
  const pause = () => clearTimeout(timer);
  const resume = () => { clearTimeout(timer); timer = setTimeout(() => dismiss(slot), DURATION / 2); };
  el.addEventListener('mouseenter', pause);
  el.addEventListener('mouseleave', resume);
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', resume);
}

// Copy-to-clipboard buttons: <button data-copy="text" data-copy-done="Copied">.
export function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener('click', async () => {
      const value = b.dataset.copy === 'url' ? location.href : b.dataset.copy!;
      try {
        await navigator.clipboard.writeText(value);
        toast(b.dataset.copyDone ?? 'Copied to clipboard');
      } catch {
        toast("Couldn't copy. Please copy it by hand.", 'error');
      }
    });
  });
}
