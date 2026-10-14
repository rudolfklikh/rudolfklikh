import * as THREE from "three";
import { FUNKO, tattooTexture } from "./funko";
import { block, egg, linear, Lump, mould, rod } from "./sculpt";

// Rudolf's figure, modelled the way the vinyl toy of him is: as clay (see sculpt.ts), after his avatar.
// A big soft-cornered head with round black eyes, short hair with a straight hairline, a light stubble along the jaw,
// thick brows, sunglasses; a sand jacket open over a white T-shirt, sleeves rolled, strong forearms (the left one
// inked), loose jeans, trainers. There are two of him: one sits on the summit in the hero, one walks the trail
// with a pack and his sunglasses on. Units are those of the toy (the head is 0.64 wide); he faces +z and his
// right is -x.

type V = [number, number, number];

const SKIN_HEX = "#f0c69c";
const SKIN = linear(SKIN_HEX);
const HAIR = linear("#836a4b");
const STUBBLE = linear("#d8b48d");
const JACKET = linear("#e3cda4");
const SEAM = linear("#c2a87c");
const TEE = linear("#fbfaf6");
const JEANS = linear("#6f93b9");
const DENIM_SEAM = linear("#557aa1");
const SHOE = linear("#f4f1ea");
const SHOE_TRIM = linear("#d2cbbd");
const SOLE = linear("#b88a5a");
const SOLE_WHITE = linear("#fbfaf6");
const LACE = linear("#a9a294");
const PACK = linear("#d9502b");
const PACK_DARK = linear("#b84021");
const MAT = linear("#d9a936");

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: V): V => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

export type Keep = <T extends { dispose(): void }>(item: T) => T;

// ---------- Head ----------

// Half-sizes of the head and the radius of its corners.
const HW = 0.32;
const HH = 0.29;
const HD = 0.255;
const HR = 0.185;

// Distance to a rectangle with rounded corners, in a plane.
const roundRect = (x: number, y: number, hx: number, hy: number, r: number) => {
  const qx = Math.abs(x) - hx + r;
  const qy = Math.abs(y) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
// Distance to a stroke from a to b in a plane, `ra` thick at a and `rb` at b.
const taper = (x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number) => {
  const h = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - (bx - ax) * h, y - ay - (by - ay) * h) - (ra + (rb - ra) * h);
};

const skull = new Lump();

// The head, about its own centre. Hair, stubble and brows are part of its surface: raised from it a little and
// coloured in the same pass, with soft edges, as on the toy.
const head = (x: number, y: number, z: number, color?: number[]) => {
  const ax = Math.abs(x);
  skull.reset();
  skull.add(block(x, y, z, [0, 0, 0], [HW, HH, HD], HR), SKIN, 0.02);
  skull.add(egg(ax, y, z, [HW + 0.008, -0.075, 0.0], [0.034, 0.062, 0.046]), SKIN, 0.022);
  // A small wedge of a nose.
  skull.add(egg(x, y, z, [0, -0.128, HD - 0.004], [0.021, 0.03, 0.03]), SKIN, 0.022);

  // Hair: short, with a straight hairline across the forehead; down the sides in front of the ears as sideburns,
  // and round the back to the neck.
  const side = smooth(0.262, 0.3, ax);
  const back = smooth(0.06, -0.08, z);
  const edge = (0.15 * (1 - side) - 0.03 * side) * (1 - back) - 0.16 * back;
  const hair = smooth(edge - 0.012, edge + 0.012, y);
  // A light stubble, all of one colour: the jaw from the sideburns down and the chin, as far back as the ears,
  // with the moustache and chin beard as part of it.
  const cheeks = roundRect(x, y - 0.1, 0.245, 0.32, 0.13);
  const moustache = Math.min(taper(ax, y, 0, -0.184, 0.06, -0.19, 0.016, 0.016), taper(ax, y, 0.06, -0.19, 0.088, -0.22, 0.016, 0.014));
  const patch = Math.hypot(x / (0.05 - (y + 0.25) * 0.5), (y + 0.252) / 0.034) - 1;
  const beard = Math.max(1 - smooth(-0.004, 0.006, moustache), 1 - smooth(-0.15, 0.12, patch)) * smooth(0.1, 0.16, z);
  const stubble = Math.max(smooth(-0.004, 0.02, cheeks) * smooth(-0.06, 0.02, z), beard) * (1 - hair);
  // Brows: thick, gently rounded at the inner end, narrowing towards the outer one, and dipping a touch towards
  // the eyes. The edge is a soft slope, never a cut.
  const browLine = taper(ax, y, 0.118, 0.012, 0.248, 0.03, 0.022, 0.013);
  const brow = smooth(0.006, -0.004, browLine) * smooth(0.1, 0.16, z);
  skull.d -= hair * 0.006 + stubble * 0.0015 + brow * 0.009;

  if (color) {
    skull.paint(STUBBLE, stubble * 0.75);
    // A little lighter where it is cut shortest, over the temples and the neck.
    skull.paint(HAIR, hair * (1 - 0.14 * Math.max(side, back) * smooth(0.16, 0.02, y)));
    skull.paint(HAIR, brow);
    color[0] = skull.r;
    color[1] = skull.g;
    color[2] = skull.b;
  }
  return skull.d;
};

