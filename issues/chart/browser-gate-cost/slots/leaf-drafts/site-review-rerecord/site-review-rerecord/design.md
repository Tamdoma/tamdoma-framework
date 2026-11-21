# Design: site-review-rerecord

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

### Taken: rerecord-cases.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 5a. Three paid sessions at the test-verify pin: `unacceptable` cold (carries the rerecord-placement cases: two failing routes with different member ids sharing one template source and one assembly unit, one `failing_checks` entry naming both, exact unit id and `path`, upstream compose and writer findings to operator); `acceptable` cold; `acceptable` second round on the same project, capture dir and store after an HTML-only edit to one route. The second round must observe at least one `reused: true` route with `prior_review`, the edited route `reused: false`, no capture read for a reused route, `site-review.json` `capture_id` equal to the manifest's, every manifest route listed with each carried entry equal to its `prior_review`, and `coverage_basis` `reused=<n>` equal to the manifest count. Bound for N1: at most 3 capture sessions, counting every `capture.ts` case run that reaches a paid session whatever its outcome, and at most 6 model launches including the driver's retries; no token cap without evidence or the operator's figure. Rejected 5b (two cold sessions): the carry branch stays unproven.

Correction 2026-11-20 (slots/final-check-B.md F6, slots/final-check-D.md DF5): `capture.ts` wipes the lane and the case's recording dir at start and has one acceptable destination, so the acceptable cold and second rounds run in one uninterrupted invocation that keeps project, capture dir and store between rounds, snapshots each round to its own recording dir with its own transcript and outputs, and uses a fixture dist whose published build identity matches after the HTML edit; both snapshots replay. Bound for N1 raised to at most 5 capture sessions (the three plus one redo of the acceptable pair), counting every session that reaches a paid model whatever its outcome, and at most 10 model launches including the driver's retries; a miss beyond that returns to the operator.

### Carried: issues/chart/repair-loop-closure/forks/rerecord-placement.md Taken (door record, not operator words)

A's pick under full autopilot, 2026-11-20, not operator words: 9a. The browser-gate-cost chart owns one re-record leaf for this family, blocked by this chart's `page-unit-from-page-map` and `upstream-findings-to-operator` leaves and its own #793 leaf; it carries the `capture.ts` sources fix, the expectation flip in `finished-site-review.test.ts`, and the recorded-run proof of #777's and #779's Done when; under an operator grant (N1). Carried to browser-gate-cost as a handover instruction. Rejected 9b: two paid runs and a grant wait here.

Correction 2026-11-20 (slots/final-check-B.md F6): the fixture in `capture.ts` gives each route its own static page and a slug-matching unit id, so a sources fix alone does not separate the new join from the old slug guess. The re-record leaf seeds two failing routes with different member ids that share one template source and one assembly unit, and requires one repair entry holding both routes.

Correction 2026-11-20 (slots/final-check-2-D.md F2): the two seeded routes fail `render-coverage`, and the assertion reads that run's `failing_checks` entry (one entry whose `items` name both routes, per #777 D2). Review judgments stay one entry each in `repairs.json`, merged at dispatch.

Correction 2026-11-20 (slots/leaf-review-B.md F3): `checkFinding` checks only a nonempty `unit_id`, so the re-record must observe the exact assembly unit id and `path`, plus both routes in one entry; a successful emit alone does not prove ownership.

### Taken: leaf-split.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: recorded-output rule: one real `claude -p` session per round through `capture.ts`, committed as recordings and replayed by the existing test, never hand-patched. Adding a case to the existing capture driver is fixture input under repair-loop-closure's 9a, which placed the `capture.ts` sources fix in this leaf. Paid calls run only under grant N1; a call outside it takes the operator-blocker stop. Sessions run one after another because the second `acceptable` round consumes the first round's project, capture dir and store.

## Held disagreements

- not a decision, the decision stands: D asked for a larger N1 bound (DF5); A raised the proposed bound to 5 sessions and 10 launches, pending operator approval.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` (cases, `fabricateProducerTree`, per-round snapshot), `recordings/`, `recordedPin` expectation and replay assertions in `.claude/hooks/tests/finished-site-review.test.ts`.

Exclusions: reuse code (`capture-review-reuse`); the page-map join and operator redirect themselves (repair-loop-closure leaves).

Dependencies: `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`.
