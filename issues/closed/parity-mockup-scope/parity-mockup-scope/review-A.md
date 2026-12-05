# Review A: parity-mockup-scope check.review

Blind initial review, slot A, 2026-12-04. Base `8ca0e66d85` (the rebased merge-base with origin/main; the leaf was refreshed onto it after csp-embed-notes landed), reviewed head `a6e1e6048e`. `git log 8ca0e66d85..HEAD` shows 8 commits; the last two are empty citation-only commits, so the verified tree is `a3e084a10b`-identical.

## Verification evidence read

- `check c1c2c34-selftest-final: 0` — 250 harness `[PASS]` lines, zero harness-assertion `[FAIL]` lines (the `[FAIL] native:/forced-fallback:` lines are the deliberate-break fixtures' pinned parity output). All five CLI matrix rows pass; `fail-missing-selector` fails on `code-selectors` as expected with the message needle met; clock-step and import-safety rows pass.
- `check u1-selftest-walk-green: 0` — criterion 1's first green state (walk bytes on pre-change CLI); `fail-missing-selector` passes there too.
- `check u1-selftest-final-green: 0` — second green state, 123 s measured wall.
- `check c5-suites-final: 0` — 383 pass 0 fail across one-gate-path, both binding suites, gate-input-sources, validate-handoff-schema, blueprint-phase-split, on the rebased head.
- `akrogon verify` on `a3e084a10b`: setup 0, cheap 0, receipt green.
- Own spot-verifications this pass: `fail-layout-box/dist/index.html` sha256 `4858bf861814` equals `git show stash@{0}:…` byte for byte; walk fixture files spot-compared equal against `stash@{0}^3` blobs; renames are R100; blueprint binding lines byte-equal to each blueprint's development-page-assembly binding; the exact D2 needle is the single `message` entry in `fail-missing-selector/expect.json` and matches the script's concatenation verbatim.

## Diff judgment against plan, brief, design

- All 77 changed files sit inside the owned-path list (script, fixtures, registry, manifests, blueprints, contracts, kit, tests). No out-of-scope edits.
- Registry entry byte-matches D5 (last gate, key order, args, timeout 600000, artifacts []). `component_library_path` verified bound on development-build-verify in all four shipped blueprints, so no registry placeholder lacks a lane source. `_template.md` untouched per the locked exclusion (collectPhases skips it).
- Walk bytes verified by the diff-against-stash method: every differing line is a leaf edit (harness edit, item-8 concatenation, CLI rework) — zero foreign lines.
- Script mechanics read clean: notes never count into failures (only `status: 'fail'`); refusal ordering matches D3; no-op precedes browser launch and any existence check; the no-op line prints the resolved root and exits 0. `note` status entries in the report do not change the exit code.
- one-gate-path resolution correct under the brief's second-to-land rule: the describe deleted because the parity assertion was the last one (main-side comment instructed exactly this); the absence assertion stands as its own describe. Replay deferred set keeps both scripts.
- The `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` catalog addition carries the cited design source (P7/D6) in both the comment and the trailer; the shape is the locked outcome, so this is a wrong-completeness-assumption correction, not a weakened expectation.
- Test-compare rule: no existing expectation changed without a cited source — the two admission-test handoff fixtures gain the new required key (the leaf outcome), criterion-6 deletion is a cited brief outcome, and all other test edits are additions. New tests exercise the real boundary (real CLI spawns, real registry driving the harness); nothing mocks the unit under test.
- AREA.md files: none exist in the repo (verified: no `.claude/AREA.md`, no skill AREA.md), so no dead pointers; `docs/`, orchestrator, and README greps show no parity references anywhere — no wrong documented-behavior page. The doc mentions of parity behavior are confined to the edited owned files, all correct.
- U1's `--no-verify` deviation verified harmless: `core.hooksPath` is a nonexistent Windows path remnant; no hooks exist to bypass.
- U1's extensionless-path deviation is within D3's contract (exit behavior identical).

## Findings

### Nits

- **N1 — nonexistent `--library` paths are silently tolerated and judged by extension.** Reproduction/concern: `--library /typo/under-score-components` (nonexistent, extensionless) resolves as a folder and exits 0 with the no-op line; a mistyped library path in a hand-authored direct-mode invocation passes parity instead of erroring. Matrix row (b)'s file-form proof could have been achieved with a path that exists (the fixture's own `expect.json`), making any nonexistent `--library` an exit-2 input error. Deferred because: no realistic caller produces a nonexistent path today — production lanes pass an existing bound folder, the criterion-4 contract is fully met, and the no-op outcome is harmless (nothing is compared because nothing exists to compare). Evidence that would promote it: any real invocation (production log or agent transcript) passing a nonexistent `--library`.
- **N2 — the CLI matrix never exercises the `--variant`/`--dist` existence refusals.** The `cli()` helper hardcodes both paths from the fixture dir, so the exit-2 rows for a missing variant or dist are untested; only the flag-refusal and no-op rows are pinned. Deferred because: no done-criterion names the existence refusals (they are pre-existing behavior carried forward unchanged), and the paths are trivially exercised in any real failure. Evidence that would promote it: a regression in that refusal path reaching a real run.

### Fixes

None.

## Verdict: nits

Every done-criterion has green proof on the reviewed head with kept logs; the diff is inside the locked decisions byte-faithfully; no Fix-grade defect found.

## Operator actions

None.
