import type { Route } from "./+types/home";
import { Ascent } from "~/components/ascent/ascent";
import { CountUp } from "~/components/count-up";
import { GearMap } from "~/components/gear-map";
import { HeroClimber } from "~/components/hero-climber";
import { HeroScene } from "~/components/hero-scene";
import { Reveal } from "~/components/reveal";
import { Waymarks } from "~/components/waymarks";
import { pageMeta } from "~/lib/meta";
import { rules, site, tripLog } from "~/lib/site";

export function meta({}: Route.MetaArgs) {
  return pageMeta({
    title: `${site.name}, ${site.role}: architecture, state, performance`,
    description: site.description,
    path: "/",
  });
}

export default function Home() {
  return (
    <>
      <Hero />
      <TripLog />
      <Ascent />
      <Rules />
      <Gear />
      <Training />
    </>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[max(100svh,48rem)] flex-col justify-end">
      <HeroScene
        copy
        title={
          <h1 className="display text-[clamp(4.5rem,19vw,11rem)]">
            Rudolf
            <br />
            Klikh
          </h1>
        }
      >
        <HeroClimber className="absolute -bottom-[6%] right-0 w-[56vw] max-w-[21rem] sm:right-[1%] sm:w-[40vw] sm:max-w-[33rem]" />
      </HeroScene>
      {/* The copy stands in the mist at the foot of the mountains, and the page goes on from there. */}
      <div className="hero-copy relative z-10 mx-auto grid w-full max-w-6xl gap-x-12 gap-y-5 px-4 pb-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="animate-float-in">
          <p className="max-w-2xl text-xl font-bold leading-snug sm:text-2xl">Software engineer. I build systems that hold at altitude.</p>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            System design, predictable state and performance for high-traffic products. The problem picks the tool,
            and the route is planned before the first step.
          </p>
        </div>
        <div className="animate-float-in flex flex-wrap items-center gap-x-7 gap-y-4">
          <a
            href="#ascent"
            className="inline-flex h-13 items-center gap-3 rounded-full bg-text px-7 py-3.5 font-mono text-sm font-bold uppercase tracking-wider text-bg shadow-card transition-transform duration-300 ease-spring hover:-translate-y-1"
          >
            Start the climb
            <span className="animate-bob">↓</span>
          </a>
          <a href="#contact" className="group font-mono text-sm font-bold uppercase tracking-wider">
            Get in touch{" "}
            <span className="inline-block transition-transform duration-300 ease-spring group-hover:translate-x-1.5">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <>
      <h2 className="display text-6xl sm:text-7xl">{title}</h2>
      {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>}
    </>
  );
}

function TripLog() {
  return (
    <section aria-label="Trip log" className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-8 sm:pb-32">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {tripLog.map((entry) => (
          <div key={entry.label} className="border-t-2 border-text pt-4">
            <dd className="display text-6xl text-primary sm:text-7xl">
              <CountUp to={entry.value} suffix={entry.suffix} />
            </dd>
            <dt className="mt-2 max-w-[15rem] text-sm font-medium leading-snug text-muted sm:text-base">{entry.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Rules() {
  return (
    <section id="rules" className="relative mx-auto max-w-6xl px-4 pt-24 sm:px-8 sm:pt-32">
      <SectionHeading
        title="How I move on a route"
        intro="Tools change with the weather. These four rules have held on every codebase I have worked in."
      />
      <ol className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2">
        {rules.map((rule, i) => (
          <li key={rule.title}>
            <Reveal className="flex gap-5">
              <span className="display text-6xl text-[color-mix(in_srgb,var(--ice)_55%,transparent)]">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-xl font-extrabold">{rule.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{rule.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Gear() {
  return (
    <section id="gear" className="relative pt-28 sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <SectionHeading
          title="Gear I climb with"
          intro="Six summits on one map, a dashed route between them. Tools are picked per route, not per habit; the dark ones never leave the pack."
        />
      </div>
      <GearMap />
    </section>
  );
}

function Training() {
  return (
    <section id="training" className="mx-auto max-w-6xl px-4 pt-10 sm:px-8 sm:pt-14">
      <SectionHeading
        title="Waymarks"
        intro="What the route has taught me so far, from the first lecture to the last summit."
      />
      <Waymarks />
    </section>
  );
}
