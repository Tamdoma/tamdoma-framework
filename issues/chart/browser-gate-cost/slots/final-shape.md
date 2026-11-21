# Proposed final shape: browser-gate-cost (A's picks, round 1, 2026-11-20)

Picks recorded in forks/lock-corrections.md (C1 to C4), first-paint-budget.md, recopy-line.md, lighthouse-sample.md, rerecord-cases.md, leaf-split.md. Lines marked [new] add a mechanism or change a contract beyond the Buffalo code or the lead-agent text.

## Issues and leaves (framework, five standalone issues)

1. `motion-font-arming` (#776) / `motion-arms-after-fonts`
   - Port D1 to D5 (kit observer, mpa pin byte-identical, `motion-runtime-fixtures.js`, `init-failure.html`, first-paint pass A font hold until DOMContentLoaded then `document.fonts.ready`). Keep main's `motion-vocabulary`.
   - [new C1] One synthetic first-paint case: local web font whose swap moves a `[data-animate]` item into the first viewport; old observer copy fails `FIRST_PAINT_HIDDEN` on each of three runs; kit copy passes on each of three runs.
   - [new 3a] When a run reports at least one `FIRST_PAINT_HIDDEN` and `<project>/src/scripts/motion-observer.js` exists and differs in bytes from `kit/pattern-motion-observer.js`, print one extra line naming the re-copy and `libraries/motion-mount-guide.md`; finding lines unchanged; `post-build-gate.md` remedy row.
   - Done when (lock): same result on every run for the same build; a reveal item the font swap moves into the first viewport is visible at first paint.
2. `first-paint-budget` (#757) / `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts` (consumes the deterministic pass A)
   - `PARALLEL_PAIRS = 4` worker pool over route x viewport pairs, sentinel stops new pairs; pooled findings equal serial findings as a set.
   - first-paint `timeout_ms` 600000; [new] description names the Bash foreground maximum as source and the measured rate, not "2,000 routes".
   - [new] `executeVerificationGates` failure branch appends one line naming the timeout from `result.error.code` when the child was killed at `timeout_ms`.
   - Done when (seed): a generated 195-route dist, cold, run as the first-paint gate within the registry `timeout_ms`, records PASS; proof is one real run recorded in the implementation report (permanent test or not: open for the plan, it costs about 4 minutes).
3. `lighthouse-family-sample` (#759) / `lighthouse-family-sample`
   - [new] Sample: home, then the first route by path of every `src/pages/` file (`routeFileFor`) rendering two or more routes, then single-route pages (one route or empty `sources`) by path until five; 404 excluded; missing or invalid `.page-map.json` fails naming the `page-map` gate; ok line states pages sampled, total routes, page files covered.
   - [new] lighthouse-floor `timeout_ms` 600000, same Bash-maximum source.
   - Done when: on a page map with product, category, brand and blog families sorted after light pages, the sample holds one route of each multi-route family; a below-floor product representative fails the gate (committed LHRs).
4. `route-pass-reuse` (#793)
   - `first-paint-reuse`: helper `_shared/libraries/route-verdicts/` (index.cjs, index.d.cts, tests) plus first-paint reuse. [new C4] `dependsOn` adds `integrations/lens/mockup-types.ts`.
   - `lighthouse-reuse` (blocked by `first-paint-reuse`): reuse on sampled routes; [new C4] same dependsOn line.
   - `contrast-reuse` (blocked by `first-paint-reuse`): reuse with merged counts and unresolved findings, `ran_routes`/`reused_routes`; [new C3] route keyed by the dist file `resolveStaticFile` serves; [new C4] dependsOn line.
   - `capture-review-reuse` (blocked by `first-paint-reuse`): manifest `capture_id`, `reused`, `prior_review`; `finished-site-review.md` six changes only; callers pass `dependsOn`; [new C2] `capture_id` also hashes each route's route-verdicts key; [new C4] capture settings carry the launched browser identity and dependsOn line.
   - Port by entry only: `verification-gates.json` (two reuse sentences); drop Buffalo's `verification-gates.ts` hunk.
   - Done when (lock), per checker leaf: no-change rebuild runs 0 routes; a change to one page's HTML alone runs that page; shared asset, checker code, settings, design input or checklist change runs every page; a route never keeps a pass it failed or its review did not judge clean.
5. `site-review-rerecord` (no source) / `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`
   - [new 5a] Three paid sessions at the test-verify pin: `unacceptable` cold, `acceptable` cold, `acceptable` second round on the same project, capture dir and store after an HTML-only edit to one route; the rerecord-placement cases on `unacceptable`; second round observes reused and fresh routes, `capture_id` match, carried entries equal `prior_review`, `reused=<n>`.
   - Grant N1 bound: at most 3 capture sessions (every `capture.ts` case run that reaches a paid session, whatever its outcome) and at most 6 model launches including retries. Handoff of this leaf waits on operator approval.

## Recorded, not built

`priorPass` reviewed-dir carry (B F5c), per-route store saves (D), `captureSlug` collisions (B F5e), capture kill-resume (D Q2), worker Bash timeout guidance (D Q1).