// One wayfarer lens, from the nose (x = 0) out to the hinge; the other is its mirror. Big and nearly square, with a
// straight top: the two lenses and the bar over the nose read as one wide frame, as on the toy.
function lensShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0.02, 0.064);
  shape.lineTo(0.262, 0.066);
  shape.quadraticCurveTo(0.29, 0.066, 0.288, 0.04);
  shape.lineTo(0.278, -0.026);
  shape.quadraticCurveTo(0.27, -0.058, 0.236, -0.06);
  shape.lineTo(0.08, -0.062);
  shape.quadraticCurveTo(0.042, -0.062, 0.034, -0.036);
  shape.lineTo(0.026, 0.0);
  shape.quadraticCurveTo(0.02, 0.018, 0.0, 0.02);
  shape.lineTo(0.0, 0.064);
  return shape;
}

// The point on the outside of the head (with its hair) nearest to p, lifted off it by `lift`.
function onHead(p: V, lift: number): V {
  const inner: V = [HW - HR, HH - HR, HD - HR];
  const q = p.map((value, i) => Math.max(-inner[i], Math.min(inner[i], value))) as V;
  const n = unit(sub(p, q));
  return add(q, scale(n, HR + 0.006 + lift));
}

// The head on its own, about its centre. `worn`: the sunglasses are on his eyes (walking) instead of pushed up.
export function buildHead(keep: Keep, { worn = false, cell = 0.0072 } = {}) {
  const clay = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 }));
  const eyeMaterial = keep(new THREE.MeshStandardMaterial({ color: "#0d0e10", roughness: 0.2 }));
  const frames = keep(new THREE.MeshStandardMaterial({ color: "#17181b", roughness: 0.42 }));
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const item = new THREE.Mesh(keep(geometry), material);
    item.castShadow = true;
    return item;
  };
  const skullMesh = mesh(mould(head, [-0.38, -0.31, -0.29], [0.38, 0.33, 0.31], cell), clay);
  skullMesh.receiveShadow = true;

  const eyes = [-1, 1].map((side) => {
    const eye = mesh(new THREE.SphereGeometry(0.057, 48, 36), eyeMaterial);
    eye.position.set(side * 0.178, -0.085, HD - 0.019);
    eye.scale.z = 0.4;
    eye.rotation.y = side * 0.2;
    return eye;
  });

  // Sunglasses. Pushed up, the lenses lie on the rounded front edge of the head; worn, they sit over the eyes.
  // Either way each lens turns back a little to follow the head, and the arms run back along it, touching it,
  // to the tops of the ears.
  const depth = { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 24 };
  const shades = new THREE.Group();
  if (worn) {
    shades.position.set(0, -0.08, HD + 0.03);
  } else {
    const rest = 0.55;
    shades.position.set(0, HH - HR + Math.sin(rest) * (HR + 0.012), HD - HR + Math.cos(rest) * (HR + 0.012));
    shades.rotation.x = -rest;
  }
  for (const side of [-1, 1]) {
    const lens = mesh(new THREE.ExtrudeGeometry(lensShape(), depth), frames);
    lens.scale.x = side;
    lens.position.z = -0.006;
    const wrap = new THREE.Group();
    wrap.rotation.y = side * 0.12;
    wrap.add(lens);
    shades.add(wrap);
  }
  shades.updateMatrix();
  const hinge = (side: number) => new THREE.Vector3(side * 0.285 * Math.cos(0.12), 0.045, -0.285 * Math.sin(0.12)).applyMatrix4(shades.matrix);
  const arms = [-1, 1].map((side) => {
    const start = hinge(side);
    const guide: V[] = worn
      ? [
          [side * 0.33, start.y, start.z - 0.08],
          [side * 0.34, -0.05, 0.08],
          [side * 0.34, -0.055, -0.0],
        ]
      : [
          [side * 0.31, start.y - 0.02, start.z - 0.06],
          [side * 0.34, 0.2, 0.06],
          [side * 0.34, 0.12, 0.0],
          [side * 0.34, 0.04, -0.04],
        ];
    const points = [start, ...guide.map((p) => new THREE.Vector3(...onHead(p, 0.009)))];
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.0085, 10), frames);
  });

  const group = new THREE.Group();
  group.add(skullMesh, ...eyes, shades, ...arms);
  return group;
}

