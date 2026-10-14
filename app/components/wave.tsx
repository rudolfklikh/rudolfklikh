// A soft, slightly wavy edge in the page colour, where a full-bleed section meets the page: so sections do not
// end in a ruler-straight line. `top` turns it over for the upper edge of a section.
export function Wave({ top = false, className = "" }: { top?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 40"
      preserveAspectRatio="none"
      className={`pointer-events-none h-[clamp(14px,2.4vw,34px)] w-full ${top ? "rotate-180" : ""} ${className}`}
    >
      <path d="M0 40V24C150 8 330 4 520 14S880 34 1060 24 1340 6 1440 14V40Z" className="fill-bg" />
    </svg>
  );
}
