# Merged map notes: browser-gate-cost

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-20). Main read at 63828a52f3 (A, B) and 3695f13851 (D). Tags name the slots that wrote the line.

## M1 #776 lock

- Lands D1 to D5 as decided; Buffalo hunks for the kit observer, the byte-identical mpa pin, `motion-runtime-fixtures.js` and `init-failure.html` apply to main as written (A,B,D). `test/mpa-navigation/run.js` prints `KIT_OBSERVER_DRIFT` when kit and pin differ, so both change together (D).
- Do not port Buffalo's `motion-vocabulary/index.js`: main is newer; main's fixture count is 76 corpus, 9 drift (D).
- Proof gap: no browser fixture on main loads a web font, and the lock's proof is "the gate change on a real site", which signpost 5a rules out. Add one synthetic case: a local font whose swap moves a `[data-motion]` item into the first viewport; the old observer fails `FIRST_PAINT_HIDDEN` on every run, the kit copy passes on every run (B,D). D names `design-create-mockup/test/batch-fixtures/assets/fixture-serif.woff2` and `size-adjust` so the shift does not depend on font metrics.
- Differ: one leaf for D1 to D5 (A,B) or two leaves, kit then gate (D). A: D4 without D1 to D3 turns main's own suites red because the pin equals the kit.
- No Korvat shape breaks #776 (B,D).

## M2 Re-copy line (signpost 6a)

- No conflict with #793's "finding lines are unchanged", which describes reuse (D); #793 reproduces #776's lines unchanged (B).
- Options: (a) remediation text only, in the gate description and `motion-mount-guide.md` (A); (b) append a re-copy hint inside the `FIRST_PAINT_HIDDEN` detail for a motion-armed hiding element (B); (c) keep every finding line, and print one extra line when a run has a `FIRST_PAINT_HIDDEN` and the project's `src/scripts/motion-observer.js` exists and differs from `kit/pattern-motion-observer.js`, with a `post-build-gate.md` remedy row; precedent `SITEMAP_FINALIZER_STALE` in `scripts/lib/architecture/sitemap-finalizer-check.js` (D).
- Rejected by all: a byte-parity failure in motion-coverage (new gate condition, forced migration).

## M3 #757 lead-agent pick