// ---------- Parts both figures share ----------

// The front of the T-shirt: his initials, and the name of the composer under them in red.
function shirtPrint(keep: Keep) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.textAlign = "center";
  context.fillStyle = "#17181b";
  context.font = "900 138px 'Arial Black', Arial, sans-serif";
  context.fillText("RK", 128, 142);
  context.fillStyle = "#b8322a";
  context.font = "italic 900 50px Georgia, serif";
  context.fillText("Vivaldi", 128, 204);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const print = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(0.15, 0.15)),
    keep(new THREE.MeshStandardMaterial({ map: keep(texture), transparent: true, roughness: 0.66 })),
  );
  return print;
}

const coat = new Lump();

// T-shirt, neck and the jacket over them with its front cut open, about the seat (y = 0 is where the hips rest).
function trunk(x: number, y: number, z: number, into: Lump) {
  into.add(block(x, y, z, [0, 0.355, 0], [0.158, 0.225, 0.088], 0.075), TEE, 0.02);
  into.add(rod(x, y, z, [0, 0.52, 0.005], [0, 0.66, 0.012], 0.07), SKIN, 0.02, 0.004);
  coat.reset().add(block(x, y, z, [0, 0.36, -0.004], [0.192, 0.236, 0.108], 0.09), JACKET, 0.02);
  // Broad shoulders: round caps the sleeves grow out of.
  for (const s of [-1, 1]) coat.add(egg(x, y, z, [s * 0.222, 0.495, 0], [0.088, 0.08, 0.09]), JACKET, 0.045);
  const opening = 0.076 + Math.max(0, 0.4 - y) * 0.05;
  coat.cut(Math.max(Math.abs(x) - opening, 0.03 - z), 0.016);
  return opening;
}

// A sleeve from the shoulder to the elbow: full over the bicep, rolled up at the elbow.
function sleeve(x: number, y: number, z: number, shoulder: V, elbow: V, into: Lump) {
  // An even sleeve, hanging close to the body; only a hint of the bicep under the cloth.
  into.add(rod(x, y, z, shoulder, elbow, 0.074, 0.07), JACKET, 0.05);
  into.add(egg(x, y, z, mix(shoulder, elbow, 0.45), [0.077, 0.09, 0.078]), JACKET, 0.03);
  into.add(rod(x, y, z, mix(elbow, shoulder, 0.15), mix(elbow, shoulder, 0.02), 0.077), SEAM, 0.01, 0.003);
}

const hand = new Lump();

