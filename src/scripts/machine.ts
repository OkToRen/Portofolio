// The machine: the technical stack as a real object. Four layers share one
// axis, front to back: Screen (Darren's portrait), Data (spinning platters),
// Runtime (one block per running container) and Metal (the heatsink).
// attach() seats its canvas in the page and sets the pose to ease towards.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, Color, CylinderGeometry, DirectionalLight, Group,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShapeGeometry, Shape, SRGBColorSpace,
  TextureLoader, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 3.2;
const H = 4;

export interface Pose {
  /** 0 is assembled, 1 is fully pulled apart. */
  explode: number;
  yaw: number;
  pitch: number;
}

export interface MachineOptions {
  portrait: string;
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

export async function createMachine({ portrait, containers, still, onDraw }: MachineOptions) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  const photo = await new TextureLoader().loadAsync(portrait);
  photo.colorSpace = SRGBColorSpace;
  photo.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(26, 1, 0.1, 80);
  const ambient = new AmbientLight(0xffffff, 0.3);
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-5, 7, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 });
  scene.add(ambient, key);

  const machine = new Group();
  scene.add(machine);

  // ---- Materials, recoloured by setTheme() --------------------------------
  const shell = new MeshStandardMaterial({ metalness: 0.85, roughness: 0.34 });
  const board = new MeshStandardMaterial({ metalness: 0.25, roughness: 0.55 });
  const steel = new MeshStandardMaterial({ metalness: 1, roughness: 0.2, color: '#d5dae3' });
  const block = new MeshStandardMaterial({ metalness: 0.3, roughness: 0.42 });
  const dark = new MeshStandardMaterial({ metalness: 0.7, roughness: 0.4, color: '#1b2130' });
  const copper = new MeshStandardMaterial({ metalness: 1, roughness: 0.3, color: '#d88a58' });
  const accent = new Color();

  const add = (parent: Object3D, geometry: ConstructorParameters<typeof Mesh>[0], material: ConstructorParameters<typeof Mesh>[1], x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Every layer is a plate on a slightly larger lit rim. The rim is what
  // glows when the layer is picked out.
  const plate = new RoundedBoxGeometry(W, H, 0.14, 4, 0.07);
  const rimShape = new RoundedBoxGeometry(W + 0.07, H + 0.07, 0.05, 3, 0.025);
  const layers = [shell, shell, board, shell].map((material) => {
    const group = new Group();
    const rim = new MeshStandardMaterial({ metalness: 0.4, roughness: 0.4 });
    add(group, plate, material);
    add(group, rimShape, rim, 0, 0, -0.02);
    machine.add(group);
    return { group, rim, glow: 0, lift: 0 };
  });

  // Screen: the portrait, unlit so skin tones stay true, under a glass sheet.
  const [screen, data, runtime, metal] = layers.map((l) => l.group);
  const face = roundedRect(W - 0.16, H - 0.16, 0.1);
  const photoMesh = new Mesh(face, new MeshBasicMaterial({ map: photo, toneMapped: false }));
  photoMesh.position.z = 0.074;
  const glass = new Mesh(face, new MeshPhysicalMaterial({
    transparent: true, opacity: 0.09, roughness: 0.06, metalness: 0, clearcoat: 1, color: '#ffffff',
  }));
  glass.position.z = 0.082;
  screen.add(photoMesh, glass);

  // Data: four drives, one per database on the list.
  const platters: Object3D[] = [];
  const disc = new CylinderGeometry(0.62, 0.62, 0.05, 56).rotateX(Math.PI / 2);
  const hub = new CylinderGeometry(0.17, 0.17, 0.1, 28).rotateX(Math.PI / 2);
  const screw = new CylinderGeometry(0.028, 0.028, 0.03, 10).rotateX(Math.PI / 2);
  for (const [x, y] of [[-0.75, 0.94], [0.75, 0.94], [-0.75, -0.94], [0.75, -0.94]]) {
    add(data, new RoundedBoxGeometry(1.38, 1.72, 0.08, 3, 0.05), dark, x, y, 0.1);
    const spin = new Group();
    spin.position.set(x, y + 0.13, 0.18);
    add(spin, disc, steel);
    add(spin, hub, shell, 0, 0, 0.03);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      add(spin, screw, dark, Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0.085);
    }
    data.add(spin);
    platters.push(spin);
    const arm = new Group();
    arm.position.set(x + 0.5, y - 0.66, 0.25);
    arm.rotation.z = 0.62;
    add(arm, new BoxGeometry(0.07, 0.78, 0.03), steel, 0, 0.37, 0);
    add(arm, new CylinderGeometry(0.1, 0.1, 0.09, 20).rotateX(Math.PI / 2), shell);
    data.add(arm);
  }

  // Runtime: one block per container running on the homelab.
  const columns = 5;
  const rows = Math.ceil(containers / columns);
  const cw = (W - 0.36) / columns;
  const ch = (H - 0.36) / rows;
  const blocks = new InstancedMesh(new RoundedBoxGeometry(cw * 0.78, ch * 0.7, 0.3, 2, 0.03), block, containers);
  const lamps = new InstancedMesh(new BoxGeometry(0.05, 0.05, 0.02), new MeshBasicMaterial({ toneMapped: false }), containers);
  blocks.castShadow = blocks.receiveShadow = true;
  const at = new Object3D();
  for (let i = 0; i < containers; i++) {
    // A fixed, uneven rhythm, so the board looks lived in but never changes.
    const deep = 0.45 + (((i * 37) % 11) / 10) * 0.75;
    at.position.set(
      -W / 2 + 0.18 + cw * ((i % columns) + 0.5),
      H / 2 - 0.18 - ch * (Math.floor(i / columns) + 0.5),
      0.07 + 0.15 * deep,
    );
    at.scale.set(1, 1, deep);
    at.updateMatrix();
    blocks.setMatrixAt(i, at.matrix);
    at.position.x += cw * 0.26;
    at.position.z = 0.08 + 0.3 * deep;
    at.scale.setScalar(1);
    at.updateMatrix();
    lamps.setMatrixAt(i, at.matrix);
    lamps.setColorAt(i, accent);
  }
  runtime.add(blocks, lamps);

  // Metal: heatsink fins around the bare processor.
  const finCount = 21;
  const fins = new InstancedMesh(new BoxGeometry(0.045, 1, 0.34), steel, finCount * 2);
  fins.castShadow = fins.receiveShadow = true;
  for (let i = 0; i < finCount; i++) {
    const x = MathUtils.lerp(-W / 2 + 0.2, W / 2 - 0.2, i / (finCount - 1));
    const middle = Math.abs(x) < 0.86;
    const length = middle ? 0.86 : 1.8;
    for (const side of [1, -1]) {
      at.position.set(x, side * (H / 2 - 0.16 - length / 2), 0.22);
      at.scale.set(1, length, 1);
      at.updateMatrix();
      fins.setMatrixAt(i * 2 + (side > 0 ? 0 : 1), at.matrix);
    }
  }
  metal.add(fins);
  add(metal, new RoundedBoxGeometry(1.5, 1.5, 0.1, 3, 0.04), dark, 0, 0, 0.1);
  add(metal, new RoundedBoxGeometry(1.12, 1.12, 0.14, 3, 0.05), copper, 0, 0, 0.18);

  // Rails through the corners hold the layers on one axis.
  const rails = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) =>
    add(machine, new CylinderGeometry(0.03, 0.03, 1, 12).rotateX(Math.PI / 2), steel, sx * (W / 2 - 0.1), sy * (H / 2 - 0.1), 0),
  );

  // ---- State ---------------------------------------------------------------
  const target: Pose = { explode: 0, yaw: 0, pitch: 0.1 };
  const now: Pose = { ...target };
  const tip = new Vector3();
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

  function setTheme(light: boolean) {
    accent.set(light ? '#2f63e6' : '#4c86ff');
    shell.color.set(light ? '#c9ced8' : '#4a5266');
    board.color.set(light ? '#234a9e' : '#142a5c');
    block.color.set(light ? '#eef1f7' : '#6f7d9c');
    ambient.intensity = light ? 0.7 : 0.3;
    scene.environmentIntensity = light ? 1 : 0.75;
    layers.forEach((l) => {
      l.rim.color.copy(accent).multiplyScalar(0.55);
      l.rim.emissive.copy(accent);
    });
    for (let i = 0; i < containers; i++) lamps.setColorAt(i, accent);
    lamps.instanceColor!.needsUpdate = true;
    wake();
  }

  function draw() {
    if (!host) return;
    const gap = MathUtils.lerp(0.44, 1.85, now.explode);
    const depth = gap * 3;
    layers.forEach((l, i) => {
      l.group.position.set(0, l.lift * 0.3, depth / 2 - gap * i);
      l.rim.emissiveIntensity = 0.25 + l.glow * 0.75;
    });
    rails.forEach((r) => { r.scale.z = depth; });
    const yaw = now.yaw + drag + lean.x * 0.1;
    const pitch = now.pitch + lean.y * 0.08;
    machine.rotation.set(pitch, yaw, 0);
    machine.position.y = still ? 0 : Math.sin(clock * 0.9) * 0.035;

    // Step back just far enough for the whole machine to fit its frame.
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const turn = now.yaw + drag;
    const cos = Math.abs(Math.cos(turn));
    const sin = Math.abs(Math.sin(turn));
    const halfW = (W * cos + (depth + 0.6) * sin) / 2 + 0.1;
    const halfH = (H * Math.cos(now.pitch) + depth * Math.sin(now.pitch)) / 2 + 0.12;
    camera.position.z = Math.max(halfH / tan, halfW / (tan * camera.aspect)) * 1.03 + (depth * cos) / 2 + 0.3;
    renderer.render(scene, camera);

    // Notes alternate above and below, aiming where no other layer is behind the arrow.
    onDraw?.(layers.map((l, i) => {
      tip.set(W * (i % 2 ? 0.22 : -0.2), (i % 2 ? -1 : 1) * (H / 2 + 0.08), 0);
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
    if (!still) platters.forEach((p, i) => { p.rotation.z -= dt * (1.1 + i * 0.25); });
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
