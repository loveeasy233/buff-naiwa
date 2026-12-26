// GET /api/hevy/data — the frog's food: last ~5 weeks of workouts,
// exercise templates (muscle groups) and body measurements.
// 401 when not connected (frontend then shows demo humans).
// HEVY_MOCK=1 returns demo-shaped data for local verification only.
import { HEVY, parseCookies, unseal, seal, cookie, exchangeToken, tokenPayload, TOKEN_COOKIE } from "../_lib.js";

function mockData() {
  const day = 86400000, now = Date.now();
  const sets = (n, w) => Array.from({ length: n }, () => ({ weight_kg: w, reps: 8, type: "normal" }));
  const ex = (id, n, w) => ({ exercise_template_id: id, sets: sets(n, w) });
  const hist = plan => plan.map(([d, h, exs]) => {
    const t = new Date(now - d * day); t.setHours(h, 0, 0, 0);
    return { start_time: t.toISOString(), exercises: exs };
  });
  return {
    username: "mock_lifter",
    workouts: hist([
      [1, 19, [ex("bench", 5, 100), ex("curl", 4, 20)]],
      [3, 19, [ex("row", 5, 80), ex("ohp", 4, 50)]],
      [6, 19, [ex("bench", 5, 95)]],
      [9, 19, [ex("row", 5, 75), ex("curl", 4, 20)]],
    ]),
    templates: [
      { id: "bench", primary_muscle_group: "chest", secondary_muscle_groups: ["triceps", "shoulders"] },
      { id: "curl", primary_muscle_group: "biceps", secondary_muscle_groups: ["forearms"] },
      { id: "row", primary_muscle_group: "lats", secondary_muscle_groups: ["biceps", "upper_back"] },
      { id: "ohp", primary_muscle_group: "shoulders", secondary_muscle_groups: ["triceps", "traps"] },
    ],
    measurements: [
      { date: new Date(now - 24 * day).toISOString().slice(0, 10), weight_kg: 78 },
      { date: new Date(now).toISOString().slice(0, 10), weight_kg: 80 },
    ],
  };
}

async function hevyGet(token, path) {
  const res = await fetch(HEVY.apiBase + path, { headers: { Authorization: "Bearer " + token } });
  if (!res.ok) throw new Error(`Hevy API ${path} -> ${res.status}`);
  return res.json();
}
const list = (json, key) => Array.isArray(json) ? json : (json[key] || []);

export default async function handler(req, res) {
  if (process.env.HEVY_MOCK === "1") return res.status(200).json(mockData());
  let session = unseal(parseCookies(req)[TOKEN_COOKIE] || "");
  if (!session?.access_token) return res.status(401).json({ error: "not connected" });
  try {
    if (Date.now() > (session.expires_at || 0) - 60000 && session.refresh_token) {
      const t = await exchangeToken({ grant_type: "refresh_token", refresh_token: session.refresh_token });
      session = tokenPayload(t, session); // refresh tokens rotate: persist before use
      res.setHeader("Set-Cookie", cookie(TOKEN_COOKIE, seal(session), 60 * 60 * 24 * 30));
    }
    const token = session.access_token;
    const cutoff = Date.now() - 35 * 86400000;
    const workouts = [];
    for (let page = 1; page <= 8; page++) {
      const batch = list(await hevyGet(token, `/workouts?page=${page}&pageSize=10`), "workouts");
      workouts.push(...batch);
      if (!batch.length || new Date(batch[batch.length - 1].start_time).getTime() < cutoff) break;
    }
    const templates = [];
    for (let page = 1; page <= 10; page++) {
      const batch = list(await hevyGet(token, `/exercise_templates?page=${page}&pageSize=100`), "exercise_templates");
      templates.push(...batch);
      if (batch.length < 100) break;
    }
    const measurements = list(
      await hevyGet(token, "/body_measurements?page=1&pageSize=10"), "body_measurements");
    res.setHeader("Cache-Control", "private, no-store");
    res.status(200).json({
      username: session.username || null,
      workouts: workouts.filter(w => new Date(w.start_time).getTime() >= cutoff),
      templates, measurements,
    });
  } catch (e) {
    res.status(502).json({ error: "Hevy data fetch failed" });
  }
}
