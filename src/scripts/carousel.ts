// Prev/next buttons for [data-carousel]: scroll one slide at a time and
// disable a button at either end. Arrow keys work natively on the focused track.
export function initCarousels(): void {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
    const track = root.querySelector<HTMLElement>('.track');
    const nav = root.querySelector<HTMLElement>('[data-carousel-nav]');
    if (!track || !nav) return;
    const [prev, next] = nav.querySelectorAll<HTMLButtonElement>('button');
    nav.hidden = false;

    const step = () => {
      const s = track.querySelector<HTMLElement>('.slide');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return (s?.offsetWidth ?? track.clientWidth) + gap;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    [prev, next].forEach((b) =>
      b.addEventListener('click', () => track.scrollBy({ left: Number(b.dataset.dir) * step() })),
    );
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
}
