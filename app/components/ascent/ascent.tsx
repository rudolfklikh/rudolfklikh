import { useEffect, useRef, useState } from "react";
import { CLIMB_TO } from "~/components/terminal";
import { camps } from "~/lib/site";
import { Wave } from "~/components/wave";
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
  const stageRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLOListElement>(null);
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

    // Building the mountain is heavy but done in small slices, so it starts in the background soon after the page
    // has loaded, and is ready long before anyone scrolls down to it. Getting close starts it at once.
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      return load();
    };
    const load = () =>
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
      { rootMargin: "200% 0px" },
    );
    near.observe(section);
    const early = window.setTimeout(() => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 2000 });
      else void start();
    }, 1800);

    // Below the wide layout the mountain takes all the height the story leaves it, so the stage needs to know how
    // tall the story is: as tall as its longest chapter, which only changes with the width and the font.
    const stage = stageRef.current;
    const story = storyRef.current;
    const storySize = new ResizeObserver(() => {
      if (stage && story) stage.style.setProperty("--story", `${story.offsetHeight}px`);
    });
    if (story) storySize.observe(story);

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
      window.clearTimeout(early);
      observer.disconnect();
      storySize.disconnect();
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
      <div ref={stageRef} className="ascent-sky sticky top-0 h-dvh overflow-hidden">
        <div aria-hidden className="dusk absolute inset-0" />
        <div className="ascent-view">
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`ascent-canvas absolute inset-0 h-full w-full transition-opacity duration-1000 ${mode === "live" ? "opacity-100" : "opacity-0"}`}
        />

        {/* Pins over the camps; the scene moves them every frame. */}
        <div className="ascent-pins pointer-events-none absolute inset-0 overflow-hidden">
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
          </header>

          {/* All chapters share one grid cell, so the block is as tall as the longest of them and nothing jumps.
              Below the wide layout each chapter starts right under the mountain; on wide screens the block stands in
              the middle of the height, each chapter centred in it. */}
          <ol ref={storyRef} className="grid items-start lg:absolute lg:left-8 lg:top-1/2 lg:w-[29rem] lg:-translate-y-1/2 lg:items-center">
            {camps.map((camp, i) => {
              const current = i === active;
              return (
                <li key={camp.label} data-active={current} className="camp-card col-start-1 row-start-1">
                  <article className="max-w-xl lg:max-w-md">
                    <p className="camp-part text-sm text-muted">{camp.period}</p>
                    <h3 className="camp-part display mt-1 whitespace-nowrap text-[clamp(2rem,7vw,3.4rem)]">{camp.place}</h3>
                    <p className="camp-part mt-1 text-lg font-bold sm:text-xl">{camp.role}</p>
                    <p className="camp-part mt-3 text-[15px] leading-relaxed sm:text-lg">{camp.note}</p>
                    {camp.points.length > 0 && (
                      <ul className="camp-part camp-points mt-4 hidden space-y-2 text-[15px] leading-snug text-muted sm:block">
                        {camp.points.map((point) => (
                          <li key={point} className="camp-point pl-4">
                            {point}
                          </li>
                        ))}
                      </ul>
                    )}
                    {camp.flag && <p className="camp-part mt-3 text-[15px] font-bold text-primary">{camp.flag}</p>}
                    {camp.stack && (
                      <ul className="camp-part mt-4 hidden flex-wrap gap-1.5 sm:flex">
                        {camp.stack.map((tech) => (
                          <li key={tech} className="camp-badge">
                            {tech}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="camp-part mt-5 flex items-center gap-5 text-sm font-bold">
                      {i > 0 && (
                        <button type="button" tabIndex={current ? 0 : -1} onClick={() => goTo(i - 1)} className="camp-nav text-muted">
                          ← {camps[i - 1].label}
                        </button>
                      )}
                      {i < LAST ? (
                        <button type="button" tabIndex={current ? 0 : -1} onClick={() => goTo(i + 1)} className="camp-nav">
                          {camps[i + 1].label} →
                        </button>
                      ) : (
                        <a href="#contact" tabIndex={current ? 0 : -1} className="camp-nav text-primary">
                          Get in touch →
                        </a>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

      </div>

      {/* Soft wavy edges where the stage meets the page; under the top one the sky fades in from the page colour. */}
      <Wave top className="absolute inset-x-0 top-0 z-20" />
      <Wave className="absolute inset-x-0 bottom-0 z-20" />
      {/* The climb ends in mist of the page colour, so the next section has no edge to cross. */}
      <div aria-hidden className="ascent-end pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[34vh]" />
    </section>
  );
}
