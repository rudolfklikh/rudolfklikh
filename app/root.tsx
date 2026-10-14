import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";

import type { Route } from "./+types/root";
import "./app.css";
import { ConsentBanner } from "./components/consent-banner";
import { Footer } from "./components/footer";
import { Header } from "./components/header";
import { Terminal } from "./components/terminal";
import { analyticsEnabled, consentScript, GA_ID } from "./lib/analytics";

// Runs before first paint so the prerendered page never flashes the wrong theme. Night by default, whatever the
// system prefers; day only once the visitor has switched to it (the choice is kept in localStorage).
const themeScript = `(function(){var t="dark";try{if(localStorage.getItem("theme")==="light")t="light"}catch(e){}document.documentElement.dataset.theme=t})()`;

export const links: Route.LinksFunction = () => [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Browser chrome takes the colour of the top of the night sky, the theme every visit starts in. */}
        <meta name="theme-color" content="#040914" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {analyticsEnabled && (
          <>
            <script dangerouslySetInnerHTML={{ __html: consentScript }} />
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
          </>
        )}
        <Meta />
        <Links />
      </head>
      <body id="top" className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <ConsentBanner />
        <Terminal />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something broke";
  let details = "An unexpected error occurred.";

  if (isRouteErrorResponse(error) && error.status === 404) {
    message = "404";
    details = "This page does not exist.";
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }

  return (
    <section className="mx-auto max-w-5xl px-4 pb-24 pt-40 sm:px-6">
      <h1 className="display text-7xl">{message}</h1>
      <p className="mt-4 text-muted">{details}</p>
    </section>
  );
}
