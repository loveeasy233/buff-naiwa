# Privacy Policy — Buff Naiwa

Last updated: 2026-12-26

Buff Naiwa (https://buff-naiwa.vercel.app) is a fan-made Hevy Labs entry
that visualizes your Hevy training data as a 3D frog.

## What data we access

Only with your explicit approval on Hevy's consent screen, and only
read-only scopes:

- `read-workout` — your workout history
- `read-exercise` — exercise templates (to map muscles)
- `read-body-measurement` — bodyweight entries (for the frog's belly)

## What we store

Nothing on a server. There is no database and no analytics.

- OAuth tokens are kept only in an encrypted, httpOnly cookie in your own
  browser, so the frog can load your data on your next visit.
- Your workout data is processed in memory to compute the frog's shape and
  is not saved, logged, or shared with anyone.
- The client secret never reaches your browser; the token exchange happens
  in a small serverless function.

## What we share

Nothing. No data is sold, shared, or sent to third parties.

## Revoking access

Disconnect in the app (clears the cookie), or revoke Buff Naiwa from your
Hevy account settings at any time. Once revoked, the app can no longer read
anything.

## Contact

Questions: open an issue at
https://github.com/loveeasy233/buff-naiwa/issues

Not affiliated with Hevy.
