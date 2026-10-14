import { Link } from "react-router";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const nav = [
  { to: "/#ascent", label: "Ascent" },
  { to: "/#gear", label: "Gear" },
  { to: "#contact", label: "Contact" },
  // Its own page, so it stands a little apart from the links into this one.
  { to: "/about", label: "About" },
];

// Floats over the sky at the top of every page; it takes the ink colour of the theme, like the hero text under it.
export function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-30 text-text">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-5 sm:gap-8">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative font-mono text-[13px] font-semibold uppercase tracking-[0.14em] after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100 ${
                item.to === "/about" ? "md:ml-8" : "hidden md:block"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
