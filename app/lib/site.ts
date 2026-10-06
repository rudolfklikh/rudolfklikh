// The address the site is served from; canonical links are built from it. Set VITE_SITE_URL for the real domain.
const siteUrl: string =
  import.meta.env?.VITE_SITE_URL ??
  (typeof process !== "undefined" ? process.env.VITE_SITE_URL : undefined) ??
  "https://rudolfklikh.com";

export const site = {
  name: "Rudolf Klikh",
  firstName: "Rudolf",
  lastName: "Klikh",
  role: "Software Engineer",
  url: siteUrl.replace(/\/$/, ""),
  email: "rudolfklikh@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/rudolfklikh/",
    github: "https://github.com/rudolfklikh",
  },
  // Shown under the link in search results, so it stays under 160 characters.
  description:
    "Software engineer with 7+ years on high-traffic web systems: system design, predictable state, performance and architecture that scales with the team.",
};

// The numbers worth saying out loud, straight from the CV.
export const tripLog: { value: number; suffix: string; label: string }[] = [
  { value: 7, suffix: "+", label: "years on the route" },
  { value: 30, suffix: "%", label: "fewer production bugs after full unit and E2E coverage" },
  { value: 40, suffix: "%", label: "shorter builds after splitting the Nx libraries" },
  { value: 2100, suffix: "", label: "people in the hackathon my team won" },
];

export type Camp = {
  // Short name on the pin and on the altitude rail.
  pin: string;
  label: string;
  // Altitude shown next to the camp. Flavour only: the mountain is 5,000 m tall and the camps sit where the trail puts them.
  altitude: string;
  period: string;
  place: string;
  role: string;
  note: string;
  points: string[];
  stack?: string[];
  team?: number;
  // A flag planted at this camp.
  flag?: string;
};

// Career roadmap, oldest first: the climber walks up the trail through time. Mirrors the CV.
export const camps: Camp[] = [
  {
    pin: "BC",
    label: "Base camp",
    altitude: "1 150 m",
    period: "Sep 2017 - Sep 2020",
    place: "University of Łódź",
    role: "Bachelor of Computer Science",
    note: "Where the pack got packed: algorithms, data structures and the habit of reading the map before taking the first step.",
    points: [
      "Three years of computer science fundamentals.",
      "Studied and shipped production code at the same time: the first commercial job started the same autumn.",
    ],
  },
  {
    pin: "I",
    label: "Camp I",
    altitude: "2 300 m",
    period: "Sep 2017 - Sep 2020",
    place: "ING Hubs Poland",
    role: "Frontend Developer",
    note: "First real altitude: banking front-ends, where a slow screen or a wrong number is not an option.",
    points: [
      "Designed and built high-performance features and integrated third-party solutions without giving up scalability or code quality.",
      "Worked with backend teams on API integrations, cutting data retrieval times.",
      "Turned UI/UX concepts into responsive, cross-browser layouts with the design team.",
    ],
    stack: ["Angular 7", "TypeScript", "RxJS", "NgRx", "Jasmine"],
    team: 5,
  },
  {
    pin: "II",
    label: "Camp II",
    altitude: "3 400 m",
    period: "Dec 2021 - Jul 2023",
    place: "SoftServe",
    role: "Frontend Developer",
    note: "A bigger expedition: a monorepo shared by several applications, and a rope team of fifteen.",
    points: [
      "Led the restructuring and splitting of Nx libraries, which cut build times by 40%.",
      "Owned Storybook as the single place for component docs, testing and cross-team alignment.",
      "Built the foundational UI components, services, directives and pipes other teams shipped on.",
      "Reviewed code and mentored teammates.",
    ],
    stack: ["Angular 11-14", "TypeScript", "Nx", "NgRx", "RxJS", "Jest", "Kendo UI", "Storybook"],
    team: 15,
  },
  {
    pin: "III",
    label: "Camp III",
    altitude: "4 400 m",
    period: "Aug 2023 - Present",
    place: "Motorola Solutions",
    role: "Frontend Developer, Feature Owner",
    note: "Thin air and real-time data: feature owner of the core application, responsible for its architecture.",
    points: [
      "Drive architectural decisions for the core application as its Feature Owner.",
      "Turned legacy components into configurable modules reused across several applications.",
      "Designed real-time communication over WebSockets; unit and E2E coverage brought production bugs down by 30%.",
      "Moved state to RxJS and Signals for predictable, fast change detection.",
    ],
    stack: ["Angular 17-19", "RxJS", "Signals", "SignalR", "Nx", "Playwright", "Cypress", "Docker"],
    team: 10,
    flag: "Hackathon winner: 2,100 participants, ~500 projects",
  },
  {
    pin: "▲",
    label: "Summit",
    altitude: "5 000 m",
    period: "Next",
    place: "The next summit",
    role: "Every peak shows you the next one",
    note: "I'm at my best on routes with real exposure: large codebases, real-time data and tight performance budgets.",
    points: [
      "Architecture and system design for large products.",
      "State modelling that stays predictable as the team grows.",
      "Performance work: change detection, bundle size, rendering.",
    ],
  },
];

