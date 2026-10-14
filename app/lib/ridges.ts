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

// A ridge line as mountains really look from afar: sharp summits and rounded valleys (ridged noise), a few big
// shapes with smaller ones on their flanks, and a fine roughness on top so no edge is ever a straight line.
export function ridge({ seed, width, height, base, rise, peaks, snowline = 2 }: RidgeOptions): Ridge {
  const random = seeded(seed);
  // Every octave: a frequency, a phase and a weight. The first sets roughly `peaks` summits across the width.
  const octaves = [
    { f: (peaks * Math.PI) / width, p: random() * 10, w: 0.74 },
    { f: (peaks * 2.1 * Math.PI) / width, p: random() * 10, w: 0.18 },
    { f: (peaks * 4.7 * Math.PI) / width, p: random() * 10, w: 0.06 },
    { f: (peaks * 11 * Math.PI) / width, p: random() * 10, w: 0.02 },
  ];
  // A slow swell under it all, so some summits stand taller than the rest.
  const swell = { f: (Math.PI * 1.3) / width, p: random() * 10 };
  const shape = (x: number) => {
    let h = 0;
    // Each octave is part ridged (a crisp summit) and part a plain swell (a rounded shoulder).
    for (const o of octaves) {
      const wave = Math.sin(x * o.f + o.p);
      h += o.w * (0.7 * Math.pow(1 - Math.abs(wave), 1.25) + 0.3 * (1 - wave * wave));
    }
    return h * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(x * swell.f + swell.p)));
  };

  const step = 6;
  const points: [number, number][] = [];
  for (let x = 0; x <= width + step; x += step) points.push([Math.min(x, width), base - shape(x) * rise]);
  const round = (n: number) => Math.round(n * 10) / 10;
  const body = `M0,${height} L${points.map(([x, y]) => `${round(x)},${round(y)}`).join(" L")} L${width},${height} Z`;

  // Summits: the highest point of every rise, left to right.
  const summits: [number, number][] = [];
  for (let i = 2; i < points.length - 2; i++) {
    const y = points[i][1];
    if (y < points[i - 1][1] && y <= points[i + 1][1] && y < points[i - 2][1] && y <= points[i + 2][1]) summits.push(points[i]);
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
      .map(([x, y], n) => {
        const jag = (n % 3 === 0 ? 0.55 : 0.85) + random() * 0.35;
        return [x, Math.max(y + 1.5, sy + depth * jag)] as [number, number];
      });
    snow.push(`M${[...ridgeEdge, ...lower].map(([x, y]) => `${round(x)},${round(y)}`).join(" L")} Z`);
  }
  void top;
  return { body, snow, summits };
}
