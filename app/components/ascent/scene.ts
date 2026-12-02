import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FUNKO, SEATED, vinylEnvironment } from "~/lib/funko";
import { buildWalkingFigure } from "~/lib/seated-figure";
import { hash, noise, smoothstep } from "~/lib/noise";

// The mountain the roadmap is drawn on: procedural low-poly terrain, a trail spiralling up to the summit,
// a camp for every stop and a climber who walks the trail as the page scrolls. The camera circles the
// mountain with the climber, so scrolling through the section is a walk around it.

export type AscentScene = {
  // Where the page scroll puts the climber: 0 is base camp, 1 is the summit.
  setProgress(progress: number): void;
  // Turn the camera around the mountain by hand (radians); it drifts back on its own.
  orbit(delta: number, dragging: boolean): void;
  setRunning(on: boolean): void;
  dispose(): void;
};

type Options = {
  canvas: HTMLCanvasElement;
  // One element per camp, moved over its tent every frame.
  pins: HTMLElement[];
  reducedMotion: boolean;
};

const RADIUS = 11;
const HEIGHT = 9.5;
// Where on the trail (0 foot, 1 summit) each camp stands.
const CAMP_AT = [0.02, 0.25, 0.46, 0.66, 0.84, 1];
// How many times the trail winds round the mountain on its way up; the camera circles with it.
const TURNS = 1.35;
const START_ANGLE = Math.PI * 0.35;

// Must match --haze in app.css: the far terrain fades into the sky behind the transparent canvas.
const HAZE_DAY = new THREE.Color("#cfe2ee");
const HAZE_NIGHT = new THREE.Color("#0d1a2b");

// ---------- Noise ----------

function fbm(x: number, y: number) {
  return noise(x, y) * 0.5 + noise(x * 2.03, y * 2.03) * 0.3 + noise(x * 4.1, y * 4.1) * 0.2;
}

// Sharp creases instead of soft bumps: what makes a slope read as rock ridges.
function ridged(x: number, y: number) {
  const a = 1 - Math.abs(2 * noise(x, y) - 1);
  const b = 1 - Math.abs(2 * noise(x * 2.1, y * 2.1) - 1);
  return a * 0.65 + b * 0.35;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const TAU = Math.PI * 2;
// How wide the level crown of the summit is.
const CROWN = 0.8;

function trailAngle(t: number) {
  return START_ANGLE + t * TURNS * TAU;
}

function trailRadius(t: number) {
  // Even climbing: the trail gains height at a steady pace although the slope gets steeper.
  const k = 0.15 + 0.85 * Math.pow(t, 0.72);
  return RADIUS * (1 - k);
}

// How far a point is from the trail, measured along the slope line through it. The trail is a spiral,
// so at any bearing it passes a few times; the nearest pass counts.
// The pass that trailDistance found nearest, as its place along the trail.
let nearestPass = 0;

function trailDistance(x: number, z: number, r: number) {
  const bearing = (((Math.atan2(z, x) - START_ANGLE) % TAU) + TAU) % TAU;
  let best = Infinity;
  for (let turn = 0; turn <= TURNS; turn++) {
    const t = (bearing + TAU * turn) / (TAU * TURNS);
    if (t > 1) continue;
    const d = Math.abs(r - trailRadius(t));
    if (d < best) {
      best = d;
      nearestPass = t;
    }
  }
  return best;
}

// The ground. Across the trail it is levelled into a ledge: both feet stand at the same height, so the climber
// walks evenly instead of always having the uphill leg bent and the downhill one stretched.
function terrainHeight(x: number, z: number) {
  const h = rawHeight(x, z);
  const r = Math.hypot(x, z);
  if (r > RADIUS * 0.95 || r < 0.001) return h;
  const d = trailDistance(x, z, r);
  if (d > 0.34) return h;
  // The middle of the trail at this bearing: the same direction, at the trail's radius.
  const middle = trailRadius(nearestPass) / r;
  const level = rawHeight(x * middle, z * middle);
  return h + (level - h) * (1 - smoothstep(0.14, 0.34, d));
}

function rawHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  const k = Math.max(0, 1 - r / RADIUS);
  const out = r / RADIUS;
  // The ridges fade out towards the top, so the summit stays the highest point, right on the axis.
  const ridges = (ridged(x * 0.2 + 3.1, z * 0.2 - 1.7) - 0.5) * 0.55 * smoothstep(0.02, 0.32, out);
  // The very top is not a point but a small, nearly level crown: somewhere to sit once he gets there.
  const cone = r < CROWN ? Math.pow(1 - CROWN / RADIUS, 1.75) + (1 - (r / CROWN) ** 2) * 0.012 : Math.pow(k, 1.75);
  const peak = HEIGHT * cone * (1 + ridges);
  const onMountain = smoothstep(0.04, 0.3, out) * (1 - smoothstep(1, 1.25, out));
  const detail = (fbm(x * 0.8 + 11, z * 0.8 + 5) - 0.5) * 0.45 * onMountain;
  // Crags and gullies, worn smooth along the trail so the path is a ledge you could walk.
  const worn = out < 1.05 ? smoothstep(0.1, 0.6, trailDistance(x, z, r)) : 1;
  const crags = ((ridged(x * 1.3 + 7, z * 1.3 - 3) - 0.5) * 0.34 + (noise(x * 3.1, z * 3.1) - 0.5) * 0.15 + (noise(x * 7.3 + 2, z * 7.3) - 0.5) * 0.06) * onMountain * worn;
  const ground = (fbm(x * 0.12 + 50, z * 0.12 + 50) - 0.5) * 0.8 * smoothstep(0.8, 1.4, out);
  // A ring of far ranges for the horizon, well outside the camera's orbit.
  const far = Math.pow(ridged(x * 0.055 + 20, z * 0.055 + 7), 2) * 11 * smoothstep(40, 58, r);
  return peak + detail + crags + ground + far;
}

