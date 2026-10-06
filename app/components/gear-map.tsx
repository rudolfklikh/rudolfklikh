import { useEffect, useRef } from "react";
import { noise } from "~/lib/noise";
import { gear } from "~/lib/site";

// Canvas pixels per cell of the height grid. Contours are traced through it with marching squares.
const CELL = 12;
// Contour heights. They stop below the summits, so every peak has a clear plateau for its text.
const LEVELS = Array.from({ length: 13 }, (_, i) => 0.1 + i * 0.052);
// Each cell corner pattern (top-left 8, top-right 4, bottom-right 2, bottom-left 1) and the edges its lines join:
// 0 top, 1 right, 2 bottom, 3 left.
const CASES: number[][] = [[], [3, 2], [2, 1], [3, 1], [0, 1], [0, 3, 2, 1], [0, 2], [0, 3], [0, 3], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], []];

type Peak = { x: number; y: number; sx: number; sy: number; lift: number };

// The toolbox as a hiking map: every group of tools is a summit, and the contour lines around it are drawn live.
// The ground swells slowly, rises under the pointer, and the summit you point at grows and lights up.
export function GearMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!wrap || !canvas || !context) return;
    const blocks = [...wrap.querySelectorAll<HTMLElement>("[data-peak]")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let peaks: Peak[] = [];
    // The order the route visits the summits in.
    let route: number[] = [];
    let hot = -1;
    let pointer: { x: number; y: number } | null = null;
    // The bump under the pointer eases in and out, and trails behind it a little.
    const bump = { x: 0, y: 0, lift: 0 };
    let frame = 0;
    let visible = false;
    let last = performance.now();
    let clock = 0;

    function measure() {
      const box = wrap!.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = box.width;
      height = box.height;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      cols = Math.ceil(width / CELL) + 1;
      rows = Math.ceil(height / CELL) + 1;
      field = new Float32Array(cols * rows);
      // A summit sits on the middle of its block and is as wide as the block, so the plateau fits the text.
      peaks = blocks.map((block, i) => {
        const rect = block.getBoundingClientRect();
        return {
          x: rect.left - box.left + rect.width / 2,
          y: rect.top - box.top + rect.height / 2,
          sx: rect.width * 0.45,
          sy: rect.height * 0.5,
          lift: peaks[i]?.lift ?? 0,
        };
      });
      // The route snakes through the map: left to right along one row of summits, back along the next.
      const rowTops = [...new Set(blocks.map((block) => block.parentElement!.offsetTop))].sort((a, b) => a - b);
      route = blocks
        .map((block, i) => ({ i, row: rowTops.indexOf(block.parentElement!.offsetTop) }))
        .sort((a, b) => a.row - b.row || (a.row % 2 === 0 ? 1 : -1) * (peaks[a.i].x - peaks[b.i].x))
        .map((stop) => stop.i);
    }

    function setHot(index: number) {
      if (index === hot) return;
      hot = index;
      blocks.forEach((block, i) => (block.dataset.hot = String(i === index)));
    }

    function heightAt(x: number, y: number) {
      // Rolling ground everywhere, drifting slowly.
      let h = noise(x * 0.0032 + clock * 0.02, y * 0.0032 - clock * 0.013) * 0.25;
      for (const peak of peaks) {
        const dx = (x - peak.x) / peak.sx;
        const dy = (y - peak.y) / peak.sy;
        const d = dx * dx + dy * dy;
        // Flatter on top and steeper on the sides than a plain bell, so neighbours keep a valley between them.
        if (d < 9) h += (1 + peak.lift * 0.5) * Math.exp(-0.5 * Math.pow(d, 1.4));
      }
      if (bump.lift > 0.01) {
        const dx = x - bump.x;
        const dy = y - bump.y;
        h += bump.lift * 0.3 * Math.exp(-(dx * dx + dy * dy) / 9000);
      }
      return h;
    }

    function draw(dt: number) {
      if (!reduced) clock += dt;
      const ease = 1 - Math.exp(-dt * 6);
      peaks.forEach((peak, i) => (peak.lift += ((i === hot ? 1 : 0) - peak.lift) * ease));
      if (pointer) {
        bump.x += (pointer.x - bump.x) * ease;
        bump.y += (pointer.y - bump.y) * ease;
      }
      bump.lift += ((pointer && hot < 0 ? 1 : 0) - bump.lift) * ease;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) field[row * cols + col] = heightAt(col * CELL, row * CELL);
      }

      const style = getComputedStyle(wrap!);
      const ink = style.getPropertyValue("--muted");
      const glow = style.getPropertyValue("--glow");
      const thin = new Path2D();
      const bold = new Path2D();
      const lit = new Path2D();
      const lifted = hot >= 0 ? peaks[hot] : null;
      // Where the line at `level` crosses one edge of the cell.
      const px = [0, 0];
      const py = [0, 0];

      for (let row = 0; row < rows - 1; row++) {
        for (let col = 0; col < cols - 1; col++) {
          const a = field[row * cols + col];
          const b = field[row * cols + col + 1];
          const c = field[(row + 1) * cols + col + 1];
          const d = field[(row + 1) * cols + col];
          const low = Math.min(a, b, c, d);
          const high = Math.max(a, b, c, d);
          for (let n = 0; n < LEVELS.length; n++) {
            const level = LEVELS[n];
            if (level < low) continue;
            if (level > high) break;
            const edges = CASES[(a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)];
            for (let e = 0; e < edges.length; e += 2) {
              for (let end = 0; end < 2; end++) {
                const edge = edges[e + end];
                if (edge === 0) (px[end] = col + (level - a) / (b - a)), (py[end] = row);
                else if (edge === 1) (px[end] = col + 1), (py[end] = row + (level - b) / (c - b));
                else if (edge === 2) (px[end] = col + (level - d) / (c - d)), (py[end] = row + 1);
                else (px[end] = col), (py[end] = row + (level - a) / (d - a));
              }
              let path = n % 4 === 0 ? bold : thin;
              if (lifted) {
                const dx = (px[0] * CELL - lifted.x) / lifted.sx;
                const dy = (py[0] * CELL - lifted.y) / lifted.sy;
                if (dx * dx + dy * dy < 4.4) path = lit;
              }
              path.moveTo(px[0] * CELL, py[0] * CELL);
              path.lineTo(px[1] * CELL, py[1] * CELL);
            }
          }
        }
      }

      context!.clearRect(0, 0, width, height);
      context!.lineCap = "round";
      context!.strokeStyle = ink;
      context!.globalAlpha = 0.34;
      context!.lineWidth = 1;
      context!.stroke(thin);
      context!.globalAlpha = 0.62;
      context!.lineWidth = 1.5;
      context!.stroke(bold);
      if (lifted) {
        context!.strokeStyle = glow;
        context!.globalAlpha = 0.25 + lifted.lift * 0.75;
        context!.lineWidth = 1.7;
        context!.stroke(lit);
      }

      // The route from summit to summit: a dashed line that keeps walking.
      context!.globalAlpha = 0.9;
      context!.strokeStyle = glow;
      context!.lineWidth = 2;
      context!.setLineDash([2, 9]);
      context!.lineDashOffset = -clock * 14;
      context!.beginPath();
      route.forEach((stop, i) => {
        // The line leaves each plateau at its rim instead of crossing the text.
        const peak = peaks[stop];
        const next = peaks[route[i + 1]];
        if (!next) return;
        const angle = Math.atan2(next.y - peak.y, next.x - peak.x);
        const fromX = peak.x + Math.cos(angle) * peak.sx * 1.16;
        const fromY = peak.y + Math.sin(angle) * peak.sy * 1.16;
        const toX = next.x - Math.cos(angle) * next.sx * 1.16;
        const toY = next.y - Math.sin(angle) * next.sy * 1.16;
        const bend = (i % 2 === 0 ? 1 : -1) * 26;
        context!.moveTo(fromX, fromY);
        context!.quadraticCurveTo((fromX + toX) / 2 - Math.sin(angle) * bend, (fromY + toY) / 2 + Math.cos(angle) * bend, toX, toY);
      });
      context!.stroke();
      context!.setLineDash([]);
      context!.globalAlpha = 1;
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(dt);
      frame = visible ? requestAnimationFrame(loop) : 0;
    }

    const onMove = (event: PointerEvent) => {
      const box = wrap.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (bump.lift < 0.02) Object.assign(bump, pointer);
      // The summit under the pointer, if it is within its foothills.
      let nearest = -1;
      let best = 2.6;
      peaks.forEach((peak, i) => {
        const d = ((pointer!.x - peak.x) / peak.sx) ** 2 + ((pointer!.y - peak.y) / peak.sy) ** 2;
        if (d < best) (best = d), (nearest = i);
      });
      setHot(nearest);
    };
    const onLeave = () => {
      pointer = null;
      setHot(-1);
    };
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerdown", onMove);
    wrap.addEventListener("pointerleave", onLeave);

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(wrap);
    measure();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    });
    observer.observe(wrap);

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className="gear-map relative mt-6">
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <ul className="relative mx-auto grid max-w-6xl gap-y-20 px-4 pb-32 pt-24 sm:grid-cols-2 sm:px-8 lg:grid-cols-3 lg:gap-y-28 lg:pb-56 lg:pt-32">
        {gear.map((group, i) => (
          <li key={group.title} className="peak-slot flex justify-center">
            <article data-peak className="peak w-full max-w-[16.5rem] text-center">
              <p className="flex items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <svg viewBox="0 0 12 12" className="peak-mark size-3" fill="currentColor" aria-hidden>
                  <path d="M6 1 11.5 11H.5Z" />
                </svg>
                Peak {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="display peak-title mt-2 text-5xl">{group.title}</h3>
              <p className="mx-auto mt-2 max-w-[16rem] text-sm font-medium leading-relaxed text-muted">{group.blurb}</p>
              <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
                {group.items.map((item, n) => (
                  <li key={item} className={`peak-chip rounded-full px-3 py-1.5 text-[13px] font-bold ${n < 2 ? "peak-chip-main" : ""}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
