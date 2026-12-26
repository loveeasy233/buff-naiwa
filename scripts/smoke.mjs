// Real-browser smoke test against the local dev server (Vercel emulation).
// Usage: node scripts/smoke.mjs [label]
// Boots two servers: mock-connected (HEVY_MOCK=1) and anonymous (401 demo).
import puppeteer from "puppeteer";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";

const label = process.argv[2] || "v128";
mkdirSync("../assets/iter", { recursive: true });
const servers = [];
function serve(port, env) {
  const p = spawn("node", ["scripts/dev-server.mjs", String(port)],
    { env: { ...process.env, ...env }, stdio: "ignore" });
  servers.push(p);
  return new Promise(r => setTimeout(r, 700));
}
await serve(4173, { HEVY_MOCK: "1" });
await serve(4174, {});

const browser = await puppeteer.launch({ headless: true, args: [
  "--no-sandbox", "--disable-gpu-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
const results = [];
const check = (n, ok, d = "") => { results.push(ok); console.log(ok ? "PASS" : "FAIL", n, d); };

async function visit(url, shot) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const errors = [];
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("401")) errors.push(m.text()); });
  page.on("pageerror", e => errors.push("PAGEERROR: " + e.message));
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() =>
    !document.getElementById("loading") && document.getElementById("roast").textContent.length > 3,
    { timeout: 30000 });
  await new Promise(r => setTimeout(r, 1800));
  if (shot) await page.screenshot({ path: shot });
  return { page, errors };
}

// 1. Anonymous: demo mode + Connect Hevy entry visible
{
  const { page, errors } = await visit("http://localhost:4174/", `../assets/iter/${label}_web_anon.png`);
  const s = await page.evaluate(() => ({
    connect: !!document.getElementById("connectHevy"),
    connected: window.__buffNaiwa.hevyConnected,
    box: document.getElementById("hevyBox").textContent.slice(0, 60),
  }));
  check("anon-connect-button", s.connect && !s.connected, JSON.stringify(s));
  check("anon-console-clean", errors.length === 0, errors.join(" | "));
  await page.close();
}
// 2. Mock-connected: real-data path drives the frog
{
  const { page, errors } = await visit("http://localhost:4173/", `../assets/iter/${label}_web_connected.png`);
  const s = await page.evaluate(() => ({
    connected: window.__buffNaiwa.hevyConnected,
    disconnect: !!document.getElementById("disconnectHevy"),
    chest: window.__buffNaiwa.values.chest,
    quads: window.__buffNaiwa.values.quads,
    box: document.getElementById("hevyBox").textContent.slice(0, 80),
  }));
  check("mock-connected", s.connected && s.disconnect, JSON.stringify(s));
  check("mock-data-drives-frog", s.chest > 0.5 && s.quads < 0, `chest=${s.chest} quads=${s.quads}`);
  // language toggle keeps connection UI
  await page.click("#lang"); await new Promise(r => setTimeout(r, 400));
  const zh = await page.evaluate(() => document.getElementById("hevyBox").textContent);
  check("lang-zh-connected", zh.includes("已连接"), zh.slice(0, 40));
  await page.click("#lang"); await new Promise(r => setTimeout(r, 300));
  // pose + state + share still work
  const pose = await page.evaluate(() => {
    const b = document.querySelector('#poses button[data-pose="double_biceps"]');
    b?.click(); return b?.classList.contains("on"); });
  check("pose-click", !!pose);
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: `../assets/iter/${label}_web_pose.png` });
  check("connected-console-clean", errors.length === 0, errors.join(" | "));
  await page.close();
}
// 3. Offline single file still loads (demo mode, no fetch errors)
{
  const { resolve } = await import("node:path");
  const { page, errors } = await visit("file://" + resolve("dist/buff-naiwa-single.html"),
    `../assets/iter/${label}_web_single.png`);
  const s = await page.evaluate(() => ({
    connect: !!document.getElementById("connectHevy"),
    roast: document.getElementById("roast").textContent.length,
  }));
  check("single-file-loads", s.roast > 3, JSON.stringify(s));
  check("single-console-clean", errors.length === 0, errors.join(" | "));
  await page.close();
}
await browser.close();
servers.forEach(p => p.kill());
const failed = results.filter(r => !r).length;
console.log(`SMOKE ${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
