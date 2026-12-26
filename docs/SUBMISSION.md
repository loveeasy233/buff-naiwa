# Hevy Labs submission draft — Buff Naiwa

- **Project name:** Buff Naiwa
- **Category:** Funniest
- **Live link:** `<TODO: https://your-vercel-domain>`
- **Repository:** `<TODO: https://github.com/loveeasy233/buff-naiwa>`
- **Screenshots:** `assets/submission/shot1.png` (walking frog + roast),
  `shot2.png` (pose before you screenshot), `shot3.png` (chaos event)

## One-liner

Your training data, grown on a frog. The frog has opinions.

## What it is

Buff Naiwa turns your last 4 weeks of Hevy training into a living 3D frog.
Every muscle group you train grows on the frog; every muscle you skip
shrinks. Skip leg day and the frog becomes a monument on two breadsticks.
Take 3 days off and a mushroom claims it. Hit a PR and it celebrates with a
fanfare. The frog walks on its own (belly first), counts its abs (loses
count at one), gets robbed by seagulls, and roasts you like a coach who has
seen your search history. English / 中文.

## How judges can test it (2 minutes)

1. Open the live link. The frog is already walking and judging.
2. Click **Connect Hevy** and approve with your own Hevy account
   (read-only scopes: workouts, exercises, body measurements).
   Your last 4 weeks grow on the frog immediately.
3. No account handy? The five **Demo Hevy humans** (gym bro with no legs,
   suspiciously balanced, cardio escape artist, deload dad, New Year
   resolution) run the full pipeline on fake history.
4. Poke the frog. Drag it and throw it. Throw a dumbbell at it.
   Press **🎲 Random event**. Watch the CHAOS score.
5. Pick a **pose**, open the share studio, make a share image, or copy a
   **challenge link** — your frog, encoded in the URL, judging your friends.

## How it uses the Hevy API

OAuth authorization-code flow with a tiny serverless token exchange
(client secret never reaches the browser; tokens only in an encrypted
httpOnly cookie, nothing stored server-side). Read-only scopes:
`read-workout`, `read-exercise`, `read-body-measurement`.
Mapping: 4-week window, 14-day half-life decay, set volume + capped weight
bonus, primary muscle 100% / secondary 50%, belly from bodyweight trend,
state detection (just trained / PR / leg-day wall hugger / 11pm lifter /
day-3 mushroom / ghost).

## Why funniest

Dashboards tell you your volume went down 12%. The frog shows you, with its
body, and then a seagull steals its chicken leg. The joke isn't in the
caption — it happens in the system: physics, random events, a frog with
agency and a grudge, and a CHAOS score that rewards making it worse.
It is also genuinely your data: the breadstick legs are earned.

## Notes

Fan-made parody entry. The frog character "Naiwa" is a viral meme character;
no ownership claimed (see repo README credits). Not affiliated with Hevy.
