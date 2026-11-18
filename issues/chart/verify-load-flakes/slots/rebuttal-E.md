# Rebuttal E: verify-load-flakes merged map

Slot E, 2026-11-18. Disagreements only. "Inspected" means read at HEAD 3b790a7d9c today.

## F1
- Merged line "same order in 6 of 7 capture ops (`:1451,1485,...`)" miscites 1485: the js-off tab at `page-measure.mjs:1485-1489` resizes then `reload`s before any read, so its measured load already runs at the final width. Exposed sites are 6 functions: 1346, 1451, 1543, 1566, 1614, 1631; `captureAnchor` at 1593-1596 is the correct seventh (inspected, `.claude/skills/_shared/libraries/page-measure.mjs`, 2026-11-18). The `captureAnchor` claim itself is not in my map; my evidence was the `navigateTab` split comment at `:1279`. No pick turns on that attribution.
- Sub-mode 1B is new to me and I accept it, with a pick change: my K1 (order only) is incomplete. The gallery image is unsized (`product.html:15,29`) above a `margin-top: 1600px` lazy image (`:17,32`), so the lazy position depends on whether the gallery finished (inspected, `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html`, 2026-11-18). E joins K1 including fixture `width`/`height`. That does not loosen anything: the lazy assertion stays, its position stops being a coin flip.

## F2
- My map left `all-open` as "cascade, low confidence." B traced and C reproduced the env mechanism, so I withdraw "timeout floor is the whole Test 2 fix." `createTempProjectRoot` saves and restores two process-wide vars per call with no ordering guard (inspected, `.claude/hooks/tests/harness/temp-project-root.ts:28-45`, 2026-11-18).

## F3 and Systems
- None.

## Forks
- K1b: merged tags E as "measureOnce only." My map fixed `measureOnce` and left the other ops as P7 (leaf must name whether they change or why not). After C's nav-group red (6b7beabb, per merged map), my pick is now all 6 exposed functions above, not `measureOnce` only. The change per site is the same two-line swap `captureAnchor` already uses (inspected, `page-measure.mjs:1593-1596`, 2026-11-18), while leaving five sites with a proven race guarantees the next chart. P1's recorded-bytes inventory stays the cost control.
- K1c: none. Merged tags E correctly as no. Viewport-first makes `navigate`'s load wait cover the right candidate; a settle image-wait then guards a fetch that no longer exists.
- K1d: none on the tag. E stays record-only: no consumer reads `current_src` except the test's `.includes` finds (grep, `.claude`, 2026-11-18), and this leaf already grows via K1b and K2b.
- K2b: my pick changes. Floor plus harness fix, in this leaf. Of the two merged options I take C's direction (make `createTempProjectRoot` safe under out-of-order cleanup) over B's (stop binding process-wide env): the env binding is consumed by in-process production helpers across about 120 caller files (grep `createTempProjectRoot`, `.claude`, 2026-11-18), so unbinding is an API change far beyond one leaf, while a stack in the one harness file (`temp-project-root.ts:28-45`) removes the class everywhere. A shared prebuilt fixture template I still reject (my map, F2 O3): it speeds setup but removes neither the timeout class nor the cascade, and adds the P3 stamp staleness. If A splits K2b out, the floor alone should be stated as risk reduction, not "pass reliably": any future timeout in the suite can still fail an innocent next case with `UPDATE_BASELINE_MISSING`.
- K3: E takes separate (C 5a), and merged understates the in-leaf cost. Moving `verify-aliases.test.ts` to cheap needs a new script plus a `--path-ignore-patterns` exclusion from `hooks:selftest` (`package.json:8`, precedent `backlink-audit-spine.test.ts`), or the file runs under two scripts and the test's own cheap+core double-run check flags it (inspected, `package.json:8`, `.claude/hooks/tests/verify-aliases.test.ts` "no test file is reached twice across cheap+core", 2026-11-18). Real fix, separate leaf.
- K2, K2c, K4, K5, K6: none.

## Pitfalls and Outside
- None.
