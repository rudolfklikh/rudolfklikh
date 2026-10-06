// Mountain silhouettes for the hero and the section dividers, drawn as SVG paths.
// Integer-seeded, so the prerendered HTML and the browser draw exactly the same ridges.

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Ridge = {
  // The filled silhouette, closed along the bottom edge.
  body: string;
  // Snow on the peaks that reach high enough.
  snow: string[];
  // Every summit of the ridge line, left to right: somewhere for an animal to stand.
  summits: [number, number][];
};

type RidgeOptions = {
  seed: number;
  width: number;
  height: number;
  // Where the ridge line sits (px from the top) and how far the peaks rise above it.
  base: number;
  rise: number;
  // Roughly how many peaks fit across the width.
  peaks: number;
  // Peaks higher than this share of `rise` get a snow cap; 1 or more means no snow.
  snowline?: number;
};

export function ridge({ seed, width, height, base, rise, peaks, snowline = 2 }: RidgeOptions): Ridge {
  const random = seeded(seed);
  const round = (n: number) => Math.round(n * 10) / 10;
  // Big shapes first: one height per peak, joined by straight flanks with a kink or two on the way.
  const points: [number, number][] = [];
  const steps = peaks * 2;
  const tops: number[] = [];
  const summits: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width + (i > 0 && i < steps ? (random() - 0.5) * (width / steps) * 0.5 : 0);
    const peak = i % 2 === 1;
    const level = peak ? 0.45 + random() * 0.55 : random() * 0.3;
    if (i > 0) {
      const [px, py] = points[points.length - 1];
      const y = base - level * rise;
      const mx = px + (x - px) * (0.35 + random() * 0.3);
      const my = py + (y - py) * (0.35 + random() * 0.3) + (random() - 0.5) * rise * 0.12;
      points.push([round(mx), round(my)]);
    }
    points.push([round(x), round(base - level * rise)]);
    if (peak) summits.push(points[points.length - 1]);
    if (peak && level > snowline) tops.push(points.length - 1);
  }

  const body = `M0,${height} L${points.map(([x, y]) => `${x},${y}`).join(" L")} L${width},${height} Z`;

  // A cap runs a third of the way down both flanks and ends in a jagged lower edge.
  const snow = tops.map((i) => {
    const [x, y] = points[i];
    const [lx, ly] = points[i - 1];
    const [rx, ry] = points[i + 1];
    const reach = 0.5 + random() * 0.2;
    const ax = x + (lx - x) * reach;
    const ay = y + (ly - y) * reach;
    const bx = x + (rx - x) * reach;
    const by = y + (ry - y) * reach;
    const span = bx - ax;
    const low = Math.max(ay, by);
    const teeth = [0.22, 0.4, 0.6, 0.8].map((t, n) => {
      const ty = ay + (by - ay) * t + (n % 2 === 0 ? -(low - y) * 0.42 : (low - y) * 0.12);
      return `${round(ax + span * t)},${round(ty)}`;
    });
    return `M${x},${y} L${round(ax)},${round(ay)} L${teeth.join(" L")} L${round(bx)},${round(by)} Z`;
  });

  return { body, snow, summits };
}
