# Implementation report: render-coverage-shapes

## Refresh

- Branch `render-coverage-shapes` rebased onto `origin/main` `4e5832fe2c319e2b74081d538f86a92e4f5571b0` at pass start (clean replay of the test commit). Prior base `0fcd62085240a1f5f77fed87e975f4f33b045459`, new base `4e5832fe2c`, prior head `d9bb7ba37f`, new head `223d5281b8`.
- A second refresh after the last unit: `git fetch` + `git rebase origin/main` → already up to date; `AKROGON_BASE` remains `4e5832fe2c` (plan.md's criterion-8 diff command tracks the current base).

## Implementation notes

- No model-choice criteria: every rule is mechanical (field names, literal value patterns, vocabulary contract). The design held no `Open for the plan` questions.
- Mode: delegated (`implement: subagents`). Wave 1: U1 `route-pairing.ts`, U2 `data-extractor.ts`, U3 `coverage-core.ts` in parallel (disjoint paths). Wave 2: U4 `INDEX.md`.
- Brief caveat (both U2 and U3 flagged): the per-fixture `--fixtures-root <fixture-dir>` invocations in briefs are vacuous passes — the scanner reads only child directories, so a leaf dir scans zero cases. Workers verified via parent-dir copies; the real proof is the whole-root run `impl-fixtures-final` below, which exercises all 28 fixtures.

## Changed files and reasons

- `938995bf75` `scripts/lib/route-pairing.ts` (U1, worker `f62250bd`) — verbatim claim resolution; `_approved` rewrite removed (D1, lock #774).
- `af9884592e` `scripts/lib/data-extractor.ts` (U2, worker `cccdf6c9`) — `home` secondary prose, root `content` copy, `LINK_VALUE_PATTERN`, image `width`/`height`/`candidates[]`, `TABLE_HEADER_PATH`, bound `action`/`…Action` ids structure, `1.` marker strip, prose `Label: body` pair, typed blank-line split (D2-D10).
- `bddfa46d1c` `scripts/lib/coverage-core.ts` (U3, worker `1a0d26c5`) — local `matchParagraph`/`wordStream` fallback with digit-flanked `.`/`,` keep, 2-word + 12 letter/digit floor, contiguous page-stream match; mockup matcher untouched (D11).
- `9ae12effe5` `INDEX.md` (U4, worker `04407829`) — step 3 verbatim, step 8 stream rule, Copy Projection and Typed Payloads updated; no `_approved` rewrite wording remains (D13).
- Planning pass committed tests first: `223d5281b8` — 12 new fixtures + pairing test rewrite + approved-render test deletion (Test-Change trailers).

## Proof results (command → result on head 9ae12effe5)

- Criterion 1 (#774 verbatim + `home`): `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts` → 8 pass, 0 fail (`check impl-pairing-final: 0`); fixture suite 28/28 PASS including `pass-verbatim-status-mirror`, `halt-pairing-ambiguous`, `halt-pairing-missing-file`, `halt-pairing-no-built-page` (`check impl-fixtures-final: 0`).
- Criterion 2 (#770 root `content`): `pass-render-shape-normalization`, `fail-secondary-content-drop` PASS in the same fixture run.
- Criterion 3 (#771 D1/D2/D4 non-copy fields): `pass-noncopy-shapes` (unclassified 0), `fail-noncopy-removal`, `fail-scalar-drop` PASS.
- Criterion 4 (#766 action ids): `pass-action-ids`, `fail-action-ids` PASS (bound ids structure, unbound stays unclassified, `Buy` label still checked).
- Criterion 5 (#771 D3 + #767): `pass-word-stream-match`, `fail-word-stream-drop` PASS (5 fail lanes: crumb removed, swapped, dropped word, `25,5→255`, below-floor `Price 1234,56`); spine red lane keeps `Harrison plumbers` MISSING.
- Criterion 6 (typed blank-line split): `pass-typed-blank-split`, `fail-typed-blank-split` PASS.
- Criterion 7 (recorded builds): `bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts` → 126 pass, 0 fail, ~1.7s (cached builds inside the test process) (`check c7-spine-proof: 0`). Includes stage-12 dropped-scalar red lane and writer-proof typed coverage.
- Criterion 8 (INDEX.md + mockup byte-identity): `git diff --exit-code 4e5832fe2c -- .claude/skills/_shared/libraries/mockup-paragraph-coverage/` → empty diff, identical; `_approved` appears in INDEX.md only as the mirror-file claim wording.
- `akrogon verify` on committed head `9ae12effe5` → `verify leaf 9ae12effe5ff4b20ebdaf9ec0c58890426ce5356: green` (all `checks` commands incl. `cheap`/hooks typecheck/selftest).

## Kept checks

All evidence under `implementation/`; key lines: `check impl-fixtures-final: 0`, `check impl-pairing-final: 0`, `check c7-spine-proof: 0`, plus per-pick and worker checks (`pick-u*`, `u1-*`, `u2-*`, `u3-*`). Plan-pass reds recorded in `plan.md`.

## Worker returns

- U1 (`worker-1.md`): verbatim resolution, byte-identical to Buffalo reference; pairing unit test's pairing half green (unclassified half awaited U2 — now green).
- U2 (`worker-2.md`): all 9 extractor criteria; 25/28 fixtures at its wave, the 3 remaining were U1/U3 dependencies; `skills:typecheck` clean.
- U3 (`worker-3.md`): stream fallback with correction Q2; all five fail lanes stay MISSING; `hooks:typecheck` clean.
- U4 (`worker-4.md`): INDEX.md +4/−3, verified against landed code.

## Known limitations

- Accepted costs per design: `14250` vs `14.250`, sentence period glued between digits, decimal split across spaced elements, lowercase one-token label under an `…Action` name, uppercase action ids — all recorded as accepted in the design, not bugs.
- Per-fixture `--fixtures-root` invocation form is vacuous (scanner scans children); whole-root run is the proof. Noted for plan review.
- Unverified criteria: none — all 8 brief criteria carry passing evidence above.

## 2026-11-20 check.fix (reviewed head 9ae12effe5, B verdict fix)

B repaired F1 in `e6ccf902ad` (already on branch). A repaired the three `Handed to A` items in `6778b74f8`:

- **F2** — `{pass,fail}-typed-blank-split` now use the standalone `Od 49 €` part; fail fixture still asserts missing 1 when it is absent. Red shown: temp `normalized.length < 5` drop makes `pass-typed-blank-split` fail (`check fix-f2-break-red: 1`).
- **F3** — `pass-word-stream-match` renders `Dispatch note` and `call before noon to confirm` with intervening visible text; dropping `.map(withLabelBodyPair)` turns the fixture red (`check fix-f3-break-red: 1`).
- **F4** — spine dropped-scalar test asserts `Harrison plumbers` MISSING on `/services/plumbing/` and `/services/drain-cleaning/` separately (602 expects, `check fix-spine-proof: 0`).

Post-repair proof on `6778b74f8`: fixtures 28/28 (`check fix-f2f3-green: 0`), pairing tests 8/8 (`check fix-pairing: 0`), spine/writer-proof 126/126 (`check fix-spine-proof: 0`), mockup library byte-identical to base `4e5832fe2c`, `akrogon verify` → `verify leaf 6778b74f8: green`. Second refresh at repair start: no move (branch already up to date; base/head unchanged `4e5832fe2c`/`9ae12effe5` → repair head `6778b74f8`).

Environment note: the run-scoped `$TMPDIR` (`/var/tmp/akr-1000/...`) vanished mid-pass causing `mkdtemp ENOENT`; `mkdir -p "$TMPDIR"` restored it — no cause in the leaf diff.

Post-verify addition: `63828a52f` trailer-only empty commit — the phase gate requires exact per-file `Test-Change` lines (no brace globs); tree identical to verified `6778b74f8`.
