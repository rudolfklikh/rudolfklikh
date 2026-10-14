import { range } from "~/lib/mountains";

const WIDTH = 1440;
const HEIGHT = 560;
// Every layer runs on below the viewBox, down past the foot of the scene, so none has a straight lower edge.
const DEPTH = HEIGHT + 400;

// Far to near, as from a valley in the Tatras: a far jagged range on the left, one big rock massif on the right,
// forested hills in front of them, and the meadow at the bottom. Each layer is lighter at its foot, where the
// valley air sits between it and the next one.
const layers = [
  range({
    seed: 4, width: WIDTH, height: DEPTH, base: 300, rise: 200, rugged: 0.4,
    peaks: [
      { at: 0.05, height: 0.7, width: 0.2 },
      { at: 0.17, height: 0.95, width: 0.2, lean: 0.2 },
      { at: 0.3, height: 0.75, width: 0.18 },
      { at: 0.43, height: 0.85, width: 0.2, lean: -0.2 },
      { at: 0.56, height: 0.55, width: 0.2 },
      { at: 0.95, height: 0.6, width: 0.2 },
    ],
  }),
  range({
    seed: 11, width: WIDTH, height: DEPTH, base: 330, rise: 300, rugged: 0.3,
    peaks: [
      { at: 0.2, height: 0.22, width: 0.4 },
      { at: 0.63, height: 0.6, width: 0.3, lean: -0.3 },
      { at: 0.8, height: 1, width: 0.42, lean: -0.15 },
      { at: 0.97, height: 0.78, width: 0.24 },
    ],
  }),
  range({
    seed: 23, width: WIDTH, height: DEPTH, base: 420, rise: 170, forest: 5,
    peaks: [
      { at: 0.08, height: 0.55, width: 0.3 },
      { at: 0.28, height: 0.45, width: 0.3 },
      { at: 0.48, height: 0.7, width: 0.32, lean: 0.3 },
      { at: 0.7, height: 0.85, width: 0.35, lean: -0.2 },
      { at: 0.92, height: 0.6, width: 0.3 },
    ],
  }),
  range({
    seed: 37, width: WIDTH, height: DEPTH, base: 480, rise: 120, forest: 7,
    peaks: [
      { at: 0.15, height: 0.6, width: 0.4 },
      { at: 0.45, height: 0.4, width: 0.4 },
      { at: 0.78, height: 0.75, width: 0.45, lean: 0.2 },
    ],
  }),
  range({
    seed: 52, width: WIDTH, height: DEPTH, base: 540, rise: 70, step: 6,
    peaks: [
      { at: 0.3, height: 0.7, width: 0.7, lean: -0.3 },
      { at: 0.85, height: 0.5, width: 0.6 },
    ],
  }),
  // The grass right in front, in front of the rock he sits on too, so the rock grows out of the meadow.
  range({
    seed: 61, width: WIDTH, height: DEPTH, base: 600, rise: 140, step: 6,
    peaks: [
      { at: 0.8, height: 0.85, width: 0.9 },
      { at: 0.2, height: 0.25, width: 0.5 },
    ],
  }),
];

const clouds = [
  { top: "7%", scale: 1, duration: 110, delay: -78 },
  { top: "24%", scale: 0.7, duration: 150, delay: -118 },
  { top: "13%", scale: 0.55, duration: 190, delay: -30 },
];

// The colour a layer fades to at its foot: valley air behind the meadow, a little shade on the meadow itself.
const foot = (i: number) => (i < 4 ? `color-mix(in srgb, var(--layer-${i + 1}) 62%, var(--valley))` : `color-mix(in srgb, var(--layer-${i + 1}) 92%, #000)`);

function Ridges({ from, to }: { from: number; to: number }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-[var(--foot)] h-[50%] w-full overflow-visible">
      <defs>
        {layers.slice(from, to).map((_, n) => (
          <linearGradient key={n} id={`hero-layer-${from + n}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.1" style={{ stopColor: `var(--layer-${from + n + 1})` }} />
            <stop offset="0.5" style={{ stopColor: foot(from + n) }} />
          </linearGradient>
        ))}
      </defs>
      {layers.slice(from, to).map((d, n) => {
        const i = from + n;
        return (
          <g key={i}>
            <path d={d} fill={`url(#hero-layer-${i})`} />
          </g>
        );
      })}
    </svg>
  );
}

