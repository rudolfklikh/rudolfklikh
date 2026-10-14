import { useEffect, useRef, useState } from "react";

// The number rolls into place like an odometer: every digit is a strip of figures that slides up to its own.
// The movement is a CSS transition on a transform, so it stays smooth even while the page is busy loading the 3D.
// The strips start on zero; the real number is in the text for screen readers and search engines.
export function CountUp({ to, suffix = "", ms = 1600 }: { to: number; suffix?: string; ms?: number }) {
  const [rolled, setRolled] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const text = to.toLocaleString("en-US");

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setRolled(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setRolled(true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  let digit = 0;
  return (
    <span ref={ref} className="inline-flex">
      <span className="sr-only">
        {text}
        {suffix}
      </span>
      <span aria-hidden className="inline-flex select-none">
        {[...text].map((char, i) => {
          if (!/\d/.test(char)) return <span key={i}>{char}</span>;
          const order = digit++;
          // One full turn of the strip, then on to the figure: the leading digits travel as far as the rest.
          const stop = 10 + Number(char);
          return (
            <span key={i} className="odometer">
              <span
                className="odometer-strip"
                style={{
                  transform: `translateY(${rolled ? -stop * 5 : 0}%)`,
                  transitionDuration: `${ms}ms`,
                  transitionDelay: `${order * 90}ms`,
                }}
              >
                {Array.from({ length: 20 }, (_, n) => (
                  <span key={n}>{n % 10}</span>
                ))}
              </span>
            </span>
          );
        })}
        {suffix}
      </span>
    </span>
  );
}