export type GearGroup = { title: string; blurb: string; items: string[] };

// What is in the pack. The first two items of each group are the ones that never leave it.
export const gear: GearGroup[] = [
  {
    title: "Languages",
    blurb: "The boots. Everything else depends on them.",
    items: ["TypeScript", "JavaScript", "HTML", "CSS / SCSS"],
  },
  {
    title: "Frameworks",
    blurb: "Framework-agnostic by mindset: the route picks the tool.",
    items: ["Angular", "RxJS", "Signals", "NgRx", "React"],
  },
  {
    title: "UI & tooling",
    blurb: "Shared components and the place they are documented.",
    items: ["Storybook", "Nx", "Angular Material", "AG Grid", "Kendo UI", "Chart.js", "GA4"],
  },
  {
    title: "Testing",
    blurb: "The rope. You only notice it when it holds.",
    items: ["Playwright", "Cypress", "Jest", "Jasmine"],
  },
  {
    title: "CI/CD",
    blurb: "Fixed lines, so every release takes the same safe route.",
    items: ["GitHub CI", "GitLab CI", "AWS CodeBuild / CodePipeline", "Jenkins"],
  },
  {
    title: "Cloud & containers",
    blurb: "Enough to carry my own load to production.",
    items: ["AWS", "Docker", "Kubernetes", "SignalR / WebSockets"],
  },
];

// How I move on a route, in order of importance.
export const rules: { title: string; text: string }[] = [
  {
    title: "Read the map first",
    text: "System design and state modelling before framework conventions. The shape of the data decides the shape of the code.",
  },
  {
    title: "Predictable footing",
    text: "State that behaves the same on the hundredth step as on the first: testable, observable, boring in the best sense.",
  },
  {
    title: "Travel light",
    text: "Tuned change detection, smaller bundles, faster rendering. Every kilobyte in the pack has to earn its place.",
  },
  {
    title: "Leave fixed lines",
    text: "Clear abstractions, reusable modules and CI that guides the next team up the same route without me.",
  },
];

// What the route has taught so far, lowest first: the line in the Waymarks section climbs through these.
export const waymarks: { title: string; text: string }[] = [
  { title: "Algorithms", text: "Computer science, University of Łódź." },
  { title: "Building an ecosystem", text: "Shared libraries and a design system several apps stand on." },
  { title: "Full stack", text: "API contracts and real time, from the query to the pixel." },
  { title: "Cloud services", text: "AWS, Docker, Kubernetes and CI/CD pipelines." },
  { title: "Hackathon", text: "Won among 2,100 participants and nearly 500 projects." },
];

// The About page.
export const about = {
  story: [
    "I'm a software engineer with seven-plus years on high-traffic web systems. I think in systems first: how the state is modelled, where the boundaries run, and what the machine has to do on every frame.",
    "I build and maintain complex, state-driven applications where predictability, testability and long-term maintainability matter more than a clever trick. Frameworks are gear I pick for the route, never the destination.",
    "Today I'm the Feature Owner of the core application at Motorola Solutions. I make the architectural calls there, refine the CI/CD workflows and keep the product in step with the platform.",
    "The part I enjoy most is the creative one: the moment a stubborn problem gives way to a solution nobody had on the whiteboard, and it turns out simpler than everything we tried before.",
  ],
  // The fields of the expedition pass.
  pass: [
    { label: "Role", value: "Software Engineer" },
    { label: "On the route since", value: "2017" },
    { label: "Base", value: "Kraków, Poland" },
  ],
  // Life away from the keyboard, one card each. `art` picks the drawing (see OffRoute in routes/about.tsx).
  offRoute: [
    {
      art: "travel",
      title: "On the road",
      text: "I love to travel and have been to a lot of countries by now. A new place resets the way I look at things, and the list of the next ones only gets longer. Every line on the globe starts at home, in Kraków.",
    },
    {
      art: "forest",
      title: "In the forest",
      text: "Nature is where I switch off: long walks among the trees, quiet, and in season a basket for mushrooms. Finding them takes the same patience as finding a bug.",
    },
    {
      art: "ring",
      title: "In the ring",
      text: "I train Muay Thai. It teaches what engineering asks for: discipline, timing, and a clear head when things come at you fast.",
    },
    {
      art: "spark",
      title: "At the whiteboard",
      text: "I like creative solutions: the unexpected angle that makes a hard task small. The best ones look obvious, but only afterwards.",
    },
  ] as const,
};
