import { useRef } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/about";
import { HeroScene } from "~/components/hero-scene";
import { PeakMark } from "~/components/logo";
import { OffRoute } from "~/components/off-route";
import { Wave } from "~/components/wave";
import { pageMeta } from "~/lib/meta";
import { about, site } from "~/lib/site";

export function meta({}: Route.MetaArgs) {
  return pageMeta({
    title: `About ${site.name}, ${site.role}`,
    description: about.story[0].slice(0, 155),
    path: "/about",
  });
}

export default function About() {
  return (
    <>
      <section className="relative h-[max(100svh,48rem)]">
        <HeroScene
          foot="4%"
          titleAt="46%"
          title={
            <h1 className="display text-[clamp(2.5rem,8vw,6.5rem)]">
              The climber
              <br />
              behind the route
            </h1>
          }
        />
        <Wave className="absolute inset-x-0 bottom-0 z-20 dark:hidden" />
      </section>

      {/* The pass is as tall as the story beside it. At night the hero ends in mist, and the pass rises into it. */}
      <section className="relative mx-auto grid max-w-6xl gap-x-14 gap-y-12 px-4 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-2 dark:-mt-28 sm:dark:-mt-40">
        <Pass />
        <div className="space-y-6 text-lg leading-relaxed">
          {about.story.map((paragraph, i) => (
            <p key={i} className={i === 0 ? "text-2xl font-bold leading-snug" : "text-muted"}>
              {paragraph}
            </p>
          ))}
          <p className="pt-4">
            <Link to="/#ascent" className="group font-mono text-sm font-bold uppercase tracking-wider">
              See the whole route{" "}
              <span className="inline-block transition-transform duration-300 ease-spring group-hover:translate-x-1.5">→</span>
            </Link>
          </p>
        </div>
      </section>

      <OffRoute />
    </>
  );
}

// An expedition pass instead of a portrait. It leans towards the pointer, and a glare follows it across the card.
function Pass() {
  const ref = useRef<HTMLDivElement>(null);

  function lean(event: React.PointerEvent) {
    const card = ref.current;
    if (!card || event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2));
    card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2));
    card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  }

  function settle() {
    ref.current?.style.setProperty("--rx", "0");
    ref.current?.style.setProperty("--ry", "0");
  }

  return (
    <div
      ref={ref}
      onPointerMove={lean}
      onPointerLeave={settle}
      className="pass relative flex min-h-[26rem] flex-col overflow-hidden rounded-[1.75rem] bg-[#0b1724] p-7 text-[#e9f1f7] shadow-card sm:p-9"
    >
      <div aria-hidden className="topo absolute inset-0 opacity-[0.14]" />
      <div aria-hidden className="pass-glare absolute inset-0" />
      <div className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between">
          <PeakMark className="h-6 w-10 text-[#ff8a5c]" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#7f95a8]">Expedition pass</p>
        </div>
        <p className="display mt-auto pt-10 text-7xl sm:text-8xl">
          {site.firstName}
          <br />
          {site.lastName}
        </p>
        <dl className="mt-8 flex flex-wrap justify-between gap-x-8 gap-y-4 border-t border-white/15 pt-6">
          {about.pass.map((field) => (
            <div key={field.label}>
              <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#7f95a8]">{field.label}</dt>
              <dd className="mt-0.5 whitespace-nowrap font-bold leading-snug">{field.value}</dd>
            </div>
          ))}
        </dl>
        {/* The strip a gate would scan. */}
        <div aria-hidden className="mt-8 h-9 bg-[repeating-linear-gradient(to_right,#e9f1f7_0_2px,transparent_2px_5px,#e9f1f7_5px_6px,transparent_6px_11px,#e9f1f7_11px_14px,transparent_14px_17px)] opacity-80" />
      </div>
    </div>
  );
}
