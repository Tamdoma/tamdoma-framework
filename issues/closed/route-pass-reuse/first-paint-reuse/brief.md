# Brief: first-paint-reuse

## What

Port from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`): the helper `.claude/skills/_shared/libraries/route-verdicts/` (`index.cjs`, `index.d.cts`, `route-verdicts.test.ts`) and the reuse hunk of `dev-build-astro/scripts/verify-first-paint.js` (measure only non-reused routes, `ran <n>, reused <n>` in the ok line, Playwright version resolved inside the `FIRST_PAINT_PLAYWRIGHT_MISSING` guard, `save()` at the end). Additions:

- the helper exposes a typed key accessor returning, per route, the same memoized pre-measurement key `reused` and `pass` use (C2 needs it; B F5, D DF3);
- first-paint's `dependsOn` lists `integrations/lens/mockup-types.ts` beside `static-http.mjs` (C4);
- the first-paint description in `verification-gates.json` states the reuse rule (lock item 6); only that entry is ported, never Buffalo's whole file, and Buffalo's `verification-gates.ts` hunk is dropped.

Per-checker scope of the lock's Done when (forks/lock-corrections.md correction, B F4, D DF2): each clause applies over this checker's own eligible routes and its own `dependsOn`; design inputs, the checklist and "its review did not judge clean" belong to `capture-review-reuse` only. Every "non-HTML dist change" below excludes the root `.build-origin.json`, which the helper's shared-output hash skips because it carries `built_at` (lock item 1) (B). Checker settings that are constants in the checker (viewports, Playwright version) change only with checker code, so the settings clause is proven by the helper tests (D).

Observable outcome: an unchanged route is not measured again by first-paint.

## Why

#793: four browser checks re-measure every route on every round; on Buffalo first-paint took 174 s cold and 0 s on an unchanged rebuild with the helper.

## Done-criteria

1. #793 Done when 1: a rebuild with no change runs 0 first-paint routes (`ran 0, reused <n>`). Proof: own test at the `verify-first-paint.js` boundary.
2. #793 Done when 2: a change to one page's HTML alone runs only that page. Proof: own test.
3. #793 Done when 3 for first-paint: a change to a non-HTML dist file, to the checker or helper code, to `integrations/lens/mockup-types.ts` or to the settings (viewports, Playwright version) runs every route. Proof: own test.
4. #793 Done when 4: after a completed save, a route that failed or was not measured is absent from the store and is measured on the next run, and a deleted route is absent and is measured if it returns (B). Proof: helper tests and own test.
5. The key accessor returns the key the store records for that route. Proof: helper tests.
6. Exit codes, failure codes (including `FIRST_PAINT_PLAYWRIGHT_MISSING`) and finding lines are unchanged (B, D). Proof: `test:sb-hero-first-paint`.

Helper tests run as `bun test --isolate ./.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts`, wired into `package.json` as `test:route-verdicts` in a `framework:verify` group (D).
