# Brief: contrast-reuse

## What

Port the reuse hunk of `test-verify/scripts/measure-text-contrast.ts` from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`); Buffalo's one-line change to `subroutines/verify/text-contrast-measurement.md` is repair-loop-closure page-unit wording, main's line is newer, and any edit there changes a recorded input of the finished-site-review family, so that file is not touched (B, D): store each passing route's element count and non-failing findings, merge them back so the report covers every route, add `ran_routes` and `reused_routes`, and put composition attribution in the key (lock item 3). Corrections:

- a route is keyed by the dist file `_shared/libraries/static-http.mjs` `resolveStaticFile` serves for it, so `/404.html` and `/404` both resolve (C3);
- `dependsOn` lists `integrations/lens/mockup-types.ts` (C4).

Consumes from `first-paint-reuse`: the route-verdicts helper.

Per-checker scope of the lock's Done when (forks/lock-corrections.md correction, B F4, D DF2): each clause applies over this checker's own eligible routes and its own `dependsOn`; design inputs, the checklist and "its review did not judge clean" belong to `capture-review-reuse` only. Every "non-HTML dist change" below excludes the root `.build-origin.json`, which the helper's shared-output hash skips because it carries `built_at` (lock item 1) (B). Checker settings that are constants in the checker (viewports, Playwright version) change only with checker code, so the settings clause is proven by the helper tests (D).

Observable outcome: an unchanged route is not measured again and the contrast report still lists every route.

## Why

#793: contrast took 58 s cold on Buffalo and 1 s on an unchanged rebuild. Main's review fixtures list `/404.html`, which Buffalo's `htmlRelFor` cannot resolve.

## Done-criteria

1. #793 Done when 1: a rebuild with no change measures 0 routes (`ran_routes` 0) and the report holds every route with its stored counts and findings. Proof: own test at the script boundary.
2. #793 Done when 2: an HTML-only change to one page that leaves the effective settings unchanged (for example the emitted color schemes, which `emittedSchemes` reads from HTML and CSS) measures only that page, including a route listed as `/404.html` (B). Proof: own test.
3. #793 Done when 3 for contrast: a non-HTML dist change, checker or helper change, `mockup-types.ts` change, settings change or composition attribution change measures every route. Proof: own test.
4. #793 Done when 4: a route with a failing finding is not stored and is measured next run. Proof: own test.
5. Measurement and verdicts for measured routes are unchanged (B). Proof: `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` and the census read in `test/declared-surfaces/e2e.spec.ts`.
