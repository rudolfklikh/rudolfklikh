import { useEffect, useRef, useState } from "react";
import { about } from "~/lib/site";

// Runs `frame` on every animation frame while `ref` is on screen, with the seconds since the last one.
function useLoop(ref: React.RefObject<Element | null>, frame: (dt: number) => void) {
  const callback = useRef(frame);
  callback.current = frame;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let id = 0;
    let last = 0;
    let visible = false;
    const tick = (now: number) => {
      callback.current(Math.min(0.05, (now - last) / 1000));
      last = now;
      id = visible ? requestAnimationFrame(tick) : 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !id) {
        last = performance.now();
        id = requestAnimationFrame(tick);
      }
    });
    observer.observe(node);
    return () => {
      visible = false;
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, [ref]);
}

const cssColor = (node: Element, name: string) => getComputedStyle(node).getPropertyValue(name).trim();

// ---------- Travel: a globe to spin ----------

// Land, very roughly: for each band of latitude (its middle, in degrees) the stretches of longitude that are not sea.
const LAND: [number, [number, number][]][] = [
  [75, [[-120, -75], [-58, -20], [85, 110]]],
  [67.5, [[-165, -62], [-52, -22], [10, 180]]],
  [60, [[-162, -140], [-135, -95], [-78, -62], [5, 165]]],
  [52.5, [[-130, -56], [-10, 0], [5, 140], [155, 162]]],
  [45, [[-125, -62], [-2, 40], [45, 135], [140, 145]]],
  [37.5, [[-122, -76], [-9, 3], [10, 18], [20, 45], [48, 128], [136, 141]]],
  [30, [[-115, -82], [-8, 122]]],
  [22.5, [[-108, -98], [-16, 37], [40, 58], [68, 118]]],
  [15, [[-98, -84], [-16, 40], [42, 52], [74, 82], [95, 108], [120, 124]]],
  [7.5, [[-78, -52], [-12, 48], [98, 104], [115, 125]]],
  [0, [[-80, -50], [9, 43], [100, 104], [110, 118], [132, 150]]],
  [-7.5, [[-80, -36], [13, 40], [105, 114], [137, 150]]],
  [-15, [[-76, -39], [12, 40], [45, 50], [125, 145]]],
  [-22.5, [[-70, -41], [14, 35], [44, 48], [114, 150]]],
  [-30, [[-71, -50], [17, 31], [115, 153]]],
  [-37.5, [[-73, -57], [140, 150], [174, 178]]],
  [-45, [[-74, -66], [168, 172]]],
  [-52.5, [[-73, -68]]],
];
const isLand = (lat: number, lon: number) => {
  const band = LAND.find(([middle]) => Math.abs(middle - lat) <= 3.75);
  return !!band && band[1].some(([from, to]) => lon >= from && lon <= to);
};

// One dot every few degrees, fewer towards the poles so they stay evenly spread. [x, y, z] on a unit sphere, and whether it is land.
const DOTS: [number, number, number, boolean][] = [];
for (let lat = -78; lat <= 81; lat += 3.6) {
  const ring = Math.max(1, Math.round(100 * Math.cos((lat * Math.PI) / 180)));
  for (let i = 0; i < ring; i++) {
    const lon = (i / ring) * 360 - 180;
    const a = (lat * Math.PI) / 180;
    const b = (lon * Math.PI) / 180;
    DOTS.push([Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b), isLand(lat, lon)]);
  }
}
const LAND_DOTS = DOTS.filter((dot) => dot[3]);
// Home, where every trip starts: Kraków.
const HOME = (() => {
  const a = (50 * Math.PI) / 180;
  const b = (20 * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)] as const;
})();

type Trip = { to: readonly [number, number, number]; age: number };

