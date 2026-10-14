import { range } from "~/lib/mountains";

const WIDTH = 1440;
const HEIGHT = 560;
// Every layer runs on below the viewBox, down past the foot of the scene, so none has a straight lower edge.
const DEPTH = HEIGHT + 400;

// Far to near: a pale range far away, one big massif right of centre, and lower ridges in front, each darker
// than the one behind and fading into the valley air at its foot. The nearest stands in front of the rock he
// sits on, so the rock rises out of it, and carries the numbers along the foot of the hero.
const layers = [
  range({
    seed: 4, width: WIDTH, height: DEPTH, base: 330, rise: 260,
    peaks: [
      { at: 0.06, height: 0.45, spread: 0.1, round: 0.2 },
      { at: 0.22, height: 0.72, spread: 0.08, lean: 0.35 },
      { at: 0.36, height: 0.5, spread: 0.1, lean: -0.2, round: 0.25 },
      { at: 0.47, height: 0.6, spread: 0.07 },
      { at: 0.9, height: 0.5, spread: 0.1, round: 0.2 },
    ],
  }),
  range({
    seed: 11, width: WIDTH, height: DEPTH, base: 360, rise: 340, snowline: 0.74,
    peaks: [
      { at: 0.15, height: 0.25, spread: 0.2, round: 0.3 },
      { at: 0.52, height: 0.55, spread: 0.07, lean: -0.3 },
      { at: 0.63, height: 1, spread: 0.1, lean: 0.15, round: 0.14 },
      { at: 0.76, height: 0.68, spread: 0.08 },
      { at: 0.95, height: 0.6, spread: 0.08, round: 0.2 },
    ],
  }),
  range({
    seed: 23, width: WIDTH, height: DEPTH, base: 440, rise: 170,
    peaks: [
      { at: 0.05, height: 0.5, spread: 0.12 },
      { at: 0.3, height: 0.42, spread: 0.14 },
      { at: 0.55, height: 0.62, spread: 0.12, lean: 0.3 },
      { at: 0.75, height: 0.78, spread: 0.13 },
      { at: 1, height: 0.55, spread: 0.1 },
    ],
  }),
  range({
    seed: 37, width: WIDTH, height: DEPTH, base: 510, rise: 130,
    peaks: [
      { at: 0.15, height: 0.6, spread: 0.2 },
      { at: 0.5, height: 0.4, spread: 0.2 },
      { at: 0.86, height: 0.7, spread: 0.2 },
    ],
  }),
  range({
    seed: 61, width: WIDTH, height: DEPTH, base: 585, rise: 150,
    peaks: [
      { at: 0.82, height: 0.85, spread: 0.25, round: 0.3 },
      { at: 0.2, height: 0.5, spread: 0.32, round: 0.3 },
    ],
  }),
];

const clouds = [
  { top: "7%", scale: 1, duration: 110, delay: -78 },
  { top: "24%", scale: 0.7, duration: 150, delay: -118 },
  { top: "13%", scale: 0.55, duration: 190, delay: -30 },
];

// The colour a layer fades to at its foot: the valley air between it and the next ridge, thicker far away, thin
// close by. The nearest one has nothing in front of it and stays solid.
const HAZE = [58, 62, 74, 84, 100];
const foot = (i: number) => `color-mix(in srgb, var(--layer-${i + 1}) ${HAZE[i]}%, var(--valley))`;

function Ridges({ from, to }: { from: number; to: number }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-[var(--foot)] h-[50%] w-full overflow-visible">
      <defs>
        {layers.slice(from, to).map((_, n) => (
          <linearGradient key={n} id={`hero-layer-${from + n}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.04" style={{ stopColor: `var(--layer-${from + n + 1})` }} />
            <stop offset="0.42" style={{ stopColor: foot(from + n) }} />
          </linearGradient>
        ))}
      </defs>
      {layers.slice(from, to).map(({ body, snow }, n) => {
        const i = from + n;
        return (
          // The farther the layer, the more it lags behind as the page scrolls (.hero-layer in app.css).
          <g key={i} className="hero-layer" style={{ "--depth": 4 - i } as React.CSSProperties}>
            <path d={body} fill={`url(#hero-layer-${i})`} />
            {snow.map((d) => (
              <path key={d} d={d} className="hero-snow" />
            ))}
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
// `foot` overrides how much room is left below the mountains, for a hero with nothing standing at its foot, and
// `titleAt` how high the bottom of the title stands (from the bottom of the scene).
export function HeroScene({ title, copy = false, foot, titleAt, children }: { title: React.ReactNode; copy?: boolean; foot?: string; titleAt?: string; children?: React.ReactNode }) {

  return (
    <div className={`hero-sky pointer-events-none absolute inset-0 overflow-hidden ${copy ? "hero-sky-copy" : ""}`} style={{ ...(foot && { "--foot": foot }), ...(titleAt && { "--title-at": titleAt }) } as React.CSSProperties}>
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
      <div className="hero-title absolute inset-x-0 bottom-[var(--title-at,calc(var(--foot)+27%))]">
        <div className="title-rise mx-auto max-w-6xl px-4 sm:px-8">{title}</div>
      </div>
      <Ridges from={2} to={4} />
      <div className="absolute inset-x-0 bottom-[var(--foot)] top-0">{children}</div>
      <Ridges from={4} to={5} />
      {/* No ground line: the mountains stand in mist that thickens into the page below. */}
      <div aria-hidden className="hero-fog absolute inset-x-0 bottom-0 h-[calc(var(--foot)+33%)]" />
    </div>
  );
}
