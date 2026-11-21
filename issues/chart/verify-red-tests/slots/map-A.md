# Map A: verify-red-tests (2026-11-20, main a8273211f1)

## #747 driver-failure-mode.test.ts

- State on main: `expectNoNewEntries` (`.claude/hooks/tests/driver-failure-mode.test.ts`) diffs `git status --porcelain --ignored` of the shared checkout (`repoRoot`) before and after each case. Every case already runs its driver in a private repo (`buildRepo`, `prepareRecorder` via `createLinkedRepo`), and the header says fixture writes stay inside the test root. So the checkout-wide diff observes nothing the driver can write; it observes every concurrent writer: sibling suites, forked workers, and this door's own `issues/chart/` writes. Reproduces whenever anything else writes in the checkout during the 5 cases (each up to 280 s).
- Loop: flaky red, rerun, merge waits (L2 in D's signposts). The test proves "the driver adds nothing to its root" with the wrong root.
- Fork 1: where the clean-tree property is read. 1a the private repo the driver ran in (`repo.root`), the root the driver resolves; 1b keep the checkout diff and filter known writers (a hand-kept list, refused by standing design); 1c delete the assertion (loses the driver-root property).
- Pitfall: a private-repo status taken after `repo.cleanup()` reads a deleted tree; the read must run before cleanup.

## #751 internal-gate-function.test.ts gate-text drift lane

- State on main: the drift lane hashes `meta.gate_file` (`dev-build-astro/subroutines/phases/fidelity-gate.md`, `pre-page-gate.md`) and fails on any byte change, naming `run-internal-gate-function-proof.ts --record`, a paid live run. The replay lane already proves each recording against the real verifiers with its own expected exit and marker.
- Rule on main: #734 (landed, `issues/closed/fable-design-pins`) settled that recorded-session tests check a recording against what it was recorded with, not the live file. Signposts 5a: recorded evidence stays tied to its captured inputs; a re-record is owed by the leaf that changes a model-facing input, under a grant.
- Loop: any prose edit to either gate turns `hooks:verify` red until a paid re-record, which waits on a grant, so the gate prose freezes or the fix lives only in the consumer (S5 inflow). This session's extraction-lane #750 item 4 edits `fidelity-gate.md`.
- Fork 2: what the drift lane does. 2a warn and pass, keep the gate-file existence check (lead agent, matches #734); 2b remove the hash comparison and keep `gate_text_sha256` as provenance only; 2c keep failing.
- Pitfall: a warning in a passing log is read by nobody, so stale recordings are invisible to the re-record-per-family leaf (signposts 5a). Removed by the re-record leaf reading the hash mismatch itself when it is planned, not by the merge gate.

## Split

Two independent leaves, no blocked-by: `driver-test-own-root` (#747), `gate-drift-reports` (#751). No external operation, no paid run, no live key part: both proofs are the destination's `checks` (`framework:verify:cheap` runs hooks tests? to confirm) or the test files themselves.

## Cross-chart

- #751 must land before extraction-lane's #750 item 4 edit, or that leaf goes red; extraction-lane gets blocked-by on it if the edit stays.
- #747's fix touches only the test file.
