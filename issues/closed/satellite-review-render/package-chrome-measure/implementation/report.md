# Implementation report — package-chrome-measure

Base: `8d960a461` (origin/main after refresh; prior base `4d6c1ff7f`, branch rebased mid-pass when main advanced). Head: `265832d48`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` — `JS_CHROME_ROOT` shared lookup (`.site-topbar` → `.site-header` → `menu.closest('header')`); menu links `details.site-menu a[href]`; `EXPR_PHONE_HEADER` pooled-vs-package brand split; `JS_PINNED_COVER` computed sticky|fixed; `EXPR_HEADER_FIT` root-scoped rows with `{rows:null,overflow_px:null}` on missing chrome; `captureMenuOpen` summary-first probe with measured failure shape and `closed` requiring `menuOpen.open === true` (worker commit `ad8318c13`).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `HeaderFitMeasure` fields `number | null`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — header bullet: null `rows`/`overflow_px` = unidentified chrome, fails the entry.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `measurementIdentity()` (sha256 over LF-normalized bytes of the three measurement sources, content only); manifest gains required `measurement_hash` (worker commit `265832d48`).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `CAPTURE_CONTRACT_VERSION` deleted; fingerprint key `measurement_identity`; `peerCaptureCurrent` measurement-hash leg (old manifests read stale → one recapture).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — contract-6 clause → measurement-source hash.
- Test files (committed at planning, `d59a528ac`; fixture repair `d872efce4`): `page-measure.test.ts` package-chrome describe block; `satellite-site-capture.test.ts` `measurement_hash` case; `run-fixtures.ts` measurement-source recapture case.

## Worker returns folded in

- U1 (worktree `package-chrome-measure-u1`, commit `5bffa3e` → cherry-picked `ad8318c13`): all three owned files; returned two fixture mismatches in the planned tests with live-measurement evidence — `#veil` CSS had no element (covered-toggle, covered-summary), `max-width: 340px` clipped nothing (clipped-mixed). Also noted the synthetic `el.click()` open probe ignores paint order. Resolved by A as a test-fixture repair (`d872efce4`): veil element added, `max-width: 200px`, covered-summary switched to cancelled summary activation (`preventDefault`) which is the same stays-closed state and exercises the `closed` guard with `open:false` now true.
- U2 (worktree `package-chrome-measure-u2`, commit `a091eb1` → cherry-picked `265832d48`): all checks exit 0 first run, no mismatch. One brief-path correction noted: test resolves `../../test-audit-satellite-network/...` (two segments), same file.
- Both worker worktrees removed after picks.

## Commands run

- `check lane-page-measure-u1: 0 check-lane-page-measure-u1-1793134484353-1595590.log` — whole `page-measure.test.ts`, 29 pass / 0 fail, after U1 pick.
- `check lane-site-capture-u2: 0 check-lane-site-capture-u2-1793134494260-1620552.log` — whole `satellite-site-capture.test.ts`, 6 pass / 0 fail, after U2 pick.
- `check page-measure-pkg: 0 check-page-measure-pkg-1793134515243-1624476.log` — C1 case (menu_open, phone 360/390, fit, scrolled, anchor).
- `check page-measure-defects: 0 check-page-measure-defects-1793134529998-1625462.log` — C2 defect cases + C3 noheader + C4 pooled parity (6 cases).
- `check page-measure-pooled: 0 check-page-measure-pooled-1793134634182-1627387.log` — whole file, 29 pass (criterion-4 umbrella).
- `check site-capture: 0 check-site-capture-1793134644566-1642154.log` — whole file, 6 pass.
- `check measurement-source-recapture: 0 check-measurement-source-recapture-1793134648141-1644724.log` — C5 fixture case green.
- `check measurement-hash: 0 check-measurement-hash-1793134651456-1645143.log` — manifest hash recompute agrees.
- `check no-contract-version: 0 check-no-contract-version-1793134651575-1645220.log` — `CAPTURE_CONTRACT_VERSION` gone.
- `akrogon verify` — `verify leaf 265832d481ada04a8a6a20c0c0e51e75206b4257: green` (cheap: install + `akrogon guard own-modules` + `bun run framework:verify:cheap`, which includes `hooks:typecheck` and the hook suites).

