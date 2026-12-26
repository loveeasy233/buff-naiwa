// Curated submission screenshots against the mock-connected dev server.
import puppeteer from "puppeteer";
import { spawn } from "node:child_process";
import { mkdirSync, copyFileSync } from "node:fs";

mkdirSync("../assets/submission", { recursive: true });
mkdirSync("docs/screenshots", { recursive: true });
const server = spawn("node", ["scripts/dev-server.mjs", "4175"],
  { env: { ...process.env }, stdio: "ignore" });
await new Promise(r => setTimeout(r, 700));

const browser = await puppeteer.launch({ headless: true, args: [
  "--no-sandbox", "--disable-gpu-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("pageerror", e => errors.push(e.message));
await page.goto("http://localhost:4175/", { waitUntil: "load", timeout: 60000 });
await page.waitForFunction(() => !document.getElementById("loading"), { timeout: 30000 });
await new Promise(r => setTimeout(r, 1600));

async function shot(name) {
  await page.screenshot({ path: `../assets/submission/${name}.png` });
  copyFileSync(`../assets/submission/${name}.png`, `docs/screenshots/${name}.png`);
  console.log("shot", name);
}
// 1. Walking frog + roast (skip-leg monument)
await page.evaluate(() => window.__buffNaiwa.applyPersona("bro"));
await new Promise(r => setTimeout(r, 1400));
await shot("shot1");
// 2. Pose before you screenshot
await page.evaluate(() => { window.__buffNaiwa.setPreset("balanced");
  document.querySelector('#poses button[data-pose="double_biceps"]')?.click(); });
await new Promise(r => setTimeout(r, 1400));
await shot("shot2");
// 3. Chaos event
await page.evaluate(() => { window.__buffNaiwa.setPose("none");
  window.__buffNaiwa.alive.triggerEvent?.("seagull"); });
await new Promise(r => setTimeout(r, 900));
await shot("shot3");

console.log("pageerrors:", errors.length, errors.join(" | "));
await browser.close(); server.kill();
process.exit(errors.length ? 1 : 0);
