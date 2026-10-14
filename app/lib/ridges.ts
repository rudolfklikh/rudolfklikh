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
  // One massif standing above the rest: where its centre is (share of the width), how wide it is (share of the
  // width) and how much it lifts the ridge there (share of `rise`).
  massif?: { at: number; span: number; lift: number };
  // Let the ridge come down to its base at both ends, so it can stand free without anything around it.
  taper?: boolean;
};

// A ridge line built the way real ones look from afar: a few main summits and saddles at uneven spacing and
// heights, then midpoint displacement between them, each level adding smaller, rougher detail. The result has
// asymmetric flanks, shoulders and rocky steps, never the smooth curve of a chart.
export function ridge({ seed, width, height, base, rise, peaks, snowline = 2, massif, taper }: RidgeOptions): Ridge {
  const random = seeded(seed);
  // Anchors: summit, saddle, summit... across the width, jittered in place and height.
  const anchors: [number, number][] = [];
  const count = peaks * 2;
  for (let i = 0; i <= count; i++) {
    const x = (i / count) * width + (i > 0 && i < count ? (random() - 0.5) * (width / count) * 0.7 : 0);
    const summit = i % 2 === 1;
    let level = summit ? 0.5 + random() * 0.5 : 0.08 + random() * 0.3;
    if (massif) level += massif.lift * Math.exp(-(((x / width - massif.at) / massif.span) ** 2) * 3);
    if (taper) level *= Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x / width))), 0.7);
    anchors.push([x, base - level * rise]);
  }
  // Midpoint displacement: split every segment, nudge the middle up or down, halve the nudge, repeat.
  let line = anchors;
  let amplitude = rise * 0.22;
  for (let level = 0; level < 6; level++) {
    const next: [number, number][] = [line[0]];
    for (let k = 1; k < line.length; k++) {
      const [ax, ay] = line[k - 1];
      const [bx, by] = line[k];
      const mx = (ax + bx) / 2 + (random() - 0.5) * (bx - ax) * 0.25;
      next.push([mx, (ay + by) / 2 + (random() - 0.5) * amplitude], [bx, by]);
    }
    line = next;
    amplitude *= 0.52;
  }
  const points = line.map(([x, y]) => {
    // Tapered ends run down to the base exactly, whatever the detail added on the way.
    const end = taper ? Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x / width))), 0.35) : 1;
    return [x, Math.min(base + rise * 0.1, base - (base - y) * end)] as [number, number];
  });
  const round = (n: number) => Math.round(n * 10) / 10;
  const body = `M0,${height} L${points.map(([x, y]) => `${round(x)},${round(y)}`).join(" L")} L${width},${height} Z`;

  // Summits: the highest point of every rise, left to right.
  const summits: [number, number][] = [];
  // Only the main ones: the highest point within half a summit's spacing on either side.
  const reach = Math.max(2, Math.round(points.length / (peaks * 4)));
  for (let i = 1; i < points.length - 1; i++) {
    const y = points[i][1];
    let highest = true;
    for (let k = Math.max(0, i - reach); k <= Math.min(points.length - 1, i + reach) && highest; k++) if (k !== i && points[k][1] <= y) highest = false;
    if (highest) summits.push(points[i]);
  }

  // Snow on the summits high enough for it: it follows the ridge down both flanks and ends in a ragged line.
  const snow: string[] = [];
  const top = Math.min(...points.map(([, y]) => y));
  for (const [sx, sy] of summits) {
    const height01 = (base - sy) / rise;
    if (height01 < snowline * 0.78) continue;
    const depth = rise * (0.09 + (height01 - snowline * 0.78) * 0.45);
    const centre = points.findIndex(([x]) => x === sx);
    let left = centre;
    let right = centre;
    while (left > 0 && points[left - 1][1] < sy + depth) left--;
    while (right < points.length - 1 && points[right + 1][1] < sy + depth) right++;
    if (right - left < 2) continue;
    const ridgeEdge = points.slice(left, right + 1);
    const lower = ridgeEdge
      .slice()
      .reverse()
      .map(([x, y]) => {
        // A snowline that wanders: long tongues down the gullies, shorter ones on the ribs.
        const wander = 0.72 + 0.2 * Math.sin(x * 0.07 + seed) + 0.1 * Math.sin(x * 0.19 + seed * 2);
        return [x, Math.max(y + 1.5, sy + depth * wander)] as [number, number];
      });
    snow.push(`M${[...ridgeEdge, ...lower].map(([x, y]) => `${round(x)},${round(y)}`).join(" L")} Z`);
  }
  void top;
  return { body, snow, summits };
}