// A few birds crossing the sky in loose formation, each beating its wings at its own pace.
function Flock({ className, birds }: { className: string; birds: [number, number, number][] }) {
  return (
    <svg aria-hidden viewBox="0 0 160 70" className={`flock absolute left-0 ${className}`} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {birds.map(([x, y, beat]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path className="wing" d="M0 0Q-6-8-14-4" style={{ animationDuration: `${beat}s` }} />
          <path className="wing" d="M0 0Q6-8 14-4" style={{ animationDuration: `${beat}s` }} />
        </g>
      ))}
    </svg>
  );
}

// The sky behind a hero. Sun and moon ride the same wheel, so switching the theme is a sunset or a sunrise;
// clouds drift, birds cross by day, stars and the odd meteor come out at night.
// `title` stands between the far and the near ridges, so the mountains in front cut into it;
// `children` stand in front of every ridge.
// The ridges never move. As the page scrolls the title goes down behind them like a setting sun (see .hero-title
// in app.css): the scroll position itself drives it, so it cannot lag or shake.
// `copy` says that text stands in the mist at the foot of the scene: on phones, where that text is tall, the
// mountains then stand higher to leave it room (--foot in app.css).
// The scene has no lower edge: it ends in mist of the page colour, so whatever follows grows out of it.
export function HeroScene({ title, copy = false, children }: { title: React.ReactNode; copy?: boolean; children?: React.ReactNode }) {

  return (
    <div className={`hero-sky pointer-events-none absolute inset-0 overflow-hidden ${copy ? "hero-sky-copy" : ""}`}>
      <div aria-hidden className="hero-veil absolute inset-0 z-20" />
      <div aria-hidden className="hero-stars absolute inset-0" />
      <div aria-hidden className="hero-stars hero-stars-b absolute inset-0" />
      <div aria-hidden className="dusk absolute inset-0" />
      <div aria-hidden className="meteor absolute right-[22%] top-[12%]" />
      {/* Sun and moon sit on opposite sides of one wheel with its hub under the horizon; half a turn swaps them. */}
      <div aria-hidden className="sky-wheel">
        <div className="sun size-20 rounded-full sm:size-28" />
        <div className="moon size-16 rounded-full sm:size-24" />
      </div>
      {clouds.map((cloud, i) => (
        <svg
          key={i}
          aria-hidden
          viewBox="0 0 200 60"
          className="hero-cloud absolute left-0 w-56"
          style={{ top: cloud.top, scale: String(cloud.scale), animationDuration: `${cloud.duration}s`, animationDelay: `${cloud.delay}s` }}
        >
          <ellipse cx="100" cy="44" rx="92" ry="14" />
          <ellipse cx="70" cy="32" rx="34" ry="20" />
          <ellipse cx="118" cy="26" rx="40" ry="24" />
          <ellipse cx="156" cy="38" rx="26" ry="15" />
        </svg>
      ))}
      <Flock
        className="top-[20%] w-40 [animation-duration:46s]"
        birds={[
          [80, 20, 0.52],
          [58, 34, 0.6],
          [104, 36, 0.48],
          [36, 50, 0.56],
          [128, 52, 0.62],
        ]}
      />
      <Flock
        className="top-[34%] w-24 [animation-delay:-19s] [animation-duration:64s]"
        birds={[
          [70, 22, 0.66],
          [100, 40, 0.58],
          [44, 44, 0.7],
        ]}
      />
      <Ridges from={0} to={2} />
      <div className="hero-title absolute inset-x-0 bottom-[calc(var(--foot)+27%)]">
        <div className="title-rise mx-auto max-w-6xl px-4 sm:px-8">{title}</div>
      </div>
      <Ridges from={2} to={5} />
      <div className="absolute inset-x-0 bottom-[var(--foot)] top-0">{children}</div>
      <Ridges from={5} to={6} />
      {/* No ground line: the mountains stand in mist that thickens into the page below. */}
      <div aria-hidden className="hero-fog absolute inset-x-0 bottom-0 h-[calc(var(--foot)+33%)]" />
    </div>
  );
}
