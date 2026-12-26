// Shared helpers for Hevy OAuth serverless functions.
// Tokens are stored ONLY in an encrypted, httpOnly cookie. Never logged.
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const HEVY = {
  authorizeUrl: "https://hevy.com/oauth/authorize",
  tokenUrl: "https://hevy.com/api/token",
  apiBase: "https://api.hevyapp.com/v1",
  scopes: ["read-workout", "read-exercise", "read-body-measurement"],
};

export function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name}`);
  return v;
}

export function redirectUri(req) {
  if (process.env.HEVY_REDIRECT_URI) return process.env.HEVY_REDIRECT_URI;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${proto}://${host}/api/auth/callback`;
}

function key() {
  const secret = process.env.HEVY_COOKIE_SECRET || env("HEVY_CLIENT_SECRET");
  return createHash("sha256").update("buff-naiwa:" + secret).digest();
}

export function seal(obj) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map(b => b.toString("base64url")).join(".");
}

export function unseal(str) {
  try {
    const [iv, tag, enc] = str.split(".").map(s => Buffer.from(s, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8"));
  } catch { return null; }
}

export function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function cookie(name, value, maxAgeSec) {
  const secure = process.env.NODE_ENV === "production" || process.env.VERCEL ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

export const TOKEN_COOKIE = "bn_hevy";
export const STATE_COOKIE = "bn_state";

export function safeEqual(a, b) {
  const ba = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export async function exchangeToken(params) {
  const body = new URLSearchParams({
    ...params,
    client_id: env("HEVY_CLIENT_ID"),
    client_secret: env("HEVY_CLIENT_SECRET"),
  });
  const res = await fetch(HEVY.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error(`Hevy token exchange failed (${res.status})`);
  return res.json(); // {access_token, refresh_token, expires_in, user_id, username, profile_pic}
}

export function tokenPayload(t, prev = {}) {
  return {
    access_token: t.access_token,
    refresh_token: t.refresh_token || prev.refresh_token,
    expires_at: Date.now() + (t.expires_in || 3600) * 1000,
    user_id: t.user_id || prev.user_id,
    username: t.username || prev.username || null,
  };
}
