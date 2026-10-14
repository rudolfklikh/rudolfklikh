import type { Route } from "./+types/home";
import { Ascent } from "~/components/ascent/ascent";
import { CountUp } from "~/components/count-up";
import { GearMap } from "~/components/gear-map";
import { HeroClimber } from "~/components/hero-climber";
import { HeroScene } from "~/components/hero-scene";
import { Reveal } from "~/components/reveal";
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
    </>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[max(100svh,48rem)] flex-col justify-end">
      <HeroScene
        title={
          <div>
            <h1 className="display whitespace-nowrap text-[clamp(2.75rem,10vw,8rem)]">Rudolf Klikh</h1>
            <p className="mt-2 text-lg font-semibold tracking-wide text-muted sm:mt-3 sm:text-xl">Software Engineer</p>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              <a href="#ascent" className="hero-button hero-button-main">
                My Way
                <span aria-hidden className="hero-button-arrow">
                  ↓
                </span>
              </a>
              <a href="#contact" className="hero-button hero-button-alt">
                <svg viewBox="0 0 24 24" className="size-[1.1rem]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="5" width="18" height="14" rx="2.5" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
                Get in Touch
              </a>
            </div>
          </div>
        }
      >
        <HeroClimber className="absolute -bottom-[6%] right-0 w-[56vw] max-w-[21rem] sm:right-[1%] sm:w-[40vw] sm:max-w-[33rem]" />
      </HeroScene>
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
    <section id="rules" className="relative mx-auto max-w-6xl px-4 pt-8 sm:px-8 sm:pt-12">
      <SectionHeading
        title="How I move on a route"
        intro="Frameworks change every couple of years. The way I work has not, and this is roughly what it looks like."
      />
      <ol className="mt-10 divide-y divide-border border-y border-border">
        {rules.map((rule) => (
          <li key={rule.title}>
            <Reveal className="grid gap-x-12 gap-y-2 py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <h3 className="display text-3xl sm:text-4xl">{rule.title}</h3>
              <p className="text-lg leading-relaxed text-muted">{rule.text}</p>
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
          intro="What is actually in my pack. I reach for the dark ones every day, the rest whenever a project calls for them."
        />
      </div>
      <GearMap />
    </section>
  );
}
