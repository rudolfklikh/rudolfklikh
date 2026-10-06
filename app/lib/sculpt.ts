import * as THREE from "three";

// Clay modelling. A shape is described as a field: for any point in space, how far it is from the surface
// (negative inside). Simple solids are blended into each other with a soft union, so an arm grows out of a
// shoulder instead of being stuck onto it, and the surface where the field is zero is turned into one smooth mesh.

// A field also says what colour the clay is at a point, when `color` is given (linear r, g, b).
export type Field = (x: number, y: number, z: number, color?: number[]) => number;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// ---------- Solids ----------

// A rod from a to b with round ends; its thickness runs from ra at a to rb at b.
export function rod(x: number, y: number, z: number, a: number[], b: number[], ra: number, rb = ra) {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const h = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
}

// An egg: a ball stretched to the radii r along the axes, centred on c.
export function egg(x: number, y: number, z: number, c: number[], r: number[]) {
  const px = x - c[0];
  const py = y - c[1];
  const pz = z - c[2];
  const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 === 0 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
}

// A block with half-sizes `half` centred on c, its edges rounded by `radius`.
export function block(x: number, y: number, z: number, c: number[], half: number[], radius: number) {
  const qx = Math.abs(x - c[0]) - (half[0] - radius);
  const qy = Math.abs(y - c[1]) - (half[1] - radius);
  const qz = Math.abs(z - c[2]) - (half[2] - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - radius;
}

// ---------- Blending ----------

// A lump of clay being built up: the distance so far, and the colour of whatever is nearest.
export class Lump {
  d = 1e9;
  r = 0;
  g = 0;
  b = 0;

  reset() {
    this.d = 1e9;
    return this;
  }

  // Works more clay in. `soft` is how wide the fillet between the two is; colours meet in a much narrower band
  // (`edge`), so shapes flow into each other while a sleeve still ends where it ends.
  add(d: number, color: number[], soft: number, edge = 0.007) {
    if (this.d > 1e8) {
      this.d = d;
      [this.r, this.g, this.b] = color;
      return this;
    }
    const h = clamp01(0.5 + (0.5 * (this.d - d)) / soft);
    const c = clamp01(0.5 + (0.5 * (this.d - d)) / edge);
    this.d = this.d + (d - this.d) * h - soft * h * (1 - h);
    this.r += (color[0] - this.r) * c;
    this.g += (color[1] - this.g) * c;
    this.b += (color[2] - this.b) * c;
    return this;
  }

  // Cuts `d` away from the lump, with a rounded lip `soft` wide.
  cut(d: number, soft: number) {
    const h = clamp01(0.5 - (0.5 * (this.d + d)) / soft);
    this.d = this.d + (-d - this.d) * h + soft * h * (1 - h);
    return this;
  }

  paint(color: number[], amount: number) {
    this.r += (color[0] - this.r) * amount;
    this.g += (color[1] - this.g) * amount;
    this.b += (color[2] - this.b) * amount;
  }
}

export const linear = (hex: string) => new THREE.Color(hex).toArray();

// ---------- Field to mesh ----------

// The eight corners of a grid cell, and the six pyramids it is cut into (they share the diagonal from corner 0 to 6).
const CORNERS = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const PYRAMIDS = [
  [0, 5, 1, 6],
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
];

// Samples the field on a grid of `cell`-sized cubes between two corners and returns its zero surface as a mesh.
// Normals come from the slope of the field itself, not from the triangles, so the result shades as smooth
// as the shape really is, however coarse the grid.
export function mould(field: Field, from: number[], to: number[], cell: number) {
  const nx = Math.ceil((to[0] - from[0]) / cell);
  const ny = Math.ceil((to[1] - from[1]) / cell);
  const nz = Math.ceil((to[2] - from[2]) / cell);
  const sx = nx + 1;
  const sy = ny + 1;
  const values = new Float32Array(sx * sy * (nz + 1));
  for (let k = 0, n = 0; k <= nz; k++) {
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) values[n++] = field(from[0] + i * cell, from[1] + j * cell, from[2] + k * cell);
    }
  }

  const positions: number[] = [];
  const index: number[] = [];
  // One vertex for every grid edge the surface crosses, shared by all the triangles around it.
  const onEdge = new Map<number, number>();
  const total = values.length;
  const vertex = (a: number, b: number) => {
    const key = a < b ? a * total + b : b * total + a;
    const known = onEdge.get(key);
    if (known !== undefined) return known;
    const t = values[a] / (values[a] - values[b]);
    const point = (id: number, axis: number) =>
      axis === 0 ? from[0] + (id % sx) * cell : axis === 1 ? from[1] + (Math.floor(id / sx) % sy) * cell : from[2] + Math.floor(id / (sx * sy)) * cell;
    for (let axis = 0; axis < 3; axis++) positions.push(point(a, axis) + (point(b, axis) - point(a, axis)) * t);
    const made = positions.length / 3 - 1;
    onEdge.set(key, made);
    return made;
  };

  const ids = new Array<number>(8);
  const inside: number[] = [];
  const outside: number[] = [];
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        let below = 0;
        for (let c = 0; c < 8; c++) {
          ids[c] = i + CORNERS[c][0] + sx * (j + CORNERS[c][1] + sy * (k + CORNERS[c][2]));
          if (values[ids[c]] < 0) below++;
        }
        if (below === 0 || below === 8) continue;
        for (const pyramid of PYRAMIDS) {
          inside.length = outside.length = 0;
          for (const corner of pyramid) (values[ids[corner]] < 0 ? inside : outside).push(ids[corner]);
          if (inside.length === 1) index.push(vertex(inside[0], outside[0]), vertex(inside[0], outside[1]), vertex(inside[0], outside[2]));
          else if (inside.length === 3) index.push(vertex(outside[0], inside[0]), vertex(outside[0], inside[1]), vertex(outside[0], inside[2]));
          else if (inside.length === 2) {
            const a = vertex(inside[0], outside[0]);
            const b = vertex(inside[0], outside[1]);
            const c = vertex(inside[1], outside[1]);
            const d = vertex(inside[1], outside[0]);
            index.push(a, b, c, a, c, d);
          }
        }
      }
    }
  }

  const count = positions.length / 3;
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = [0, 0, 0];
  const e = cell * 0.6;
  for (let v = 0; v < count; v++) {
    const [x, y, z] = [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]];
    field(x, y, z, color);
    colors.set(color, v * 3);
    const gx = field(x + e, y, z) - field(x - e, y, z);
    const gy = field(x, y + e, z) - field(x, y - e, z);
    const gz = field(x, y, z + e) - field(x, y, z - e);
    const length = Math.hypot(gx, gy, gz) || 1;
    normals.set([gx / length, gy / length, gz / length], v * 3);
  }
  // Every triangle has to face the way the field slopes.
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a];
    const vy = positions[c + 1] - positions[a + 1];
    const vz = positions[c + 2] - positions[a + 2];
    const facing = (uy * vz - uz * vy) * normals[a] + (uz * vx - ux * vz) * normals[a + 1] + (ux * vy - uy * vx) * normals[a + 2];
    if (facing < 0) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  geometry.computeBoundingSphere();
  return geometry;
}
