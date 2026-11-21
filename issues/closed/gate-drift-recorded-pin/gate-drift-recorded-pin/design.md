# Design: gate-drift-recorded-pin

## Binding decisions, verbatim

From issues/chart/verify-red-tests/forks/test-scope.md, Taken (A's pick under full autopilot, 2026-11-20, not operator words), Q2:

- Q2 2b. In `internal-gate-function.test.ts` the drift lane drops the live-hash equality and keeps the gate-file existence check; `metaErrors` keeps the `gate_text_sha256` format check; recordings and metas are not edited. Reason: #734's rule, already applied by `declared-surfaces.test.ts`, `csp-spine.test.ts` and siblings, which report nothing; a passing-test warning in an 8-way parallel run has no reader (D F1, D R5). Rejected 2a (lead agent's pick) under signposts 3a bounded by 4a; rejected 2c (signposts 5a).
  - Proof: a one-byte edit to either gate file leaves the file green; a missing gate file fails it; a wrong replay exit or missing marker still fails it.
  - Staleness, when a re-record is planned, is read by hashing the live gate file against `meta.gate_text_sha256` (B rebuttal, D final check: the driver records `sha256` of the gate at the manifest revision), never by `git diff`.
  - The leaf that changes what a gate worker must do owes the re-record under signposts 5a (extraction-lane #750 if its `fidelity-gate.md` edit stays). Digests are never edited by hand.
- Standing dissent: B prefers 2a (a cheap visible signal of changed inputs).

Binding avoidance mechanisms: no hand-edited digests; staleness read by hash at re-record planning.

Session signposts (issues/chart/verify-red-tests/forks/signposts.md, Taken, A's picks): 3a bounded by 4a; 5a (recorded evidence stays tied to its captured inputs; a re-record is owed by the leaf that changes a model-facing input, under a grant); 6a.

Exclusion: Q1 (checkout snapshots) belongs to leaf checkout-snapshot-scope, not here.

/home/ivan/.akrogon/releases/7c6ab78339102109625966100b2c0454bc6ae6cf/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change removes an assertion; no new test file, no machinery, no warning output. Criterion 1 is the before/after for the fix; criteria 2 and 3 show the kept checks still fail. Every edited input, gate bytes included, lives in a disposable copy, never in committed files. No model or outside call; `run-internal-gate-function-proof.ts --record` (two paid sessions) is not run.

## Leaf architecture

- Owned surface: `.claude/hooks/tests/internal-gate-function.test.ts` (the "lane: gate-text drift" loop and the header comment's drift bullet).
- Kept: `metaErrors` format check of `gate_text_sha256`; `RE_RECORD` stays only where other messages use it.
- Not changed: `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (it still records `gate_text_sha256` at capture), `.claude/hooks/tests/fixtures/internal-gate-function/recordings/`.
- Disposable-copy method (A,B,D): run every negative and drift control in a disposable checkout of the commit under test (for example `git worktree add --detach <tmp> <commit>`, removed after), applying the one-byte gate edit, the absent gate, the changed `replay.expect_exit` and the changed `expect_marker` one per run. `REPO_ROOT` and `RECORDINGS_DIR` derive from `import.meta.dir`, so a copy of only the test file and fixtures (D's sibling-directory method) still reads the real gate files and suits the recording edits only. No test seam and no edit in the leaf worktree. The committed diff is the drift lane, the case name and the header only.
