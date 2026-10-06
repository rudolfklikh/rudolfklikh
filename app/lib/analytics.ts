// Google Analytics 4 with Consent Mode v2. The tag only loads in production builds that were given a measurement ID
// (VITE_GA_ID). Until the visitor says yes it runs with analytics_storage denied: no cookies, only anonymous pings.
// Ads signals stay denied for good (there are no ads here).
export const GA_ID: string | undefined = import.meta.env.VITE_GA_ID;

export const analyticsEnabled = import.meta.env.PROD && !!GA_ID;
// The question is only asked where there is something to consent to; in development it shows so it can be seen.
export const consentNeeded = import.meta.env.DEV || !!GA_ID;

const STORAGE_KEY = "consent";
export type Consent = "granted" | "denied";

// Runs in <head> before gtag.js: sets the defaults and re-applies a choice made on an earlier visit.
export const consentScript = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});try{if(localStorage.getItem("${STORAGE_KEY}")==="granted")gtag("consent","update",{analytics_storage:"granted"})}catch(e){}gtag("js",new Date());gtag("config","${GA_ID}");`;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function readConsent(): Consent | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Private mode: the choice holds for this visit only.
  }
  window.gtag?.("consent", "update", { analytics_storage: value });
}

// The footer's "Cookie settings" link asks the banner to come back.
export const OPEN_CONSENT = "consent:open";