function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ turn: 0.4, speed: 0.25, drag: null as number | null, trips: [] as Trip[], next: 0.5, pick: 7 });

  useLoop(ref, (dt) => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d")!;
    const s = state.current;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    // It keeps turning by itself, and a flick of the pointer adds to that for a while.
    if (s.drag === null) {
      s.turn += s.speed * dt;
      s.speed += (0.25 - s.speed) * Math.min(1, dt * 0.8);
    }
    const radius = Math.min(width * 0.36, height * 0.43);
    const cx = width / 2;
    const cy = height * 0.5;
    const cos = Math.cos(s.turn);
    const sin = Math.sin(s.turn);
    const tilt = 0.38;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    // Turn about the axis, then lean the axis towards the viewer.
    const project = (x: number, y: number, z: number) => {
      const rx = x * cos + z * sin;
      const rz = -x * sin + z * cos;
      return [cx + rx * radius, cy - (y * ct - rz * st) * radius, y * st + rz * ct] as const;
    };

    const ink = cssColor(canvas, "--text");
    const ice = cssColor(canvas, "--ice");
    const glow = cssColor(canvas, "--glow");
    context.fillStyle = ice;
    context.globalAlpha = 0.07;
    context.beginPath();
    context.arc(cx, cy, radius * 1.02, 0, Math.PI * 2);
    context.fill();
    for (const [x, y, z, land] of DOTS) {
      const [px, py, depth] = project(x, y, z);
      if (depth < 0) continue;
      context.globalAlpha = land ? 0.35 + depth * 0.65 : 0.1 + depth * 0.12;
      context.fillStyle = land ? ink : ice;
      const size = land ? 1.1 + depth * 1.1 : 0.9;
      context.fillRect(px - size / 2, py - size / 2, size, size);
    }

    // Trips: every so often a line leaves home for somewhere on land, arcing above the surface.
    s.next -= dt;
    if (s.next < 0) {
      s.next = 1.1;
      s.pick = (s.pick * 97 + 31) % LAND_DOTS.length;
      const [x, y, z] = LAND_DOTS[s.pick];
      s.trips.push({ to: [x, y, z], age: 0 });
    }
    s.trips = s.trips.filter((trip) => (trip.age += dt) < 4.2);
    context.lineWidth = 1.6;
    context.strokeStyle = glow;
    context.fillStyle = glow;
    for (const trip of s.trips) {
      const reach = Math.min(1, trip.age / 1.6);
      context.globalAlpha = Math.min(1, (4.2 - trip.age) / 1.2) * 0.9;
      context.beginPath();
      let started = false;
      let head: readonly [number, number, number] | null = null;
      for (let step = 0; step <= 28 * reach; step++) {
        const t = step / 28;
        // A straight line through the sphere, pushed back out to the surface and lifted in the middle.
        const mx = HOME[0] + (trip.to[0] - HOME[0]) * t;
        const my = HOME[1] + (trip.to[1] - HOME[1]) * t;
        const mz = HOME[2] + (trip.to[2] - HOME[2]) * t;
        const lift = (1 + Math.sin(t * Math.PI) * 0.22) / Math.hypot(mx, my, mz);
        const point = project(mx * lift, my * lift, mz * lift);
        if (point[2] < -0.05) {
          started = false;
          continue;
        }
        if (started) context.lineTo(point[0], point[1]);
        else context.moveTo(point[0], point[1]);
        started = true;
        head = point;
      }
      context.stroke();
      if (head) {
        context.beginPath();
        context.arc(head[0], head[1], 2.6, 0, Math.PI * 2);
        context.fill();
      }
    }
    const [hx, hy, depth] = project(HOME[0], HOME[1], HOME[2]);
    if (depth > 0) {
      const pulse = (performance.now() / 1000) % 1.6;
      context.globalAlpha = 1;
      context.beginPath();
      context.arc(hx, hy, 3.4, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = Math.max(0, 1 - pulse / 1.6) * 0.8;
      context.beginPath();
      context.arc(hx, hy, 3.4 + pulse * 9, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
  });

  return (
    <canvas
      ref={ref}
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(event) => {
        state.current.drag = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const s = state.current;
        if (s.drag === null) return;
        const moved = (event.clientX - s.drag) * 0.008;
        s.turn += moved;
        s.speed = Math.max(-4, Math.min(4, moved * 40));
        s.drag = event.clientX;
      }}
      onPointerUp={() => (state.current.drag = null)}
      onPointerCancel={() => (state.current.drag = null)}
    />
  );
}

// ---------- Muay Thai: a heavy bag to hit ----------