- Keep `PARALLEL_PAIRS = 4` and first-paint `timeout_ms` 600000; Buffalo carries both; main has neither (A,B,D).
- The lead agent's "roughly 2,000 routes" is wrong: 600 s x 4 / 2.3 s per pair is about 520 routes; the measured 174 s for 134 routes gives about 460 (B,D). Korvat's 195 fit (about 255 s).
- 600000's only source is the Bash tool's foreground maximum; the repo records it nowhere; the gate description should name it (A,D).
- The completion hook never runs a gate (`skill-completion.ts` "the completer never executes a gate"); the runner runs gates serially and resumes between gates, not inside one (B,D).
- A gate killed at its timeout records FAIL with empty output, because the failure branch in `executeVerificationGates` reads only stderr and stdout, never `result.error` (D). D: record one line naming the timeout from `result.error.code`.
- Differ on order: D says #757 consumes #776 D4's determinism (the #776 seed saw the font race "with 4 pairs in parallel"), so blocked-by; A and B call it file overlap.
- A killed first-paint run keeps nothing because `verdicts.save()` runs once at the end, so a site whose cold run exceeds the timeout fails forever; save after each passed route (D, placed in the #793 first-paint leaf).
- Rejected by all: per-route timeout scaling in the runner, sampling routes, more parallel pairs.

## M4 #759 sample

- `selectPages` sorts paths and takes home plus four; `.page-map.json` (written by `kit/pattern-page-map-writer.cjs`, guarded by the `page-map` gate that runs before lighthouse) gives each route its `src/pages/` source; `routeFileFor` in `scripts/lib/architecture/composition-page-map-resolver.js` already returns it (A,B,D). `template` is the layout and is shared, so grouping by it drops families (B,D). Composition families are not a gate input (A,B,D).
- Buffalo: 134 routes, 21 sources, 10 multi-route (A).
- Options: (a) home plus the first route of every source, uncapped (A,B; B measures an ungroupable page on its own); (b) home, then the first route of every multi-route source, then single-route pages by path until five (D).
- Missing map: fail closed naming the `page-map` gate, no fallback to the first five (B,D).
- Cost: the sample grows with families; the 300000 lighthouse timeout fits about eight pages at three runs each (D), about 21 at one run (A).

## M5 #793 lock

- Lands as decided; main lacks the helper and all four reuse hunks (A,B,D).
- Port mechanism, not whole files: Buffalo's `verification-gates.json` is an older shape (no `artifacts`, extra `form-declarations` gate) and main's `gate-input-scope` would go red; port only the first-paint timeout and the two reuse sentences (B,D). Drop Buffalo's `verification-gates.ts` hunk: main binds file inputs only, so the store voids no run (A,D).
- `captureFinishedSite` gains `dependsOn`; both main callers (`run-site-capture.ts`, `file-format-capture.test.ts`) pass it; `site-capture.test.ts` stdout expectation changes (D). `finished-site-review.test.ts` on main is newer; add `capture_id` to its stub manifests by hand (D). Port only #793's six changes to `finished-site-review.md`; its other Buffalo hunks belong to repair-loop-closure leaves (B,D).
- Mistakes found, each with a consequence against the lock's Done when:
  - capture_id hashes build id and capture bytes only, so after a checklist or design change with identical capture bytes, an interrupted reviewer leaves the old clean review bound to the same id and the next run carries stale judgments (B; A verified `site-capture.ts` capture_id and `priorPass`).
  - `htmlRelFor` in `measure-text-contrast.ts` returns null for a route listed as `/404.html`, so that page reruns every round (B). D found `/404` resolves; the break needs the `.html` route form.
  - `priorPass` reads the review only beside the latest capture dir, so a reviewer that dies in a round with a new log dir loses the earlier clean review, against the lock's "a reviewer that dies mid-round loses no reuse" (B).
  - The four dependency lists name `static-http.mjs` but not the MIME map it imports from `integrations/lens/mockup-types.ts` (B); capture settings omit the browser identity while first-paint and contrast name the Playwright version (B,D).
- Pre-existing on main, not from #793: `captureSlug` gives `/a/b` and `/a-b` the same file names (B).
- Cost limits: any non-HTML dist change (one shared CSS bundle, a photo, `sitemap.xml` on an added page) reruns every route; Korvat adding one product reruns all 195 (D). Noisy checks keep their first pass until bytes change; the lock accepts it (D). Remote resources sit outside the key (B,D).
- Contrast has no package suite; `measure-text-contrast.ts --self-test` runs Chromium directly (D).

## M6 Re-record leaf

- Consumes `page-unit-from-page-map` (merged on main), `upstream-findings-to-operator` (in merge) and this chart's capture-reuse output (B,D).
- A cold recording never exercises Step 2's carry branch (A,B,D). B: two cases, one carried and one fresh route in an observed review, seeded from a real prior review, at most four launches. D: round one cold on the unacceptable fixture, round two on the acceptable fixture with routes carried, at most four sessions.
- The re-record must also observe: `capture_id` equal to the manifest's, every manifest route listed, each carried entry equal to its `prior_review`, `coverage_basis` `reused=<n>` equal to the manifest count, no capture read for a reused route (D).
- The recordings are on `claude-sonnet-5-5` while `TEST_VERIFY_PIN` is `claude-opus-5-5` medium; the expectation flips at re-record (D).
- Token cap for N1 from the existing `session.json` usage (D, unread).

## M7 Split

- Outcomes (A,B,D): #776 arming plus deterministic gate; #757 cold first-paint fits; #759 sample; #793 reuse; re-record.
- #793 as one leaf (A) or a helper plus per-checker leaves (B: L4 first-paint with the helper, L5 lighthouse, L6 contrast, L7 capture; D: helper leaf L4 then L5 first-paint and lighthouse, L6 contrast, L7 capture).
- Completion owner: four standalone issues so each seed closes on its own delivery and #757 does not wait behind a paid grant (A); one chart owner (B); #793 whole in one owner (D).

## Open questions

- What Bash timeout does a worker pass to the gate runner and `run-site-capture.ts`? No doc names one; at the 120 s default a cold Buffalo gate run (about 240 s) and capture (280 s) are killed (D).
- Should capture also survive a kill? It is the slowest cold check, about 287 routes per Bash call (D).
- Does `npm ci` or a framework update wipe `node_modules/.cache`? Cost only (D).
