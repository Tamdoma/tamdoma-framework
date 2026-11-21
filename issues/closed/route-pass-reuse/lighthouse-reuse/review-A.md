# Review A: lighthouse-reuse

Base `93b2970cbb`, reviewed head `76c2cb3f8`. Diff: gate script (+113/−51), test file (+225/−2), `verification-gates.json` description.

## Evidence read

- `verify-lighthouse-floor.js` full diff vs base; `runSampledPages` semantics traced against Buffalo `f772a0b07` hunk and the sibling `verify-first-paint.js` port on main.
- `lighthouse-floor.test.ts` full diff; all six reuse cases and the ok-line assertion.
- `verification-gates.ts` gate runner (line ~790): consumes exit `status` only, never parses the ok line — the format change is safe.
- A's kept logs: `check lighthouse-floor-full: 0` (16 pass, 41.94 s, `realLaunches === 2`), `check route-verdicts-suite: 0`, `akrogon verify` green on `76c2cb3f8`. All proofs ran after the last code change.
- Plan decisions D1–D6 each verified in the diff: `dependsOn` carries `mockup-types.ts` (C4); `pass()` only on kind `pass`; early exit saves; failures never save; description sentence appended verbatim.

## Defect candidates checked and discharged

- `measurePage` reads `reportPath` after `runLighthouse` exit-0; `run-N.json` paths are unique per launch, so a report can never come from a prior launch — semantics preserved (originally same-path overwrite).
- Early returns inside `try` close the server via `finally` and skip `save()` — matches Buffalo semantics; unsaved passes on a run failure are correct (only completed passes persist).
- `runSampledPages` throws propagate to `main`'s `.catch` → exit 1 with stack; `reportDir` still cleaned by `main`'s `finally`.
- Mirror test: `mockup-types.ts` is inside the mirrored `dependsOn` and also inside `static-http`'s import chain; editing the mirrored file invalidates through `dependsOnHash` (behavioral proof, ran green).
- Test-commit `4ee9e0278` red evidence logs exist; correction commit `76c2cb3f8` carries the `Test-Change` trailer citing the real `selectPages` output.
- No `AREA.md` in the diff. `post-build-gate.md` / `browser-default.md` describe run policy and surface, unchanged.

## Findings

No Fixes. Criteria proofs all green on the reviewed head.

**Nit N1** — Commit `4ee9e0278`'s `Test-Change` trailer says "five new reuse cases"; the file carries six (a seventh case was amended in after the trailer was written). Deferred: the trailer names the touched file, which is what the trailer rule enforces; nothing mechanical reads the count. Promotion: any tooling that starts parsing trailer prose.

**Nit N2** — `post-build-gate.md`'s lighthouse line still reads "measured home plus up to four other built HTML routes"; under reuse an unchanged route is not re-measured. Deferred: the authoritative contract is `verification-gates.json` (updated), the sibling first-paint leaf made the same call, and the doc's checklist reads the verdict result rather than the launch count. Promotion: a real misread of a gate report by an operator or checker relying on the doc wording.

## Verdict

nits