function HeavyBag() {
  const ref = useRef<HTMLDivElement>(null);
  const bag = useRef<SVGGElement>(null);
  const state = useRef({ angle: 0, speed: 0 });
  const [hits, setHits] = useState(0);
  const [burst, setBurst] = useState<{ x: number; y: number; id: number } | null>(null);

  // A pendulum: gravity brings the bag back, the chain loses a little of the swing each time.
  useLoop(ref, (dt) => {
    const s = state.current;
    s.speed += (-34 * Math.sin((s.angle * Math.PI) / 180) * 9 - s.speed * 0.9) * dt;
    s.angle += s.speed * dt;
    bag.current?.setAttribute("transform", `rotate(${s.angle.toFixed(2)} 200 0)`);
  });

  function hit(event: React.PointerEvent) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 400;
    const y = ((event.clientY - box.top) / box.height) * 260;
    // A punch from the left sends the bag right, and the other way round.
    state.current.speed += (x < 200 ? -1 : 1) * 260;
    setHits((count) => count + 1);
    setBurst({ x, y, id: Date.now() });
  }

  return (
    <div ref={ref} className="relative h-full w-full select-none">
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMin slice" className="h-full w-full cursor-pointer" onPointerDown={hit}>
        {/* The ring behind it */}
        <g stroke="var(--border)" strokeWidth="3">
          <path d="M0 96h400M0 140h400M0 184h400" />
        </g>
        <path d="M36 70v190M364 70v190" stroke="var(--muted)" strokeWidth="9" strokeLinecap="round" opacity="0.5" />
        <path d="M0 0h400" stroke="var(--text)" strokeWidth="10" />
        <g ref={bag}>
          <path d="M200 0v54M188 78 200 54l12 24" fill="none" stroke="var(--muted)" strokeWidth="3" strokeDasharray="5 4" />
          <rect x="166" y="76" width="68" height="150" rx="22" fill="#b8321f" />
          <rect x="166" y="76" width="68" height="150" rx="22" fill="url(#bag-shade)" />
          <path d="M166 104h68M166 198h68" stroke="#7d1f12" strokeWidth="5" />
          <path d="M184 150h32" stroke="#f4d9c8" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </g>
        <defs>
          <linearGradient id="bag-shade" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        {burst && (
          <g key={burst.id} className="hit-burst" transform={`translate(${burst.x} ${burst.y})`} stroke="var(--glow)" strokeWidth="4" strokeLinecap="round">
            <path d="M0-12v-14M0 12v14M-12 0h-14M12 0h14M-9-9l-10-10M9-9l10-10M-9 9l-10 10M9 9l10 10" />
          </g>
        )}
      </svg>
      {hits > 0 && <p className="display pointer-events-none absolute right-[18%] top-[14%] text-5xl text-primary">{hits}</p>}
    </div>
  );
}

// ---------- Forest: mushrooms to pick ----------

type Mushroom = { id: number; x: number; size: number; cap: string; picked?: boolean };
const CAPS = ["#c8452a", "#a8672f", "#d9a441", "#8b5a3c"];

function Forest() {
  const [mushrooms, setMushrooms] = useState<Mushroom[]>([
    { id: 1, x: 22, size: 1, cap: CAPS[0] },
    { id: 2, x: 47, size: 0.8, cap: CAPS[1] },
    { id: 3, x: 70, size: 1.15, cap: CAPS[2] },
  ]);
  const [basket, setBasket] = useState(0);
  const next = useRef(4);

  // The forest grows a new one a moment after each is picked, never in the same spot twice in a row.
  function pick(id: number) {
    setMushrooms((list) => list.map((m) => (m.id === id ? { ...m, picked: true } : m)));
    setBasket((count) => count + 1);
    window.setTimeout(() => {
      const n = next.current++;
      setMushrooms((list) => [
        ...list.filter((m) => m.id !== id),
        { id: n, x: 8 + ((n * 37) % 72), size: 0.75 + ((n * 13) % 5) / 10, cap: CAPS[n % CAPS.length] },
      ]);
    }, 900);
  }

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <g fill="var(--pine)" opacity="0.28">
          <path d="m40 210 34-120 34 120ZM120 210l40-150 40 150ZM232 210l30-104 30 104ZM300 210l42-160 42 160Z" />
        </g>
        <g fill="var(--pine)" opacity="0.6">
          <path d="M-10 226 30 96l40 130ZM78 226l30-96 30 96ZM170 226l38-128 38 128ZM262 226l28-90 28 90ZM336 226l36-118 36 118Z" />
        </g>
        <path d="M0 222q100-14 200-4t200-6v48H0Z" fill="var(--pine)" opacity="0.85" />
      </svg>
      {mushrooms.map((mushroom) => (
        <button
          key={mushroom.id}
          type="button"
          aria-label="Pick the mushroom"
          disabled={mushroom.picked}
          onClick={() => pick(mushroom.id)}
          className={`mushroom absolute bottom-[9%] ${mushroom.picked ? "mushroom-picked" : ""}`}
          style={{ left: `${mushroom.x}%`, "--size": mushroom.size } as React.CSSProperties}
        >
          <svg viewBox="0 0 40 44" className="w-11">
            <path d="M15 22h10l2 16c0 3-2 5-7 5s-7-2-7-5Z" fill="#f1e6d2" />
            <path d="M2 24C2 10 10 2 20 2s18 8 18 22c0 2-2 3-4 3H6c-2 0-4-1-4-3Z" fill={mushroom.cap} />
            <path d="M11 13h.5M22 9h.5M29 17h.5M17 19h.5" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
          </svg>
        </button>
      ))}
      {basket > 0 && <p className="display pointer-events-none absolute right-[18%] top-[14%] text-5xl text-primary">{basket}</p>}
    </div>
  );
}

