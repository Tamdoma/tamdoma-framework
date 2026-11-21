# Map D: browser-gate-cost

Slot D, 2026-11-20. Framework main read at HEAD 3695f13851 (the brief says 63828a52f3; two test-verify commits landed during mapping). Buffalo read only. No file edited outside this path. No browser, paid or live run.

Evidence tiers: `operator` = lock text. `practitioner` = measured on Buffalo, reported in a seed or lock. `inspected` = better-than-training, read on main or Buffalo today. `model` = model knowledge, unverified here.

## 1. The system in one table

Cold cost per check, Buffalo 134 routes (decision-793 table, practitioner), and what bounds each run on main (inspected).

| check | cold | per route | who kills a long run | saves progress |
|---|---|---|---|---|
| first-paint | 174 s | 1.3 s | gate `timeout_ms` (main 110000) via `spawnSync` in `executeVerificationGates` | once, at the end |
| lighthouse-floor | 52 s | about 10 s per page, 5 pages | gate `timeout_ms` 300000 | once, at the end |
| text-contrast | 58 s | 0.43 s | the worker's Bash call | once, at the end |
| site capture | 280 s | 2.1 s | the worker's Bash call | once, at the end |
| finished-site review | model run | per judged route | none found | n/a |

Three facts set the shape of every pick below.

- F1. The only outer limit is the agent's Bash call. The completion hook never runs a gate (`skill-completion.ts:1024` "the completer never executes a gate"). `executeVerificationGates` is called only from CLI scripts (`run-verification-gates.ts:171`, `effort-evidence-reconcile.ts`, `recheck-completion.ts`). Hook timeouts in `.claude/settings.json` are 3 to 8 s and do not wrap gates. Tier inspected.
- F2. The Bash limit is default 120000 ms, max 600000 ms for a foreground call. Source: the Claude Code Bash tool description in this session, 2026-11-20 (inspected). The repo names this number nowhere, and no skill doc tells the worker which timeout to pass to the gate runner or to `run-site-capture.ts` (grep for `timeout` in `finished-site-review.md`, `text-contrast-measurement.md`, `build-verify.md` returns nothing).
- F3. A gate killed at its timeout records a FAIL with no cause. `spawnSync` returns `status: null`, `error.code: "ETIMEDOUT"`. The failure branch in `executeVerificationGates` records `stderr + stdout` only and never reads `result.error` or `result.signal`. First-paint prints nothing until the end, so the recorded output is empty. Tier inspected.

## 2. Lock #776 on main

### What main lacks

- F4. All of D1 to D5. Main's `kit/pattern-motion-observer.js` is the old sync version with `{ rootMargin: '0px 0px -10% 0px', threshold: 0.1 }`. Main's `verify-first-paint.js` has no font hold and no `document.fonts.ready` wait.

### Do the Buffalo hunks apply

- F5. Kit observer, `test/mpa-navigation/src/scripts/motion-observer.js`, `scripts/motion-runtime-fixtures.js`, `kit/fixtures/motion-runtime/init-failure.html`: apply as written. Main's kit file and main's mpa copy are byte-identical today, so both take the same hunk. `test/mpa-navigation/run.js` prints `KIT_OBSERVER_DRIFT` when they differ, so the two files must change in one leaf.
- F6. `_shared/libraries/motion-vocabulary/index.js`: main is newer than Buffalo (document aliases, commits 43177cfb59 and ce596d432a). Do not port. The shape check pins selector, visible class, delay attribute and the reduced-motion query. It pins no observer option and nothing about fonts, so the new kit code should pass. The leaf must run `validators:verify-motion-vocabulary-fixtures` on main. The count on main is 76 corpus, 9 drift, not the lock's 66.
- F7. D4 hunk in `verify-first-paint.js`: applies to main's pass A. On Buffalo it sits inside `checkPair`, which exists only with the #757 pool. On main it goes into the serial loop body unless #757 lands first.

### Finding against the lock's proof

