// Home page: loads the 3D machine once the page has painted, seats it in the
// hero, and hands it to the stack section, where scrolling pulls it apart.
// Everything here is an upgrade. Without WebGL the portrait and the plain
// stack list stay exactly as they were sent.
import type { Machine, Pose } from './machine';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

export async function startHome3d() {
  const hero = document.querySelector<HTMLElement>('[data-machine="hero"]');
  const stack = document.querySelector<HTMLElement>('[data-machine="stack"]');
  const story = document.querySelector<HTMLElement>('.stack-story');
  const list = document.querySelector<HTMLElement>('.strata');
  if (!hero || !stack || !story || !list) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 960px) and (min-height: 640px)');
  const root = document.documentElement;
  const layers = [...list.querySelectorAll<HTMLElement>('.stratum')];

  let machine: Machine;
  try {
    const { createMachine } = await import('./machine');
    machine = await createMachine({
      portrait: hero.dataset.portrait!,
      containers: Number(hero.dataset.containers),
      still,
    });
  } catch {
    return; // no WebGL, or the chunk didn't load: keep the plain page
  }

  const theme = () => machine.setTheme(root.classList.contains('light'));
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['class'] });

  machine.canvas.addEventListener('webglcontextlost', () => root.classList.remove('has-3d'));
  machine.canvas.addEventListener('webglcontextrestored', () => root.classList.add('has-3d'));
  root.classList.add('has-3d');

  // In the hero the portrait looks straight out. Only once the machine starts
  // leaving the top of the window does it turn and open, showing its layers.
  const heroPose = (): Pose => {
    const rect = hero.getBoundingClientRect();
    const away = still ? 0 : smooth(clamp((40 - rect.top) / (rect.height * 0.8)));
    return { explode: away * 0.35, yaw: away * -0.52, pitch: 0.1 };
  };
  let scrolled = -1;
  let hovered = -1;

  const light = () => {
    const slice = list.dataset.slice;
    if (hovered >= 0) return machine.pick([hovered]);
    if (slice) {
      return machine.pick(layers.flatMap((l, i) => (l.querySelector('.in-slice') ? [i] : [])));
    }
    machine.pick(scrolled >= 0 ? [scrolled] : []);
  };

  const place = () => {
    const rect = story.getBoundingClientRect();
    // The two seats are screens apart, so the canvas only ever moves while
    // both are out of sight.
    if (rect.top > innerHeight * 1.5) {
      machine.attach(hero, heroPose());
      return;
    }
    const pinned = wide.matches && !still;
    const p = pinned
      ? clamp(-rect.top / Math.max(1, rect.height - innerHeight))
      : clamp((innerHeight - stack.getBoundingClientRect().top) / (innerHeight * 0.9));
    const open = still ? 1 : smooth(clamp(pinned ? p / 0.3 : p));
    machine.attach(stack, { explode: open, yaw: -0.52 - open * 0.42, pitch: 0.1 + open * 0.16 });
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