// A hand flat on the ground: a broad palm, four fingers lying together and reaching forward, a thumb on the inside.
// `forward` is the way the fingers point, along the ground.
function flatHand(x: number, y: number, z: number, at: V, forward: V, side: number, into: Lump) {
  const f = unit(forward);
  const across: V = [f[2] * side, 0, -f[0] * side];
  hand.reset().add(egg(x, y, z, add(at, [0, 0.008, 0]), [0.064, 0.036, 0.064]), SKIN, 0.02);
  for (let finger = 0; finger < 4; finger++) {
    const offset = (finger - 1.5) * 0.024;
    const root = add(add(at, scale(across, offset)), add(scale(f, 0.03), [0, 0.006, 0]));
    const tip = add(add(at, scale(across, offset)), add(scale(f, 0.088 - Math.abs(finger - 1.3) * 0.008), [0, -0.008, 0]));
    hand.add(rod(x, y, z, root, tip, 0.0175, 0.0158), SKIN, 0.012);
  }
  const thumbRoot = add(at, add(scale(across, -0.046), scale(f, 0.004)));
  hand.add(rod(x, y, z, thumbRoot, add(at, add(scale(across, -0.07), add(scale(f, 0.05), [0, -0.006, 0]))), 0.019, 0.016), SKIN, 0.012);
  into.add(hand.d, SKIN, 0.008, 0.003);
}

// A hand hanging from the wrist: palm towards the body, fingers together and slightly curled.
function hangingHand(x: number, y: number, z: number, wrist: V, side: number, into: Lump) {
  hand.reset().add(egg(x, y, z, add(wrist, [0, -0.06, 0.004]), [0.036, 0.064, 0.06]), SKIN, 0.02);
  for (let finger = 0; finger < 4; finger++) {
    const fz = (finger - 1.5) * 0.024;
    hand.add(rod(x, y, z, add(wrist, [0, -0.09, fz]), add(wrist, [-side * 0.012, -0.14 + Math.abs(finger - 1.3) * 0.01, fz + 0.006]), 0.016, 0.014), SKIN, 0.009);
  }
  hand.add(rod(x, y, z, add(wrist, [-side * 0.03, -0.05, 0.04]), add(wrist, [-side * 0.04, -0.1, 0.05]), 0.018, 0.015), SKIN, 0.012);
  into.add(hand.d, SKIN, 0.008, 0.003);
}

// A sole seen from the side is a slab `half` thick around height `at`; seen from below it is the outline of a foot:
// a rounded heel, widening to a rounded toe. `inset` pulls the outline in a little.
function sole(u: number, v: number, w: number, L: number, at: number, half: number, inset: number) {
  const heel = -0.06;
  const toe = L + 0.035;
  const t = Math.min(1, Math.max(0, (u - heel) / (toe - heel)));
  const radius = 0.058 + 0.012 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) + inset;
  const outline = Math.hypot(u - (heel + (toe - heel) * t), w) - radius;
  const edge = 0.008;
  const qa = outline + edge;
  const qb = Math.abs(v - at) - half + edge;
  return Math.hypot(Math.max(qa, 0), Math.max(qb, 0)) + Math.min(Math.max(qa, qb), 0) - edge;
}