- F8. Main cannot prove the lock's done-when. No browser fixture on main loads a web font: `test/hero-first-paint/run.js` (20 gate cases) has none, and the motion-runtime fixture server serves only html, js and css. The lock says "The gate change on a real site is the proof", and signpost 5a rules out a live site. Consequence if built as written: both done-when clauses land on main with zero failing-before, passing-after evidence, and a later edit can undo D1 or D4 with every suite green.
  - Pick: one synthetic case in `test/hero-first-paint`. A page whose web font shrinks a text block enough to pull a `[data-motion]` item into the first viewport. Old observer copy fails with `FIRST_PAINT_HIDDEN` on each of three runs. Kit copy passes on each of three runs. Reuse an existing fixture font (`design-create-mockup/test/batch-fixtures/assets/fixture-serif.woff2`). Make the shift independent of font metrics (for example `size-adjust` on the face).
  - Cost: one fixture page, one font file copy, two cases.
  - Rejected: a real-site run (5a, 6a). Rejected: no fixture (F8 consequence).
  - This is a correction for A to record, since the lock lists the fixture under "Not in scope".

### Site shapes

- F9. No Korvat shape breaks #776. The observer and the gate do not branch on page type, forms or 404. `listHtmlFiles` covers `404.html`. Tier inspected.

## 3. Signpost 6a against #793 "finding lines unchanged"

- F10. No conflict. #793's sentence describes what reuse does to output. 6a asks what an older site sees when its stale copy fails. Today it sees `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>`, which does not say "re-copy". `verify-motion-coverage.js` (`verifyProject`) checks selector and visible class only, so it stays green on a stale copy.
- Pick O1: keep every finding line as is. When a run has at least one `FIRST_PAINT_HIDDEN` and the project's `src/scripts/motion-observer.js` exists and differs from `kit/pattern-motion-observer.js`, print one extra line that names the re-copy and points at `libraries/motion-mount-guide.md`. Add the remedy row to `post-build-gate.md`. Cost: about 8 lines, one test case (the old-copy case from F8 doubles as its proof). No new failing condition: a differing copy with no hidden finding prints nothing.
- Rejected O2: a byte compare that fails `motion-coverage`. It fails every older site, including ones with no visible defect. That is a new gate condition (4a) and a forced migration (6a).
- Rejected O3: change the `FIRST_PAINT_HIDDEN` text. It breaks "finding lines unchanged" and the hero-first-paint assertions.
- Rejected O4: remedy row only. 6a says the finding output names the re-copy.
- Precedent on main: `SITEMAP_FINALIZER_STALE` in `scripts/lib/architecture/sitemap-finalizer-check.js:173` compares a site file with its kit source. Tier inspected.
- Under #793: a re-copied observer changes the JS bundle, which is in the shared hash, so every route reruns. No stale pass survives the re-copy.

## 4. #757: PARALLEL_PAIRS = 4 and timeout_ms 600000

- F11. Main has neither. Buffalo has both (`const PARALLEL_PAIRS = 4;`, worker pool over `checkPair`, `timeout_ms` 600000).
- F12. The lead agent's capacity figure is wrong. Its text: "At about 2.3 s per pair and 4 at a time, that covers roughly 2,000 routes." 600 s x 4 / 2.3 s = 1,043 pairs = 522 routes. The measured cold run with D4 is 174 s for 134 routes, which gives about 460 routes. Tier practitioner (decision-793 table) plus arithmetic. Korvat's 195 routes take about 255 s and fit.
- F13. Parallelism without D4 raises the flake rate. The #776 seed saw the font race "with 4 route/viewport pairs in parallel". So the #757 change consumes D4's determinism. This is a real blocked-by, not file overlap.
- F14. 600000 is the right number for one reason only: it equals the Bash foreground maximum (F2). Nothing in the repo records that source. The gate description should say it, so a later edit does not raise the number past what one Bash call can wait.
- F15. The gate runner runs all gates of a route serially in one process (`run-verification-gates.ts`: "each finished gate records immediately, so a killed run resumes on the unrecorded remainder"). Sum of `timeout_ms` on main is 740 s. With first-paint at 600 s it is 1,230 s. A cold Buffalo run is about 240 s (174 + 52 + under 12), above the 120 s Bash default. The runner resumes between gates, not inside one.
- F16. A killed first-paint run keeps nothing, with or without #793, because Buffalo's code calls `verdicts.save()` once after all pairs. Consequence: a site whose cold run exceeds the timeout (about 460 routes) restarts from zero every time and can never pass. Raising the number only moves that line.

