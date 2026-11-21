# Corrections to the #776 and #793 locks

## Question

Q1 Do the operator's #776 and #793 solutions land with corrections for mistakes found against their own Done when?

### Carries

Locks forks/decision-776.md, forks/decision-793.md. Operator door words 2026-11-20 (INTAKE.md): "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart." Signposts 2a, 4a, 5a.

## Findings

- #776 proof gap: no browser fixture on main loads a web font (`test/hero-first-paint`, `test/mpa-navigation`, motion-runtime server serve no font), and the lock's proof is "the gate change on a real site", which 5a rules out (D F8, B L1). The fixture must use `[data-animate]`, the attribute `initMotion` selects (B rebuttal M1). D1 to D3 are not checkable without D4 (D rebuttal X2).
- #793 `capture_id` hashes build id and capture bytes only (Buffalo `captureFinishedSite`); Buffalo keeps one `site-review.json` per skill log dir (D rebuttal X7), so after a checklist or design change with identical capture bytes and an interrupted reviewer the next run carries judgments made under the old checklist, against Done when 3 and 4 (B F5b; A read `priorPass`).
- #793 `htmlRelFor` in `measure-text-contrast.ts` returns null for a route listed `/404.html`; main's own review fixtures list `/404.html` (`test-verify/kit/fixtures/finished-site-review/acceptable/dist/.build-origin.json`), so that route reruns every round, against Done when 1 (B F5a, A verified).
- #793 dependency lists name `static-http.mjs` but not the MIME map it imports from `integrations/lens/mockup-types.ts` (B F5d); capture settings omit the browser identity while the lock's key names "tool versions" (B F5d, D R2).
- Not mistakes: `priorPass` reading beside the latest capture dir only loses reuse when the log dir changes per round, which Buffalo does not do (D rebuttal X8; B F5c stands as dissent); saving the store after every passed route is not required by either Done when (B rebuttal M3; D M3 dissent); `captureSlug` collisions predate #793 (B F5e dissent, Off route).
- Adaptation, not correction: port Buffalo's `verification-gates.json` by entry only (first-paint timeout and the two reuse sentences), drop Buffalo's `verification-gates.ts` hunk, keep main's `motion-vocabulary`, port only #793's six `finished-site-review.md` changes (B, D F20 to F24).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 1a. Dated corrections under the operator's 2026-11-20 door words, decision forks left untouched:

- C1 (#776, 2026-11-20). The #776 leaf adds one synthetic first-paint case with a local web font whose swap moves a `[data-animate]` item into the first viewport; the old observer copy fails `FIRST_PAINT_HIDDEN` on each of three runs, the kit copy passes on each of three runs. This replaces "The gate change on a real site is the proof" for main only; the lock's other Not in scope items stand. Reason: the Done when has no proof on main otherwise (signpost 5a).
- C2 (#793, 2026-11-20). `capture_id` also hashes each route's route-verdicts key, so a checklist, design input, checker code or settings change gives a new id and no earlier review binds to it. Reason: Done when 3 and 4.
- C3 (#793, 2026-11-20). Contrast keys a route by the dist file `_shared/libraries/static-http.mjs` `resolveStaticFile` serves for it, so `/404.html` and `/404` both resolve. Reason: Done when 1.
- C4 (#793, 2026-11-20). Every checker that serves through `static-http.mjs` lists `integrations/lens/mockup-types.ts` in `dependsOn`, and capture settings carry the browser identity it launches. Reason: the lock's key names the checker's code and tool versions.

Rejected 1b: lands #776 with no failing-before test and #793 able to carry a stale review. Standing dissent: B keeps F5c (reviewed dir) and F5e (slug collisions); D keeps per-route saving.

Correction 2026-11-20 (slots/final-check-B.md F3): C1's three runs are each cold (a fresh route-verdicts store per run) and assert the target route was measured at the viewport where the item crosses the fold, so a stored pass cannot stand in for a browser observation.

Correction 2026-11-20 (slots/final-check-B.md F5, slots/final-check-D.md DF3): C2 needs the route's pre-measurement key; `first-paint-reuse` ships the helper with a typed key accessor returning the same memoized key `reused` and `pass` use, so `capture-review-reuse` does not edit the helper.

Correction 2026-11-20 (slots/final-check-B.md F4, slots/final-check-D.md DF2): the #793 Done when clauses apply per checker over its own eligible set and dependencies. first-paint and contrast: every built route; lighthouse: the sampled routes (a sampled page's HTML-only edit runs 1, an unsampled one runs 0); contrast's key carries composition attribution (lock item 3); design input, checklist and "its review did not judge clean" belong to `capture-review-reuse` only, and its no-change zero presupposes a clean review of every route. No checker adds design inputs to its key beyond the lock.
