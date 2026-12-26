// POST /api/auth/logout — forget the frog's Hevy connection.
import { cookie, TOKEN_COOKIE } from "../_lib.js";

export default function handler(req, res) {
  res.setHeader("Set-Cookie", cookie(TOKEN_COOKIE, "", 0));
  res.status(200).json({ ok: true });
}
