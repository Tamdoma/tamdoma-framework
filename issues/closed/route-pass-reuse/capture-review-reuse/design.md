# Design: capture-review-reuse

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order) and 7 (new capabilities).

### Seed decision: decision-793.md (whole Taken)

#### Operator decision (Ivan Juras, 2026-11-20)

The four browser checks verify only the pages a change touched. Every other page reuses its stored pass. This is the operator's signed solution, built with both consultants (AGY Neon and Claude Fable 5.2) and proven on Buffalo Exterminators (134 routes). Astro `experimental.incrementalBuild` is rejected: the full build takes 2.5 s, and it is not the cost.

##### What ships

1. Shared helper `.claude/skills/_shared/libraries/route-verdicts/index.cjs` (with `index.d.cts` and `route-verdicts.test.ts`).
   - Store: `<project>/node_modules/.cache/route-verdicts/v<STORE_VERSION>/<checker>.json`. Gate input hashing skips `node_modules`, so writing the store voids no gate run. A format change bumps `STORE_VERSION`, which is part of the path.
   - Key per route: sha256 over the route's HTML bytes, a hash of every non-HTML dist file (minus `.build-origin.json`, which carries `built_at`), a hash of `dependsOn` files and directories (the checker's code, the helper itself and design inputs), and the checker's settings (viewports, tool versions, schemes, stub flag).
   - The key is read once before the route is measured, so a page rebuilt mid-run reruns next time.
   - Only passes are stored. `save()` keeps only routes reused or passed in this run. Failed, unmeasured and deleted routes leave the store.
   - No change detection, no `build-origin.cjs` change and no `--routes` flag. A route reruns when its bytes or anything it depends on change.
2. `dev-build-astro/scripts/verify-first-paint.js` and `verify-lighthouse-floor.js` measure only non-reused routes and print `ran <n>, reused <n>` in the ok line. Exit codes and finding lines are unchanged. The Playwright version is resolved inside the existing `FIRST_PAINT_PLAYWRIGHT_MISSING` guard.
3. `test-verify/scripts/measure-text-contrast.ts` stores each passing route's element count and non-failing findings and merges them back, so the report still covers every route. It adds `ran_routes` and `reused_routes`. Composition attribution is part of the key.
4. Site capture (`_shared/libraries/finished-site-review/site-capture.ts`, `test-verify/scripts/run-site-capture.ts`):
   - The manifest gains `capture_id`, a sha over `build_id` and every capture's PNG and JSON hash. Each route gets `reused` and, when reused, `prior_review`.
   - A route is reused only when all of these hold:
     - Its key matches. The key includes the handoff's design inputs and `finished-site-review.md` itself.
     - The `site-review.json` beside the capture dir carries one of the route's stored capture ids.
     - That review lists the route `pass` with no finding on it, operator findings included.
     - The stored PNG and JSON still match their hashes on disk.
   - A carried route keeps both the reviewed id and the new one, so a reviewer that dies mid-round loses no reuse.
5. `test-verify/subroutines/verify/finished-site-review.md`:
   - Judge only `reused: false` routes.
   - Copy each `prior_review` entry into `site-review.json` as it is.
   - Write `capture_id` into `site-review.json`.
   - `coverage_basis` stays `scope=census` and adds `reused=<n>`.
6. `verification-gates.json` first-paint and lighthouse-floor descriptions state the reuse rule.

Not in scope:
- The other 17 dev-build-astro gates, render coverage and image coverage. Together they take under 12 s and still run whole.
- `advance-phase.ts`, `run-verification-gates.ts`, gate receipts and close rules. None change.

Done when:
- A rebuild with no change runs 0 routes in all four checks.
- A one-page change runs only that page.
- A shared asset, checker code, settings, design input or checklist change runs every page.
- A route never keeps a pass it failed or that its review did not judge clean.

Verified here: `hooks:verify` 5503 pass, 0 fail. `test:meta-content-coverage` 74 pass. `test:lighthouse-floor` 10 pass. `test:sb-hero-first-paint` and the text-contrast `--self-test` pass. The helper has 9 tests. The capture reuse test covers these cases: a stale capture_id, a dead reviewer, a second review round, an operator finding, a design input change and a tampered PNG. Live, on a copy of the 134-route site with final code:

| case | first-paint | lighthouse | contrast | capture |
|---|---|---|---|---|
| cold | ran 134, 174 s | ran 5, 52 s | ran 134, 58 s | ran 134, 280 s |
| rebuild, no change | ran 0, 0 s | ran 0, 0 s | ran 0, 1 s | ran 0, 0 s |
| one page's data edited | ran 1, 2 s | ran 0 (page not sampled) | ran 1, 2 s | ran 1, 3 s (only that page judged) |
| shared CSS edited (pre-fix build of the same logic) | ran 134 | ran 5 | ran 134 | ran 134 |

seed decision from Tamdoma/tamdoma-framework#793, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Taken: lock-corrections.md (A, under the operator door words)

A's pick under full autopilot, 2026-11-20, not operator words: 1a. Dated corrections under the operator's 2026-11-20 door words, decision forks left untouched:

