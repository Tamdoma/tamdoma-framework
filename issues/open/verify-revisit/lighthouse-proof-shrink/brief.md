# Brief: lighthouse-proof-shrink

## What

`test:lighthouse-floor` (`.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, rest-d, 168 s clean) proves the Lighthouse floor gate (`.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`) with one real Lighthouse success page and one real runner failure. Page selection and the floor compare, including a below-floor score, are proven below the runner on Lighthouse output captured from one real run. The gate's product behavior (floor 85, five pages, 404 excluded, index first, blocking in `verification-gates.json`) does not change.

## Why

Criterion 4 alone runs real Lighthouse twice over five pages (99.7 s) to prove route selection, and the file makes about 14 real launches. Lighthouse is almost half of rest-d, the lane that sets the wall of every merge verify.

## Done-criteria

1. The suite launches real Lighthouse once for a passing page and once for a runner failure per run, instead of about 14 launches today; `implementation/report.md` records `bun run test:lighthouse-floor` wall before and after on this host with revision and load. The full-run before is the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); the full-run after is this leaf's own merge verify, which the door reads (C X1).
2. Page selection (index first, 404 excluded, five-page limit) gives its expected pages on small fixture dist trees, without Lighthouse, and a deliberate break of selection turns the suite red (C).
3. The floor verdict on captured real Lighthouse output passes at or above 85 and fails below it, naming the page, score, LCP and the render-blocking URLs, and a deliberate break of the floor compare turns the suite red (B,C).
4. A real Lighthouse run on a built page passes the gate and still shows the pinned Lighthouse version, Chrome, throttling settings and the framework-resolved CLI path the current suite checks; a real runner failure makes the gate exit non-zero with the runner's error shown (B).
5. The captured Lighthouse output is a committed fixture naming its source page, Lighthouse version, date and capture command.