// A trainer on the end of a shin, modelled in the foot's own frame (u forward from the ankle, v up, w across):
// a padded heel, a low rounded toe box, a thick midsole with a thin gum outsole under it, laces down the middle
// and an overlay along the side.
function shoe(x: number, y: number, z: number, knee: V, ankle: V, toe: V, into: Lump) {
  const forward = unit(sub(toe, ankle));
  const shin = sub(ankle, knee);
  const up = scale(unit(sub(shin, scale(forward, dot(shin, forward)))), -1);
  const across: V = [forward[1] * up[2] - forward[2] * up[1], forward[2] * up[0] - forward[0] * up[2], forward[0] * up[1] - forward[1] * up[0]];
  const p = sub([x, y, z], ankle);
  const u = dot(p, forward);
  const v = dot(p, up);
  const w = dot(p, across);
  const L = Math.hypot(...sub(toe, ankle));

  hand.reset();
  hand.add(egg(u, v, w, [-0.02, -0.036, 0], [0.07, 0.064, 0.066]), SHOE, 0.02);
  hand.add(rod(u, v, w, [-0.01, -0.04, 0], [L - 0.02, -0.056, 0], 0.064, 0.058), SHOE, 0.04);
  hand.add(egg(u, v, w, [L - 0.005, -0.06, 0], [0.074, 0.048, 0.067]), SHOE, 0.035);
  // Midsole, a little wider than the upper, then the outsole: both follow the outline of a foot seen from below,
  // round at the heel and round at the toe, with soft edges.
  hand.add(sole(u, v, w, L, -0.094, 0.017, 0.0), SOLE_WHITE, 0.01, 0.0025);
  hand.add(sole(u, v, w, L, -0.113, 0.009, -0.003), SOLE, 0.004, 0.0015);
  into.add(hand.d, [hand.r, hand.g, hand.b], 0.004, 0.003);

  // Paint is only worth working out on the upper.
  if (hand.d < 0.004 && v > -0.078 && into.d >= hand.d - 0.001) {
    // Laces: short bars across the top, from the toe box up to the collar.
    const top = v > -0.01 + (u / L) * -0.03 && Math.abs(w) < 0.026 && u > 0.02 && u < L - 0.03;
    if (top && Math.sin(u * 180) > 0.2) into.paint(LACE, 0.9);
    // A curved overlay stripe along both sides.
    const line = -0.06 + (u / L) * 0.012 + Math.sin((u / L) * Math.PI) * 0.016;
    if (Math.abs(w) > 0.038 && u > -0.02 && u < L) into.paint(SHOE_TRIM, (1 - smooth(0.004, 0.008, Math.abs(v - line))) * 0.9);
  }
}

// A trainer as a mesh of its own, moulded finer than the clay around it so its sole and seams stay crisp.
function trainer(keep: Keep, material: THREE.Material, knee: V, ankle: V, toe: V) {
  const field = (x: number, y: number, z: number, color?: number[]) => {
    main.reset();
    shoe(x, y, z, knee, ankle, toe, main);
    if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
    return main.d;
  };
  const reach = 0.16;
  const from = [0, 1, 2].map((k) => Math.min(ankle[k], toe[k]) - reach);
  const to = [0, 1, 2].map((k) => Math.max(ankle[k], toe[k]) + reach);
  const mesh = new THREE.Mesh(keep(mould(field, from, to, 0.0045)), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Loose jeans from hip to ankle: straight and roomy, not hugging the leg, with a turned-up hem.
function jeans(x: number, y: number, z: number, hip: V, knee: V, ankle: V, into: Lump) {
  into.add(rod(x, y, z, hip, knee, 0.104, 0.097), JEANS, 0.03);
  into.add(rod(x, y, z, knee, ankle, 0.095, 0.092), JEANS, 0.035);
  into.add(rod(x, y, z, mix(knee, ankle, 0.84), ankle, 0.097), DENIM_SEAM, 0.006, 0.003);
}

// A forearm from elbow to wrist as a smooth turned shape: thick below the elbow, tapering to the wrist.
function forearm(keep: Keep, from: V, to: V, material: THREE.Material) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const length = a.distanceTo(b);
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const swell = 0.058 + 0.013 * Math.sin(Math.min(1, t / 0.7) * Math.PI) - 0.008 * t;
    const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 12)));
    profile.push(new THREE.Vector2(swell * cap, (t - 0.5) * (length + 0.06)));
  }
  const arm = new THREE.Mesh(keep(new THREE.LatheGeometry(profile, 48)), material);
  arm.position.copy(a).add(b).multiplyScalar(0.5);
  arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  arm.castShadow = arm.receiveShadow = true;
  return arm;
}

function materials(keep: Keep) {
  const ink = tattooTexture(SKIN_HEX);
  ink.wrapS = THREE.RepeatWrapping;
  ink.repeat.set(2, 1);
  return {
    clay: keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 })),
    skin: keep(new THREE.MeshStandardMaterial({ color: SKIN_HEX, roughness: 0.66 })),
    inked: keep(new THREE.MeshStandardMaterial({ map: keep(ink), roughness: 0.66 })),
  };
}

