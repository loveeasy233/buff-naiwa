// Local dev server emulating Vercel: static public/ + api/ functions.
// Usage: HEVY_MOCK=1 node scripts/dev-server.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const port = Number(process.argv[2] || 4173);
const routes = {
  "/api/auth/login": () => import("../api/auth/login.js"),
  "/api/auth/callback": () => import("../api/auth/callback.js"),
  "/api/auth/logout": () => import("../api/auth/logout.js"),
  "/api/hevy/data": () => import("../api/hevy/data.js"),
};
const MIME = { ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary",
               ".png": "image/png", ".json": "application/json", ".css": "text/css" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  res.status = code => { res.statusCode = code; return res; };
  res.json = obj => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
  if (routes[url.pathname]) {
    try { (await routes[url.pathname]()).default(req, res); }
    catch (e) { res.status(500).json({ error: String(e.message || e) }); }
    return;
  }
  const path = normalize(join("public", url.pathname === "/" ? "index.html" : url.pathname));
  if (!path.startsWith("public")) { res.status(403).end(); return; }
  try {
    const data = await readFile(path);
    res.setHeader("Content-Type", MIME[extname(path)] || "application/octet-stream");
    res.end(data);
  } catch { res.status(404).end("not found"); }
}).listen(port, () => console.log("dev server http://localhost:" + port));
