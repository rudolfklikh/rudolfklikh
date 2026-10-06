import { useEffect, useState } from "react";
import { type Consent, consentNeeded, OPEN_CONSENT, readConsent, saveConsent } from "~/lib/analytics";

// Asks once whether analytics may use cookies: a small card at the bottom of the screen. The page behind stays
// usable. Rendered only on the client (the choice lives in localStorage), so the prerendered HTML never carries it.
export function ConsentBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (consentNeeded && readConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT, reopen);
  }, []);

  if (!open) return null;

  const choose = (value: Consent) => {
    saveConsent(value);
    setOpen(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:pb-6">
      <div
        role="dialog"
        aria-labelledby="consent-title"
        className="consent glass pointer-events-auto grid w-full max-w-2xl items-center gap-x-8 gap-y-4 rounded-3xl px-6 py-5 sm:grid-cols-[1fr_auto] sm:px-8"
      >
        <div>
          <p id="consent-title" className="display text-3xl">
            Cookies at base camp?
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            I use Google Analytics to see which pages people read. Nothing is tracked with cookies unless you say yes.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-full bg-glow px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-transform duration-300 ease-spring hover:-translate-y-0.5"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-full border border-[color-mix(in_srgb,var(--text)_30%,transparent)] px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-transform duration-300 ease-spring hover:-translate-y-0.5"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
