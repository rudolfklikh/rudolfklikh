import { about, camps, gear, rules, site, tripLog, waymarks } from "./site";
import { currentTheme, setTheme } from "./theme";

// A small shell for the terminal (app/components/terminal.tsx). The site is its file system: folders are
// routes (cd walks the site for real), files are what those pages say. Everything is read-only and nothing
// leaves the browser.

export type Line = { text: string; tone?: "err" | "ok" | "dim" | "art" };

// The terminal's side of things. `cwd` is updated in place as commands run.
export type ShellEnv = {
  cwd: string[];
  history: string[];
  navigate: (to: string) => void;
  // Walks the climber on the home page to a camp, by its number.
  climb: (camp: number) => void;
  close: () => void;
  clear: () => void;
};

export const USER = "rudolf";
export const HOST = "summit";

export const greeting = (): Line[] => [
  { text: "            /\\", tone: "art" },
  { text: "      /\\   /  \\      /\\", tone: "art" },
  { text: "     /  \\ /    \\  /\\/  \\", tone: "art" },
  { text: "    /    \\      \\/      \\", tone: "art" },
  { text: "" },
  { text: "Summit shell. The site is the file system: folders are routes.", tone: "ok" },
  { text: "Try: help, routes, ls, cd ascent, climb 3, cat about/story.md", tone: "dim" },
  { text: "Esc or ~ closes the terminal. Tab completes, the arrows recall.", tone: "dim" },
];

// ---------- File system ----------

type File = { lines: string[] };
type Dir = { route: string; entries: Record<string, Node> };
type Node = File | Dir;

const isDir = (node: Node): node is Dir => "entries" in node;
const file = (...lines: string[]): File => ({ lines });
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const root: Dir = {
  route: "/",
  entries: {
    "README.md": file(
      `${site.name}, ${site.role}.`,
      site.description,
      "",
      ...tripLog.map((entry) => `${String(entry.value) + entry.suffix}  ${entry.label}`),
    ),
    ascent: {
      route: "/#ascent",
      entries: Object.fromEntries(
        camps.map((camp, i) => [
          `${i}-${slug(camp.label)}.md`,
          file(
            `${camp.label} (${camp.altitude}): ${camp.place}`,
            `${camp.role}, ${camp.period}`,
            "",
            camp.note,
            ...camp.points.map((point) => `- ${point}`),
            ...(camp.stack ? ["", `stack: ${camp.stack.join(", ")}`] : []),
            ...(camp.flag ? [`flag: ${camp.flag}`] : []),
          ),
        ]),
      ),
    },
    rules: {
      route: "/#rules",
      entries: Object.fromEntries(rules.map((rule, i) => [`${i + 1}-${slug(rule.title)}.md`, file(rule.title, rule.text)])),
    },
    gear: {
      route: "/#gear",
      entries: Object.fromEntries(gear.map((group) => [`${slug(group.title)}.txt`, file(group.blurb, "", ...group.items.map((item) => `- ${item}`))])),
    },
    waymarks: {
      route: "/#training",
      entries: Object.fromEntries(waymarks.map((mark) => [`${slug(mark.title)}.md`, file(mark.title, mark.text)])),
    },
    about: {
      route: "/about",
      entries: {
        "story.md": file(...about.story.flatMap((paragraph) => [paragraph, ""]).slice(0, -1)),
        "pass.txt": file(...about.pass.map((field) => `${field.label}: ${field.value}`)),
        "off-route.md": file(...about.offRoute.flatMap((item) => [item.title, item.text, ""]).slice(0, -1)),
      },
    },
    contact: {
      route: "/#contact",
      entries: {
        "email.txt": file(site.email),
        "links.txt": file(`linkedin: ${site.links.linkedin}`, `github:   ${site.links.github}`),
      },
    },
  },
};

