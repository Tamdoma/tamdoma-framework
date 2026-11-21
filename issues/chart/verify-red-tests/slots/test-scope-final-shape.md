# Proposed final shape: test-scope (A's pick 1a 2b, round of 2026-11-20)

Corrections against the merged notes are marked [new].

Q1 1a. In `driver-failure-mode.test.ts` (4 `expectNoNewEntries` sites), `recorder-proof-isolation.test.ts` (1 site) and `capture-failure-mode.test.ts` (the default `gitWatch` in its case runner; `dirWatch` cases stay), remove the per-case whole-checkout snapshot and its assertion. Every other assertion stays: owned scratch, caller-retained state, receipts, failure evidence, consumer links, released locks, no default roots in TMPDIR. Leaks into the checkout stay the job of `run-with-checkout-guard.ts` around `hooks:selftest`.
- [new] Contract stated in the leaf design: a whole-suite run needs a checkout with no other writer; merge verify has one (its verify worktree). The seed's consumer case (a full suite beside live forks) still fails at the guard, by design; the guard is not changed by this chart.
- [new] Proof, two observations: (i) each of the three files passes while an unrelated process creates and removes untracked and ignored files in the checkout during the run; (ii) a planted write into the checkout by a test fails `run-with-checkout-guard.ts` in a quiet checkout.

Q2 2b. In `internal-gate-function.test.ts`, the drift lane drops the live-hash equality; it keeps the gate-file existence check; `metaErrors` keeps the `gate_text_sha256` format check; recordings and metas are not edited.
- [new] Proof: a one-byte edit to either gate file leaves the file green; a missing gate file fails it; replay-lane failures (wrong exit, missing marker) still fail.
- [new] Staleness, when a re-record is planned, is read by hashing the live gate file against `meta.gate_text_sha256` (B), not by `git diff` (misses uncommitted edits).
- The leaf that changes what a gate worker must do owes the re-record under signposts 5a (extraction-lane #750 if its gate edit stays).

Leaves: `checkout-snapshot-scope` (#747), `gate-drift-recorded-pin` (#751). No blocked-by between them. No paid run, no outside call.