function trailPoint(t: number, target = new THREE.Vector3()) {
  const angle = trailAngle(t);
  const r = trailRadius(t);
  const x = Math.cos(angle) * r;
  const z = Math.sin(angle) * r;
  return target.set(x, terrainHeight(x, z), z);
}

// ---------- Geometry ----------

const SNOW = new THREE.Color("#f6fafc");
const ICE = new THREE.Color("#9fb4c4");
const ROCK_A = new THREE.Color("#6d6a6b");
const ROCK_B = new THREE.Color("#8f8a86");
const MEADOW_A = new THREE.Color("#7ea562");
const MEADOW_B = new THREE.Color("#5c8a55");
const PINE = new THREE.Color("#3f6b55");

const DIRT = new THREE.Color("#cdb994");
const TRODDEN = new THREE.Color("#cfdde8");

function faceColor(x: number, y: number, z: number, ny: number, out: THREE.Color) {
  const r = Math.hypot(x, z);
  const n = noise(x * 0.5 + 40, z * 0.5 + 40);
  const distant = r > RADIUS * 1.6;
  const snowline = (distant ? 4.6 : 5.3) + (n - 0.5) * 2;
  // Below the snowline, snow still lies in the sheltered gullies.
  const patch = y > snowline - 1.3 && ny > 0.62 && noise(x * 1.7 + 3, z * 1.7 + 9) > 0.66;
  const snowy = y > snowline || patch;
  if (snowy) {
    out.copy(ny > 0.46 ? SNOW : ICE);
  } else if (ny > 0.8 && y < 2 + n * 1.4) {
    out.copy(MEADOW_A).lerp(MEADOW_B, noise(x * 1.9, z * 1.9) * 0.6 + n * 0.4);
    if (distant) out.lerp(PINE, 0.6);
  } else {
    // Rock comes in layers: bands of lighter and darker stone that follow the height.
    const strata = noise(y * 2.6 + n * 3, 3.7);
    out.copy(ROCK_A).lerp(ROCK_B, n).multiplyScalar((0.72 + ny * 0.4) * (0.88 + strata * 0.24));
  }
  // The trail itself, trodden into the ground.
  if (r < RADIUS * 0.9 && trailDistance(x, z, r) < 0.075) out.lerp(snowy ? TRODDEN : DIRT, 0.8);
  // A little jitter per face keeps the facets readable.
  out.offsetHSL(0, 0, (hash(Math.round(x * 31), Math.round(z * 17)) - 0.5) * 0.045);
}

// Lets the page breathe while a big mesh is being computed.
const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

