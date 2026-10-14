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
    "Software engineer with 7+ years on high-traffic web products. Fast front-ends, architecture that holds up, and code the next person can work in.",
};

// Who he is, in his own words: under the hero, above the numbers.
export const intro = {
  lead: "Front-end developer with 6 years of experience, specializing in Angular and modern front-end architectures.",
  text: [
    "Contributed to high-traffic, global projects, solving complex challenges, and delivering scalable, high-performance solutions. Skilled in state management, testing, and UI libraries, with hands-on experience in CI/CD pipelines, cloud infrastructures, and DevOps practices to streamline development workflows.",
    "A proactive team player, taking ownership of key projects and fostering collaboration and knowledge sharing to drive technical excellence.",
  ],
};

// The numbers worth saying out loud, straight from the CV.
export const tripLog: { value: number; suffix: string; label: string }[] = [
  { value: 7, suffix: "+", label: "years of production code" },
  { value: 30, suffix: "%", label: "fewer bugs in production once the tests were in place" },
  { value: 40, suffix: "%", label: "off the build time after we split the Nx libraries" },
  { value: 2100, suffix: "", label: "people in the hackathon my team won" },
];

export type Camp = {
  // Short name on the pin over the camp in the 3D scene.
  pin: string;
  // Short name on the rail at the side.
  label: string;
  period: string;
  place: string;
  role: string;
  note: string;
  points: string[];
  stack?: string[];
  team?: number;
  // Something worth a flag of its own.
  flag?: string;
};

// The career, oldest first: the climber walks up the trail through it. Mirrors the CV.
export const camps: Camp[] = [
  {
    pin: "BC",
    label: "Łódź",
    period: "2017 to 2020",
    place: "University of Łódź",
    role: "BSc in Computer Science",
    note: "Three years of algorithms, data structures and a lot of maths. My first commercial job started the same autumn, so the days went to production code and the evenings to lectures.",
    points: [],
  },
  {
    pin: "I",
    label: "ING",
    period: "2017 to 2020",
    place: "ING Hubs Poland",
    role: "Frontend Developer",
    note: "My first real team, on banking front-ends. Here a slow screen is a complaint and a wrong number is an incident, and I learned to treat both that way.",
    points: [
      "Built the performance-sensitive parts of the app and wired in third-party tools without letting the codebase rot.",
      "Sat with the backend team on the API side, and the screens stopped waiting so long for their data.",
      "Turned design mockups into layouts that held up in every browser the bank still supported.",
    ],
    stack: ["Angular", "TypeScript", "RxJS", "NgRx", "Jasmine"],
    team: 5,
  },
  {
    pin: "II",
    label: "SoftServe",
    period: "Dec 2021 to Jul 2023",
    place: "SoftServe",
    role: "Frontend Developer",
    note: "One big monorepo, several apps living in it and fifteen people committing to it every day. Most of my job was making that bearable.",
    points: [
      "Split and reshaped the Nx libraries. Builds got 40% faster and people stopped waiting on each other.",
      "Ran Storybook as the one place where components were documented, tested and agreed on between teams.",
      "Wrote the base components and services everyone else built on, and reviewed a lot of their code.",
    ],
    stack: ["Angular", "Nx", "NgRx", "RxJS", "Jest", "Kendo UI", "Storybook"],
    team: 15,
  },
  {
    pin: "III",
    label: "Motorola",
    period: "From Aug 2023",
    place: "Motorola Solutions",
    role: "Frontend Developer and Feature Owner",
    note: "I own the core application. The architecture calls are mine to make and to defend, and the software is used by people who cannot afford it to freeze.",
    points: [
      "Took apart legacy components and rebuilt them as configurable modules that several applications now share.",
      "Built the real-time layer on WebSockets and SignalR, then covered it with unit and end-to-end tests. Production bugs dropped by 30%.",
      "Moved state onto RxJS and Signals, so change detection only does the work it actually has to.",
    ],
    stack: ["Angular", "RxJS", "Signals", "SignalR", "Nx", "Playwright", "Cypress", "Docker"],
    team: 10,
    flag: "Won a company hackathon against nearly 500 projects.",
  },
  {
    pin: "IV",
    label: "Tradeweb",
    period: "Now",
    place: "Tradeweb",
    role: "Software Engineer",
    note: "Electronic markets for bonds, rates and derivatives, traded by banks and funds around the world. Prices move several times a second and every screen has to keep up without making anyone wait.",
    points: [],
  },
  {
    pin: "▲",
    label: "Next",
    period: "Whenever you are ready",
    place: "The next climb",
    role: "Open to it",
    note: "I'm after problems that are actually hard: a large codebase, live data, a strict performance budget, and a team that wants to build it properly.",
    points: [],
  },
];

