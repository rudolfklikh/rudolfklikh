import { Link } from "react-router";
import type { Route } from "./+types/not-found";
import { site } from "~/lib/site";

export function meta({}: Route.MetaArgs) {
  return [{ title: `Off the map, ${site.name}` }, { name: "robots", content: "noindex" }];
}

export default function NotFound() {
  return (
    <section className="hero-sky relative grid min-h-dvh place-items-center px-4 text-center text-white">
      <div>
        <p className="font-mono text-sm font-semibold uppercase tracking-[0.16em]">404, no such trail</p>
        <h1 className="display mt-4 text-7xl sm:text-9xl">Off the map</h1>
        <p className="mx-auto mt-5 max-w-md text-lg">This path leads nowhere. The marked route starts back at the trailhead.</p>
        <Link to="/" className="mt-8 inline-block rounded-full bg-white px-7 py-3 font-bold text-[#0f1e2a] transition-transform duration-300 ease-spring hover:-translate-y-1">
          Back to the trailhead
        </Link>
      </div>
    </section>
  );
}
