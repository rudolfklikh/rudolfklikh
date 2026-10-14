import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();
let shiftTimer = 0;
// Half turns of the sky wheel so far. It only ever turns forwards: every switch is the next sunset or sunrise.
let halfTurns: number | null = null;

// How long the time-lapse runs, in ms (the same as --lapse in app.css).
const LAPSE = 3400;

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

// Switches day and night and remembers the choice. The switch is a time-lapse: the sky wheel carries the sun
// down and the moon up (or the other way), the colours cross-fade, clouds and birds race across the sky, and the 3D mountain follows the attribute on <html>.
// The colours are not animated one by one (that made the browser restyle and repaint the whole page on every
// frame): the page is cross-faded from the old picture to the new one as a view transition, which the GPU blends,
// while the sky wheel and the dusk animate live inside the new picture.
export function setTheme(next: Theme) {
  if (currentTheme() === next) return;
  const root = document.documentElement;
  halfTurns = (halfTurns ?? (currentTheme() === "dark" ? 1 : 0)) + 1;
  // Everything that reads the theme hears about it after the page has actually switched: with a view transition
  // that happens a moment later, and a toggle told too early would keep asking for the theme it already has.
  const apply = () => {
    root.style.setProperty("--sky-turn", `${halfTurns! * 180}deg`);
    root.dataset.theme = next;
    root.classList.add("theme-shift");
    listeners.forEach((listener) => listener());
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still && "startViewTransition" in document) document.startViewTransition(apply);
  else apply();
  // Time runs fast for a moment: everything drifting in the sky speeds up, then settles.
  const drifting = [...document.querySelectorAll(".hero-cloud, .flock")].flatMap((node) => node.getAnimations());
  drifting.forEach((animation) => animation.updatePlaybackRate(26));
  window.clearTimeout(shiftTimer);
  shiftTimer = window.setTimeout(() => {
    root.classList.remove("theme-shift");
    drifting.forEach((animation) => animation.updatePlaybackRate(1));
  }, LAPSE);
  try {
    localStorage.setItem("theme", next);
  } catch {}
}

// The real value is set on <html> before hydration, so the prerendered page gets null and the client the theme.
export function useTheme() {
  return useSyncExternalStore<Theme | null>(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentTheme,
    () => null,
  );
}
