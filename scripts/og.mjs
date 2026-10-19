// Photograph the link preview: start the dev server with the modelling bench on, render the card (routes/card.tsx)
// in headless Chrome at 1200 by 630 and save it as public/og.png, the Open Graph image of every page.
// Run it after changing the hero or the figure posters: npm run og   (CHROME=/path/to/chrome if it is not in the
// default macOS location)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const WIDTH = 1200;
const HEIGHT = 630;
const SITE_PORT = 5197;
const DEBUG_PORT = 9337;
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

const profile = mkdtempSync(path.join(tmpdir(), "og-chrome-"));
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
  await until("the dev server", async () => (await fetch(`http://localhost:${SITE_PORT}/card`)).ok);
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
  // The card is the night hero, the theme every visit starts in.
  await send("Page.navigate", { url: `http://localhost:${SITE_PORT}/card` });
  await until(
    "the card",
    async () => (await send("Runtime.evaluate", { expression: "document.fonts.status === 'loaded' && document.querySelector('img')?.complete", returnByValue: true })).result.value,
  );
  // The entrance: the mist clears off the hero and the title rises.
  await sleep(3000);
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("public/og.png", Buffer.from(data, "base64"));
  console.log("public/og.png");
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
