// GET /api/auth/login — start Hevy OAuth (authorization code flow).
import { randomBytes } from "node:crypto";
import { HEVY, env, redirectUri, cookie, STATE_COOKIE } from "../_lib.js";

export default function handler(req, res) {
  try {
    const state = randomBytes(24).toString("base64url");
    const u = new URL(HEVY.authorizeUrl);
    u.searchParams.set("client_id", env("HEVY_CLIENT_ID"));
    u.searchParams.set("redirect_uri", redirectUri(req));
    u.searchParams.set("response_type", "code");
    u.searchParams.set("scope", HEVY.scopes.join(" "));
    u.searchParams.set("state", state);
    res.setHeader("Set-Cookie", cookie(STATE_COOKIE, state, 600));
    res.writeHead(302, { Location: u.toString() });
    res.end();
  } catch (e) {
    res.status(500).json({ error: "Hevy login is not configured yet." });
  }
}