Pick O5: the lead agent's pick, plus three small corrections.
1. Land after D4 (F13).
2. The first-paint description names the Bash maximum as the source of 600000 and the measured rate (about 1.3 s per route), not "2,000 routes" (F12, F14).
3. A gate killed at its timeout records a line that names the timeout, built from `result.error.code` in the existing failure branch of `executeVerificationGates` (F3). One line, no new path.

Resume inside first-paint (F16) belongs to the #793 leaf, because it needs the store: call `verdicts.save()` after each route passes. `reused()` has already run for every route by then, so each save holds reused plus passed-so-far, which matches the lock's "save() keeps only routes reused or passed in this run". Cost: one line moved, one test (kill mid-run, rerun measures only the rest). With this, the timeout stops deciding pass or fail and only decides how many calls a cold run takes.

Rejected O6: a higher or per-route-scaled timeout. The Bash maximum caps it (F2).
Rejected O7: more parallel pairs. Unmeasured, and it raises load-based flakes in lighthouse runs on the same host.
Rejected O8: run the gate runner in the background. It changes how every worker calls gates, far beyond this seed.

## 5. Lock #793 on main

### What main lacks

- F17. Everything: the helper folder `_shared/libraries/route-verdicts/` is absent, and none of the four checkers reuse.

### Do the Buffalo hunks apply

