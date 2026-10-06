import { ridge } from "~/lib/ridges";

const WIDTH = 1440;
const HEIGHT = 560;

// Far to near. The nearer a layer, the darker it is.
const layers = [
  { shape: ridge({ seed: 4, width: WIDTH, height: HEIGHT, base: 300, rise: 250, peaks: 5, snowline: 0.62 }) },
  { shape: ridge({ seed: 19, width: WIDTH, height: HEIGHT, base: 370, rise: 230, peaks: 6, snowline: 0.74 }) },
  { shape: ridge({ seed: 33, width: WIDTH, height: HEIGHT, base: 440, rise: 190, peaks: 8, snowline: 0.9 }) },
  { shape: ridge({ seed: 52, width: WIDTH, height: HEIGHT, base: 500, rise: 130, peaks: 10 }) },
];

// Where the stag stands: a broad, level summit of its own on the third ridge, to the right of the title.
const STAG_X = 800;
const STAG_Y = layers[2].shape.summits.reduce((best, top) => (Math.abs(top[0] - STAG_X) < Math.abs(best[0] - STAG_X) ? top : best))[1] - 6;

const clouds = [
  { top: "7%", scale: 1, duration: 110, delay: -78 },
  { top: "24%", scale: 0.7, duration: 150, delay: -118 },
  { top: "13%", scale: 0.55, duration: 190, delay: -30 },
];

function Ridges({ from, to, children }: { from: number; to: number; children?: React.ReactNode }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-[var(--foot)] h-[50%] w-full overflow-visible">
      {layers.slice(from, to).map((layer, n) => {
        const i = from + n;
        return (
          <g key={i}>
            <path d={layer.shape.body} className={`ridge-${i + 1}`} />
            {/* Below the viewBox, down to the foot of the scene. */}
            <rect x="0" y={HEIGHT - 1} width={WIDTH} height="400" className={`ridge-${i + 1}`} />
            {layer.shape.snow.map((d) => (
              <path key={d} d={d} className="ridge-snow" opacity={0.95 - i * 0.12} />
            ))}
            {i === 2 && children}
          </g>
        );
      })}
    </svg>
  );
}

// A red deer stag on a level summit: it looks around, lowers its head to graze and flicks an ear.
function Stag() {
  return (
    <g transform={`translate(${STAG_X} ${STAG_Y})`}>
      {/* The summit: flat on top, with long easy shoulders that run down into the ridge. */}
      <path d="M-230 260C-150 120-96 14-52 2Q0-4 52 2C96 14 150 120 230 260Z" className="ridge-3" />
      <path d="M-52 2Q0-4 52 2 30 9 4 6-24 10Z" className="ridge-snow" opacity="0.5" />
      <g className="ridge-4 stag" transform="translate(0 2) scale(1.25)">
        <path d="M14-22 15.500-11 14 0M9-22 9-10 10 0M-17-23-20.500-12-17 0M-12-22-14.500-11-12 0" fill="none" className="stag-line" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-22-30c0-7 10-8 20-7 10 1 18-1 22 3 2 6 0 12-6 13-8 2-22 2-30 0-5-2-7-5-6-9Z" />
        <path d="M-22-31c-3-1-5 1-4 5l4-1Z" />
        <g className="stag-head">
          <path d="M12-34c4-8 8-16 11-22 4-2 8 0 10 3l7 4c1 2-1 4-3 3l-7 0c-3 4-6 12-10 18Z" />
          <path className="stag-ear" d="m24-56-7-4 6 0Z" />
          <g fill="none" className="stag-line" strokeWidth="1.700" strokeLinecap="round">
            <path d="M25-57c-3-9-1-17 5-23M24-64l-6-6M24.500-70l-5.500-7M27-76l-3-8" />
            <path d="M27-57c1-9 5-15 11-19M29-64l5-4M32-70l5-1" />
          </g>
        </g>
      </g>
    </g>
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
// clouds drift, birds cross by day, stars and the odd meteor come out at night, and a stag keeps watch on a summit.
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
      <div className="hero-title absolute inset-x-0 bottom-[calc(var(--foot)+37%)]">
        <div className="title-rise mx-auto max-w-6xl px-4 sm:px-8">{title}</div>
      </div>
      <Ridges from={2} to={4}>
        <Stag />
      </Ridges>
      <div className="absolute inset-x-0 bottom-[var(--foot)] top-0">{children}</div>
      {/* No ground line: the mountains stand in mist that thickens into the page below. */}
      <div aria-hidden className="hero-fog absolute inset-x-0 bottom-0 h-[calc(var(--foot)+33%)]" />
    </div>
  );
}
