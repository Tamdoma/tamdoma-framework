# Review A: refusal-no-break

- Base reviewed: `dbeb9a1de9`; head reviewed: `06df22700d14236fc32b7358a25e769824d7944e`.
- Verification: `akrogon verify` green on head (run `dd408895-75cd-47b2-8e08-4c250b22ce21`, `cheap` passed); criterion proofs green on head: `c1-spawned` (6/6), `c2-c3-decide` (2/2), `c4-verdicts` (3/3), per-pick runs 6/6 + 18/18 + 111/111.
- AREA.md: none in the diff. Doc describing changed behavior — `.claude/workflow/orchestrator/residue-triage.md` — was updated in the diff and now matches behavior; `.claude/hooks/AREA.md` block-ledger line remains accurate. No other doc claims a refusal records a hard break (grepped `.claude/docs/`, `.claude/README.md`, `.claude/workflow/`).

## Judgment against plan and criteria

- D1 (handoff-schema): `refuse` keeps `pushBlock` verbatim, drops `recordHardBreak` + both now-unused imports + the stale comment. Codes/messages unchanged — ledger fields `rule`/`code` proven by the spawned-hook tests.
- D2 (triageRefusals): one-condition skip added beside `effort`, structured `boundary` only. C2's `decide` test exercises the #486 shape (fact + problem, handoff file deleted) and advances; C3's context-delivery refusal and `attemptEvidenceClear`/`candidateClear` false are green.
- D3/D4 (residue-triage): skips placed after `retired_at`, before `hardBreakReplaced`/`carriesBreak`; missing-fact path untouched and pinned by the seeded case (D5's open-for-the-plan answer).
- C4 evidence: `readBlockingProblems` omission plus `attemptEvidenceClear`/`candidateClear` true for the contract-input-carrying attempt, and the same seed at `execution` stays listed/not-clear — the distinguishing pair the criterion asks.
- Test-Change trailers present on the test commit for all three changed existing files; the new file needs none.
- No new writer of `contract-input` exists; `dispatchBreakBlocking` already excluded it; `hardBreakReplaced` needs no internal skip because its only callers check the boundary first — verified by reading every call site.

## Findings

Fixes: none.

### Nit

- N1 — `residue-verdicts.test.ts` `carryingView` derives the attempt `log_path` by slicing the dispatch key (`key.slice(-13, -5)`), producing a value that never matches the seeded leftover's `location`. It is correct today because `attributedProblems` matches on `problem.dispatch` (set explicitly) before falling back to `location`, so the derived path is dead weight. Deferred: no failing consequence; a literal matching `log_path` would read clearer. Promotes to a Fix only if a future reader joins on `log_path` and the derivation silently breaks.

Verdict: `nits`.
