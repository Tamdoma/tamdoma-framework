# Brief: capture-review-reuse

## What

Port from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`): `_shared/libraries/finished-site-review/site-capture.ts` (manifest `capture_id`, per-route `reused` and `prior_review`, the four reuse conditions, carried routes keep both ids), `test-verify/scripts/run-site-capture.ts` (passes `dependsOn`), and only #793's six changes to `test-verify/subroutines/verify/finished-site-review.md` (judge only `reused: false`, copy `prior_review` as is, write `capture_id`, `coverage_basis` `scope=census` plus `reused=<n>`). Its other Buffalo hunks belong to repair-loop-closure leaves. Corrections:

- `capture_id` also hashes each route's route-verdicts key through the helper's key accessor, so a checklist, design input, checker code or settings change gives a new id and no earlier review binds to it (C2);
- capture settings carry the launched browser's identity, and `dependsOn` lists `integrations/lens/mockup-types.ts` and `_shared/libraries/browser-owner/index.mjs`, which `page-measure.mjs` imports (C4; D).

Every caller of `captureFinishedSite` passes `dependsOn` (`run-site-capture.ts`, `test-verify/test/file-format-capture.test.ts`); `test-verify/test/site-capture.test.ts` updates its stdout expectation; `.claude/hooks/tests/finished-site-review.test.ts`'s stub case, which runs the real capture CLI, asserts the new manifest fields on that output, and the recorded cases stay tied to their inputs (B).

Consumes from `first-paint-reuse`: the helper and its key accessor.

Per-checker scope of the lock's Done when (forks/lock-corrections.md correction, B F4, D DF2): each clause applies over this checker's own eligible routes and its own `dependsOn`; design inputs, the checklist and "its review did not judge clean" belong to `capture-review-reuse` only. Every "non-HTML dist change" below excludes the root `.build-origin.json`, which the helper's shared-output hash skips because it carries `built_at` (lock item 1) (B). Checker settings that are constants in the checker (viewports, Playwright version) change only with checker code, so the settings clause is proven by the helper tests (D).

Observable outcome: a finished-site review judges only routes whose capture or inputs changed and carries clean reviews for the rest.

## Why

#793: capture took 280 s cold on Buffalo and the reviewer judged all 134 routes every round; with reuse one edited page took 3 s and only that page was judged.

## Done-criteria

1. #793 Done when 1: with a clean review of every route beside the capture dir, a rebuild with no change captures 0 routes and marks every route `reused: true` with its `prior_review`. Proof: own test at the `captureFinishedSite` boundary.
2. #793 Done when 2: an HTML-only change to one page re-captures only that page, `reused: false`. Proof: own test.
3. #793 Done when 3: a change to a non-HTML dist file, checker code, settings, a handoff design input or `finished-site-review.md` re-captures every route. Proof: own test.
4. #793 Done when 4: a route is not reused when its review lists it `fail`, lists any finding on it (operator findings included), lacks it, or when its stored PNG or JSON no longer matches its hash. Proof: own test.
5. C2: after a checklist or design input change with byte-identical captures, the manifest `capture_id` differs from the earlier review's, and no route carries that earlier review. Proof: own test.
6. In the same capture and review directory, a carried route keeps both the reviewed and the new capture id, so a later round whose reviewer died before writing still reuses it (B). Proof: own test.
7. File-format, census, width and capture-output behavior is unchanged apart from the new fields (B). Proof: `test:meta-content-coverage` and `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`.