// Where a path leads from `cwd`, as its parts, or null when it climbs above the root.
function resolve(cwd: string[], path: string) {
  const parts = path.startsWith("/") || path.startsWith("~") ? [] : [...cwd];
  for (const part of path.replace(/^~/, "").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts;
}

function lookup(parts: string[]): Node | null {
  let node: Node = root;
  for (const part of parts) {
    if (!isDir(node) || !(part in node.entries)) return null;
    node = node.entries[part];
  }
  return node;
}

export const promptPath = (cwd: string[]) => (cwd.length ? `~/${cwd.join("/")}` : "~");

// Every route of the site with the path that leads to it.
function routes(node: Dir = root, path = "/"): [string, string][] {
  return [
    [path, node.route],
    ...Object.entries(node.entries).flatMap(([name, child]) => (isDir(child) ? routes(child, `${path}${name}/`) : [])),
  ];
}

function tree(node: Dir, indent = ""): string[] {
  const names = Object.keys(node.entries);
  return names.flatMap((name, i) => {
    const last = i === names.length - 1;
    const child = node.entries[name];
    return [`${indent}${last ? "└── " : "├── "}${name}${isDir(child) ? "/" : ""}`, ...(isDir(child) ? tree(child, indent + (last ? "    " : "│   ")) : [])];
  });
}

// ---------- Commands ----------

type Command = { help: string; run: (args: string[], env: ShellEnv) => Line[] };
const say = (...texts: string[]): Line[] => texts.map((text) => ({ text }));
const fail = (text: string): Line[] => [{ text, tone: "err" }];

const commands: Record<string, Command> = {
  help: {
    help: "this list",
    run: () => Object.entries(commands).map(([name, command]) => ({ text: `${name.padEnd(9)} ${command.help}` })),
  },
  routes: {
    help: "every route of the site",
    run: () => routes().map(([path, route]) => ({ text: `${path.padEnd(12)} -> ${route}` })),
  },
  ls: {
    help: "list a folder",
    run: ([path = "."], env) => {
      const node = lookup(resolve(env.cwd, path));
      if (!node) return fail(`ls: ${path}: no such file or directory`);
      if (!isDir(node)) return say(path);
      return say(Object.entries(node.entries).map(([name, child]) => (isDir(child) ? `${name}/` : name)).join("   "));
    },
  },
  cd: {
    help: "go to a route (the page follows)",
    run: ([path = "~"], env) => {
      const parts = resolve(env.cwd, path);
      const node = lookup(parts);
      if (!node) return fail(`cd: ${path}: no such route`);
      if (!isDir(node)) return fail(`cd: ${path}: not a route`);
      env.cwd.splice(0, env.cwd.length, ...parts);
      env.navigate(node.route);
      return [{ text: `-> ${node.route}`, tone: "dim" }];
    },
  },
  pwd: { help: "where you are", run: (_, env) => say(`/${env.cwd.join("/")}`) },
  cat: {
    help: "read a file",
    run: (paths, env) => {
      if (!paths.length) return fail("cat: which file?");
      return paths.flatMap((path) => {
        const node = lookup(resolve(env.cwd, path));
        if (!node) return fail(`cat: ${path}: no such file`);
        if (isDir(node)) return fail(`cat: ${path}: is a route, try ls ${path}`);
        return say(...node.lines);
      });
    },
  },
  tree: {
    help: "the whole site at a glance",
    run: ([path = "."], env) => {
      const node = lookup(resolve(env.cwd, path));
      return node && isDir(node) ? say(".", ...tree(node)) : fail(`tree: ${path}: not a route`);
    },
  },
  climb: {
    help: "walk to a camp: climb 0..4, climb summit",
    run: ([target = ""], env) => {
      const index = /^\d+$/.test(target) ? Number(target) : camps.findIndex((camp) => slug(camp.label).includes(slug(target) || "?"));
      if (!camps[index]) return fail(`climb: no such camp. There are: ${camps.map((camp, i) => `${i} ${camp.label}`).join(", ")}`);
      env.cwd.splice(0, env.cwd.length, "ascent");
      env.climb(index);
      return [{ text: `Climbing to ${camps[index].label}, ${camps[index].altitude}: ${camps[index].place}`, tone: "ok" }];
    },
  },
  theme: {
    help: "theme day | night",
    run: ([value]) => {
      const next = value === "day" ? "light" : value === "night" ? "dark" : currentTheme() === "dark" ? "light" : "dark";
      setTheme(next);
      return [{ text: next === "dark" ? "The sun goes down." : "The sun comes up.", tone: "ok" }];
    },
  },
  open: {
    help: "open linkedin | github | email",
    run: ([target = ""]) => {
      const url = target === "email" ? `mailto:${site.email}` : site.links[target as keyof typeof site.links];
      if (!url) return fail("open: linkedin, github or email");
      window.open(url, target === "email" ? "_self" : "_blank", "noreferrer");
      return [{ text: `Opening ${url}`, tone: "dim" }];
    },
  },
  whoami: { help: "who is asking", run: () => say("a visitor at base camp. The owner is rudolf.") },
  echo: { help: "say it back", run: (args) => say(args.join(" ")) },
  date: { help: "the time up here", run: () => say(new Date().toString()) },
  uname: { help: "the system", run: () => say("SummitOS 5000m react-router tailwind three.js") },
  history: { help: "what you typed", run: (_, env) => env.history.map((entry, i) => ({ text: `${String(i + 1).padStart(3)}  ${entry}` })) },
  clear: {
    help: "wipe the screen",
    run: (_, env) => {
      env.clear();
      return [];
    },
  },
  exit: {
    help: "close the terminal",
    run: (_, env) => {
      env.close();
      return [];
    },
  },
  sudo: { help: "ask nicely", run: () => fail("sudo: the mountain does not care who you are.") },
  rm: { help: "do not", run: () => fail("rm: read-only file system. Leave no trace, take nothing.") },
};

// Runs one line. `a && b` runs b only if a went well.
export function run(input: string, env: ShellEnv): Line[] {
  const output: Line[] = [];
  for (const part of input.split("&&")) {
    const [name, ...args] = part.trim().split(/\s+/);
    if (!name) continue;
    const command = commands[name];
    const lines = command ? command.run(args, env) : fail(`${name}: command not found. Try help.`);
    output.push(...lines);
    if (lines.some((line) => line.tone === "err")) break;
  }
  return output;
}

// What Tab would finish the line with: commands for the first word, paths after it.
export function complete(input: string, cwd: string[]): string[] {
  const words = input.split(/\s+/);
  const last = words[words.length - 1];
  if (words.length === 1) return Object.keys(commands).filter((name) => name.startsWith(last));
  const cut = last.lastIndexOf("/") + 1;
  const node = lookup(resolve(cwd, last.slice(0, cut) || "."));
  if (!node || !isDir(node)) return [];
  return Object.entries(node.entries)
    .filter(([name]) => name.startsWith(last.slice(cut)))
    .map(([name, child]) => `${last.slice(0, cut)}${name}${isDir(child) ? "/" : ""}`);
}