// ---------- The figure on the summit ----------

// The arms hang close to the body, a little bent, down to the hands on the rock beside his hips.
const SHOULDER: V[] = [
  [-0.235, 0.505, 0],
  [0.235, 0.505, 0],
];
const ELBOW: V[] = [
  [-0.268, 0.295, -0.015],
  [0.272, 0.295, -0.045],
];
// His hands rest on the rock either side of him, as if holding on to it; the left one a little further back.
const WRIST: V[] = [
  [-0.28, 0.085, 0.005],
  [0.284, 0.085, -0.04],
];
const HAND: V[] = [
  [-0.285, 0.036, 0.022],
  [0.289, 0.036, -0.022],
];
const HIP: V[] = [
  [-0.09, 0.09, 0.04],
  [0.09, 0.09, 0.04],
];
// Both legs rest on the rock and go down over its edge, a little apart.
const KNEE: V[] = [
  [-0.102, 0.085, 0.3],
  [0.102, 0.085, 0.3],
];
const ANKLE: V[] = [
  [-0.112, -0.12, 0.37],
  [0.112, -0.12, 0.37],
];
const TOE: V[] = [
  [-0.12, -0.16, 0.52],
  [0.12, -0.16, 0.52],
];

const main = new Lump();
const part = new Lump();

const seated = (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  const opening = trunk(x, y, z, main);
  main.add(coat.d, [coat.r, coat.g, coat.b], 0.004, 0.003);
  main.add(block(x, y, z, [0, 0.1, 0.005], [0.16, 0.09, 0.1], 0.078), JEANS, 0.02, 0.004);
  for (let i = 0; i < 2; i++) {
    part.reset();
    jeans(x, y, z, HIP[i], KNEE[i], ANKLE[i], part);
    main.add(part.d, [part.r, part.g, part.b], 0.03, 0.003);
  }
  if (color) {
    // The jacket is stitched down both sides of the opening and round the hem.
    if (coat.d < 0.004 && z > 0.02 && main.g === coat.g) {
      main.paint(SEAM, (1 - smooth(0.003, 0.009, Math.abs(Math.abs(x) - opening - 0.016))) * 0.85);
      main.paint(SEAM, (1 - smooth(0.003, 0.009, Math.abs(y - 0.142))) * 0.85);
    }
    color[0] = main.r;
    color[1] = main.g;
    color[2] = main.b;
  }
  return main.d;
};

// Where the head sits: the neck shows a little between it and the collar.
const NECK = 0.56;
const HEAD_RISE = HH + 0.05;

// A seated arm, moulded about its own joints: the sleeve about the shoulder, the hand about the wrist.
const seatedSleeve = (i: number) => (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  sleeve(x, y, z, [0, 0, 0], sub(ELBOW[i], SHOULDER[i]), main);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};
const seatedHand = (i: number) => (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  flatHand(x, y, z, sub(HAND[i], WRIST[i]), [i ? 0.15 : -0.15, 0, 1], i ? 1 : -1, main);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};

// The wave, at its height: the upper arm out to the side at shoulder height, the forearm straight up beside the
// head, clear of it, the palm out. (The head is a Funko's, wider than the shoulders: an arm raised any higher
// goes into it.)
export const WAVE_SHOULDER = 1.55;
export const WAVE_ELBOW = 1.3;
export const WAVE_HAND = new THREE.Euler(Math.PI / 2, Math.PI, 0, "YXZ");