Wall time: the page-measure whole-file run ~102s; each package-chrome case 0.7-5.5s inside ~12s per invocation; site-capture ~7s; run-fixtures `--only` ~4s; verify ~12 min.

## Criterion → proof

1. `check page-measure-pkg: 0` on head `265832d48` — menu_open `last_link_visible:true`, tap-close + focus, js_off open/close; phone `toggle_visible:true` + `brand_text` contains `Mesa Verde`, no script text; desktop `rows:1`; `pinned_visible:true`; `covered_by_pinned:false`.
2. `check page-measure-defects: 0` — each defect field fires alone (toggle_visible false w/ real brand; brand_clipped + ancestors; last_link_visible false; covered_by_pinned true; covered-toggle open:false + closed:false).
3. Same log — `noheader` fit `rows:null`, phone `toggle_visible:false`, menu-open failure shape `{open:false}` no throw.
4. `check page-measure-pooled: 0` (29 pass) — all pooled cases unchanged-green; parity case: anchor brand rule, topbar order, static-topbar not pinned, menu-mode `rows:0`.
5. `check measurement-source-recapture: 0` + `check measurement-hash: 0` + `check no-contract-version: 0`.

Artifacts: 38 PNG/JSON files under `implementation/artifacts/` (PM_ARTIFACT_DIR).

## Known limitations

- Stray `.site-header` not containing the menu still identifies chrome (per the design lock); recorded in plan.md D1.
- `blepsis click` is a synthetic `el.click()`: a paint-covered summary still opens the menu at the DOM level; cover is measured by `toggle_visible`/`closes.tap`, not by `open`. The covered-toggle fixture asserts that path.
- Old manifests without `measurement_hash` read stale and recapture once (intended).

## check.fix entry — proof-command correction (review B F1)

Repaired head: `905f72d37` on base `ab3d72c20` (refresh rebased the branch; prior reviewed head `265832d48`, prior base `8d960a461`; B's repair commits `fcf4a1446`/`d226f416e`/`cc99f6ca1`/`905f72d37` land between).

- Old command: `bun test --timeout 120000 -t 'package chrome defects' ./.claude/skills/_shared/libraries/page-measure.test.ts` — zero-match after the defect cases were split into four per-defect tests during plan.synthesis (`check old-c2-filter: 1` — `regex "package chrome defects" matched 0 tests` — on the current head).
- New command: `bun test --timeout 120000 -t 'covered package|clipped package|unreachable last package' ./.claude/skills/_shared/libraries/page-measure.test.ts` — selects exactly the four C2 defect tests covering the six defect pages (covered-toggle, clipped-text, clipped-mixed, unreachable-link, covered-anchor, covered-summary): `check page-measure-defects: 0` — 4 pass, 26 filtered out.
- Reason: the planned filter named the pre-split group title; the split renamed it, so the command exited 1 before any case ran. No test, expectation or runner changed — a filter literal corrected to the cases it always meant.
- Deliberate-break evidence: `check c2-corrected-red: 1` — `toggle_visible` forced `true` in `EXPR_PHONE_HEADER` made `a covered package toggle reports toggle_visible false` fail (expected false, received true); edit reverted.
- `plan.md` C2 verification line and Implementation notes updated; `akrogon verify` green on `905f72d37`.

## check.fix entry — merge F2 (scratch-root inventory)

Merge attempt `00287e1a` red: `hooks:selftest` `scratch-root inventory` flagged two `checkout-write` lines — the C5 case's `writeFileSync(measureFile, …)` against the real `page-measure.mjs` (`check scratch-root-red: 1`, reproducing command `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts` per `review-B.md`).

- Repair commit `edd3d3d1e`: `measurementIdentity` resolves its three sources under `SATELLITE_MEASUREMENT_SOURCE_DIR` when set (same env-seam shape as `SATELLITE_REVIEW_CAPTURE_STUB`); the C5 case copies the sources under `os.tmpdir()`, mutates the copy, and restores only the env — zero checkout writes, all recapture/resume assertions unchanged.
- Rerun of the reproducing command on the repaired head: `check scratch-root-green: 0`.
- Affected proofs rerun on `edd3d3d1e`: `check measurement-source-recapture: 0` (C5 case through the seam), `check site-capture: 0` (7 pass), `check run-fixtures-full: 0` (full suite), `bun run hooks:typecheck` clean, `akrogon verify` green.

## Unverified criteria

None.
