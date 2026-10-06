import { useEffect, useRef } from "react";
import { waymarks } from "~/lib/site";

// The line of the climb, in a drawing 1200 wide and 300 tall, and the places on it where a waymark stands.
const LINE = "M0 268C50 264 80 248 120 244S290 208 360 198 530 160 600 150 770 110 840 100s170-42 240-52 90-18 120-22";
const STOPS: [number, number][] = [
  [120, 244],
  [360, 198],
  [600, 150],
  [840, 100],
  [1080, 48],
];

// What the route has taught, as waypoints on one rising line. The line is drawn as the section scrolls into view,
// and every waypoint lights up when the line reaches it. On phones the same line runs down the left edge.
export function Waymarks() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const stops = [...node.querySelectorAll<HTMLElement>("[data-stop]")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.style.setProperty("--drawn", "1");
      stops.forEach((stop) => (stop.dataset.reached = "true"));
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const drawn = Math.min(1, Math.max(0, (window.innerHeight * 0.85 - box.top) / (box.height * 0.85)));
      node.style.setProperty("--drawn", drawn.toFixed(4));
      stops.forEach((stop, i) => (stop.dataset.reached = String(drawn >= (i + 0.9) / (stops.length + 0.6))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="waymarks relative mt-12 xl:mt-52">
      <svg aria-hidden viewBox="0 0 1200 300" className="hidden w-full overflow-visible xl:block">
        <path d={LINE} fill="none" stroke="var(--border)" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
        <path d={LINE} pathLength={1} fill="none" stroke="var(--glow)" strokeWidth="3" strokeLinecap="round" className="waymarks-line" />
      </svg>
      {/* The same line for phones: straight down the left edge. */}
      <div aria-hidden className="absolute bottom-2 left-[7px] top-2 w-0.5 bg-border xl:hidden">
        <div className="waymarks-rail h-full w-full origin-top bg-glow" />
      </div>
      <ol className="space-y-10 xl:space-y-0">
        {waymarks.map((mark, i) => (
          <li
            key={mark.title}
            data-stop
            className="waymark relative pl-9 xl:absolute xl:w-[12rem] xl:-translate-x-1/2 xl:pl-0"
            style={{ "--x": `${(STOPS[i][0] / 1200) * 100}%`, "--y": `${(1 - STOPS[i][1] / 300) * 100}%` } as React.CSSProperties}
          >
            <span aria-hidden className="waymark-dot absolute left-0 top-1.5 xl:left-1/2 xl:top-auto" />
            <p className="font-mono text-xs font-bold tracking-[0.16em] text-primary">{String(i + 1).padStart(2, "0")}</p>
            <h3 className="display mt-1 text-3xl">{mark.title}</h3>
            <p className="mt-2 text-sm font-medium leading-snug text-muted">{mark.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