// Builds the hero figure. `head` is its own group, hinged at the neck, so it can turn; `torso` is everything else.
// Each arm hangs from a shoulder joint, with an elbow and a wrist below it, so the left one can wave.
export function buildSeatedFigure(keep: Keep) {
  const { clay, skin, inked } = materials(keep);
  const clayMesh = new THREE.Mesh(keep(mould(seated, [-0.4, -0.36, -0.16], [0.4, 0.68, 0.7], 0.0088)), clay);
  clayMesh.castShadow = clayMesh.receiveShadow = true;
  const print = shirtPrint(keep);
  print.position.set(0, 0.43, 0.0905);
  const torso = new THREE.Group();
  torso.add(clayMesh, print);

  const piece = (field: (x: number, y: number, z: number, color?: number[]) => number, from: V, to: V) => {
    const item = new THREE.Mesh(keep(mould(field, from, to, 0.0098)), clay);
    item.castShadow = item.receiveShadow = true;
    return item;
  };
  const at = (position: V, ...children: THREE.Object3D[]) => {
    const group = new THREE.Group();
    group.position.set(...position);
    group.add(...children);
    return group;
  };
  const arms = [0, 1].map((i) => {
    const hand = at(sub(WRIST[i], ELBOW[i]), piece(seatedHand(i), [-0.14, -0.11, -0.12], [0.14, 0.06, 0.16]));
    // A ball in the joint, so the elbow bends round instead of showing a gap between sleeve and forearm.
    const ball = new THREE.Mesh(keep(new THREE.SphereGeometry(0.066, 32, 24)), skin);
    ball.castShadow = true;
    const elbow = at(sub(ELBOW[i], SHOULDER[i]), ball, forearm(keep, [0, 0, 0], sub(WRIST[i], ELBOW[i]), i ? inked : skin), hand);
    const shoulder = at(SHOULDER[i], piece(seatedSleeve(i), [-0.14, -0.33, -0.15], [0.16, 0.12, 0.14]), elbow);
    torso.add(shoulder);
    return { shoulder, elbow, hand };
  });

  torso.add(...[0, 1].map((i) => trainer(keep, clay, KNEE[i], ANKLE[i], TOE[i])));

  const face = buildHead(keep);
  face.position.set(0, HEAD_RISE, 0.015);
  const headGroup = new THREE.Group();
  headGroup.position.set(0, NECK, 0);
  headGroup.add(face);

  const figure = new THREE.Group();
  figure.add(torso, headGroup);
  return { figure, torso, head: headGroup, neck: NECK, arms };
}

// ---------- The figure on the trail ----------

// Every moving part is moulded on its own about its joint, so the walk only has to turn the joints.
// The hips are at FUNKO.hipHeight; the seated trunk is lifted by LIFT to stand on them.
const { thigh: THIGH, shin: SHIN, hipHeight: HIP_HEIGHT, hipWidth: HIP_WIDTH } = FUNKO;
const LIFT = HIP_HEIGHT - 0.09;

const torsoField = (x: number, y: number, z: number, color?: number[]) => {
  const sy = y - LIFT;
  main.reset();
  trunk(x, sy, z, main);
  main.add(coat.d, [coat.r, coat.g, coat.b], 0.004, 0.003);
  main.add(block(x, sy, z, [0, 0.1, 0.005], [0.16, 0.09, 0.1], 0.078), JEANS, 0.02, 0.004);
  // The pack: a soft sack on his back with a lid pocket, a rolled mat on top and straps over the shoulders.
  main.add(block(x, sy, z, [0, 0.36, -0.205], [0.15, 0.19, 0.085], 0.07), PACK, 0.02, 0.004);
  main.add(block(x, sy, z, [0, 0.25, -0.29], [0.1, 0.07, 0.03], 0.025), PACK_DARK, 0.01, 0.003);
  main.add(rod(x, sy, z, [-0.17, 0.585, -0.2], [0.17, 0.585, -0.2], 0.05), MAT, 0.008, 0.003);
  for (const s of [-1, 1]) {
    // Over the shoulder and down the front of the jacket, lying on it.
    main.add(rod(x, sy, z, [s * 0.1, 0.56, -0.13], [s * 0.1, 0.61, 0.0], 0.02), PACK, 0.008, 0.003);
    main.add(rod(x, sy, z, [s * 0.1, 0.61, 0.0], [s * 0.106, 0.52, 0.112], 0.019), PACK, 0.008, 0.003);
    main.add(rod(x, sy, z, [s * 0.106, 0.52, 0.112], [s * 0.112, 0.28, 0.114], 0.018), PACK, 0.008, 0.003);
  }
  if (color) {
    color[0] = main.r;
    color[1] = main.g;
    color[2] = main.b;
  }
  return main.d;
};

