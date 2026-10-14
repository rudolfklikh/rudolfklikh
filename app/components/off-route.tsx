import { useEffect, useRef } from "react";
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

// A canvas that fills its box at the screen's pixel density; `draw` gets the context in CSS pixels.
function useCanvas(ref: React.RefObject<HTMLCanvasElement | null>, draw: (context: CanvasRenderingContext2D, width: number, height: number, dt: number) => void) {
  useLoop(ref, (dt) => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d")!;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    draw(context, width, height, dt);
  });
}

const night = () => document.documentElement.dataset.theme === "dark";

// ---------- Muay Thai: a heavy bag to hit ----------

// A leather heavy bag hanging on chains. Hit it: it swings away from the side you hit, squashes for a moment,
// the chains rattle and a little dust comes off. The harder the swipe, the harder the punch.
function HeavyBag() {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    angle: 0,
    speed: 0,
    squash: 0,
    hits: 0,
    last: { x: 0, t: 0 },
    rings: [] as { x: number; y: number; age: number }[],
    dust: [] as { x: number; y: number; vx: number; vy: number; age: number }[],
    box: { x: 0, y: 0, w: 0, h: 0 },
  });

  useCanvas(ref, (context, width, height, dt) => {
    const s = state.current;
    const dark = night();
    // A pendulum on a chain, with a little air resistance, and the squash springing back.
    s.speed += (-9 * Math.sin(s.angle) - s.speed * 0.9) * dt;
    s.angle += s.speed * dt;
    s.squash *= Math.exp(-dt * 9);

    const pivotX = width / 2;
    const pivotY = height * 0.06;
    const chain = height * 0.2;
    const bagW = Math.min(width * 0.2, height * 0.28);
    const bagH = height * 0.56;

    // The beam it hangs from.
    context.fillStyle = dark ? "#2b3644" : "#3d4651";
    context.fillRect(pivotX - width * 0.22, pivotY - 6, width * 0.44, 8);

    // Shadow on the floor, sliding with the swing.
    const floor = height * 0.93;
    context.save();
    context.globalAlpha = dark ? 0.35 : 0.18;
    context.fillStyle = "#000";
    context.beginPath();
    context.ellipse(pivotX + Math.sin(s.angle) * (chain + bagH) * 0.9, floor, bagW * 0.7, bagW * 0.12, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.save();
    context.translate(pivotX, pivotY);
    context.rotate(s.angle);

    // Chains: four of them from the swivel to the rim of the bag.
    context.strokeStyle = dark ? "#8e99a6" : "#6f7781";
    context.lineWidth = 1.6;
    context.setLineDash([3, 2.5]);
    for (const k of [-1, -0.35, 0.35, 1]) {
      context.beginPath();
      context.moveTo(0, 10);
      context.lineTo((k * bagW) / 2, chain);
      context.stroke();
    }
    context.setLineDash([]);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, 10);
    context.lineWidth = 3;
    context.stroke();
    context.beginPath();
    context.arc(0, 11, 4, 0, Math.PI * 2);
    context.stroke();

    // The bag: rounded leather, lit from the left, squashed sideways for a moment after a hit.
    const w = bagW * (1 + s.squash * 0.18);
    const h = bagH * (1 - s.squash * 0.06);
    const top = chain;
    const leather = context.createLinearGradient(-w / 2, 0, w / 2, 0);
    leather.addColorStop(0, "#8f2a1c");
    leather.addColorStop(0.28, "#c2412b");
    leather.addColorStop(0.55, "#9b2e1f");
    leather.addColorStop(1, "#4a120b");
    context.fillStyle = leather;
    context.beginPath();
    context.roundRect(-w / 2, top, w, h, [w * 0.18, w * 0.18, w * 0.42, w * 0.42]);
    context.fill();
    // Bands at the top and the bottom, and a highlight down the lit side.
    context.fillStyle = "rgb(0 0 0 / 0.35)";
    context.fillRect(-w / 2, top + h * 0.08, w, h * 0.035);
    context.fillRect(-w / 2, top + h * 0.86, w, h * 0.03);
    const shine = context.createLinearGradient(-w / 2, 0, -w / 2 + w * 0.35, 0);
    shine.addColorStop(0, "rgb(255 255 255 / 0)");
    shine.addColorStop(0.5, "rgb(255 220 200 / 0.18)");
    shine.addColorStop(1, "rgb(255 255 255 / 0)");
    context.fillStyle = shine;
    context.fillRect(-w / 2, top + h * 0.12, w * 0.35, h * 0.7);
    // Stitching down the seam.
    context.strokeStyle = "rgb(255 210 190 / 0.35)";
    context.setLineDash([2, 4]);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(w * 0.22, top + h * 0.13);
    context.lineTo(w * 0.22, top + h * 0.84);
    context.stroke();
    context.setLineDash([]);
    // His initials, worn into the leather.
    context.fillStyle = "rgb(0 0 0 / 0.22)";
    context.font = `800 ${Math.round(w * 0.32)}px "Barlow Condensed", sans-serif`;
    context.textAlign = "center";
    context.fillText("RK", 0, top + h * 0.5);
    context.restore();

    // Where the bag is on screen this frame, for the next hit.
    s.box = { x: pivotX - w / 2 + Math.sin(s.angle) * (chain + bagH / 2), y: pivotY + chain, w, h: bagH };

    // Impact rings and dust.
    context.strokeStyle = dark ? "#ffd2b8" : "#ffffff";
    s.rings = s.rings.filter((ring) => (ring.age += dt) < 0.45);
    for (const ring of s.rings) {
      context.globalAlpha = 1 - ring.age / 0.45;
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(ring.x, ring.y, 6 + ring.age * 90, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = dark ? "#c9b8a8" : "#a89a8c";
    s.dust = s.dust.filter((p) => (p.age += dt) < 0.9);
    for (const p of s.dust) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      context.globalAlpha = (1 - p.age / 0.9) * 0.7;
      context.fillRect(p.x, p.y, 2, 2);
    }
    context.globalAlpha = 1;

    // The count, once there is something to count.
    if (s.hits > 0) {
      context.fillStyle = dark ? "#ff8a5c" : "#d2481c";
      context.font = `800 ${Math.round(height * 0.16)}px "Barlow Condensed", sans-serif`;
      context.textAlign = "right";
      context.fillText(String(s.hits), width * 0.92, height * 0.24);
    }
  });

  function onPointerMove(event: React.PointerEvent) {
    state.current.last = { x: event.clientX, t: performance.now() };
  }

  function hit(event: React.PointerEvent) {
    const s = state.current;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    // Only a punch that lands on the bag counts.
    if (x < s.box.x - 20 || x > s.box.x + s.box.w + 20 || y < s.box.y || y > s.box.y + s.box.h) return;
    const side = x < s.box.x + s.box.w / 2 ? 1 : -1;
    // A fast swipe before the click is a harder punch.
    const swipe = Math.min(1.6, Math.abs(event.clientX - s.last.x) / Math.max(16, performance.now() - s.last.t) / 1.5);
    s.speed += side * (1.1 + swipe);
    s.squash = 1;
    s.hits++;
    s.rings.push({ x, y, age: 0 });
    for (let i = 0; i < 10; i++) s.dust.push({ x, y, vx: (Math.random() - 0.5) * 120 - side * 60, vy: -Math.random() * 80, age: 0 });
  }

  return <canvas ref={ref} className="h-full w-full cursor-pointer" onPointerMove={onPointerMove} onPointerDown={hit} aria-label="A heavy bag; click it to throw a punch" />;
}