// ---------- Creative solutions: ideas that connect ----------

function Ideas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    nodes: Array.from({ length: 44 }, (_, i) => ({
      x: ((i * 61) % 100) / 100,
      y: ((i * 37 + 13) % 100) / 100,
      vx: (((i * 29) % 11) - 5) / 260,
      vy: (((i * 17) % 11) - 5) / 260,
    })),
    pointer: null as { x: number; y: number } | null,
  });

  useLoop(ref, (dt) => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d")!;
    const s = state.current;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const ice = cssColor(canvas, "--ice");
    const glow = cssColor(canvas, "--glow");

    const points = s.nodes.map((node) => {
      node.x = (node.x + node.vx * dt + 1) % 1;
      node.y = (node.y + node.vy * dt + 1) % 1;
      return [node.x * width, node.y * height] as const;
    });
    const reach = Math.min(130, width * 0.2);
    context.lineWidth = 1;
    context.strokeStyle = ice;
    for (let a = 0; a < points.length; a++) {
      for (let b = a + 1; b < points.length; b++) {
        const d = Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
        if (d > reach) continue;
        context.globalAlpha = (1 - d / reach) * 0.5;
        context.beginPath();
        context.moveTo(points[a][0], points[a][1]);
        context.lineTo(points[b][0], points[b][1]);
        context.stroke();
      }
    }
    // The pointer is the missing idea: everything near it lights up and joins through it.
    if (s.pointer) {
      context.strokeStyle = glow;
      context.lineWidth = 1.6;
      for (const [x, y] of points) {
        const d = Math.hypot(x - s.pointer.x, y - s.pointer.y);
        if (d > reach * 1.7) continue;
        context.globalAlpha = 1 - d / (reach * 1.7);
        context.beginPath();
        context.moveTo(s.pointer.x, s.pointer.y);
        context.lineTo(x, y);
        context.stroke();
      }
    }
    for (const [x, y] of points) {
      const near = s.pointer ? Math.hypot(x - s.pointer.x, y - s.pointer.y) < reach * 1.7 : false;
      context.globalAlpha = near ? 1 : 0.7;
      context.fillStyle = near ? glow : ice;
      context.beginPath();
      context.arc(x, y, near ? 3.2 : 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  });

  return (
    <canvas
      ref={ref}
      className="h-full w-full"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        state.current.pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      }}
      onPointerLeave={() => (state.current.pointer = null)}
    />
  );
}

const SCENES = { travel: Globe, forest: Forest, ring: HeavyBag, spark: Ideas };

// What he does when he is not on a route. Each has a small scene of its own beside it, and every scene answers
// the pointer: the globe turns, the bag takes a punch, mushrooms can be picked, ideas connect.
export function OffRoute() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-8 sm:pt-36">
      <h2 className="display text-6xl sm:text-7xl">Off the route</h2>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
        Nobody climbs every day. This is where the energy for the next ascent comes from.
      </p>
      <ul className="mt-10 space-y-10 lg:space-y-4">
        {about.offRoute.map((item, i) => {
          const Scene = SCENES[item.art];
          return (
            <li key={item.title} className="grid items-center gap-x-14 gap-y-4 lg:grid-cols-2">
              <div className={`off-scene h-72 sm:h-80 ${i % 2 ? "lg:order-2" : ""}`}>
                <Scene />
              </div>
              <div>
                <h3 className="display text-5xl sm:text-6xl">{item.title}</h3>
                <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">{item.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