// Parts moulded about their own joint: the joint is at the origin and the part hangs down -y.
const upperArmField = (side: number) => (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  sleeve(x, y, z, [0, 0, 0], [side * 0.012, -0.18, 0], main);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};
const handField = (side: number) => (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  hangingHand(x, y, z, [0, 0, 0], side, main);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};
const thighField = (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  main.add(rod(x, y, z, [0, 0.02, 0], [0, -THIGH, 0], 0.097, 0.092), JEANS, 0.03);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};
const shinField = (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  main.add(rod(x, y, z, [0, 0.02, 0], [0, -SHIN + 0.02, 0], 0.09, 0.088), JEANS, 0.03);
  main.add(rod(x, y, z, [0, -SHIN + 0.055, 0], [0, -SHIN + 0.02, 0], 0.092), DENIM_SEAM, 0.006, 0.003);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};
const footField = (x: number, y: number, z: number, color?: number[]) => {
  main.reset();
  shoe(x, y, z, [0, 0.2, -0.02], [0, -0.005, -0.02], [0, -0.03, 0.13], main);
  if (color) [color[0], color[1], color[2]] = [main.r, main.g, main.b];
  return main.d;
};

// Builds the walking figure, with the joints the walk turns: hips, knees, ankles, shoulders, elbows, and the head.
export function buildWalkingFigure(keep: Keep) {
  const { clay, skin, inked } = materials(keep);
  const CELL = 0.011;
  const part = (field: (x: number, y: number, z: number, color?: number[]) => number, from: V, to: V, cell = CELL) => {
    const item = new THREE.Mesh(keep(mould(field, from, to, cell)), clay);
    item.castShadow = item.receiveShadow = true;
    return item;
  };
  const joint = (x: number, y: number, z: number, ...children: THREE.Object3D[]) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.add(...children);
    return group;
  };

  const torso = part(torsoField, [-0.3, LIFT - 0.02, -0.33], [0.3, LIFT + 0.72, 0.16]);
  const print = shirtPrint(keep);
  print.position.set(0, LIFT + 0.43, 0.0905);
  // The upper body turns about the hips as one piece.
  const upperParts = joint(0, -HIP_HEIGHT, 0, torso, print);
  const upper = joint(0, HIP_HEIGHT, 0, upperParts);

  const arms = [-1, 1].map((side) => {
    const handMesh = part(handField(side), [-0.08, -0.2, -0.1], [0.08, 0.03, 0.1]);
    handMesh.position.y = -0.16;
    const fore = forearm(keep, [0, 0, 0], [0, -0.16, 0], side > 0 ? inked : skin);
    const elbow = joint(side * 0.012, -0.18, 0, fore, handMesh);
    const shoulder = joint(side * 0.235, LIFT + 0.5, 0, part(upperArmField(side), [-0.12, -0.3, -0.12], [0.12, 0.12, 0.12]), elbow);
    shoulder.rotation.z = side * 0.08;
    upperParts.add(shoulder);
    return { shoulder, elbow };
  });

  const legs = [-1, 1].map((side) => {
    const ankle = joint(0, -SHIN, 0, part(footField, [-0.1, -0.15, -0.17], [0.1, 0.08, 0.24], 0.0055));
    const knee = joint(0, -THIGH, 0, part(shinField, [-0.11, -SHIN - 0.1, -0.11], [0.11, 0.13, 0.11]), ankle);
    const hip = joint(side * HIP_WIDTH, HIP_HEIGHT, 0, part(thighField, [-0.12, -THIGH - 0.12, -0.12], [0.12, 0.14, 0.12]), knee);
    return { hip, knee, ankle, side };
  });

  const face = buildHead(keep, { worn: true, cell: 0.0095 });
  face.position.set(0, HEAD_RISE, 0.015);
  const head = joint(0, LIFT + NECK, 0, face);
  upperParts.add(head);

  const figure = new THREE.Group();
  figure.add(upper, ...legs.map((leg) => leg.hip));
  return { figure, upper, head, legs, arms };
}