export type GearGroup = { title: string; blurb: string; items: string[] };

// What is in the pack. The first two items of each group are the ones I use every day.
export const gear: GearGroup[] = [
  {
    title: "Languages",
    blurb: "TypeScript most of the day. Plain HTML and CSS still decide more than people think.",
    items: ["TypeScript", "JavaScript", "HTML", "CSS / SCSS"],
  },
  {
    title: "Frameworks",
    blurb: "Years deep in Angular, at home in React. The project decides which.",
    items: ["Angular", "RxJS", "Signals", "NgRx", "React"],
  },
  {
    title: "UI & tooling",
    blurb: "What a front-end team leans on every day, and the place its components live.",
    items: ["Storybook", "Nx", "Angular Material", "AG Grid", "Kendo UI", "Chart.js", "GA4"],
  },
  {
    title: "Testing",
    blurb: "Unit tests for the logic, end-to-end tests for the flows people pay for.",
    items: ["Playwright", "Cypress", "Jest", "Jasmine"],
  },
  {
    title: "CI/CD",
    blurb: "Pipelines that build, test and ship the same way every single time.",
    items: ["GitHub CI", "GitLab CI", "AWS CodeBuild / CodePipeline", "Jenkins"],
  },
  {
    title: "Cloud & containers",
    blurb: "Enough of it to take my own code to production and keep it running there.",
    items: ["AWS", "Docker", "Kubernetes", "SignalR / WebSockets"],
  },
];

// How I approach the work.
export const rules: { title: string; text: string }[] = [
  {
    title: "Fast, and I can show you why",
    text: "I start with what the code costs: how often a component renders, how much the page ships, which loop runs on every keystroke. Half the time the fix is the right data structure, so the slow path never runs at all.",
  },
  {
    title: "Architecture that survives the next feature",
    text: "Before the screens I decide who owns which state, which module may talk to which, and what happens when the backend is late. Get that right and the next feature is assembly, not surgery.",
  },
  {
    title: "Design is part of the job",
    text: "I care how it looks and how it feels in the hand. I work close to designers, keep the components in Storybook, and draw the states nobody else draws: loading, empty, offline, broken.",
  },
  {
    title: "Quality I can prove",
    text: "Unit tests for the logic, Playwright and Cypress for the flows that matter. At Motorola that took production bugs down by a third, which is still the best argument for tests I know.",
  },
  {
    title: "Code the next person can own",
    text: "Reviews, mentoring, and docs where people actually look for them. I would rather hand over a module someone can extend on day one than one only I understand.",
  },
];

// The About page.
export const about = {
  story: [
    "I've been writing software for the web for over seven years, mostly the kind with a lot of users and a lot of state.",
    "I tend to start from the system rather than the screen. Where does the data live, who is allowed to change it, what does the browser have to do on every frame. Once that is clear, the code mostly writes itself, and it stays easy to change later.",
    "These days I own the core application at Motorola Solutions. I make the architecture calls there, look after the pipelines, and keep the product in step with everything around it.",
    "The part I enjoy most is the stubborn problem that finally gives way. Usually the answer turns out to be simpler than everything we tried before it, and that is the moment I do this job for.",
  ],
  // The fields of the expedition pass.
  pass: [
    { label: "Role", value: "Software Engineer" },
    { label: "Since", value: "2017" },
    { label: "Base", value: "Kraków, Poland" },
  ],
  // Life away from the keyboard, one card each. `art` picks the drawing (see OffRoute in routes/about.tsx).
  offRoute: [
    {
      art: "travel",
      title: "On the road",
      text: "Travel and this job go well together. I can work from almost anywhere, and every new country sends me home with something: another way of doing things, a fresh angle on an old problem. The list of places only gets longer.",
    },
    {
      art: "forest",
      title: "Outdoors",
      text: "I spend as much time in nature as I can. A long day in the forest or the mountains resets me better than anything, and I come back with more energy and usually an idea I didn't have when I left. In autumn there is a basket for mushrooms too.",
    },
    {
      art: "ring",
      title: "In the ring",
      text: "I train Muay Thai, and it has taught me to walk towards a challenge instead of around it. A hard round or a hard problem at work, I would rather take it on than wait for an easier one.",
    },
    {
      art: "spark",
      title: "At the whiteboard",
      text: "My favourite part of the job is a problem nobody here has solved yet. I like to sketch a few wild options before settling on the sensible one, because the best idea is rarely the first one on the board.",
    },
  ] as const,
};
