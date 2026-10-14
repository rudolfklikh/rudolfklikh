import { ridge } from "~/lib/ridges";

const WIDTH = 1440;
const HEIGHT = 560;

// Far to near. The nearer a layer, the darker it is.
const layers = [
  // One snowy massif at the back, right of centre; everything in front of it is rock and forest, no snow.
  { shape: ridge({ seed: 4, width: WIDTH, height: HEIGHT, base: 330, rise: 190, peaks: 5, snowline: 1.2, massif: { at: 0.64, span: 0.2, lift: 0.75 } }) },
  { shape: ridge({ seed: 19, width: WIDTH, height: HEIGHT, base: 390, rise: 160, peaks: 6 }) },
  { shape: ridge({ seed: 33, width: WIDTH, height: HEIGHT, base: 450, rise: 140, peaks: 8 }) },
  { shape: ridge({ seed: 52, width: WIDTH, height: HEIGHT, base: 505, rise: 110, peaks: 10 }) },
];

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
      <Ridges from={2} to={4} />
      <div className="absolute inset-x-0 bottom-[var(--foot)] top-0">{children}</div>
      {/* No ground line: the mountains stand in mist that thickens into the page below. */}
      <div aria-hidden className="hero-fog absolute inset-x-0 bottom-0 h-[calc(var(--foot)+33%)]" />
    </div>
  );
}