- F18. Helper (`index.cjs`, `index.d.cts`, `route-verdicts.test.ts`): new files, port whole. `test/hero-first-paint/run.js` needs its one mirror-list line for `route-verdicts/index.cjs`.
- F19. `verify-first-paint.js`, `verify-lighthouse-floor.js`, `measure-text-contrast.ts`: the reuse hunks apply per mechanism. First-paint's hunk is written around the #757 pool.
- F20. `verification-gates.json`: do not port the file. Buffalo's is an older shape (`generated_artifacts`, no `artifacts`, an extra `form-declarations` gate from other seeds). Main's `gate-input-scope` rule requires `artifacts` on directory-arg gates (`.claude/hooks/tests/gate-input-scope.test.ts`). Port two things only: first-paint `timeout_ms` (that is #757) and the one reuse sentence on the first-paint and lighthouse-floor descriptions.
- F21. `.claude/hooks/infrastructure/verification-gates.ts`: Buffalo's hunk is stale. Main's `gateInputs` binds file paths and skips directories, so writing the store under `node_modules` voids no gate run already. Drop the hunk.
- F22. `site-capture.ts`: `captureFinishedSite` gains a required `dependsOn`. Main has two callers: `test-verify/scripts/run-site-capture.ts` and `test-verify/test/file-format-capture.test.ts`. Both must pass it. `test-verify/test/site-capture.test.ts:46` asserts the exact stdout `CAPTURED <manifest> 6` and must become `... 6 ran=6 reused=0`.
- F23. `.claude/hooks/tests/finished-site-review.test.ts`: main is newer (`recordedPin`). Do not port Buffalo's version. Its stub-capture checks (lines 159 and 764 read manifests the test itself writes) need `capture_id` added by hand on main.
- F24. `finished-site-review.md`: main already carries the `.page-map.json` lookup. Port only #793's six changes: manifest shape, the reuse paragraph, Step 2 judges only `reused: false`, `capture_id` in the `site-review.json` schema, "`routes` lists every manifest route, judged or carried", and `reused=<n>` in `coverage_basis`. Buffalo's other hunks in that file belong to repair-loop-closure leaves. No script parses `coverage_basis` (grep finds fixtures only), so the added field breaks no reader.

### Where a stored pass could outlive what it judged

- R1. First pass sticks. Before reuse, a check with noise was re-measured every round. After reuse, one lucky pass is kept until bytes change. Affected: first-paint before D4 lands, lighthouse (score noise), text-contrast (reads during a fade-in). What removes it: D4 before or with first-paint reuse. If reuse lands first, D4 changes `verify-first-paint.js`, which is in `dependsOn`, so every route reruns once. Lighthouse and contrast have no such fix. The lock accepts this.
- R2. Site capture's key omits the browser version. First-paint and contrast settings include the Playwright version. Capture settings are `{widths, measureCards, stub}`. A Chromium upgrade keeps old screenshots. What removes it: add the Playwright version to the capture settings, one line. Low cost, A's call. Not a lock mistake: the review judges layout, and a browser bump rarely moves it.
- R3. `priorPass` is the first script that reads the model-written `site-review.json`. A malformed review must not count as a pass. The Buffalo code requires an exact `capture_id` match, `result: "pass"` and no finding on the route, so a broken file fails closed to "judge again". The port must keep that direction. The leaf's test list (stale id, dead reviewer, second round, operator finding, design input change, tampered PNG) covers it on the stub.
- R4. Remote resources are outside the key. A page that loads a font or script from another host can change with no dist byte changing. What removes it: nothing in this chart. Kit sites self-host fonts (model, not verified per site).
- R5. The store path hashes absolute paths (`dependsOnHash` uses `path.resolve`). A store copied to another checkout never matches. Safe direction, no action.

### Cost boundary the done-when should state

- F25. "A one-page change runs only that page" holds only when the change touches that page's HTML and nothing else. `sharedOutputsHash` covers every non-HTML dist file: CSS, JS, fonts, media, `_headers`, `_redirects`, `sitemap.xml`, `site-media-map.json`. Buffalo's dist has one CSS bundle for all pages (`_assets/inner-content-styles.CUns0dPi.css` is the only `.css`). So these one-page repairs rerun every route: a new utility class on one page, a new or replaced photo, an added or removed page (it changes `sitemap.xml`).
  - Korvat consequence: adding or removing one product reruns all 195 routes in all four checks, about 12 minutes cold. The Buffalo proof edited page data only.
  - Pick: build as locked. The rule is safe and has no moving parts. The leaf's done-when says "a change to one page's HTML alone" so nobody later reads a full rerun as a bug.
  - Rejected: per-route asset tracking. The lock rules out change detection.
- F26. Routes with a standing operator or sanctioned finding never reuse capture or review. Cost only, as locked.

### Site shapes

- F27. Project 404: no break found. First-paint walks `404.html`. Contrast `htmlRelFor('/404')` tries `404.html` then `404/index.html`. Capture uses `resolveStaticFile`, which resolves `<path>.html`. Lighthouse excludes 404.
- F28. 195 routes: cold capture is about 407 s and cold first-paint about 255 s. Both fit 600 s. Capture's ceiling at 2.1 s per route is about 287 routes in one Bash call, and it also saves once at the end. Its `capture_id` is computed over all captures, so per-route saving is not a one-line change there. I leave it as R6, not a pick.
- F29. The `ecommerce-website` blueprint's three phases (`development-page-assembly-finalize`, `development-build-verify`, `development-render-verify`) are identical to local-business (diff of the YAML blocks is empty). Same gates, same paths.

## 6. #759: the lighthouse sample

- F30. `selectPages(distRoot)` takes every `*.html` except `404.html`, sorted, `index.html` first, then the next four. `PAGE_LIMIT = 5`. On an ecommerce site the first four by path are pages like `/about`, `/blog`, `/cart`. `/products/[slug]` sorts late, so the product template, most of Korvat's 195 routes and its heaviest pages, is never measured, and the gate prints ok.
- F31. Page-type data at gate time:
  - `dist/.build-origin.json` `routes`: path strings only. No type.
  - `<project>/.page-map.json` (written at build end by `kit/pattern-page-map-writer.cjs`): per route `{route, unit_id, data_file, template, sources}`. `template` is the layout file, not a family. `sources` holds the `src/pages/` route file. `routeFileFor(entry)` in `scripts/lib/architecture/composition-page-map-resolver.js:35` already returns it.
  - Composition maps `templates/*.json` `pages[]`: the family authority, but outside the project. The lighthouse gate does not receive `${composition_maps_path}`.
  - The `page-map` gate runs before lighthouse (gate 8 against gate 17, same three routes) and fails `PAGE_MAP_MISSING` and on any route-set mismatch with dist. So a missing or stale map is already caught.
- Pick O9: sample by route file from `.page-map.json`. Home, then the first route by path of every route file that renders two or more routes, then single-route pages by path until five pages are reached. The ok line states pages sampled, total routes and route files covered. `post-build-gate.md` lines 113 and 242 change to match.
  - Reason: Lighthouse measures rendering code, and the route file is the rendering code. No new gate argument, no new input binding, one existing helper.
  - Cost: `selectPages` takes the project path too. The selection test (`lighthouse-floor.test.ts:120`) is rewritten, and `makeProject` writes a page map. The two real-run tests stay at two launches.
  - A missing map: fail closed with one line that names the `page-map` gate. No fallback to first-five.
- Rejected O10: families from composition maps. Needs a new gate arg, so a composition edit voids lighthouse runs. One route file can also serve several families (`composition-checks.js:101-103`), which would measure the same code twice.
- Rejected O11: keep first-five and fix only the wording. The product template stays unmeasured.
- Rejected O12: measure every route. About 10 s per page, 195 pages.
- R7. Sample size grows with the number of multi-route files. Worst case is three runs per page at about 10 s. Eight pages fit 300000 ms (240 s). Ten do not. Q3 below.
- Under #793: reuse only consults sampled pages. A template code change alters every page of that template or a shared bundle, so the representative reruns. A data-only regression on a non-sampled page is missed, exactly as before reuse. Reuse adds no new miss.

## 7. The carried re-record leaf

- F32. What #793 changes in the recorded inputs: the model-facing text of `finished-site-review.md` (F24), and the manifest the model reads (`capture_id`, per-route `reused`, `prior_review`). Both recordings (`review-acceptable`, `review-unacceptable`, 77 files each) predate all of it.
- F33. The recordings are already off the current pin. `meta.source.model` is `claude-sonnet-5-5`. `TEST_VERIFY_PIN` is `claude-opus-5-5`, medium. `finished-site-review.test.ts:122` asserts the sonnet value by design (`recordedPin`). The re-record flips that expectation, which `rerecord-placement.md` already lists.
- F34. Blockers today: `page-unit-from-page-map` has commits on main (2d3183e8ef, 3695f13851) but its folder is still under `issues/open/repair-loop-closure/`. `upstream-findings-to-operator` is open. This chart's capture-reuse leaf is the third.
- What the re-record must observe, added to the three corrections in `rerecord-placement.md` (two failing routes sharing one template source and one assembly unit, the `failing_checks` entry naming both routes, exact unit id and `path`):
  1. One recording is a second round: its manifest has at least one `reused: true` route with `prior_review` and at least one `reused: false` route.
  2. The transcript shows no capture read for a reused route.
  3. `site-review.json` `capture_id` equals the manifest's.
  4. `routes` lists every manifest route, and each carried entry equals its `prior_review`.
  5. `coverage_basis` has `scope=census` and `reused=<n>` equal to the manifest count.
- Pick: round one (cold, all judged) is the unacceptable recording. Round two (one page changed, rest carried) is the acceptable one. Same count as today, two paid runs.
- Grant bound for N1: two runs of `capture.ts` at the test-verify pin, at most one retry each, so four model sessions at most. The token cap should come from the existing recordings' `session.json` usage. I did not read those numbers. Q4.
- R8. Nothing mechanical ties a recording to the text it captured (README:84 is prose). The capture-reuse leaf lands green while the recordings are stale. That is 5a as written. The re-record leaf is the only thing that closes the gap, so it must not be dropped when the chart closes.

## 8. The split

One leaf per checkable outcome. Edges are consumed output only.

| leaf | outcome | seeds | blocked by |
|---|---|---|---|
| L1 observer-arms-after-fonts | kit observer arms after fonts, teardown cancels, default options, copies follow (D1, D2, D3, D5) | #776 | none |
| L2 first-paint-deterministic | gate holds fonts and waits (D4), font-shift fixture (F8), re-copy line (O1) | #776 | L1 (the fixture's passing case copies the new kit file) |
| L3 first-paint-budget | 4 pairs, 600000 with named source, timeout line (O5) | #757 | L2 (F13) |
| L4 route-verdicts-store | helper and its 9 tests | #793 | none |
| L5 build-gate-reuse | first-paint and lighthouse reuse, save per passed route (F16), two description sentences | #793 | L4 |
| L6 contrast-reuse | text-contrast reuse and report fields | #793 | L4 |
| L7 capture-reuse | capture reuse, `finished-site-review.md` changes, caller and test updates (F22 to F24) | #793 | L4 |
| L8 lighthouse-sample | sample by route file (O9) | #759 | none |
| L9 site-review-rerecord | paid re-record of both recordings | carried | L7, `page-unit-from-page-map`, `upstream-findings-to-operator` |

- L2, L3 and L5 all edit `verify-first-paint.js`. L5 and L8 both edit `verify-lighthouse-floor.js`. L3 and L5 both edit `verification-gates.json`. These are merge-order matters, not edges. L5 does not consume L3: reuse works serial or pooled.
- Seed #793 stays whole in this chart with four leaves (L4 to L7). Its done-when clauses map one to one: 0 routes on no change and one page on an HTML-only change are checked per checker in L5, L6, L7.

## 9. Proof

- F35. `bun run hooks:verify` runs no browser. It is `hooks:typecheck hooks:selftest hooks:parity contracts:verify hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring`. It proves type and contract health only.
- Real-browser suites on main, all present and runnable locally:

| suite | script | proves |
|---|---|---|
| hero-first-paint | `test:sb-hero-first-paint` (real `astro build` plus Playwright) | L2, L3, L5 first-paint half |
| mpa-navigation | `test:mpa-navigation` | L1 copy and navigation |
| motion-runtime fixtures | `test:sb-motion-astro`, `test:motion-coverage` | L1 runtime |
| vocabulary fixtures | `validators:verify-motion-vocabulary-fixtures` (no browser) | L1 shape |
| lighthouse | `test:lighthouse-floor` (two real launches, asserted) | L5 lighthouse half, L8 selection (pure) |
| capture | `test:meta-content-coverage` (`site-capture.test.ts` on the stub, `storefront-evidence.test.ts` on real Chrome) | L7 |
| helper | `route-verdicts.test.ts` (no browser) | L4 |

- Done-when clauses that need a real browser: "same result on every run" and "font-moved item visible" (L2, via the F8 fixture run three times), pooled first-paint equals serial findings (L3), first-paint and lighthouse run counts under reuse (L5), contrast reuse (L6).
- F36. L6 has no suite. `measure-text-contrast.ts --self-test` launches Chromium, and no package script calls it. Pick: L6's check runs that command directly and extends the self-test with cold, warm and one-page cases. Wiring it into a suite is outside the lock. A decides.
- Capture reuse logic (L7) is fully provable on the stub. Lighthouse run counts under reuse are provable by counting run lines across two gate calls on the existing passing fixture, which keeps real launches low. The budget test (`realLaunches` = 2) needs its count updated if L5 adds a second call.
- No clause needs a paid or live run except L9.

## 10. Questions the list misses

- Q1. What timeout does a worker pass when it calls the gate runner and `run-site-capture.ts`? No doc says (F2). At the 120 s default, a cold Buffalo gate run (about 240 s) and a cold capture (280 s) are both killed. Buffalo's logs would show what its workers did. Should `post-build-gate.md` and `finished-site-review.md` name 600000?
- Q2. Should capture also survive a kill (R6)? It is the slowest cold check and the first to hit the Bash maximum, at about 287 routes.
- Q3. What caps the lighthouse sample when a site has more than about eight multi-route files (R7)?
- Q4. What token cap goes on the N1 grant for L9? Take it from the existing `session.json` usage.
- Q5. Does `npm ci` or a framework update in a consumer wipe `node_modules/.cache`? If yes, every such step makes the next round cold. Cost only, but the worker should expect it.

## 11. What matters most

1. Build both locks as decided. I found no site shape that breaks them, and no hunk that is wrong in itself.
2. Do not port Buffalo's `verification-gates.json` or `verification-gates.ts` (F20, F21). They are older than main and would turn `gate-input-scope` red.
3. Three corrections for A to record: the font-shift fixture, without which #776 has no proof on main (F8). The #757 capacity figure, about 460 routes and not 2,000 (F12). Save per passed route in first-paint, so a timeout can no longer make a passing site fail forever (F16).
4. #757 lands after D4 (F13). Reuse leaves wait only on the helper. The re-record waits on capture reuse and two repair-loop-closure leaves.
