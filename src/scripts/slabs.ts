// Turn each project screen toward the reader as it crosses the window:
// fully angled at the bottom edge, easing off from the middle upwards but
// never flat, so the solid edge always shows.
export function turnSlabs() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const slabs = [...document.querySelectorAll<HTMLElement>('[data-slab]')];
  if (!slabs.length) return;
  let queued = false;
  const update = () => {
    queued = false;
    const tops = slabs.map((s) => s.getBoundingClientRect());
    tops.forEach((r, i) => {
      const middle = (r.top + r.height / 2) / innerHeight;
      const turn = Math.min(1, Math.max(0.62, (middle - 0.35) / 0.5));
      slabs[i].style.setProperty('--turn', turn.toFixed(3));
    });
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  update();
}
