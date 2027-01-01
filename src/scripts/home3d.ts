// Home page: loads the 3D laptop as the stack section comes near and seats it
// there, where scrolling pulls it apart. It is an upgrade: without
// WebGL the plain stack list stays exactly as it was sent.
import type { Machine } from './machine';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

export async function startHome3d() {
  const stack = document.querySelector<HTMLElement>('[data-machine]');
  const story = document.querySelector<HTMLElement>('.stack-story');
  const list = document.querySelector<HTMLElement>('.strata');
  if (!stack || !story || !list) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 960px) and (min-height: 640px)');
  const root = document.documentElement;
  const layers = [...list.querySelectorAll<HTMLElement>('.stratum')];

  const notes = [...stack.querySelectorAll<HTMLElement>('.note')];

  let machine: Machine;
  try {
    const { createMachine } = await import('./machine');
    machine = await createMachine({
      hero: { light: stack.dataset.heroLight!, dark: stack.dataset.heroDark! },
      containers: Number(stack.dataset.containers),
      still,
      onDraw(tips, open) {
        notes.forEach((n, i) => {
          n.style.translate = `${tips[i].x.toFixed(1)}px ${tips[i].y.toFixed(1)}px`;
          n.classList.toggle('is-drawn', open);
        });
      },
    });
  } catch {
    root.classList.remove('has-3d'); // no WebGL, or the chunk didn't load
    return;
  }

  const theme = () => machine.setTheme(root.classList.contains('light'));
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['class'] });

  machine.canvas.addEventListener('webglcontextlost', () => root.classList.remove('has-3d'));
  machine.canvas.addEventListener('webglcontextrestored', () => root.classList.add('has-3d'));

  let scrolled = -1;
  let hovered = -1;

  const light = () => {
    const picked = hovered >= 0 ? [hovered]
      : list.dataset.slice ? layers.flatMap((l, i) => (l.querySelector('.in-slice') ? [i] : []))
      : scrolled >= 0 ? [scrolled] : [];
    machine.pick(picked);
    notes.forEach((n, i) => n.classList.toggle('is-quiet', picked.length > 0 && !picked.includes(i)));
  };

  const place = () => {
    const rect = story.getBoundingClientRect();
    const pinned = wide.matches && !still;
    const p = pinned
      ? clamp(-rect.top / Math.max(1, rect.height - innerHeight))
      : clamp((innerHeight - stack.getBoundingClientRect().top) / (innerHeight * 0.9));
    const open = still ? 1 : smooth(clamp(pinned ? p / 0.3 : p));
    machine.attach(stack, { explode: open, yaw: -0.34 - open * 0.22, pitch: 0.24 + open * 0.27 });
    const next = pinned && p > 0.2 && p < 1 ? Math.min(3, Math.floor(((p - 0.2) / 0.8) * 4)) : -1;
    if (next !== scrolled) {
      scrolled = next;
      layers.forEach((l, i) => l.classList.toggle('is-active', i === scrolled));
      light();
    }
  };

  layers.forEach((l, i) => {
    l.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = i; light(); } });
    l.addEventListener('pointerleave', () => { hovered = -1; light(); });
  });
  new MutationObserver(light).observe(list, { attributes: true, attributeFilter: ['data-slice'] });

  theme();
  place();
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; place(); });
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
}
