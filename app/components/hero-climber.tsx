import { useEffect, useRef, useState } from "react";
import type { HeroFigure } from "./hero-figure";

// Rudolf's figure on a summit of his own. The live 3D scene (see hero-figure.ts) needs three.js and a moment to
// mould the figure, so until it is ready its posters stand in: shots of that very scene by day and by night
// (npm run posters), shown with the page itself. The live scene takes over without a jump, frame for frame.
export function HeroClimber({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let figure: HeroFigure | undefined;
    let cancelled = false;
    import("./hero-figure")
      .then(({ createHeroFigure }) => {
        if (cancelled || !ref.current) return;
        figure = createHeroFigure(ref.current);
        // Hand over once the scene has drawn its first frames.
        requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setReady(true)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      figure?.dispose();
    };
  }, []);

  return (
    <div className={`aspect-[1056/1157] ${className}`}>
      {(["light", "dark"] as const).map((theme) => (
        <img
          key={theme}
          src={`/hero-figure-${theme}.webp`}
          alt=""
          aria-hidden
          fetchPriority="high"
          className={`figure-poster figure-poster-${theme} absolute inset-0 h-full w-full ${ready ? "figure-poster-gone" : ""}`}
        />
      ))}
      <canvas
        ref={ref}
        role="img"
        aria-label="Rudolf's figure sitting on a summit; click him and he waves"
        className={`pointer-events-auto absolute inset-0 h-full w-full ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