// A square of terrain, built a few rows at a time so the page never freezes. `hole` sinks the middle,
// where a finer patch sits on top. Vertices are shared and the facets come from flat shading, which keeps
// a mesh of over a million triangles small in memory.
async function buildTerrain(size: number, segments: number, hole = 0) {
  const side = segments + 1;
  const step = size / segments;
  const half = size / 2;
  const heights = new Float32Array(side * side);
  const positions = new Float32Array(side * side * 3);
  const colors = new Float32Array(side * side * 3);
  let since = performance.now();
  const breathe = async () => {
    if (performance.now() - since < 12) return;
    await pause();
    since = performance.now();
  };

  for (let row = 0; row < side; row++) {
    const z = -half + row * step;
    for (let col = 0; col < side; col++) {
      const x = -half + col * step;
      const i = row * side + col;
      const y = terrainHeight(x, z);
      heights[i] = y;
      const sunk = hole && Math.max(Math.abs(x), Math.abs(z)) < hole;
      positions.set([x, y - (sunk ? 2 : 0), z], i * 3);
    }
    await breathe();
  }

  // Colour needs the steepness of the ground, read from the neighbouring heights.
  const color = new THREE.Color();
  for (let row = 0; row < side; row++) {
    const up = Math.max(0, row - 1);
    const down = Math.min(segments, row + 1);
    for (let col = 0; col < side; col++) {
      const left = Math.max(0, col - 1);
      const right = Math.min(segments, col + 1);
      const i = row * side + col;
      const dx = (heights[row * side + right] - heights[row * side + left]) / ((right - left) * step);
      const dz = (heights[down * side + col] - heights[up * side + col]) / ((down - up) * step);
      faceColor(-half + col * step, heights[i], -half + row * step, 1 / Math.sqrt(1 + dx * dx + dz * dz), color);
      color.toArray(colors, i * 3);
    }
    await breathe();
  }

  const index = new Uint32Array(segments * segments * 6);
  for (let row = 0, n = 0; row < segments; row++) {
    for (let col = 0; col < segments; col++) {
      const a = row * side + col;
      const c = a + side;
      index.set([a, c, a + 1, a + 1, c, c + 1], n);
      n += 6;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

// Small seeded generator, so the forest and the clouds are the same on every visit.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A pine in three tiers.
function pineGeometry() {
  const tiers = [
    [0.27, 0.5, 0.08],
    [0.2, 0.46, 0.36],
    [0.13, 0.42, 0.64],
  ].map(([radius, height, y]) => new THREE.ConeGeometry(radius, height, 9).translate(0, y + height / 2, 0));
  const pine = mergeGeometries(tiers);
  for (const tier of tiers) tier.dispose();
  return pine;
}

function buildForest(count: number) {
  const random = seeded(7);
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const forest = new THREE.InstancedMesh(pineGeometry(), material, count);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const color = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < count * 14 && placed < count; i++) {
    const angle = random() * TAU;
    const r = 6.5 + Math.pow(random(), 1.4) * 30;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = terrainHeight(x, z);
    // Trees grow in patches, below the rock, off the steep ground and off the trail.
    if (y > 2.4 || noise(x * 0.25 + 9, z * 0.25 + 9) < 0.46) continue;
    const slope = Math.abs(terrainHeight(x + 0.3, z) - y) + Math.abs(terrainHeight(x, z + 0.3) - y);
    if (slope > 0.34 || (r < RADIUS && trailDistance(x, z, r) < 0.35)) continue;
    const s = 0.5 + random() * 0.75;
    position.set(x, y - 0.06, z);
    scale.set(s, s * (0.9 + random() * 0.5), s);
    matrix.compose(position, quaternion.setFromAxisAngle(up, random() * TAU), scale);
    forest.setMatrixAt(placed, matrix);
    forest.setColorAt(placed, color.set("#2f5c47").offsetHSL((random() - 0.5) * 0.03, 0, (random() - 0.5) * 0.1));
    placed++;
  }
  forest.count = placed;
  return forest;
}

// Boulders on the slopes and in the meadows.
function buildRocks(count: number) {
  const random = seeded(13);
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 1), material, count);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const color = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < count * 6 && placed < count; i++) {
    const angle = random() * TAU;
    const r = 2.4 + Math.pow(random(), 1.3) * 17;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = terrainHeight(x, z);
    if (y > 5.6 || (r < RADIUS && trailDistance(x, z, r) < 0.3)) continue;
    const s = 0.4 + Math.pow(random(), 2) * 1.1;
    position.set(x, y - 0.03 * s, z);
    scale.set(s * (0.8 + random() * 0.6), s * (0.5 + random() * 0.5), s * (0.8 + random() * 0.6));
    matrix.compose(position, quaternion.setFromEuler(euler.set(random() * 3, random() * 3, random() * 3)), scale);
    rocks.setMatrixAt(placed, matrix);
    rocks.setColorAt(placed, color.set("#8b8783").offsetHSL(0, 0, (random() - 0.5) * 0.14));
    placed++;
  }
  rocks.count = placed;
  return rocks;
}

function buildClouds() {
  const random = seeded(21);
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const material = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#aebccb", flatShading: true, transparent: true, opacity: 0.9 });
  const clouds: { group: THREE.Group; angle: number; radius: number; speed: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const group = new THREE.Group();
    const puffs = 3 + Math.floor(random() * 3);
    for (let p = 0; p < puffs; p++) {
      const mesh = new THREE.Mesh(puff, material);
      const s = 0.26 + random() * 0.3;
      mesh.scale.set(s * 1.6, s * 0.7, s);
      mesh.position.set((p - puffs / 2) * 0.45, random() * 0.15, random() * 0.3);
      mesh.rotation.y = random() * 3;
      mesh.castShadow = true;
      group.add(mesh);
    }
    // Between the slope and the camera: low clouds hug the mountain, and the trail passes through them.
    group.position.y = 4 + random() * 4.2;
    clouds.push({ group, angle: random() * Math.PI * 2, radius: 6.8 + random() * 3.4, speed: 0.012 + random() * 0.02 });
  }
  return { clouds, puff, material };
}

