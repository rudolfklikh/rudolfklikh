// Photograph the hero figure for its posters: start the dev server with the modelling bench on, render the hero
// scene alone on a transparent page in headless Chrome, once by day and once by night, and save the shots as
// public/hero-figure-light.webp and public/hero-figure-dark.webp. The hero shows them while the live scene loads.
// Run it after changing the figure: npm run posters   (CHROME=/path/to/chrome if it is not in the default macOS location)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const WIDTH = 1056;
const HEIGHT = 1157;
const SITE_PORT = 5198;
const DEBUG_PORT = 9338;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(what, attempt, tries = 150) {
  for (let i = 0; i < tries; i++) {
    try {
      const result = await attempt();
      if (result) return result;
    } catch {}
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

const profile = mkdtempSync(path.join(tmpdir(), "posters-chrome-"));
const server = spawn("npx", ["react-router", "dev", "--port", String(SITE_PORT), "--strictPort"], {
  env: { ...process.env, FIGURE_LAB: "1" },
  stdio: "ignore",
});
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${DEBUG_PORT}`,
  `--user-data-dir=${profile}`,
  "--hide-scrollbars",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
  `--window-size=${WIDTH},${HEIGHT}`,
  "about:blank",
]);

try {
  await until("the dev server", async () => (await fetch(`http://localhost:${SITE_PORT}/lab?v=poster`)).ok);
  const page = await until("Chrome", async () =>
    (await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json()).find((target) => target.type === "page"),
  );
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  let id = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result);
      pending.delete(message.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      pending.set(++id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const theme of ["light", "dark"]) {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("theme","${theme}")}catch(e){}` });
    await send("Page.navigate", { url: `http://localhost:${SITE_PORT}/lab?v=poster` });
    await until(
      "the figure",
      async () => (await send("Runtime.evaluate", { expression: "window.posterReady === true", returnByValue: true })).result.value,
    );
    const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 88 });
    writeFileSync(`public/hero-figure-${theme}.webp`, Buffer.from(data, "base64"));
    console.log(`public/hero-figure-${theme}.webp`);
  }
  socket.close();
} finally {
  server.kill();
  // Chrome keeps writing to its profile until it has really gone.
  await new Promise((resolve) => {
    chrome.once("exit", resolve);
    chrome.kill();
  });
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  } catch {}
}
