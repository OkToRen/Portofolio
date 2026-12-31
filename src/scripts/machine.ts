// The machine: the technical stack as a laptop taken apart. Four layers, top
// to bottom: Screen (display and keyboard), Data (memory and drives), Runtime
// (the motherboard, one chip per running container) and Metal (the chassis,
// battery and cooling). It is all modelled here; there are no model files.
// attach() seats its canvas in the page and sets the pose to ease towards.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  DirectionalLight, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShapeGeometry, Shape,
  SRGBColorSpace, Texture, TextureLoader, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The laptop's footprint, its lid, and how far the lid leans back.
const W = 4.2;
const D = 2.9;
const LID = 2.7225; // leaves the display at 16:10, like the hero screenshots
const LEAN = 0.24;

export interface Pose {
  /** 0 is a working laptop, 1 is fully taken apart. */
  explode: number;
  yaw: number;
  pitch: number;
}

export interface MachineOptions {
  /** Screenshots of the page's own hero, for the display. */
  hero: { light: string; dark: string };
  containers: number;
  still: boolean;
  /** Called after every frame with the point each layer's pen note aims at. */
  onDraw?: (tips: { x: number; y: number }[], open: boolean) => void;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  const g = new ShapeGeometry(s, 10);
  // ShapeGeometry's UVs are in world units; map them to 0..1 for the photo.
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

export async function createMachine({ hero, containers, still, onDraw }: MachineOptions) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  // Only the theme in use is fetched up front; the other waits for a switch.
  const loader = new TextureLoader();
  const pictures: Partial<Record<'light' | 'dark', Promise<Texture>>> = {};
  const picture = (theme: 'light' | 'dark') => (pictures[theme] ??= loader.loadAsync(hero[theme]).then((t) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }));
  const first = await picture(document.documentElement.classList.contains('light') ? 'light' : 'dark');

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(26, 1, 3, 60);
  const ambient = new AmbientLight(0xffffff, 0.3);
  const sun = new DirectionalLight(0xffffff, 2.6);
  sun.position.set(-5, 7, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 1, far: 26 });
  scene.add(ambient, sun);

  const machine = new Group();
  scene.add(machine);

  // ---- Materials, recoloured by setTheme() --------------------------------
  const shell = new MeshStandardMaterial({ metalness: 0.85, roughness: 0.36 });
  const board = new MeshStandardMaterial({ metalness: 0.25, roughness: 0.55 });
  const chip = new MeshStandardMaterial({ metalness: 0.3, roughness: 0.42 });
  const pad = new MeshStandardMaterial({ metalness: 0.3, roughness: 0.5 });
  const steel = new MeshStandardMaterial({ metalness: 1, roughness: 0.22, color: '#d5dae3' });
  const dark = new MeshStandardMaterial({ metalness: 0.5, roughness: 0.5, color: '#1b2130' });
  const key = new MeshStandardMaterial({ metalness: 0.1, roughness: 0.6, color: '#232a3a' });
  const gold = new MeshStandardMaterial({ metalness: 1, roughness: 0.35, color: '#d9b25f' });
  const copper = new MeshStandardMaterial({ metalness: 1, roughness: 0.3, color: '#d88a58' });
  const lamp = new MeshBasicMaterial({ toneMapped: false });
  const accent = new Color();

  type Geometry = ConstructorParameters<typeof Mesh>[0];
  type Material = ConstructorParameters<typeof Mesh>[1];
  const add = (parent: Object3D, geometry: Geometry, material: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const slab = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2.01));
  const at = new Object3D();
  /** Many copies of one part, placed by [x, y, z, width scale]. */
  const many = (parent: Object3D, geometry: Geometry, material: Material, spots: number[][]) => {
    const mesh = new InstancedMesh(geometry!, material!, spots.length);
    spots.forEach(([x, y, z, sx = 1], i) => {
      at.position.set(x, y, z);
      at.scale.set(sx, 1, 1);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Every layer has a lit rim, which glows when the layer is picked out.
  const layers = [0, 1, 2, 3].map(() => {
    const group = new Group();
    const rim = new MeshStandardMaterial({ metalness: 0.4, roughness: 0.4 });
    machine.add(group);
    return { group, rim, glow: 0, lift: 0 };
  });
  const [screen, data, runtime, metal] = layers.map((l) => l.group);

  // ---- Screen: what people touch, so the keyboard belongs to it too --------
  add(screen, new RoundedBoxGeometry(W, 0.07, D, 3, 0.034), shell);
  add(screen, slab(W + 0.05, 0.03, D + 0.05), layers[0].rim, 0, -0.02);
  add(screen, slab(W - 0.36, 0.02, 1.42), dark, 0, 0.03, -0.5);
  const keys: number[][] = [];
  const pitchX = (W - 0.44) / 14;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      const x = -W / 2 + 0.22 + pitchX * (col + 0.5);
      const z = -1.08 + row * 0.275;
      if (row === 4 && col > 3 && col < 9) {
        if (col === 6) keys.push([x, 0.055, z, 5.2]); // space bar
      } else keys.push([x, 0.055, z]);
    }
  }
  many(screen, slab(pitchX * 0.84, 0.05, 0.225, 0.02), key, keys);
  add(screen, slab(1.5, 0.016, 0.88, 0.006), pad, 0, 0.034, 0.83);

  const lid = new Group();
  lid.position.set(0, 0.04, -D / 2 + 0.05);
  lid.rotation.x = -LEAN;
  screen.add(lid);
  add(lid, new RoundedBoxGeometry(W, LID, 0.08, 3, 0.038), shell, 0, LID / 2 + 0.05);
  add(lid, slab(W + 0.05, LID + 0.05, 0.03), layers[0].rim, 0, LID / 2 + 0.05, -0.01);
  add(lid, new CylinderGeometry(0.06, 0.06, W * 0.72, 20).rotateZ(Math.PI / 2), dark, 0, 0.02);
  const bezel = new Mesh(roundedRect(W - 0.08, LID - 0.08, 0.09), new MeshBasicMaterial({ color: '#05070c' }));
  bezel.position.set(0, LID / 2 + 0.05, 0.042);
  const face = roundedRect(W - 0.26, LID - 0.26, 0.04);
  const showing = new MeshBasicMaterial({ map: first, toneMapped: false });
  const panel = new Mesh(face, showing);
  panel.position.set(0, LID / 2 + 0.05, 0.046);
  const glass = new Mesh(face, new MeshPhysicalMaterial({
    transparent: true, opacity: 0.06, roughness: 0.08, metalness: 0, clearcoat: 1, color: '#ffffff',
  }));
  glass.position.set(0, LID / 2 + 0.05, 0.05);
  lid.add(bezel, panel, glass);

  // ---- Data: two memory sticks and two drives on their carrier --------------
  const inner = [W - 0.16, D - 0.16];
  const lamps: Mesh[] = [];
  add(data, slab(inner[0], 0.04, inner[1]), dark);
  add(data, slab(inner[0] + 0.05, 0.025, inner[1] + 0.05), layers[1].rim, 0, -0.012);
  for (const z of [-0.86, -0.05]) {
    // Memory: a blue board, eight chips and a row of gold contacts.
    add(data, slab(2.05, 0.045, 0.66), board, -0.86, 0.06, z);
    many(data, slab(0.2, 0.05, 0.3), key, Array.from({ length: 8 }, (_, i) => [-1.72 + i * 0.246, 0.1, z - 0.08]));
    many(data, new BoxGeometry(0.045, 0.012, 0.09), gold, Array.from({ length: 28 }, (_, i) => [-1.82 + i * 0.071, 0.086, z + 0.27]));
    many(data, slab(0.07, 0.09, 0.5), steel, [[-1.93, 0.06, z], [0.21, 0.06, z]]);
  }
  for (const x of [0.78, 1.5]) {
    // Drives: a long narrow board, three chips, one screw holding it down.
    add(data, slab(0.56, 0.045, 2.2), board, x, 0.06, 0);
    add(data, slab(0.44, 0.06, 0.52), steel, x, 0.1, -0.66);
    many(data, slab(0.44, 0.06, 0.5), key, [[x, 0.1, -0.05], [x, 0.1, 0.5]]);
    many(data, new BoxGeometry(0.035, 0.012, 0.1), gold, Array.from({ length: 9 }, (_, i) => [x - 0.21 + i * 0.053, 0.086, -1.03]));
    add(data, new CylinderGeometry(0.07, 0.07, 0.05, 20), steel, x, 0.09, 1.04);
    lamps.push(add(data, new BoxGeometry(0.06, 0.02, 0.06), lamp, x + 0.17, 0.09, 0.88));
  }
  add(data, slab(2.05, 0.05, 0.62), shell, -0.86, 0.045, 0.86);
  many(data, slab(0.05, 0.02, 0.4), dark, Array.from({ length: 15 }, (_, i) => [-1.7 + i * 0.12, 0.072, 0.86]));

  // ---- Runtime: the motherboard, one chip per container ---------------------
  add(runtime, slab(inner[0], 0.05, inner[1]), board);
  add(runtime, slab(inner[0] + 0.05, 0.03, inner[1] + 0.05), layers[2].rim, 0, -0.014);
  // Processor and graphics along the back, each in its socket.
  for (const [x, size] of [[-0.72, 0.84], [0.62, 0.7]]) {
    add(runtime, slab(size + 0.16, 0.05, size + 0.16), dark, x, 0.045, -0.82);
    add(runtime, slab(size, 0.06, size), steel, x, 0.085, -0.82);
    add(runtime, slab(size * 0.52, 0.03, size * 0.52), copper, x, 0.12, -0.82);
  }
  many(runtime, new CylinderGeometry(0.055, 0.055, 0.12, 16), steel,
    [-1.86, -1.7, -1.54, 1.3, 1.46, 1.62, 1.78].flatMap((x) => [[x, 0.08, -1.16], [x, 0.08, -0.98]]));
  many(runtime, slab(0.5, 0.12, 0.16), dark, [[-1.68, 0.08, -0.6], [1.56, 0.08, -0.6]]);
  const columns = 11;
  const rows = Math.ceil(containers / columns);
  const cw = (inner[0] - 0.2) / columns;
  const cd = 1.5 / rows;
  const chips = Array.from({ length: containers }, (_, i) => [
    -inner[0] / 2 + 0.1 + cw * ((i % columns) + 0.5), 0.07, -0.16 + cd * (Math.floor(i / columns) + 0.5),
  ]);
  many(runtime, slab(cw * 0.72, 0.1, cd * 0.7), chip, chips);
  many(runtime, new BoxGeometry(0.05, 0.02, 0.05), lamp, chips.map(([x, , z]) => [x + cw * 0.22, 0.122, z + cd * 0.2]));

  // ---- Metal: chassis, battery, and the cooling that carries the heat out ---
  add(metal, new RoundedBoxGeometry(W, 0.07, D, 3, 0.034), shell);
  add(metal, slab(W + 0.05, 0.03, D + 0.05), layers[3].rim, 0, 0.005);
  for (const side of [1, -1]) {
    add(metal, slab(W, 0.22, 0.06), shell, 0, 0.12, side * (D / 2 - 0.03));
    add(metal, slab(0.06, 0.22, D), shell, side * (W / 2 - 0.03), 0.12);
  }
  many(metal, slab(0.94, 0.13, 1.02), dark, [-1.47, -0.49, 0.49, 1.47].map((x) => [x, 0.1, 0.78]));
  many(metal, slab(0.6, 0.012, 0.09, 0.005), steel, [-1.47, -0.49, 0.49, 1.47].map((x) => [x, 0.168, 1.08]));
  const fans: Object3D[] = [];
  const blades = new InstancedMesh(new BoxGeometry(0.28, 0.07, 0.022).translate(0.25, 0, 0), chip, 13);
  for (let i = 0; i < 13; i++) blades.setMatrixAt(i, new Matrix4().makeRotationY((i / 13) * Math.PI * 2));
  for (const x of [-1.42, 1.42]) {
    add(metal, new CylinderGeometry(0.52, 0.52, 0.05, 40), dark, x, 0.06, -0.72);
    add(metal, new TorusGeometry(0.5, 0.035, 10, 44).rotateX(Math.PI / 2), steel, x, 0.13, -0.72);
    const fan = new Group();
    fan.position.set(x, 0.13, -0.72);
    add(fan, new CylinderGeometry(0.14, 0.14, 0.09, 24), steel);
    fan.add(blades.clone());
    metal.add(fan);
    fans.push(fan);
  }
  for (const [z, bend] of [[-0.98, -0.16], [-0.72, 0], [-0.46, 0.16]]) {
    const path = new CatmullRomCurve3([[-0.92, z + bend], [-0.5, z], [0, z], [0.5, z], [0.92, z + bend]].map(([x, d]) => new Vector3(x, 0.14, d)));
    add(metal, new TubeGeometry(path, 40, 0.055, 12), copper);
  }
  add(metal, slab(0.72, 0.05, 0.78), copper, 0, 0.2, -0.72);
  many(metal, new BoxGeometry(0.02, 0.14, 0.12), steel,
    [-1.42, 1.42].flatMap((x) => Array.from({ length: 18 }, (_, i) => [x - 0.42 + i * 0.05, 0.12, -1.3])));

  // Four long screws hold the layers on one axis.
  const rails = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) =>
    add(machine, new CylinderGeometry(0.018, 0.018, 1, 10), steel, sx * (W / 2 - 0.13), 0, sz * (D / 2 - 0.13)),
  );

  // ---- State ---------------------------------------------------------------
  const target: Pose = { explode: 0, yaw: -0.4, pitch: 0.26 };
  const now: Pose = { ...target };
  let shadowed = '';
  const tip = new Vector3();
  const corner = new Vector3();
  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let drag = 0;
  let dragging = false;
  let picked = new Set<number>();
  let host: HTMLElement | null = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let clock = 0;

  let wanted: 'light' | 'dark' = 'dark';
  function setTheme(light: boolean) {
    accent.set(light ? '#2f63e6' : '#4c86ff');
    shell.color.set(light ? '#a9b0bd' : '#4a5266');
    board.color.set(light ? '#234a9e' : '#142a5c');
    chip.color.set(light ? '#eef1f7' : '#6f7d9c');
    ambient.intensity = light ? 0.7 : 0.3;
    scene.environmentIntensity = light ? 1 : 0.75;
    layers.forEach((l) => {
      l.rim.color.copy(accent).multiplyScalar(0.55);
      l.rim.emissive.copy(accent);
    });
    pad.color.set(light ? '#7f8796' : '#2c3345');
    lamp.color.copy(accent);
    const theme = (wanted = light ? 'light' : 'dark');
    void picture(theme).then((t) => {
      if (theme !== wanted) return; // switched again while it loaded
      showing.map = t;
      wake();
    }, () => {});
    wake();
  }

  function draw() {
    if (!host) return;
    const gap = MathUtils.lerp(0.09, 1.32, now.explode);
    const height = gap * 3;
    layers.forEach((l, i) => {
      // A picked layer slides out towards the reader, like a drawer.
      l.group.position.set(0, -gap * i, l.lift * 0.6 * now.explode);
      l.rim.emissiveIntensity = 0.25 + l.glow * 0.75;
    });
    // Closed, the parts are taller than the room they have; fold them flat.
    for (const inside of [data, runtime]) {
      inside.visible = now.explode > 0.02;
      inside.scale.y = MathUtils.clamp(now.explode * 6, 0.1, 1);
    }
    rails.forEach((r) => { r.scale.y = height; r.position.y = -height / 2; });
    machine.rotation.set(now.pitch + lean.y * 0.06, now.yaw + drag + lean.x * 0.1, 0);

    // Centre the laptop and step back just far enough for all of it to fit.
    const lidY = 0.09 + LID * Math.cos(LEAN);
    const lidZ = -D / 2 - LID * Math.sin(LEAN);
    const metalOut = metal.position.z;
    const corners: Vector3[] = [];
    for (const x of [-W / 2, W / 2]) {
      for (const [y, z] of [[lidY, lidZ], [0, D / 2], [-height - 0.05, D / 2 + metalOut], [-height - 0.05, -D / 2]]) {
        corners.push(corner.set(x, y, z).applyEuler(machine.rotation).clone());
      }
    }
    const ys = corners.map((c) => c.y);
    const middle = (Math.max(...ys) + Math.min(...ys)) / 2;
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    // Opened up, it leaves a margin on both sides for the pen notes.
    const wide = host.clientWidth;
    const room = tan * camera.aspect * (1 - (2 * (wide < 480 ? 54 : 44) * now.explode) / wide);
    camera.position.z = 1.05 * Math.max(...corners.map((c) =>
      c.z + Math.max(Math.abs(c.x) / room, Math.abs(c.y - middle) / tan)));
    machine.position.y = -middle + (still ? 0 : Math.sin(clock * 0.9) * 0.03);
    // Shadows cost as much as the picture, so redraw them only after a move.
    const shape = [now.explode, machine.rotation.x, machine.rotation.y, ...layers.map((l) => l.lift)]
      .map((n) => n.toFixed(3)).join();
    renderer.shadowMap.needsUpdate = shape !== shadowed;
    shadowed = shape;
    renderer.render(scene, camera);

    // Notes alternate between each layer's outermost corners: front left,
    // written above it, and back right, written below.
    onDraw?.(layers.map((l, i) => {
      tip.set((i % 2 ? 1 : -1) * (W / 2 + 0.05), 0, (i % 2 ? -1 : 1) * (D / 2));
      l.group.localToWorld(tip).project(camera);
      return { x: ((tip.x + 1) / 2) * host!.clientWidth, y: ((1 - tip.y) / 2) * host!.clientHeight };
    }), now.explode > 0.6 && Math.abs(drag) < 0.7);
  }

  function tick(time: number) {
    frame = 0;
    const dt = Math.min(0.05, (time - (last || time)) / 1000);
    last = time;
    clock += dt;
    const ease = (from: number, to: number, speed: number) => (still ? to : MathUtils.damp(from, to, speed, dt));
    now.explode = ease(now.explode, target.explode, 6);
    now.yaw = ease(now.yaw, target.yaw, 6);
    now.pitch = ease(now.pitch, target.pitch, 6);
    lean.x = ease(lean.x, pointer.x, 4);
    lean.y = ease(lean.y, pointer.y, 4);
    if (!dragging) drag = ease(drag, 0, 2.2);
    layers.forEach((l, i) => {
      const on = picked.has(i) ? 1 : 0;
      l.glow = ease(l.glow, on, 8);
      l.lift = ease(l.lift, on, 7);
    });
    if (!still) {
      fans.forEach((f, i) => { f.rotation.y += dt * (i ? -5 : 5); });
      // The drives' lights flicker as if they were being read.
      lamps.forEach((l, i) => { l.visible = Math.sin(clock * (7 + i * 4)) + Math.sin(clock * 3.1) > -0.6; });
    }
    draw();
    if (!still) wake();
  }

  function wake() {
    if (frame || !visible || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    if (!host) return;
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw(); // resizing clears the canvas; repaint before the browser does
  }

  const sized = new ResizeObserver(resize);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    wake();
  });
  document.addEventListener('visibilitychange', () => { last = 0; wake(); });

  if (!still) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }
  // Drag sideways to turn it; it swings back on release. Vertical swipes
  // still scroll the page (touch-action: pan-y in the stylesheet).
  let grabbed = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    grabbed = e.clientX - drag * 220;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    drag = MathUtils.clamp((e.clientX - grabbed) / 220, -2.4, 2.4);
    wake();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(type, () => { dragging = false; wake(); });
  }

  return {
    canvas,
    setTheme,
    attach(next: HTMLElement, pose: Pose) {
      if (host !== next) {
        sized.disconnect();
        seen.disconnect();
        host = next;
        host.append(canvas);
        Object.assign(now, pose);
        drag = 0;
        sized.observe(host);
        seen.observe(host);
      }
      Object.assign(target, pose);
      resize();
      wake();
    },
    pose(next: Partial<Pose>) {
      Object.assign(target, next);
      wake();
    },
    pick(indices: number[]) {
      picked = new Set(indices);
      wake();
    },
  };
}

export type Machine = Awaited<ReturnType<typeof createMachine>>;
