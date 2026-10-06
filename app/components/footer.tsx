import { consentNeeded, OPEN_CONSENT } from "~/lib/analytics";
import { site } from "~/lib/site";
import { OPEN_TERMINAL } from "./terminal";

const linkClass =
  "inline-flex h-12 items-center gap-2.5 rounded-full border border-[color-mix(in_srgb,var(--text)_30%,transparent)] px-6 font-mono text-sm font-bold uppercase tracking-wider transition-[transform,background-color] duration-300 ease-spring hover:-translate-y-1 hover:bg-[color-mix(in_srgb,var(--text)_8%,transparent)]";

// The contact block doubles as the footer, in the colours of the page: light by day, dark at night.
export function Footer() {
  return (
    <footer id="contact" className="relative mt-10 text-text">
      <div className="relative overflow-hidden">
        <div aria-hidden className="topo topo-fade absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 sm:px-8 sm:pt-24">
          <h2 className="display text-6xl sm:text-8xl lg:text-9xl">
            Planning a hard route?
            <br />
            <span className="text-primary">Let's rope up.</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Large codebases, real-time data, performance budgets, a product that has to scale with the team. Tell me where
            you are heading and I'll tell you how I would get there.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${site.email}`}
              className="inline-flex h-12 items-center rounded-full bg-glow px-7 font-mono text-sm font-bold uppercase tracking-wider text-white transition-transform duration-300 ease-spring hover:-translate-y-1"
            >
              {site.email}
            </a>
            <a href={site.links.linkedin} target="_blank" rel="noreferrer" className={linkClass}>
              LinkedIn ↗
            </a>
            <a href={site.links.github} target="_blank" rel="noreferrer" className={linkClass}>
              GitHub ↗
            </a>
          </div>
          <div className="mt-20 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 font-mono text-xs text-muted">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span>
                © {new Date().getFullYear()} {site.name}
              </span>
              {consentNeeded && (
                <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))} className="hover:text-text">
                  Cookie settings
                </button>
              )}
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_TERMINAL))}
              className="font-bold uppercase tracking-wider text-text hover:text-primary"
            >
              &gt;_ Terminal <span className="hidden sm:inline">(press ~)</span>
            </button>
            <a href="#top" className="font-bold uppercase tracking-wider text-text hover:text-primary">
              Back to the trailhead ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
