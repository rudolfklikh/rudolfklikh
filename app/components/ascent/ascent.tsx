import { useEffect, useRef, useState } from "react";
import { CLIMB_TO } from "~/components/terminal";
import { camps } from "~/lib/site";
import type { AscentScene } from "./scene";

const LAST = camps.length - 1;
// The last stretch of the section (px) is left for the mist that closes over the stage, after the climb is done.
const EXIT = 260;

// The career roadmap as a climb. The section is several screens tall and its stage sticks to the viewport:
// scrolling through it walks the climber up the trail while the camera circles the mountain with them.
// Every camp on the way is a stop of the CV, and its card slides in when the climber gets there.
export function Ascent() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  // "loading" until the 3D scene is up; "flat" when WebGL is not available and the cards carry the story alone.
  const [mode, setMode] = useState<"loading" | "live" | "flat">("loading");

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    let scene: AscentScene | undefined;
    let cancelled = false;
    let visible = false;

    function measure() {
      const rect = section!.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight - EXIT);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      scene?.setProgress(progress);
      section!.style.setProperty("--climb", progress.toFixed(4));
      setActive(Math.round(progress * LAST));
    }

    // Building the mountain is heavy, so it waits until the section is within a screen of the window:
    // the hero above it has the machine to itself while it is on show.
    const start = () =>
      import("./scene")
      .then(({ createAscentScene }) =>
        createAscentScene({
          canvas,
          pins: pinRefs.current.filter((pin): pin is HTMLButtonElement => pin !== null),
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        }),
      )
      .then((built) => {
        // The mountain takes a moment to build; the page may have moved on by then.
        if (cancelled) return built.dispose();
        scene = built;
        measure();
        scene.setRunning(visible);
        setMode("live");
      })
      .catch(() => !cancelled && setMode("flat"));
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void start();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(section);

    // The scene only renders while the section is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scene?.setRunning(visible);
    });
    observer.observe(section);

    // Dragging sideways turns the camera around the mountain; vertical swipes still scroll the page.
    let dragX: number | null = null;
    const onDown = (event: PointerEvent) => {
      dragX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (dragX === null) return;
      scene?.orbit((dragX - event.clientX) * 0.006, true);
      dragX = event.clientX;
    };
    const onUp = () => {
      dragX = null;
      scene?.orbit(0, false);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    // The terminal's `climb` command asks for a camp by number.
    const onClimb = (event: Event) => goTo((event as CustomEvent<number>).detail);
    window.addEventListener(CLIMB_TO, onClimb);

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelled = true;
      near.disconnect();
      observer.disconnect();
      window.removeEventListener(CLIMB_TO, onClimb);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      scene?.dispose();
    };
  }, []);

  // Scrolls the page to the point where the climber stands at camp `index`.
  function goTo(index: number) {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const travel = section.offsetHeight - window.innerHeight - EXIT;
    window.scrollTo({ top: top + (Math.min(LAST, Math.max(0, index)) / LAST) * travel, behavior: "smooth" });
  }

  return (
    <section id="ascent" ref={sectionRef} className="relative" style={{ height: `calc(${LAST * 190 + 100}vh + ${EXIT}px)` }}>
      {/* Scrolls away with the page above, so the stage has no upper edge when it arrives. */}
      <div aria-hidden className="ascent-top pointer-events-none absolute inset-x-0 top-0 z-10 h-56" />
      <div className="ascent-sky sticky top-0 h-dvh overflow-hidden">
        <div aria-hidden className="dusk absolute inset-0" />
        <div className="ascent-view">
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`ascent-canvas absolute inset-0 h-full w-full transition-opacity duration-1000 ${mode === "live" ? "opacity-100" : "opacity-0"}`}
        />

        {/* Pins over the camps; the scene moves them every frame. */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {camps.map((camp, i) => (
            <button
              key={camp.label}
              ref={(node) => {
                pinRefs.current[i] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden
              data-active={i === active}
              onClick={() => goTo(i)}
              className="pin"
            >
              <span className="pin-body">{camp.pin}</span>
            </button>
          ))}
        </div>

        </div>

        {/* Mist in the colour of the haze, so the story reads on any slope behind it. */}
        <div aria-hidden className="ascent-mist pointer-events-none absolute inset-0" />

        <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-6xl flex-col justify-between px-4 pb-5 pt-6 sm:px-8 sm:pb-9 sm:pt-10">
          <header>
            <h2 className="display text-4xl sm:text-6xl">The ascent</h2>
            <p className="mt-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-muted">Scroll &amp; Drag</p>
          </header>

          {/* All chapters share one grid cell, so the block is as tall as the longest of them and nothing jumps. */}
          <ol className="grid items-end lg:w-[29rem]">
            {camps.map((camp, i) => {
              const current = i === active;
              return (
                <li key={camp.label} data-active={current} className="camp-card col-start-1 row-start-1">
                  <article>
                    <p className="camp-part flex items-baseline gap-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-primary">
                      <span>{camp.label}</span>
                      <span aria-hidden className="h-px flex-1 bg-current opacity-40" />
                      <span>{camp.altitude}</span>
                    </p>
                    <h3 className="camp-part display mt-2 text-[2.6rem] sm:mt-3 sm:text-6xl lg:text-[4.75rem]">{camp.place}</h3>
                    <p className="camp-part mt-2 text-lg font-extrabold sm:mt-3 sm:text-xl">{camp.role}</p>
                    <p className="camp-part mt-1 font-mono text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      {camp.period}
                      {camp.team && <span className="ml-4">Rope team of {camp.team}</span>}
                    </p>
                    <p className="camp-part mt-3 max-w-xl text-[15px] leading-relaxed sm:mt-4 sm:text-lg lg:max-w-md">{camp.note}</p>
                    <ol className="camp-part camp-points mt-5 hidden max-w-xl sm:block lg:max-w-md">
                      {camp.points.map((point, n) => (
                        <li key={point} className="flex gap-4 border-t border-[color-mix(in_srgb,var(--text)_16%,transparent)] py-2.5 text-[15px] leading-snug">
                          <span className="pt-0.5 font-mono text-[11px] font-bold text-primary">{String(n + 1).padStart(2, "0")}</span>
                          {point}
                        </li>
                      ))}
                    </ol>
                    {camp.flag && (
                      <p className="camp-part mt-3 flex items-center gap-2.5 text-[15px] font-extrabold text-primary">
                        <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor" aria-hidden>
                          <path d="M5 2h1.8v20H5zM8 3.5l11 4-11 4.5Z" />
                        </svg>
                        {camp.flag}
                      </p>
                    )}
                    {camp.stack && (
                      <p className="camp-part mt-4 hidden max-w-xl font-mono text-[11px] font-bold uppercase leading-relaxed tracking-[0.1em] text-muted sm:block lg:max-w-md">
                        {camp.stack.join("  /  ")}
                      </p>
                    )}
                    <div className="camp-part mt-4 flex items-center gap-3 sm:mt-6">
                      <button
                        type="button"
                        aria-label="Previous camp"
                        tabIndex={current ? 0 : -1}
                        disabled={i === 0}
                        onClick={() => goTo(i - 1)}
                        className="camp-step"
                      >
                        ↓
                      </button>
                      {i < LAST ? (
                        <button type="button" aria-label="Next camp" tabIndex={current ? 0 : -1} onClick={() => goTo(i + 1)} className="camp-step camp-step-up">
                          ↑
                        </button>
                      ) : (
                        <a
                          href="#contact"
                          tabIndex={current ? 0 : -1}
                          className="inline-flex h-12 items-center rounded-full bg-glow px-6 font-mono text-xs font-bold uppercase tracking-wider text-white transition-transform duration-300 ease-spring hover:-translate-y-0.5"
                        >
                          Plan the next route →
                        </a>
                      )}
                      <span className="ml-2 font-mono text-xs font-bold tracking-[0.14em] text-muted">
                        <span className="text-text">{String(i + 1).padStart(2, "0")}</span> / {String(camps.length).padStart(2, "0")}
                      </span>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Altitude rail: the summit is at the top, and it fills from the bottom as you climb. */}
        <nav aria-label="Camps" className="absolute right-3 top-[27%] hidden h-[30vh] -translate-y-1/2 sm:right-8 sm:block lg:top-1/2 lg:h-[44vh]">
          <div className="absolute bottom-0 right-[7px] top-0 w-0.5 rounded-full bg-[color-mix(in_srgb,var(--text)_22%,transparent)]">
            <div className="h-full w-full origin-bottom rounded-full bg-glow" style={{ transform: "scaleY(var(--climb, 0))" }} />
          </div>
          <ol className="relative flex h-full flex-col-reverse justify-between">
            {camps.map((camp, i) => (
              <li key={camp.label} className="-my-2">
                <button
                  type="button"
                  aria-current={i === active ? "step" : undefined}
                  onClick={() => goTo(i)}
                  className="group flex items-center gap-3 py-0.5 font-mono text-xs font-bold uppercase tracking-wider"
                >
                  <span className={`transition-opacity duration-300 ${i === active ? "opacity-100" : "opacity-55 group-hover:opacity-100"}`}>
                    {camp.label}
                  </span>
                  <span
                    className={`size-4 rounded-full border-2 transition-all duration-300 ease-spring ${
                      i <= active ? "border-glow bg-glow" : "border-text bg-[var(--haze)]"
                    } ${i === active ? "scale-125 shadow-[0_0_0_5px_rgb(255_106_61/0.25)]" : ""}`}
                  />
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      {/* The climb ends in mist of the page colour, so the next section has no edge to cross. */}
      <div aria-hidden className="ascent-end pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[34vh]" />
    </section>
  );
}
