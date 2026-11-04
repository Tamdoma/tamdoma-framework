# Review A: copy-decision-replay

Base `7720675756`, reviewed head `5463ae7d6b`. Diff: `verify-network.ts` (+42/-4), `verify.md` (+2), two test files (+351).

## Verification evidence

Re-run on this head (this seat's earlier implement-pass runs are also on `5463ae7d6b`, unchanged):

- `check replay-tests: 0` — `bun test --isolate -t 'replay:' ...verify-network.test.ts` → 5 pass.
- `check lifecycle-test: 0` — `bun test --isolate -t 'halted dispatch' ...phase-close.test.ts` → 1 pass.
- `check verify-network-full: 0` — 117 pass. `check phase-close-full: 0` — 5 pass.
- `akrogon verify` → `verify leaf 5463ae7d6b4823b495aac59883de42894733509d: green`.

Code inspection: `copyVerdictReplay` compares canonical `findings` + `bound_evidence_sha256` against `verdict_snapshot` (stored verbatim from the judged verdict, so round-trip is consistent). `routeCopyVerdict` applies the index binding only while `awaiting`, `consumed`, or `consumedThisRun` is non-empty; `rebaseCopyDecisions` keeps the unconditioned gate (only ever rewrites `consumed` entries, which exist only on open cycles). Residual replays already in `awaiting` are filtered from `residualEntries`, preserving `sent_back` and halting `unanswered`. `copyDispositions` re-emits on re-presented accepts, making repeat runs byte-identical.

## Fix

- **F1: `verify.md` §3 contract is stale after this change.** §3 states "a finding without `reference` — or naming a page outside the referenced subset — is new and must name at least one changed page, else `VERIFY_COPY_VERDICT_INVALID`." After this leaf, a rerun of the stored verdict verbatim (the exact rerun §5 instructs: "rerun the same verdict file") binds each finding to its stored index regardless of `reference`. Realistic source: a verify session dispatched on a COPY_BOUND/COPY_RESIDUAL halt that reads §3 to plan its rerun — it concludes its unreferenced finding "is new" and the unedited rerun can only halt invalid, so it hand-edits findings or adds spurious `reference` values it does not need; §3 and §5 now describe contradictory rerun behavior on the leaf's headline path. Consequence today: the doc misleads the dispatched session on the corrected contract and still describes the buggy mechanism this leaf removed. Gap: §3 contract text vs. changed code; brief criterion 1's mechanism (the unreferenced replay binds) is exactly what §3 still denies. Fix: scope the "new" rule to changed rechecks — e.g., note that a rerun of the recorded verdict verbatim binds findings to their stored indexes.

## Nits

- **N1: `cycle.consumed` in the open-work discriminator widens behavior beyond the bug's scope.** Reproduction: after a cycle closed cleanly via an `accept` decision, a bare rerun of the verbatim verdict (no decisions file) now replays → silent pass; pre-change behavior was `VERIFY_COPY_VERDICT_INVALID` (as F8 arm-2 still requires for a verdict without a snapshot-bound cycle). The `consumed` clause is needed for repeat-decision runs, where `consumedThisRun` is empty — but the same clause also flips the no-decision rerun. Concern deferred: no locked test or doc names the closed-cycle rerun outcome, and silent-pass is arguably the better semantics; the report already discloses the discriminator. Promotion evidence: a test or doc that names the closed-cycle rerun as invalid, or a defect caused by the silent pass.
- **N2: `seedHaltedDispatch` realism details.** The seeded record's `handoff_path` omits the leading `/` real records carry, and its `log_path` points at a different file than the handoff's `log_path`. Harmless: `resolveRepoPathField` and the problem-record consumers handle both; nothing asserts on the mismatch. Deferred as test-cosmetic. Promotion evidence: a consumer that resolves `handoff_path` or pairs the record's `log_path` with the handoff's.
- **N3: `plan.md` `## Implementation notes` was not appended for the `routeCopyVerdict` deviation.** The brief's literal AC1 returned only the index map unconditionally; the worker added the open-work discriminator (and the residual/disposition refinements) to keep F8 arm-2 and the repeat-byte-equality assertions green. The deviation is recorded in `implementation/report.md` and in this review, but plan.md gains nothing — a post-hoc reader of plan+diff cannot confirm the deviation was deliberate. Deferred: report.md covers it; no criterion or check depends on the notes section. Promotion evidence: a checklist or process rule requiring implementation notes for brief deviations.

## Verdict

`fix` — F1 is a doc defect on the changed contract; N1–N3 are Nits with promotion evidence stated.
