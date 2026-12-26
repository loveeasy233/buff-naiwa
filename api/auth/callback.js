// GET /api/auth/callback — Hevy redirects here with ?code=&state=.
// Exchanges the code server-side (client_secret never reaches the browser),
// stores tokens in an encrypted httpOnly cookie, sends the user home.
import { parseCookies, safeEqual, exchangeToken, tokenPayload, seal, cookie, TOKEN_COOKIE, STATE_COOKIE } from "../_lib.js";

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const cookies = parseCookies(req);
  const clearState = cookie(STATE_COOKIE, "", 0);
  if (error || !code || !safeEqual(state, cookies[STATE_COOKIE])) {
    res.setHeader("Set-Cookie", clearState);
    res.writeHead(302, { Location: "/?hevy=denied" });
    return res.end();
  }
  try {
    const tokens = await exchangeToken({ grant_type: "authorization_code", code });
    res.setHeader("Set-Cookie", [
      cookie(TOKEN_COOKIE, seal(tokenPayload(tokens)), 60 * 60 * 24 * 30),
      clearState,
    ]);
    res.writeHead(302, { Location: "/?hevy=connected" });
    res.end();
  } catch (e) {
    res.setHeader("Set-Cookie", clearState);
    res.writeHead(302, { Location: "/?hevy=error" });
    res.end();
  }
}
