# Review A: trial-append-order

Base: `6a8e5a85b1857af3478ec38929567ba221ee7be7` · Reviewed head: `4a579e31bf1518e7e51631661a5745365ff64a89` · Debate: `no` (no positions/rebuttals expected).

## Evidence

- `git diff 6a8e5a85b...HEAD`: 2 files — `satellite-trial-ledger.ts` (+20/-4), `satellite-trial-ledger.test.ts` (+43/-1).
- Proofs on this head (from `implementation/report.md`, logs under `implementation/`): `criterion-2-3-ledger-order: 0` (14 pass), `criterion-1-repair-answers-gate: 0` (10 pass), `akrogon verify` green (`check-cheap-1792696227202-2358268.log`). No rerun needed: no code changed since, evidence is complete, no specific concern.
- Trace: `guardIndex` maps each `tool_use_id` to its first `segment-guard.jsonl` position; guarded captures sort by it, guardless captures sort last by file name and push `no-guard-line`. `Attempt.at` still reads `mtimeMs`; `phase` keeps last-line semantics; `admitted`, refusal sources, `linksOf`, `archivedCopyOf`, `answersAttempt`, `buildLedger`, `countRounds` untouched — matches D1-D3 and the design exclusions.

## Criterion check

- DC1: existing self-test green on this head; its base red is timing-dependent (needs an mtime tie), recorded honestly in plan.md/report.md. The mechanism is covered: repair `tu-r1` now sorts after gate `tu-v1` regardless of mtimes.
- DC2: new test sets tied (1000, 1000) and inverted (500 later call) mtimes against guard order and asserts attempts and `buildLedger` order. Blocks real failure.
- DC3: same test pins `at` to each capture mtime; the inverted case is red under any mtime sort. `mtimeMs` no longer appears in a comparator.

## Other surfaces

- `run-satellite-live-replay.ts` writes `incomplete` into `incomplete_evidence`; `checkTrialReceipt` checks field presence only — new reason is safe. No doc names `collectAttempts` ordering beyond the updated header comment. No AREA.md in the diff.
- `Test-Change` trailer on 842c1a2ab names the file and the design source; commits order tests before product code.

## Verdict: ready

No Fixes. No Nits held.
