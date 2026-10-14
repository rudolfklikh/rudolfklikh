// Mountain silhouettes for the hero, drawn the way a range looks from a valley: big shapes first, detail last.
// Every mountain is a hump with concave flanks and its own lean; neighbours merge through soft saddles. Rock
// shows only near the tops, where the line gets broken and craggy, while the lower slopes stay smooth. Forested
// hills get a fringe of tiny conifers along their edge instead of rock.
// Integer-seeded, so the prerendered HTML and the browser draw exactly the same mountains.

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1D value noise in [-1, 1], summed over octaves: big bends first, then ever finer breaks.
function noise(seed: number) {
  const random = seeded(seed);
  const table = Array.from({ length: 512 }, () => random() * 2 - 1);
  const at = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return table[i & 511] * (1 - s) + table[(i + 1) & 511] * s;
  };
  return (x: number, octaves: number) => {
    let sum = 0;
    let amplitude = 1;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += at(x * 2 ** o + o * 31.7) * amplitude;
      total += amplitude;
      amplitude *= 0.5;
    }
    return sum / total;
  };
}

export type Peak = {
  // Where it stands (share of the width), how high (share of `rise`) and how wide its base is (share of the width).
  at: number;
  height: number;
  width: number;
  // Leans it: below 0 the left flank is the long one, above 0 the right one.
  lean?: number;
};

type RangeOptions = {
  seed: number;
  width: number;
  height: number;
  // The line the range stands on (px from the top) and how far its highest peak can rise above it.
  base: number;
  rise: number;
  peaks: Peak[];
  // How broken the rock is near the tops, as a share of `rise`. Lower slopes are always smooth.
  rugged?: number;
  // How tall the conifers along the edge are, in px; 0 for bare rock.
  forest?: number;
  // How far apart the samples are, in px.
  step?: number;
};

export function range({ seed, width, height, base, rise, peaks, rugged = 0, forest = 0, step = 3 }: RangeOptions): string {
  const rock = noise(seed);
  const random = seeded(seed + 7);
  // The ground between the mountains: low, slow undulation.
  const floor = (x: number) => 0.06 + 0.05 * rock(x / 260, 2);

  // How high the land stands at x, as a share of `rise`.
  function level(x: number) {
    const u = x / width;
    // Soft maximum of the humps: where two meet, the saddle sags gently instead of forming a sharp V.
    let sum = Math.exp(floor(x) * 9);
    for (const peak of peaks) {
      const lean = peak.lean ?? 0;
      const half = (peak.width / 2) * (u < peak.at ? 1 - lean : 1 + lean);
      const d = Math.abs(u - peak.at) / half;
      if (d >= 1) continue;
      // Broad shoulders up top, concave flanks below. Minus one, so a hump fades in from nothing at its edge.
      sum += Math.exp(peak.height * (1 - d ** 1.5) ** 2.2 * 9) - 1;
    }
    const smooth = Math.log(sum) / 9;
    if (!rugged) return smooth;
    // Rock breaks the line in proportion to how high it is: buttresses and gullies on the big faces, crags along
    // the top, smooth foothills. Ridged noise (0.5 - |n|) gives the sharp crests rock has.
    const high = Math.max(0, smooth - 0.15);
    return smooth + rugged * high * (rock(x / 170, 3) * 1.6 + (0.45 - Math.abs(rock(x / 42, 4))) * 1.5 + rock(x / 12, 2) * 0.35);
  }

  const points: [number, number][] = [];
  if (forest) {
    // Conifers along the edge, each its own width and height, now and then a gap: the gaps and the tips in turn.
    for (let x = 0; x <= width; ) {
      const w = 4 + random() * 5;
      const h = random() < 0.12 ? 0.15 : 0.35 + random() * 0.65;
      points.push([x, base - level(x) * rise]);
      const tip = Math.min(width, x + w / 2);
      points.push([tip, base - level(tip) * rise - forest * h]);
      x += w;
    }
    points.push([width, base - level(width) * rise]);
  } else {
    for (let x = 0; x <= width + step; x += step) points.push([Math.min(x, width), base - level(Math.min(x, width)) * rise]);
  }
  const round = (n: number) => Math.round(n * 10) / 10;
  return `M0,${height} L${points.map(([x, y]) => `${round(x)},${round(y)}`).join(" L")} L${width},${height} Z`;
}
