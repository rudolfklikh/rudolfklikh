import { Link } from "react-router";
import { site } from "~/lib/site";

// One unbroken line: a main summit and its shoulder.
export function PeakMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 22" className={className} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 20 12.5 3l6.5 10.5L23 8.5 32 20" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" aria-label={`${site.name}, home`} className="group flex items-center gap-2.5">
      <PeakMark className="h-5 w-8 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5" />
      <span className="font-mono text-[13px] font-bold uppercase tracking-[0.3em]">Klikh</span>
    </Link>
  );
}
