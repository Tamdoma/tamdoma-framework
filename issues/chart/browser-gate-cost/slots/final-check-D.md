# Final-shape check D: browser-gate-cost (round 1)

Slot D, 2026-11-20. Main read at 3695f13851, Buffalo read only. Tier `inspected` means read or run today. Defects only. Every [new] line, done-when and edge not listed below has no defect.

## Checked and clean

Two [new] lines I tested because they could have failed on main:

- The timeout line (#757) works as written. Under Bun 1.4.5, `spawnSync` with `timeout` returns `status: null`, `signal: "SIGTERM"`, `error.code: "ETIMEDOUT"` and keeps partial stdout (local one-off run, inspected).
- C4 works as written. `integrations/lens/mockup-types.ts` has no imports of its own, and `test/hero-first-paint/run.js` already mirrors it. Buffalo's `run-site-capture.ts` launches the browser before `captureFinishedSite`, so its identity is known when the store opens.

## Defects

- DF1. #757 done-when has two wordings. `final-shape.md` says "run as the first-paint gate within the registry `timeout_ms`". `forks/first-paint-budget.md` Taken says "through `run-verification-gates.ts`".
  - Fact: the runner takes only `--handoff`, `--step` and `--session` (`run-verification-gates.ts` `USAGE` and `parseArgs`, inspected). It has no gate filter.
  - Consequence: the runner wording needs a handoff and a project that all 18 gates can run on. A generated 195-route dist does not give that, so the implementer must guess which text binds.
  - Fix: keep the `final-shape.md` wording and correct the fork file to match: spawn `verify-first-paint.js` with the registry's args and `timeout_ms`.

- DF2. The #793 done-when is not true "per checker leaf" as written.
  - Fact 1: a one-page HTML change runs 0 routes in lighthouse when the page is not sampled (`forks/decision-793.md` table, row "one page's data edited": "ran 0 (page not sampled)", operator).
  - Fact 2: design inputs and the checklist are in the capture key only. Buffalo's first-paint and lighthouse `dependsOn` lists hold checker code and `static-http.mjs`, nothing from design (`openRouteVerdicts` calls in both scripts, inspected). "Its review did not judge clean" also applies to capture only.
  - Consequence: the `lighthouse-reuse` leaf cannot meet "a change to one page's HTML alone runs that page". The first-paint, lighthouse and contrast leaves can read the line as an order to add design inputs to their keys, which makes every design edit rerun every route in all four checks.
  - Fix: state the clauses per leaf. Lighthouse: "a sampled page". Design input, checklist and review clauses: `capture-review-reuse` only. Contrast: add composition attribution, as the lock's item 3 says.

- DF3. C2 needs a helper function that no leaf owns.
  - Fact: the helper's return value is `reused`, `pass`, `save`, `counts` (Buffalo `route-verdicts/index.cjs` `openRouteVerdicts`, inspected). Nothing returns a route's key.
  - Consequence: `capture-review-reuse` must edit the helper that `first-paint-reuse` shipped, with its tests and `index.d.cts`. That edit changes the helper file, which is in every checker's `dependsOnHash`, so all four stores go cold once more.
  - Fix: `first-paint-reuse` ships the key accessor. One line in that leaf's text.

- DF4. #759 done-when says "one route of each multi-route family". The mechanism samples per page file.
  - Fact: one page file can serve several families (`scripts/lib/architecture/composition-checks.js` near `routeFamilies`, and the fixture in `test/composition-page-map.test.ts` with two families on `src/pages/[hub]/[slug].astro`, inspected).
  - Consequence: on that shape the done-when asks for two routes and the [new] rule gives one.
  - Fix: "one route of each multi-route page file".

- DF5. The N1 bound equals the minimum: three sessions needed, three allowed.
  - Fact: the second round consumes the first acceptable round's `site-review.json`, capture dir and store (`forks/rerecord-cases.md` Taken). `capture.ts` wipes the lane at run start (`fs.rmSync(LANE_ABS, ...)`), and the project sits in the lane (inspected).
  - Consequence: one session whose output misses an observation ends the grant. Redoing the acceptable cold round also forces the second round again, so a single miss there costs two sessions that the bound does not have. The leaf then stops with no recordings until the operator approves again.
  - Fix: ask for 5 capture sessions (three plus one redo of the acceptable pair), or state in the leaf that any miss returns to the operator.
