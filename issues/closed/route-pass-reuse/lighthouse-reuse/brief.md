# Brief: lighthouse-reuse

## What

Port the reuse hunk of `dev-build-astro/scripts/verify-lighthouse-floor.js` from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`), with the sampled-page loop moved out of `main()` into an exported function that takes the page runner, so committed LHRs drive the reuse cases and the suite's real launch count stays 2 (D, B): measure only sampled routes that are not reused, print `ran <n>, reused <n>`, `dependsOn` adds `integrations/lens/mockup-types.ts` (C4), and the lighthouse-floor description states the reuse rule (lock item 6).

Consumes from `first-paint-reuse`: the route-verdicts helper.

Per-checker scope of the lock's Done when (forks/lock-corrections.md correction, B F4, D DF2): each clause applies over this checker's own eligible routes and its own `dependsOn`; design inputs, the checklist and "its review did not judge clean" belong to `capture-review-reuse` only. Every "non-HTML dist change" below excludes the root `.build-origin.json`, which the helper's shared-output hash skips because it carries `built_at` (lock item 1) (B). Checker settings that are constants in the checker (viewports, Playwright version) change only with checker code, so the settings clause is proven by the helper tests (D).

Observable outcome: an unchanged sampled route is not scored again.

## Why

#793: lighthouse took 52 s cold for five pages on Buffalo and 0 s on an unchanged rebuild with the helper.

## Done-criteria

1. #793 Done when 1: a rebuild with no change runs 0 lighthouse routes. Proof: own test with committed LHRs.
2. #793 Done when 2, sampled scope: an HTML-only change to a sampled page runs that page; the same change to an unsampled page runs 0 (lock table row "ran 0 (page not sampled)"). Proof: own test.
3. #793 Done when 3 for lighthouse: a non-HTML dist change, checker or helper code change, `mockup-types.ts` change or settings change runs every sampled page. Proof: own test.
4. #793 Done when 4: a page below the floor is not stored and is measured on the next run; exit codes and finding lines are unchanged. Proof: own test and `test:lighthouse-floor`.

Each case counts the page runner's calls, cold and warm, through the exported loop (B).