// ---------- Outdoors: a valley to look into ----------

// Ridges painted from far to near in the colours of the hour, a forest line in front, mist drifting through the
// valley, and birds by day or fireflies by night. The view shifts a little as the pointer moves over it.
function ridgeHeight(seed: number, x: number) {
  return (
    Math.sin(x * 0.011 + seed * 1.7) * 0.5 +
    Math.sin(x * 0.027 + seed * 3.1) * 0.28 +
    Math.sin(x * 0.061 + seed * 5.3) * 0.14 +
    Math.abs(Math.sin(x * 0.0045 + seed)) * 0.6
  );
}

function Outdoors() {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ look: 0, lookTarget: 0, clock: 0 });

  useCanvas(ref, (context, width, height, dt) => {
    const s = state.current;
    const dark = night();
    s.clock += dt;
    s.look += (s.lookTarget - s.look) * Math.min(1, dt * 3);

    // Sky
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, dark ? "#071224" : "#7fb5dc");
    sky.addColorStop(0.7, dark ? "#1b2c46" : "#f2d9b8");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    // Sun or moon, low over the ridges.
    const glow = context.createRadialGradient(width * 0.7, height * 0.42, 0, width * 0.7, height * 0.42, height * 0.4);
    glow.addColorStop(0, dark ? "rgb(220 235 255 / 0.35)" : "rgb(255 230 180 / 0.9)");
    glow.addColorStop(1, "rgb(255 255 255 / 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    context.fillStyle = dark ? "#eef4ff" : "#fff3d6";
    context.beginPath();
    context.arc(width * 0.7 - s.look * 4, height * 0.42, height * 0.07, 0, Math.PI * 2);
    context.fill();

    // Ridges, far to near: each one darker and closer, each one moving more with the pointer.
    const layers = dark
      ? ["#22344f", "#1a2a41", "#132134", "#0d1828"]
      : ["#a9bdd0", "#7f9db8", "#5a7d97", "#3c5c71"];
    layers.forEach((color, i) => {
      const base = height * (0.5 + i * 0.1);
      const rise = height * (0.22 - i * 0.03);
      const shift = s.look * (8 + i * 14);
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(0, height);
      for (let x = 0; x <= width; x += 4) context.lineTo(x, base - ridgeHeight(i + 2, x + shift + i * 300) * rise);
      context.lineTo(width, height);
      context.fill();
      // Mist lying in the valley behind each ridge.
      const mist = context.createLinearGradient(0, base - rise * 0.2, 0, base + height * 0.08);
      mist.addColorStop(0, "rgb(255 255 255 / 0)");
      mist.addColorStop(1, dark ? "rgb(120 150 190 / 0.12)" : "rgb(255 255 255 / 0.28)");
      context.fillStyle = mist;
      context.fillRect(0, base - rise * 0.2, width, height * 0.1 + rise * 0.2);
    });

    // A forest line in front: pines of different heights along the bottom.
    const shift = s.look * 70;
    context.fillStyle = dark ? "#060d17" : "#1f3d33";
    context.beginPath();
    context.moveTo(0, height);
    for (let x = -40; x <= width + 40; x += 11) {
      const px = x - (shift % 11);
      const n = Math.sin((x + Math.floor(shift / 11) * 11) * 0.37) * 0.5 + Math.sin(x * 0.11) * 0.5;
      const tree = height * (0.12 + (n + 1) * 0.06);
      context.lineTo(px - 6, height * 0.97);
      context.lineTo(px, height * 0.97 - tree);
      context.lineTo(px + 6, height * 0.97);
    }
    context.lineTo(width, height);
    context.fill();

    // Mist drifting slowly across.
    for (let k = 0; k < 3; k++) {
      const x = ((s.clock * (8 + k * 5) + k * 260) % (width + 400)) - 200;
      const band = context.createRadialGradient(x, height * (0.7 + k * 0.06), 0, x, height * (0.7 + k * 0.06), 160);
      band.addColorStop(0, dark ? "rgb(150 175 210 / 0.12)" : "rgb(255 255 255 / 0.32)");
      band.addColorStop(1, "rgb(255 255 255 / 0)");
      context.fillStyle = band;
      context.fillRect(x - 200, height * 0.5, 400, height * 0.5);
    }

    if (dark) {
      // Fireflies over the trees.
      for (let k = 0; k < 14; k++) {
        const x = (k * 97 + Math.sin(s.clock * 0.5 + k) * 20) % width;
        const y = height * 0.72 + Math.sin(s.clock * 0.8 + k * 1.7) * height * 0.08;
        context.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.sin(s.clock * 2 + k * 2.3));
        context.fillStyle = "#ffe68a";
        context.beginPath();
        context.arc(x, y, 1.6, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    } else {
      // A pair of birds gliding.
      context.strokeStyle = "#2b3a46";
      context.lineWidth = 1.6;
      for (let k = 0; k < 2; k++) {
        const x = ((s.clock * 22 + k * 30) % (width + 120)) - 60;
        const y = height * (0.24 + k * 0.05) + Math.sin(s.clock + k) * 4;
        const flap = Math.sin(s.clock * 6 + k) * 3;
        context.beginPath();
        context.moveTo(x - 7, y - flap);
        context.quadraticCurveTo(x - 3, y - 3, x, y);
        context.quadraticCurveTo(x + 3, y - 3, x + 7, y - flap);
        context.stroke();
      }
    }
  });

  return (
    <canvas
      ref={ref}
      className="h-full w-full"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        state.current.lookTarget = ((event.clientX - box.left) / box.width) * 2 - 1;
      }}
      onPointerLeave={() => (state.current.lookTarget = 0)}
      aria-label="A valley of ridges and forest; move over it to look around"
    />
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

const SCENES = { travel: Globe, forest: Outdoors, ring: HeavyBag, spark: Ideas };

// What he does when he is not on a route. Each has a small scene of its own beside it, and every scene answers
// the pointer: the globe turns, the bag takes a punch, the valley shifts as you look, ideas connect.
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
