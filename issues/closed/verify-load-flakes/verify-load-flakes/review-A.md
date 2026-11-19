# Review A — verify-load-flakes (initial, blind)

Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`
Reviewed head: `07aeba3b7c` (6 commits: red-first test, `openViewport` reorder, fixture, timeout floor + stderr asserts, boundary repair, trailer-only citation)

## Verdict: ready

## Evidence judged

- Diff `e5f8edf3..07aeba3b7c` read whole: 5 files, 140/30.
- `openViewport` (`page-measure.mjs:1308`) = `setViewport` then `navigateTab`; private; called as first statement in `try` at :1355, :1460, :1552, :1575, :1623, :1640 — all six functions. Remaining `setViewport` callers: `captureAnchor` (already-ordered, :1602) and `captureMenuOpen`'s JS-off tab (:1494, resize + `reload`, the permitted exclusion). `capturePage(...,0)` still rejects `set_viewport failed` through the `finally` close.
- Criterion 1/2: `check c1c2-red2: 1` red on old order (gallery `current_src ""`, `lazy-below` requested); `check c1c2-green4: 0` green on head (640w complete, no 320w, no lazy before mark); `check c2-red-oldfixture: 1` red on base `product.html` with the final test (`lazy-below` requested, `complete:true`). Fail-before/pass-after chain holds for both criteria.
- Criterion 3: `check c3-lifecycle: 0`, `check c3-render-satellite: 0` (333), `check c3-audit-network: 0` (305, includes the new test), `check c2-storefront: 0` (9/9, assertions unchanged).
- Criterion 4: report's `git ls-files`/`git grep` commands re-run — all committed capture manifests and `measurement_hash` values sit under the two model-recording trees; "none" is correct, no regeneration needed.
- Criterion 5: base `check-c5-base-discard-quota` log — 6 fail, 5×5000 ms timeouts under CPUQuota=15% at base; head `check c5-head-discard-quota: 0` — 52/52 in 131 s.
- Criterion 6: `check c6-stderr-break: 1` failure output printed `HALT: SATELLITE_SITE_NOT_FOUND` via the expect message; break reverted (clean tree confirmed).
- `akrogon verify` green on `f4c604e551` (pass `a4b89406`); head `07aeba3b7c` is a trailer-only citation commit with no code change.
- Design exclusions held: `openPage` intact for `teardown-core.ts`/`review-variants.mjs`; no settle wait; no `toLocal` change; no `temp-project-root.ts` change; no other `--timeout`; blepsis untouched; recordings not regenerated.
- Report's recorded correction (mark-scoping the lazy assertion to the capture window) is consistent: the criterion locks the delayed capture's JS-on navigation + evidence read; the script-off reload's eager lazy fetch is `measureOnce`'s deliberate invariant and outside that window. The C2 red was re-shown on the old fixture under the corrected assertion. This is a planned-test boundary repair (A's exception), the `Test-Change:` trailer cites the criterion.
- Worker count audit: 3 workers, disjoint paths, one wave per the plan; all returned commits green; no paid ops, no grants used.

## Findings

None blocking.

Nits (recorded, not promoting):
- N1: the test server's pathname→file ternary is hard to read and silently maps unknown extensionless paths to `<path>.html` (404 in practice); a `/_capture-hook-mark` request that somehow vanished would make the lazy assert vacuous — but the gallery `current_src`/`complete` asserts still pin criterion 1 independently, and the mark's presence is corroborated by the recorded `duringCapture` log line. Reproduction would need `indexOf` to return -1, which the kept log shows it never does.
- N2: `measureOnce` passes the literal `800` matching `setViewport`'s default; if the default ever moved, `measureOnce` would silently diverge — the plan locked this value, and a future change to the default is a separate decision.

## Docs

No `AREA.md` in the diff; no documented behavior claims about the capture open order exist in `.claude/skills/*/SKILL.md`, `docs/`, or `.claude/guides/` — nothing stale. `finished-site-review.md` names capture-manifest shape only, unchanged.

## Operator actions

None.