function buildStars() {
  const random = seeded(3);
  const count = 600;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const y = random() * 0.95 + 0.02;
    const flat = Math.sqrt(1 - y * y);
    positions.set([Math.cos(angle) * flat * 180, y * 180, Math.sin(angle) * flat * 180], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: "#ffffff", size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  return new THREE.Points(geometry, material);
}

// How big the climber is next to the mountain: far larger than life, so he reads from across the valley.
const CLIMBER_SCALE = 0.95;
const { thigh: THIGH, shin: SHIN, ankle: ANKLE, hipHeight: HIP_HEIGHT, hipWidth: HIP_WIDTH } = FUNKO;

export async function createAscentScene({ canvas, pins, reducedMotion }: Options): Promise<AscentScene> {
  // Three sizes of mountain. The biggest is 1.3 million triangles for the peak alone; phones get a tenth of that
  // and no shadow pass.
  const wide = matchMedia("(min-width: 768px)").matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const quality =
    wide && cores >= 8
      ? { near: 816, far: 396, trees: 6000, rocks: 520, shadows: 2048 }
      : wide && cores >= 4
        ? { near: 408, far: 264, trees: 2600, rocks: 340, shadows: 2048 }
        : { near: 238, far: 132, trees: 1100, rocks: 160, shadows: 0 };
  const [nearGeometry, farGeometry] = [await buildTerrain(34, quality.near), await buildTerrain(132, quality.far, 16.5)];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(HAZE_DAY.clone(), 30, 100);
  scene.fog = fog;
  const FOV = 42;
  const DEG = Math.PI / 180;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);

  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // ---------- Light ----------
  const sky = new THREE.HemisphereLight("#e4f3ff", "#6f7c6c", 1.25);
  const sun = new THREE.DirectionalLight("#fff0dc", 2.4);
  sun.position.set(17, 20, 10);
  if (quality.shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(quality.shadows, quality.shadows);
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.05;
  }
  scene.add(sky, sun);
  const SKY_DAY = new THREE.Color("#e4f3ff");
  const SKY_NIGHT = new THREE.Color("#4f6fa8");
  const GROUND_DAY = new THREE.Color("#6f7c6c");
  const GROUND_NIGHT = new THREE.Color("#0a1220");
  const SUN_DAY = new THREE.Color("#fff0dc");
  const SUN_NIGHT = new THREE.Color("#9fb9ff");
  const EMBER = new THREE.Color("#ff8a4a");
  const TRAIL_DAY = new THREE.Color("#ff5a2b");
  const TRAIL_NIGHT = new THREE.Color("#ff9a6a");

  // ---------- Terrain ----------
  const terrainMaterial = keep(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  // A fine patch for the mountain and a coarse one around it. The coarse grid has a vertex on the edge of the
  // fine patch (17 units out), where the ground is smooth, so the two meet on the same heights.
  const near = new THREE.Mesh(keep(nearGeometry), terrainMaterial);
  const far = new THREE.Mesh(keep(farGeometry), terrainMaterial);
  near.castShadow = near.receiveShadow = far.receiveShadow = true;
  scene.add(near, far);

  for (const scatter of [buildForest(quality.trees), buildRocks(quality.rocks)]) {
    keep(scatter.geometry);
    keep(scatter.material as THREE.Material);
    scatter.castShadow = true;
    scatter.receiveShadow = true;
    scene.add(scatter);
  }

  const sky3d = buildClouds();
  keep(sky3d.puff);
  keep(sky3d.material);
  for (const cloud of sky3d.clouds) scene.add(cloud.group);

  const stars = buildStars();
  keep(stars.geometry);
  keep(stars.material as THREE.Material);
  scene.add(stars);

  // ---------- Trail ----------
  const TRAIL_STEPS = 520;
  const lift = new THREE.Vector3(0, 0.1, 0);
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: TRAIL_STEPS + 1 }, (_, i) => trailPoint(i / TRAIL_STEPS).add(lift)),
  );
  const RADIAL = 6;
  const routeMaterial = keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 }));
  const route = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, TRAIL_STEPS, 0.035, RADIAL)), routeMaterial);
  const climbedGeometry = keep(new THREE.TubeGeometry(curve, TRAIL_STEPS, 0.06, RADIAL));
  const climbedMaterial = keep(new THREE.MeshBasicMaterial({ color: "#ff6a3d" }));
  const climbed = new THREE.Mesh(climbedGeometry, climbedMaterial);
  climbed.geometry.setDrawRange(0, 0);
  scene.add(route, climbed);

  // ---------- Camps ----------
  const poleGeometry = keep(new THREE.CylinderGeometry(0.014, 0.014, 1, 5));
  poleGeometry.translate(0, 0.5, 0);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.34, -0.1);
  flagShape.lineTo(0, -0.2);
  const flagGeometry = keep(new THREE.ShapeGeometry(flagShape));
  const poleMaterial = keep(new THREE.MeshLambertMaterial({ color: "#e9eef2" }));
  const flags: THREE.Mesh[] = [];
  const campPositions = CAMP_AT.map((t) => trailPoint(t));

  campPositions.forEach((position, i) => {
    const summit = i === CAMP_AT.length - 1;
    const camp = new THREE.Group();
    camp.position.copy(position);
    // The flag stands off the trail, towards the valley, so the climber walks past it.
    if (!summit) {
      const outward = new THREE.Vector3(position.x, 0, position.z).normalize().multiplyScalar(0.75);
      camp.position.add(outward);
      camp.position.y = terrainHeight(camp.position.x, camp.position.z);
    }
    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.scale.y = summit ? 2 : 1.5;
    pole.position.set(summit ? 0.3 : 0.62, -0.05, 0);
    const flagMaterial = keep(new THREE.MeshBasicMaterial({ color: summit ? "#ff4a2b" : "#ff6a3d", side: THREE.DoubleSide }));
    const flag = new THREE.Mesh(flagGeometry, flagMaterial);
    flag.position.set(pole.position.x, pole.scale.y - 0.06, 0);
    flag.scale.setScalar(summit ? 2.4 : 1.7);
    flags.push(flag);
    camp.add(pole, flag);
    scene.add(camp);
  });

  // ---------- Climber ----------
  // The figure is vinyl: it needs something to reflect, by day and by night.
  scene.environment = keep(vinylEnvironment(renderer));
  const hiker = buildWalkingFigure(keep);
  const climber = hiker.figure;
  climber.scale.setScalar(CLIMBER_SCALE);
  // For checking the walk from the console while developing.
  if (import.meta.env.DEV) (window as unknown as { hiker: unknown }).hiker = hiker;
  scene.add(climber);
  // How much of the walk cycle is playing: 1 on the move, easing to 0 when standing.
  let gait = 0;
  // 1 while he walks up the trail, -1 while he walks down it; `turn` follows it smoothly, and `yaw` is where he faces.
  let facing = 1;
  let turn = 1;
  let yaw = 0;
  // 0 on his feet, 1 sitting on the summit.
  let seated = 0;

  // The trail measured in steps: how far along it (in world units) every sample is, to plant feet at even strides.
  const trailLength = new Float32Array(TRAIL_STEPS + 1);
  for (let i = 1, previous = trailPoint(0); i <= TRAIL_STEPS; i++) {
    const point = trailPoint(i / TRAIL_STEPS);
    trailLength[i] = trailLength[i - 1] + point.distanceTo(previous);
    previous = point;
  }
  const lengthAt = (t: number) => {
    const f = Math.min(1, Math.max(0, t)) * TRAIL_STEPS;
    const i = Math.min(TRAIL_STEPS - 1, Math.floor(f));
    return lerp(trailLength[i], trailLength[i + 1], f - i);
  };
  const paramAt = (length: number) => {
    let low = 0;
    let high = TRAIL_STEPS;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (trailLength[middle] < length) low = middle;
      else high = middle;
    }
    const span = trailLength[high] - trailLength[low] || 1;
    return (low + Math.min(1, Math.max(0, (length - trailLength[low]) / span))) / TRAIL_STEPS;
  };
  const STRIDE = 0.3 * CLIMBER_SCALE;
  // How fast he walks, in units of the mountain per second: a steady hiking pace for a figure his size.
  const WALK = 1.1;
  // How far along the trail he is, in the same units; -1 until the first frame puts him where the page is.
  let walkedNow = -1;
  const foot = new THREE.Vector3();
  const footAhead = new THREE.Vector3();
  const footGround = [0, 0];
  const footTargets = [new THREE.Vector3(), new THREE.Vector3()];

  // ---------- State ----------
  let target = 0;
  let progress = 0;
  let orbitOffset = 0;
  let dragging = false;
  let night = document.documentElement.dataset.theme === "dark" ? 1 : 0;
  let nightTarget = night;
  let running = false;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let width = 1;
  let height = 1;

  const themeObserver = new MutationObserver(() => {
    nightTarget = document.documentElement.dataset.theme === "dark" ? 1 : 0;
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // A portrait view is narrower than the mountain wants: keep the sideways field of a near-square view and let
    // the extra height show more sky and forest, instead of blowing the mountain up past the edges.
    const SQUARE = 0.92;
    camera.fov = camera.aspect < SQUARE ? (2 * Math.atan((Math.tan((FOV / 2) * DEG) * SQUARE) / camera.aspect)) / DEG : FOV;
    // On wide screens the story sits on the left, so the mountain moves to the right to make room.
    // Narrower ones give the mountain a box of its own above the story; there it only steps down from the heading.
    if (window.innerWidth >= 1024) camera.setViewOffset(width, height, -width * 0.15, 0, width, height);
    else camera.setViewOffset(width, height, 0, -height * 0.06, width, height);
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  // Scroll progress runs evenly from camp to camp; the trail position of each camp does not have to.
  function trailAt(p: number) {
    const f = Math.min(1, Math.max(0, p)) * (CAMP_AT.length - 1);
    const i = Math.min(CAMP_AT.length - 2, Math.floor(f));
    return lerp(CAMP_AT[i], CAMP_AT[i + 1], f - i);
  }

  const here = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const look = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const sample = new THREE.Vector3();

  // True when the terrain stands between the camera and a point.
  function hidden(point: THREE.Vector3) {
    for (let i = 1; i < 28; i++) {
      sample.lerpVectors(camera.position, point, i / 28);
      if (terrainHeight(sample.x, sample.z) > sample.y + 0.05) return true;
    }
    return false;
  }

  function render(dt: number) {
    if (!reducedMotion) clock += dt;
    progress = target;
    if (!dragging) orbitOffset *= Math.exp(-dt * 0.9);
    // The same pace as the sky in the hero: about two and a half seconds from day to night.
    night += Math.sign(nightTarget - night) * Math.min(Math.abs(nightTarget - night), dt / 2.6);
    // 1 at the middle of the change, when the sun is on the horizon.
    const dusk = 1 - Math.abs(2 * night - 1);

    // Climber. The scroll says where he should be; he gets there on foot, at a walking pace, however fast the page
    // was scrolled, and eases into a stop as he arrives.
    // Once the page is on the summit's chapter he heads straight up there, quicker than anywhere else, and sits
    // down the moment he arrives.
    const atSummit = progress >= (CAMP_AT.length - 1.5) / (CAMP_AT.length - 1);
    const wanted = atSummit ? lengthAt(1) : lengthAt(trailAt(progress));
    if (walkedNow < 0 || reducedMotion) walkedNow = wanted;
    const gap = wanted - walkedNow;
    // Close by he walks; with a whole camp to cover he hurries, and he slows down again as he arrives.
    const pace = Math.min(Math.max(WALK, Math.abs(gap) * (atSummit ? 1.8 : 0.9)), atSummit ? 12 : 7);
    walkedNow += Math.sign(gap) * Math.min(Math.abs(gap), Math.min(pace, Math.abs(gap) * 2.5 + 0.15) * dt);
    const t = paramAt(walkedNow);
    trailPoint(t, here);
    const moving = Math.abs(gap) > 0.02;
    gait += ((moving ? 1 : 0) - gait) * (1 - Math.exp(-dt * 6));
    if (moving) facing = gap > 0 ? 1 : -1;
    turn += (facing - turn) * (1 - Math.exp(-dt * 7));

    // He faces the way he walks: scroll back and he turns round and goes down the trail.
    trailPoint(Math.min(1, Math.max(0, t + 0.004 * facing)), ahead);
    if (ahead.distanceToSquared(here) > 1e-6) {
      const wanted = Math.atan2(ahead.x - here.x, ahead.z - here.z);
      yaw += Math.atan2(Math.sin(wanted - yaw), Math.cos(wanted - yaw)) * (1 - Math.exp(-dt * 7));
    }
    const slope = (ahead.y - here.y) / (Math.hypot(ahead.x - here.x, ahead.z - here.z) || 1);

    // Footsteps are places on the trail, one stride apart, left and right in turn. A foot stays on its place
    // while the body passes over it, then lifts and swings to the place two strides on. Since that only
    // depends on how far along the trail he is, feet never slide and every step lands on the ground.
    const walked = lengthAt(t);
    hiker.legs.forEach((leg, i) => {
      const cycle = (walked / STRIDE - i) / 2;
      const step = Math.floor(cycle);
      const f = cycle - step;
      const planted = (2 * step + i + 0.5) * STRIDE;
      const swing = f < 0.5 ? 0 : (f - 0.5) * 2;
      const at = paramAt(planted + 2 * STRIDE * swing * swing * (3 - 2 * swing));
      trailPoint(at, foot);
      trailPoint(Math.min(1, at + 0.003), footAhead).sub(foot);
      // Each foot keeps to its own side of the line he walks.
      // (-z, x) of the way up the trail points to his right while he climbs; his right leg has side -1.
      const aside = (-leg.side * turn * HIP_WIDTH * 1.1 * CLIMBER_SCALE) / (Math.hypot(footAhead.x, footAhead.z) || 1);
      foot.x += -footAhead.z * aside;
      foot.z += footAhead.x * aside;
      footGround[i] = terrainHeight(foot.x, foot.z);
      footTargets[i].set(foot.x, footGround[i] + Math.sin(swing * Math.PI) * 0.055 * CLIMBER_SCALE, foot.z);
    });

    // The body rides between its feet: lower on the downhill, dipping a little at every footfall.
    // Nearly straight-legged at mid-stance, as people walk; the body dips a little at each footfall.
    const sag = (0.004 + (facing < 0 ? 0.01 : 0) + Math.abs(Math.cos((walked / STRIDE) * Math.PI)) * 0.012 * gait) * CLIMBER_SCALE;
    climber.position.set(here.x, (footGround[0] + footGround[1]) / 2 - sag, here.z);
    climber.rotation.y = yaw;
    climber.updateMatrixWorld();

    // Each leg bends at hip and knee by exactly as much as it takes to reach its footstep.
    hiker.legs.forEach((leg, i) => {
      climber.worldToLocal(foot.copy(footTargets[i]));
      const dx = foot.x - leg.side * HIP_WIDTH;
      const dy = foot.y + ANKLE - HIP_HEIGHT;
      const dz = foot.z;
      const reach = Math.min(Math.hypot(dx, dy, dz), THIGH + SHIN - 0.004);
      const bend = Math.acos(Math.min(1, Math.max(-1, (THIGH * THIGH + SHIN * SHIN - reach * reach) / (2 * THIGH * SHIN))));
      const lead = Math.acos(Math.min(1, Math.max(-1, (THIGH * THIGH + reach * reach - SHIN * SHIN) / (2 * THIGH * reach))));
      leg.hip.rotation.x = -(Math.atan2(dz, -dy) + lead);
      leg.hip.rotation.z = Math.atan2(dx, -dy);
      leg.knee.rotation.x = Math.PI - bend;
      // The sole stays with the ground.
      leg.ankle.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) + Math.atan(slope) * -0.5;
    });

    // Arms swing against the legs, the chest turns against the hips, and the back leans with the slope.
    const beat = Math.cos((walked / STRIDE) * Math.PI);
    hiker.arms.forEach((arm, i) => {
      const forward = (i === 0 ? -beat : beat) * gait;
      arm.shoulder.rotation.set(-forward * 0.55 - 0.06, 0, (i === 0 ? -1 : 1) * 0.08);
      arm.elbow.rotation.x = -0.3 - Math.max(0, forward) * 0.4;
    });
    hiker.upper.rotation.x = Math.min(0.22, Math.max(-0.08, slope * 0.16)) + 0.03;
    hiker.upper.rotation.y = beat * 0.12 * gait;
    // The big head lags behind the body a little, and looks around when he stands.
    hiker.upper.rotation.z = Math.sin((walked / STRIDE) * Math.PI) * 0.05 * gait;
    hiker.head.rotation.y = Math.sin(clock * 0.6) * 0.3 * (1 - gait) - beat * 0.08 * gait;

    // At the summit he turns to the view and sits down, one leg over the other, arms folded;
    // the moment the page scrolls back he gets up again.
    seated += ((t > 0.992 && !moving ? 1 : 0) - seated) * (1 - Math.exp(-dt * (atSummit ? 5 : 3.2)));
    if (seated > 0.002) {
      const down = seated * seated * (3 - 2 * seated);
      const facingCamera = Math.atan2(camera.position.x - here.x, camera.position.z - here.z);
      climber.rotation.y = yaw + Math.atan2(Math.sin(facingCamera - yaw), Math.cos(facingCamera - yaw)) * down;
      climber.position.y = lerp(climber.position.y, here.y - (HIP_HEIGHT - SEATED.hips) * CLIMBER_SCALE, down);
      hiker.legs.forEach((leg, i) => {
        const pose = SEATED.legs[i];
        leg.hip.rotation.set(lerp(leg.hip.rotation.x, pose.hip[0], down), pose.hip[1] * down, lerp(leg.hip.rotation.z, pose.hip[2], down));
        leg.knee.rotation.x = lerp(leg.knee.rotation.x, pose.knee, down);
        leg.ankle.rotation.x = lerp(leg.ankle.rotation.x, pose.ankle, down);
      });
      hiker.arms.forEach((arm, i) => {
        const pose = SEATED.arms[i];
        arm.shoulder.rotation.set(lerp(arm.shoulder.rotation.x, pose.shoulder[0], down), pose.shoulder[1] * down, pose.shoulder[2]);
        arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, pose.elbow, down);
      });
      hiker.upper.rotation.x = lerp(hiker.upper.rotation.x, -0.05, down);
    } else {
      for (const leg of hiker.legs) leg.hip.rotation.y = 0;
    }

    // Trail climbed so far
    climbedGeometry.setDrawRange(0, Math.floor(t * TRAIL_STEPS) * RADIAL * 6);

    // Camera: outside the climber, a little ahead of them, circling as they circle.
    const narrow = camera.aspect < 1.05;
    const angle = trailAngle(t) + 0.5 + orbitOffset;
    const r = trailRadius(t);
    const distance = lerp(18, 11, t) * (narrow ? 1.35 : 1);
    const reach = r + distance;
    camera.position.set(Math.cos(angle) * reach, here.y + lerp(4.2, 3, t), Math.sin(angle) * reach);
    look.set(here.x * 0.55, here.y * 0.8 + lerp(3.1, 0.4, t), here.z * 0.55);
    camera.lookAt(look);

    // Day and night
    const blend = night * night * (3 - 2 * night);
    fog.color.copy(HAZE_DAY).lerp(HAZE_NIGHT, blend).lerp(EMBER, dusk * 0.35);
    // The sun goes down on one side while the moon comes up on the other; shadows stretch and swing with it.
    sun.position.set(lerp(17, -15, blend), lerp(20, 17, blend) - dusk * 13, lerp(10, -9, blend));
    sky.color.copy(SKY_DAY).lerp(SKY_NIGHT, blend).lerp(EMBER, dusk * 0.3);
    sky.groundColor.copy(GROUND_DAY).lerp(GROUND_NIGHT, night);
    sky.intensity = lerp(1.25, 0.5, night);
    sun.color.copy(SUN_DAY).lerp(SUN_NIGHT, blend).lerp(EMBER, dusk * 0.85);
    sun.intensity = lerp(2.4, 0.85, night);
    (stars.material as THREE.PointsMaterial).opacity = night * 0.9;
    routeMaterial.opacity = lerp(0.55, 0.3, night);
    scene.environmentIntensity = lerp(0.6, 0.38, night);
    sky3d.material.opacity = lerp(0.9, 0.5, night);
    sky3d.material.emissiveIntensity = lerp(1, 0.12, night);
    climbedMaterial.color.copy(TRAIL_DAY).lerp(TRAIL_NIGHT, night);

    // Clouds drift around the mountain; flags fly.
    for (const cloud of sky3d.clouds) {
      const a = cloud.angle + clock * cloud.speed;
      cloud.group.position.x = Math.cos(a) * cloud.radius;
      cloud.group.position.z = Math.sin(a) * cloud.radius;
      cloud.group.rotation.y = -a;
    }
    flags.forEach((flag, i) => {
      flag.rotation.y = Math.sin(clock * 2.4 + i) * 0.35;
    });

    renderer.render(scene, camera);

    // Pins follow their camps, and hide when the mountain is in the way.
    pins.forEach((pin, i) => {
      projected.copy(campPositions[i]);
      projected.y += i === pins.length - 1 ? 2.5 : 1.9;
      const visible = !hidden(projected);
      projected.project(camera);
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      const onScreen = visible && projected.z < 1 && x > -40 && x < width + 40;
      pin.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      pin.style.opacity = onScreen ? "1" : "0";
      pin.style.pointerEvents = onScreen ? "auto" : "none";
    });
  }

  // If the first seconds run slowly, trade sharpness and then shadows for frame rate.
  let sampled = 0;
  let spent = 0;
  let tradeoffs = 0;

  function loop(now: number) {
    const elapsed = (now - last) / 1000 || 0.016;
    last = now;
    render(Math.min(0.05, elapsed));
    // The first frames compile shaders and say nothing about the pace.
    if (tradeoffs < 2 && ++sampled > 20) {
      spent += elapsed;
      if (sampled === 110) {
        if (spent / 90 < 0.03) tradeoffs = 2;
        else if (++tradeoffs === 1) {
          renderer.setPixelRatio(1);
          resize();
        } else sun.castShadow = false;
        sampled = 0;
        spent = 0;
      }
    }
    frame = running ? requestAnimationFrame(loop) : 0;
  }

  return {
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
    },
    orbit(delta, isDragging) {
      dragging = isDragging;
      orbitOffset = Math.min(2.4, Math.max(-2.4, orbitOffset + delta));
    },
    setRunning(on) {
      if (on === running) return;
      running = on;
      if (on) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      for (const item of disposables) item.dispose();
    },
  };
}
