import { HeroScene } from "~/components/hero-scene";
import { site } from "~/lib/site";

// The link preview (Open Graph image): the hero at night, framed at 1200 by 630, with the name, the role and the
// figure on his summit. scripts/og.mjs photographs it to public/og.png. Like the lab, it only exists while
// FIGURE_LAB is set; it never ships.
export const CARD = { width: 1200, height: 630 };

export default function Card() {
  return (
    <div className="fixed left-0 top-0 z-[200] overflow-hidden bg-bg" style={{ width: CARD.width, height: CARD.height }}>
      <HeroScene
        title={
          <div className="pl-6">
            <p className="display whitespace-nowrap text-[7.5rem] leading-[0.9]">{site.name}</p>
            <p className="hero-role mt-3 !text-[1.9rem]">{site.role}</p>
          </div>
        }
      >
        <img src="/hero-figure-dark.webp" alt="" className="absolute -bottom-[4%] right-[2%] w-[400px]" />
      </HeroScene>
      <p className="absolute bottom-7 left-0 right-0 z-30 mx-auto max-w-6xl px-14 text-lg font-semibold text-[#eef4fa]/70">
        {site.url.replace(/^https?:\/\//, "")}
      </p>
    </div>
  );
}
