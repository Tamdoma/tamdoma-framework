# Design: motion-arms-after-fonts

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

### Seed decision: decision-776.md (whole Taken)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed on D1 to D3).

- D1. The kit motion observer (`.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`) arms only after web fonts settle. `initMotion()` keeps the reduced-motion branch synchronous, then runs the measure-and-arm loop (now `armMotion()`) in `document.fonts.ready.then(...)` and returns that promise. There is no synchronous fast path on `document.fonts.status`, because the status can read `loaded` before any layout has started the font loads. Until arming runs, every element stays visible, so arming only hides elements that are off-screen in the final layout.
- D2. A teardown cancels a pending arm. `teardownMotion()` increments an `initSeq` counter, and the deferred callback arms only when its counter still matches, so `pagehide` or a second init cannot arm a torn-down page.
- D3. The IntersectionObserver uses default options. The old `rootMargin: '0px 0px -10% 0px', threshold: 0.1` left an armed element in the bottom 10% of the viewport hidden until scroll, and never revealed an element taller than ten viewports.
- D4. The first-paint gate (`scripts/verify-first-paint.js`) is deterministic. Pass A holds font responses until the page's DOMContentLoaded, so page scripts always run before the font swap (the cold-cache order), then awaits `document.fonts.ready` before the read. An observer that measures before fonts settle now fails every run instead of only when fonts lose a race.
- D5. Copies follow the kit. The pinned copy `test/mpa-navigation/src/scripts/motion-observer.js` is byte-identical. The dev-build-astro `init-failure` runtime fixture awaits `initMotion()`, and the shared runner waits for its result. The `dev-create-pitch` kit is a separate file with no in-view check and is unchanged.

Verification:
- `validators:verify-motion-vocabulary-fixtures` PASS (66 corpus, 9 drift), so the kit shape check accepts the new code.
- `test:mpa-navigation` ok and `test:sb-hero-first-paint` 23 PASS.
- dev-build-astro and dev-create-pitch motion-runtime fixtures all PASS.
- `hooks:verify` exit 0 (5499 pass, 0 fail).
- On Buffalo Exterminators, the new gate against the old site copy failed 6 findings on `/locations`, `/commercial-pest-control/restaurants-hospitality` and `/commercial-pest-control/schools-public-facilities` (1440x900). The old gate found 1 finding on one run, and 0 on the next.
- After the site copy was updated through dev-build-astro apply-change (handoff ca6b3746), the rebuild (handoff 475d7179) passed all 19 gates, first-paint included, at 134 routes x 2 viewports.

Not in scope: older client sites keep their one-time copy of the observer (`libraries/motion-mount-guide.md:8`), and `verify-motion-coverage.js` checks the contract only, so their stale copies now fail first-paint until re-copied. There is no runtime fixture with a delayed web font yet. The gate change on a real site is the proof.

Done when: first-paint gives the same result on every run for the same build, and a reveal item that the font swap moves into the first viewport is visible at first paint.

seed decision from Tamdoma/tamdoma-framework#776, taken at import on 2026-11-20, not asked, decided by ivanjuras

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

### Taken: recopy-line.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 3a. Every finding line stays as is; when a run reports at least one `FIRST_PAINT_HIDDEN` and `<project>/src/scripts/motion-observer.js` exists and differs in bytes from `kit/pattern-motion-observer.js`, `verify-first-paint.js` prints one extra line naming the re-copy and `libraries/motion-mount-guide.md`; `post-build-gate.md` gains the remedy row. No new failing condition. Reason: the line is true every time it prints (a byte compare has one right answer). Rejected 3b (B): guesses the cause and edits the finding detail. Rejected a byte-parity failure in motion-coverage (new gate condition, forced migration, 4a and 6a). Standing dissent: B prefers 3b.

Correction 2026-11-20 (slots/final-check-B.md F7): a byte difference proves drift, not cause, and a site may carry intended local changes. The extra line states that `src/scripts/motion-observer.js` differs from `kit/pattern-motion-observer.js` and says to re-copy it when the site copy is an unmodified older kit copy, per `libraries/motion-mount-guide.md`; it never says the difference caused the hidden finding.

### Taken: leaf-split.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: bug fix with red-before, green-after at the gate boundary: the font-shift case fails on main's current observer and passes on the kit observer, three cold runs each, inside `test/hero-first-paint/run.js`, the existing first-paint runner; the font file is committed test input copied from main, not generated. No model or outside stage, no machinery: the runner, its case table and temp project setup exist. D2 and D3 have no separate test, per the lock's own Verification; criterion 3 checks the copies and existing suites. The re-copy line is a byte compare with one right answer.

## Held disagreements

- not a decision, the decision stands: against lock #776 "Not in scope: ... The gate change on a real site is the proof." Fact: main has no font fixture and signpost 5a rules out a real-site run. Evidence: `test/hero-first-paint`, `test/mpa-navigation` hold no `@font-face` (D rebuttal X1); forks/lock-corrections.md C1. Consequence: without C1 the Done when has no proof on main. Raised by B and D; corrected by A under the operator's door words 2026-11-20.
- not a decision, the decision stands: B prefers a hint inside the `FIRST_PAINT_HIDDEN` detail (forks/recopy-line.md, rejected 3b); unanswered.

## Leaf architecture

Owned surfaces: `kit/pattern-motion-observer.js` (`initMotion`, `armMotion`, `teardownMotion`), `test/mpa-navigation/src/scripts/motion-observer.js`, `scripts/motion-runtime-fixtures.js`, `kit/fixtures/motion-runtime/init-failure.html`, `scripts/verify-first-paint.js` pass A and its ok/finding printing, `test/hero-first-paint/` (new case and font file), `subroutines/phases/post-build-gate.md` remedy row, all under `.claude/skills/dev-build-astro/`.

Interfaces: `initMotion()` returns a promise resolving after arming (D1); the re-copy line is printed by `verify-first-paint.js` after the findings, never inside a finding line. Open for the plan: the exact wording, which states only that the files differ and when to re-copy.

State the change alters and its consumers: every site that copies the kit observer (`libraries/motion-mount-guide.md`); `verify-motion-coverage.js` `verifyProject` checks the contract only and keeps passing a stale copy (lock Not in scope); `test/mpa-navigation/run.js` prints `KIT_OBSERVER_DRIFT` when kit and pin differ, so both change in this leaf.

Exclusions: older client sites keep their copy (lock Not in scope, signpost 6a); `dev-create-pitch` kit unchanged (D5); parallel pairs (`first-paint-parallel-pairs`); route reuse (`first-paint-reuse`); a byte-parity failure in motion-coverage (rejected, forks/recopy-line.md). Recorded only (CHART.md Off route): `captureSlug` collisions, `priorPass` reviewed-dir carry, per-route store saves, capture kill-resume, worker Bash timeout guidance.

Dependencies: none. Note: `first-paint-reuse` edits `verify-first-paint.js` too; whichever lands second keeps criterion 2's cold runs.
