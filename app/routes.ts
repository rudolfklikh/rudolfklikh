import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("about", "routes/about.tsx"),
  // The modelling bench for the figure: only while it is being worked on (FIGURE_LAB=1 npm run dev); it never ships.
  // The link preview card, photographed by scripts/og.mjs: same rule.
  ...(process.env.FIGURE_LAB ? [route("lab", "routes/lab.tsx"), route("card", "routes/card.tsx")] : []),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
