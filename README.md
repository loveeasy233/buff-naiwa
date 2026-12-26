# 🐸 BUFF NAIWA

**Your training data, grown on a frog. The frog has opinions.**

Buff Naiwa turns your last 4 weeks of [Hevy](https://www.hevyapp.com/) training into a
living 3D frog. Train chest and skip legs? The frog grows a monument on two
breadsticks. Take 3 days off? A mushroom claims the frog. Rent is due.

Built for **Hevy Labs** (first edition) — **Funniest** category.

![Buff Naiwa](docs/screenshots/shot1.png)

## How it works

- **Connect Hevy** (OAuth, read-only scopes) and your real training grows on the frog:
  18 muscle morph targets driven by your sets — primary muscle 100%, secondary 50%,
  recent weeks weigh more (14-day half-life), weight adds a capped bonus, PRs make
  the frog insufferable. Muscles you don't train **shrink**. The belly follows your
  bodyweight trend.
- **The frog is alive**: 18-bone skeletal animation (belly-first waddle walk,
  proud/limp/tired gaits by state, squat, curl, belly laugh, fall-and-get-up,
  celebrate jump), jelly physics (drag it, throw it, throw dumbbells at it),
  random events (a seagull steals its chicken leg), idle agency (it counts its
  abs; it keeps losing count at one), and a CHAOS score that rewards you for
  making things worse.
- **Pose before you screenshot**: 10 bodybuilding poses, share studio
  (6 backgrounds × 4 card types), one-tap share image, and challenge links that
  encode your frog in the URL hash — send it to a friend, the frog judges them.
- A roast coach in English / 中文. Synthesized sound, zero audio files
  (footsteps, throw screams, PR fanfare), only after your first interaction.
- No Hevy account? Five demo personas run the full data pipeline on fake history.

![Pose for the screenshot](docs/screenshots/shot2.png)
![Chaos](docs/screenshots/shot3.png)

## Run locally

```bash
npm install
npm run build          # bundles frontend into public/ + dist/buff-naiwa-single.html
HEVY_MOCK=1 npm run dev   # http://localhost:4173 with mock-connected Hevy data
npm run smoke          # real-browser smoke test (puppeteer, swiftshader WebGL)
```

`dist/buff-naiwa-single.html` is a single self-contained offline file
(demo mode, no Hevy connection). Open it in any browser.

## Connect real Hevy data (deploy)

The app is a static frontend plus three tiny serverless functions
(`api/auth/login`, `api/auth/callback`, `api/hevy/data`) so the OAuth
client secret never reaches the browser. Tokens live only in an encrypted
httpOnly cookie; nothing is stored server-side.

1. Create an OAuth app at [developers.hevy.com/apps](https://developers.hevy.com/apps)
   with scopes `read-workout`, `read-exercise`, `read-body-measurement` and
   redirect URI `https://<your-domain>/api/auth/callback`.
2. Deploy to Vercel (import this repo; `vercel.json` is included) and set
   environment variables:

   | Variable | Value |
   |---|---|
   | `HEVY_CLIENT_ID` | from the Hevy developer portal |
   | `HEVY_CLIENT_SECRET` | from the Hevy developer portal |
   | `HEVY_REDIRECT_URI` | optional; defaults to `https://<your-domain>/api/auth/callback` |
   | `HEVY_COOKIE_SECRET` | optional; cookie encryption key |

3. Redeploy, open the site, click **Connect Hevy**.

Hevy Pro is not required for OAuth apps. A new app works for up to
10 connected accounts immediately; apply for integration review in the
portal before opening it to everyone.

## Tech notes

Three.js (bundled locally, zero CDN) + glTF morph targets (18 muscle + 10 pose)
+ skeletal animation, meshopt-compressed model. The data mapping
(`src/hevy-map.js`) is pure functions: 4-week window, set volume + capped
weight bonus, primary/secondary weighting, state detection
(fresh / PR / wall-hugger / 11pm lifter / mushroom…).

## Credits & IP note

Code in this repository is MIT-licensed (see `LICENSE`). The frog character
"Naiwa" (奶蛙) is a viral internet meme character; this project does **not**
claim ownership of the Naiwa character or related IP, and is a fan-made
parody entry. The base 3D model was created by statue_5 and shared on
aigei.com; muscle morphs, rig, animation, props and all code were built for
this project. Not affiliated with or endorsed by Hevy.

*The frog judges you. Lovingly. Mostly.*
