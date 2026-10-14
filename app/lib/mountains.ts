// Mountain silhouettes for the hero: smooth, calm shapes, the way a range looks from far away in clear air.
// Every mountain has a softly rounded summit and long concave flanks that sweep down into the valley; neighbours
// meet in gentle saddles. A slow wave adds shoulders, so no two slopes are the same, but nothing is jagged.
// Integer-seeded, so the prerendered HTML and the browser draw exactly the same mountains.

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1D value noise in [-1, 1], two octaves: only long, slow bends.
function wave(seed: number) {
  const random = seeded(seed);
  const table = Array.from({ length: 256 }, () => random() * 2 - 1);
  const at = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * f * (f * (f * 6 - 15) + 10);
    return table[i & 255] * (1 - s) + table[(i + 1) & 255] * s;
  };
  return (x: number) => (at(x) * 2 + at(x * 2.3 + 17)) / 3;
}

export type Peak = {
  // Where it stands (share of the width), how high (share of `rise`) and how far its flanks spread (share of the
  // width: about where it has come down to a third of its height).
  at: number;
  height: number;
  spread: number;
  // Leans it: below 0 the left flank is the long one, above 0 the right one.
  lean?: number;
  // How round the summit is: 0 is a point, 0.3 a broad dome. Defaults to 0.12.
  round?: number;
};

type RangeOptions = {
  seed: number;
  width: number;
  height: number;
  // The line the range stands on (px from the top) and how far a peak of height 1 rises above it.
  base: number;
  rise: number;
  peaks: Peak[];
  // How much the slow wave shapes the slopes, as a share of `rise`.
  wander?: number;
  // Above this height (share of `rise`) the mountain wears snow.
  snowline?: number;
};

export type Range = {
  // The filled silhouette, closed along the bottom edge.
  body: string;
  // A soft cap of snow on whatever rises above the snowline.
  snow: string[];
};

export function range({ seed, width, height, base, rise, peaks, wander = 0.05, snowline }: RangeOptions): Range {
  const slow = wave(seed);
  const level = (x: number) => {
    const u = x / width;
    // Soft maximum of the mountains, so saddles sag gently instead of meeting in a V.
    let sum = Math.exp(0.04 * 12);
    for (const peak of peaks) {
      const lean = peak.lean ?? 0;
      const spread = peak.spread * (u < peak.at ? 1 - lean : 1 + lean);
      const round = peak.round ?? 0.12;
      const d = (u - peak.at) / spread;
      // exp(-|d|) gives the concave flanks of a real mountain; the hypot rounds off its very top.
      const shape = Math.exp(-(Math.hypot(d, round) - round) * 1.1);
      sum += Math.exp(peak.height * shape * 12);
    }
    const smooth = Math.log(sum) / 12;
    return smooth + wander * slow(x / 190) * Math.min(1, smooth * 2);
  };

  const round = (n: number) => Math.round(n * 10) / 10;
  const line: [number, number, number][] = [];
  for (let x = 0; x <= width; x += 4) {
    const l = level(x);
    line.push([x, base - l * rise, l]);
  }
  const body = `M0,${height} L${line.map(([x, y]) => `${x},${round(y)}`).join(" L")} L${width},${height} Z`;

  // Snow: from the ridge line down to the snowline, which wanders a little up and down the slopes.
  const snow: string[] = [];
  if (snowline !== undefined) {
    let run: [number, number, number][] = [];
    const close = () => {
      if (run.length > 2) {
        const lower = run
          .slice()
          .reverse()
          .map(([x, y]) => [x, Math.max(y + 1, base - snowline * rise + rise * 0.035 * slow(x / 14 + 9))] as const);
        snow.push(`M${[...run, ...lower].map(([x, y]) => `${x},${round(y)}`).join(" L")} Z`);
      }
      run = [];
    };
    for (const point of line) {
      if (point[2] > snowline) run.push(point);
      else close();
    }
    close();
  }
  return { body, snow };
}
