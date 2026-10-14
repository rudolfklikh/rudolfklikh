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

// Where the wolf sits: a broad, level summit of its own on the third ridge, to the right of the title.
const WOLF_X = 800;
const WOLF_Y = layers[2].shape.summits.reduce((best, top) => (Math.abs(top[0] - WOLF_X) < Math.abs(best[0] - WOLF_X) ? top : best))[1] - 6;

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

// A wolf on a level summit. By night it sits and howls at the moon; by day it is gone, and it runs off down the
// slope (or back up it) while the time of day changes. The movement and the poses are all CSS (see .wolf in app.css).
function Wolf() {
  return (
    <g transform={`translate(${WOLF_X} ${WOLF_Y})`}>
      {/* The summit: flat on top, with long easy shoulders that run down into the ridge. */}
      <path d="M-230 260C-150 120-96 14-52 2Q0-4 52 2C96 14 150 120 230 260Z" className="ridge-3" />
      <path d="M-52 2Q0-4 52 2 30 9 4 6-24 10Z" className="ridge-snow" opacity="0.5" />
      <g transform="translate(4 2) scale(1.75)">
        <g className="wolf ridge-4">
          {/* Sitting, muzzle to the sky */}
          <g className="wolf-sit">
            <path d="M-12 0c-1-8 0-15 2-22 1-6 0-11-1-16l-2-6c4 2 7 5 9 9 3-1 6 0 9 3 6 5 12 12 14 21 1 5 1 9 0 11Z" />
            <path d="M18-1c6 0 12-1 15-4 1 2 0 5-3 6-4 2-9 2-12 1Z" />
            <path d="M-11 0v-14M-6 0v-12" fill="none" className="wolf-line" strokeWidth="3" strokeLinecap="round" />
            <g className="wolf-head">
              <path d="M-11-38c-2-6-1-12 2-16l-1-6 4 3 3-6 2 7c2 3 2 7 1 10l-4 9Z" />
              <path d="M-6-52c-4-5-7-11-8-17l3 1c2 5 5 10 8 13Z" />
              <g className="wolf-sound" fill="none" strokeWidth="1.6" strokeLinecap="round">
                <path d="M-20-76q-4 6 0 12" />
                <path d="M-26-80q-6 9 0 18" />
                <path d="M-32-84q-8 12 0 24" />
              </g>
            </g>
          </g>
          {/* Running, in two strides that alternate */}
          <g className="wolf-run">
            <g className="wolf-run-pose">
              <path d="M-24-20c8-3 18-4 28-4 6 0 11-1 15-4l3-4 2 4 6 2 3 4-6 1c-4 3-8 5-13 6-10 2-22 1-30-1Z" />
              <path d="M-24-20q-10-2-15 4" fill="none" className="wolf-line" strokeWidth="3" strokeLinecap="round" />
              <path className="wolf-stride-a wolf-line" d="M14-15l11 11M8-15l6 13M-14-16l-11 12M-19-17l-12 8" fill="none" strokeWidth="3" strokeLinecap="round" />
              <path className="wolf-stride-b wolf-line" d="M13-15l-3 13M8-15l-6 12M-14-16l5 13M-19-17l2 14" fill="none" strokeWidth="3" strokeLinecap="round" />
            </g>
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
// clouds drift, birds cross by day, stars and the odd meteor come out at night, and a wolf howls on a summit by night.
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
        <Wolf />
      </Ridges>
      <div className="absolute inset-x-0 bottom-[var(--foot)] top-0">{children}</div>
      {/* No ground line: the mountains stand in mist that thickens into the page below. */}
      <div aria-hidden className="hero-fog absolute inset-x-0 bottom-0 h-[calc(var(--foot)+33%)]" />
    </div>
  );
}
