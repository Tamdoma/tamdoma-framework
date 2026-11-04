# Implementation report: copy-decision-replay

Implement head `5463ae7d6b` on base `7720675756`. check.review outcome: B found B-F1 (product defect, repaired by B: reproduction `c374cd230f`, fix `f893bb6ab9`) and repaired A-F1 (docs, `2d2a697cc2`); B handed A B-F2 and B-F3.

## check.fix round 1 (A, head `447e6a2747`)

Refresh: prior base `7720675756` / prior head `e2f70d7e7f` → rebased onto new `AKROGON_BASE` `5d509bb677` (origin/main advanced), handed-off head `447e6a2747`. Prior reviewed base `7720675756`, prior reviewed head `5463ae7d6b` for the initial review; B's check.repair head `e2f70d7e7f`.

### B-F2 (repaired)

The lifecycle test carried no decisions and read the failed attempt only before the new dispatch. Fixed in `f017d33114`: the completion handoff's `inputs.decisions_path` now names the decisions file (as a real rerun handoff does), the decision-bearing completing record is asserted after completion, and the halted attempt's `failure_evidence` + `completed_at` are asserted **after** `advance-phase` — which exposed a real defect: `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts`) swept the preserved failed attempt at phase close. Product fix in `89cdbfa201`: attempts carrying `failure_evidence` skip the phase-exit sweep. The locked expectation colliding with that (close-attempt-records.test.ts's failed attempt "leaves with the phase") was corrected in `447e6a2747`, citing brief criterion 4 as the outcome the old expectation contradicts.

Evidence: `check lifecycle-fixed: 1` (new assertions red on unfixed product — also the deliberate-break proof for the corrected command), `check lifecycle-fixed-4: 0`, `check sweep-adjacent: 1` (old expectation red), `check sweep-adjacent-2: 0` (190 pass after correction).

### B-F3 (corrected, plan.synthesis proof-command rule)

Old command: `bun test --isolate -t 'halted dispatch is superseded' ./.claude/skills/write-satellite-content/test/phase-close.test.ts` — exits 1, `matched 0 tests` (the actual test name omits "is").
New command: `bun test --isolate -t 'halted dispatch' ./.claude/skills/write-satellite-content/test/phase-close.test.ts`.
Reason: the planned regex names no test; the shorter filter selects exactly the criterion-4 test.
Equivalence: same test runs — the single test matching is the criterion's test; deliberate-break guard held: `check lifecycle-fixed: 1` ran the corrected command on the unfixed product and failed; `check lifecycle-fixed-4: 0` and `check lifecycle-rebased: 0` pass it green. plan.md C4 command updated.

### Rebased-head proofs (head `447e6a2747`, base `5d509bb677`)

- `check lifecycle-rebased: 0` — corrected C4 command green.
- `check replay-rebased: 0` — 6/6 `replay:` tests green (criteria 1–3 + B's F1 regression).
- `check phase-close-rebased: 0` — 5/5 file green.
- `check sweep-adjacent-rebased: 0` — close-attempt-records + lifecycle-prune green.
- `akrogon verify` → `verify leaf 447e6a27470c4c256c30fd58e43387dffb4e76f1: green`.

## Initial implement pass (pre-review history)

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (worker commit `890fc2b4d5`, cherry-picked from worker worktree commit `1a19e9f36c`):
  - `canonicalJson`: private key-sorted JSON serializer (pattern copied from the unexported helper in `.claude/skills/_shared/libraries/homepage-design.ts`).
  - `copyVerdictReplay` + replay gate in `copyFindingReferences` (D1/D2): identical canonical findings and `bound_evidence_sha256` → each finding binds to its own snapshot index; otherwise the pre-existing `reference`/subset rule runs (extracted as `copyReferencedFindings`).
  - `routeCopyVerdict`: the replay binding fires only while the cycle has open work (`awaiting`, `consumed`, or this run's applied decisions). Required refinement beyond plan D1's literal wording: every clean run also stores its verdict as the snapshot, and locked test F8 arm-2 requires a verbatim rerun there to re-judge as new (`COPY_VERDICT_INVALID`). `rebaseCopyDecisions` keeps the unconditioned gate — it only rewrites `consumed` entries, which exist only on open cycles.
  - Residual replay naming: a residual outcome still in `awaiting` is excluded from `residualEntries`, so a verbatim rerun with no decisions halts `COPY_RESIDUAL: unanswered` instead of re-recording the residual.
  - `copyDispositions`: a re-presented accept decision re-emits its disposition so an identical rerun writes a byte-identical envelope (mixed test's repeat-no-op assertion).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (worker commit `5463ae7d6b` from `90afe3bd9a`): §5 gains the D4 sentence — the decision rerun runs as a fresh `content-verify` dispatch whose clean completion supersedes the halted attempt.
- Tests (committed at plan.synthesis in `6f770d8ec2`, unchanged this pass): `replay:` tests in `verify-network.test.ts`, lifecycle regression in `phase-close.test.ts`.

## Commands and results

Worker run-checks (logs under `implementation/`, worker transcript `sa-1`): `replay:` 5/5 pass; `copy cycle bound` 31/31 pass; `hooks:typecheck` exit 0; full `verify-network.test.ts` 117/117 pass.

A-seat proofs on head `5463ae7d6b`:

- `check replay-tests: 0` — `bun test --isolate -t 'replay:' ...verify-network.test.ts` → 5 pass (criteria 1–3 proofs).
- `check lifecycle-test: 0` — `bun test --isolate -t 'halted dispatch' ...phase-close.test.ts` → 1 pass (criterion 4 proof).
- `check copy-cycle-suite: 0` — 31 pass.
- `check verify-network-full: 0` — 117 pass.
- `check phase-close-full: 0` — 5 pass.
- `akrogon verify` → `verify leaf 5463ae7d6b4823b495aac59883de42894733509d: green` (all `checks` commands on fresh checkout).

## Criterion → proof

1. C1 (BOUND/RESIDUAL/unanswered replay + accept/repair_again): `replay:` tests 1–3 — green.
2. C2 (mixed findings, floor routing, idempotent repeat): `replay:` test 4 — green.
3. C3 (changed verdict judged by current rules; voided acceptance): `replay:` test 5 — green.
4. C4 (halt → new dispatch → completion → advance; unrelated failure refuses; attempt preserved failed): `phase-close.test.ts` lifecycle test — green.

## Worker returns

- U1 (`sa-1`, worktree `copy-decision-replay-u1`, removed): commit `1a19e9f36c` → cherry-picked as `890fc2b4d5`. Returned deviation: the open-work discriminator and residual/disposition refinements, judged required by the locked tests (F8 arm-2 verbatim-rerun INVALID; repeat-run byte-identical envelope). Reviewed the diff; consistent with D1–D5.
- U2 (`sa-2`, worktree `copy-decision-replay-u2`, removed): commit `90afe3bd9a` → cherry-picked as `5463ae7d6b`.

## Known limitations / unverified criteria

None. All four done-criteria verified on head `5463ae7d6b`. Real limitation worth noting for review: the replay gate binds identity only while the cycle has open work — a verbatim rerun after a fully closed cycle is still re-judged, which is the behavior F8 locked.
