# Review A: media-value-assets

Base: `15cadc6011d0701328641e2eaed69ef6b68426ec`. Reviewed head: `e07cf3faa8` (commits `faea3d7508` fixture, `2f6067f0d` expectation correction, `736cb8f2c` product fix, `e07cf3faa8` trailer-only).

## Evidence read

- plan.md, design.md, brief.md, implementation/report.md
- Full diff `15cadc6011..HEAD` (2 product files + 13 fixture files)
- Kept logs: `check-media-fixture-red` (intended red), `check-media-fixture-green` (correction evidence), `check-media-fixture-green2` (36 cases green), `akrogon verify` green on `736cb8f2c` — receipt covers head `e07cf3faa8` (empty trailer commit).

## Judgment

- **D1 port** — `leafRoleOf` gains `value`; `MEDIA_VALUE` (`typeof` guard + `/^\/(?!\/)/` + `ASSET_EXT`) classifies before name rules, verbatim from Buffalo `61909e327` modulo the sanctioned `ASSET_EXT` reuse. Confirmed in diff.
- **D2** — `ASSET_EXT` is the same extension list Buffalo's `MEDIA_EXT` holds and the list the link branch inlined; export is additive, no `candidate-binding.js` consumer changes.
- **D3** — All three call sites pass the value (`collectValues` :301 `node`, `checkLeafTargets` :701 `value`, `valueBinding` `allSkipped` :1038 `leafValue`). Grep confirms no fourth caller.
- **D4** — `pathLike` regex untouched; belongs to `path-like-copy` per the design's explicit split.
- **Criterion clauses** — traced on live code: run 1 `/media/heater-640w.webp` → `MEDIA_VALUE` → `'asset'` → `leafMediaResolves` → `<root>/public/media/heater-640w.webp` exists → pass; run 2 missing file → same path → `unresolved-ref`; run 3 `/cart/add` → no ext → `'copy'` → link branch (`^[/.#]`) → `leafTargetVerdict` route miss → `unresolved-ref`. Each observed in the real subprocess run, not a helper.
- **Test-correction exception** — `/contact/` → `/cart/add` was one wrong expectation in a planned test, in its own commit, `Test-Change:` trailers cite real output (`check-media-fixture-green`: expected exit 1, got 0). Same clause proven: a route-set miss still fails via the route branch. Equivalence holds: same checker path, a deliberate route-break still fails.
- **Regression surface** — `collectValues` skip-set and `valueBinding` now exclude media-valued `url` leaves consistently (both classify `'asset'`); `/.spec//`/public/` prefix catches unchanged; `MEDIA_VALUE`'s `typeof` guard keeps number/bool leaves unaffected; declared roles still win before the value check (correct: an explicitly declared `link` field keeps route-checking).
- **Docs** — no `AREA.md` or doc file changed; the checker's header comment needs no update (value-shape rule is mechanism-internal; inline comment carries it). No documented behavior claims contradicted.
- **Tests vs criteria** — every done-criterion clause has a fixture run at the real CLI boundary; the pass case failing on base code is recorded (`check-media-fixture-red` on base `15cadc6011` = the criterion's "failing on main").
- **Report** — commands match plan.md's named runner, results pasted with kept-log paths, base/head recorded, correction record present.

## Findings

None at Fix bar. Minor observations below the bar:

- plan.md D5/Observation text still names `/contact/`; the authoritative correction record lives in `implementation/report.md` and the trailers, as the rules require — no live consequence.
- `leafRoleOf` `url` line would throw on `roles === null`; unreachable on current call paths, ported unchanged from source, noted in plan.

## Verdict

`ready`