- C1 (#776, 2026-11-20). The #776 leaf adds one synthetic first-paint case with a local web font whose swap moves a `[data-animate]` item into the first viewport; the old observer copy fails `FIRST_PAINT_HIDDEN` on each of three runs, the kit copy passes on each of three runs. This replaces "The gate change on a real site is the proof" for main only; the lock's other Not in scope items stand. Reason: the Done when has no proof on main otherwise (signpost 5a).
- C2 (#793, 2026-11-20). `capture_id` also hashes each route's route-verdicts key, so a checklist, design input, checker code or settings change gives a new id and no earlier review binds to it. Reason: Done when 3 and 4.
- C3 (#793, 2026-11-20). Contrast keys a route by the dist file `_shared/libraries/static-http.mjs` `resolveStaticFile` serves for it, so `/404.html` and `/404` both resolve. Reason: Done when 1.
- C4 (#793, 2026-11-20). Every checker that serves through `static-http.mjs` lists `integrations/lens/mockup-types.ts` in `dependsOn`, and capture settings carry the browser identity it launches. Reason: the lock's key names the checker's code and tool versions.

Rejected 1b: lands #776 with no failing-before test and #793 able to carry a stale review. Standing dissent: B keeps F5c (reviewed dir) and F5e (slug collisions); D keeps per-route saving.

Correction 2026-11-20 (slots/final-check-B.md F3): C1's three runs are each cold (a fresh route-verdicts store per run) and assert the target route was measured at the viewport where the item crosses the fold, so a stored pass cannot stand in for a browser observation.

Correction 2026-11-20 (slots/final-check-B.md F5, slots/final-check-D.md DF3): C2 needs the route's pre-measurement key; `first-paint-reuse` ships the helper with a typed key accessor returning the same memoized key `reused` and `pass` use, so `capture-review-reuse` does not edit the helper.

Correction 2026-11-20 (slots/final-check-B.md F4, slots/final-check-D.md DF2): the #793 Done when clauses apply per checker over its own eligible set and dependencies. first-paint and contrast: every built route; lighthouse: the sampled routes (a sampled page's HTML-only edit runs 1, an unsampled one runs 0); contrast's key carries composition attribution (lock item 3); design input, checklist and "its review did not judge clean" belong to `capture-review-reuse` only, and its no-change zero presupposes a clean review of every route. No checker adds design inputs to its key beyond the lock.

### Taken: leaf-split.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: mechanical reuse is proven at the `captureFinishedSite` boundary with the existing capture tests' temp projects. `finished-site-review.md` is a model-facing input: the model's use of `prior_review` is proven only by the separate re-record leaf `site-review-rerecord` under grant N1 (signpost 5a); this leaf states that the reviewer's carry behavior stays unproven until then, and the existing recordings keep replaying as captured inputs. No paid call here, no machinery.

## Held disagreements

- not a decision, the decision stands: against lock #793 item 4 `capture_id` = sha over `build_id` and capture hashes. Fact: a checklist or design change with identical capture bytes keeps the id, so an interrupted reviewer's old clean review binds again. Evidence: Buffalo `captureFinishedSite`, one `site-review.json` per skill log dir (D X7). Consequence: Done when 3 and 4 fail. Correction C2 by A under the operator's door words 2026-11-20.
- not a decision, the decision stands: against lock #793 item 3. Fact: `htmlRelFor` returns null for a route listed `/404.html`, which main's review fixtures list. Consequence: Done when 1 fails for that route. Correction C3, 2026-11-20.
- not a decision, the decision stands: against lock #793 item 1 key ("the checker's code ... tool versions"). Fact: `static-http.mjs` imports its MIME map from `integrations/lens/mockup-types.ts`; capture settings omit the browser identity. Correction C4, 2026-11-20.
- not a decision, the decision stands: B keeps F5c (reviewed dir) and F5e (slug collisions), D keeps per-route saves; recorded only.

## Leaf architecture

Owned surfaces: `site-capture.ts` (`captureFinishedSite`, `priorPass`, manifest shape), `run-site-capture.ts`, the six #793 lines of `finished-site-review.md`, the three test files named above.

Interfaces: manifest gains `capture_id`, per-route `reused`, `prior_review`; `finished-site-review.md` Step 3 writes `capture_id` into `site-review.json` and Step 4 adds `reused=<n>` to `coverage_basis` in the review log, not a new JSON field (B). Readers: `finished-site-review.test.ts` replay assertions, the reviewer per `finished-site-review.md`. Open for the plan: every reader of `capture-manifest.json` and `site-review.json` on main, checked against the new fields.

Exclusions: re-recording `.claude/hooks/tests/fixtures/finished-site-review/recordings/` (`site-review-rerecord`); `captureSlug` collisions, reviewed-dir carry (recorded only); lock Not in scope items. Recorded only (CHART.md Off route): `captureSlug` collisions, `priorPass` reviewed-dir carry, per-route store saves, capture kill-resume, worker Bash timeout guidance.

Dependencies: `first-paint-reuse` (helper and key accessor).
