# Halt signal

## Question

1. What carries a real halt when the reply also mentions the word? 1a (rec) one shared matcher that accepts only the HALT Protocol line (`HALT:` at a line start, case-sensitive) and a whole `status: failed` line; 1b drop the reply signal and let log facts decide; 1c structured records plus a new terminal failure record where logs cannot carry the stop.
2. Which readers use it? 2a (rec) every copy of the rule: `skill-completion.ts` veto, `posttool-core.ts` missing-input detail (`recordSkillHalt` path), `batch-lane.ts` gate-log rule, `lib/satellite-trial-ledger.ts` `logFailed`, `test-audit-satellite-network/test/run-fixtures.ts`; 2b skill-completion only.
3. What happens to the already-stuck r8 record? 3a (rec) nothing new: the sanctioned fresh dispatch that supersedes it (already run by the operator) or operator acceptance of its triage problem; 3b a migration or recheck path that clears stored `failure_evidence`.

### Carries

- Signposts (forks/signposts.md, Taken): 4a structured records decide, free prose never decides, a fix never widens what passes or drops a real failure signal; 5a framework code only, no client `.spec`.
- Intake #545 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `completeDispatchResult` (skill-completion.ts) matches `/HALT:[^\n]*|status:\s*failed/i` over the whole reply; the match becomes `failure_evidence`; advance-phase.ts refuses it until superseded or accepted. better-than-training, inspected 2026-11-04.
- (C) The HALT Protocol section in `.claude/skills/_shared/common-boilerplate.md` fixes the format `HALT: [REASON_CODE]: [details]` as its own line; in-tree precedent `check-context-acceptance.ts` uses `/^HALT:/m`.
- (B) Dropping the reply signal (1b) needs proof that every real stop is FAILED/residue, NO_LOG or a host failure and that no earlier DONE log is accepted for a later failed attempt. (A) No log freshness check found in skill-completion.ts (`resolveExistingSkillLogPath` checks existence only). Unproven, so 1b could drop a real signal.
- (C, R2) With no log path at all, the reply match returns `HALT` with missing-input names before the NO_LOG branch; 1b degrades that notice.
- (B, F3) `recordSkillHalt` runs on every completion with a log and parses unanchored `HALT_MISSING_INPUT_PATTERN` (posttool-core.ts), so it must read the same matched line or diagnostics disagree with the verdict.
- (C, R3) `batch-lane.ts` notes a halted gate log may carry no parseable facts and calls `parseLogFacts(gateLog, null)` without a catch, so log readers cannot drop the text match today.
- (A,B,C after C's R1) `finalizeDispatch` (hook-state-tracking.ts) never deletes `failure_evidence`; `attemptEvidenceClear` (residue-triage.ts) refuses it unless superseded or accepted. A recheck pass alone does not unblock advance.
- (A) Same unanchored rule: `batch-lane.ts` (`/HALT:/i` on gate logs), `lib/satellite-trial-ledger.ts` (`logFailed`), `run-fixtures.ts` gate-log assertion. grep 2026-11-04.

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. One exported matcher in hooks infrastructure accepts a halt only as a line that starts with `HALT:` (uppercase, multiline), and a failed status only as a whole line `status: failed` (case-insensitive, trimmed). It returns the matched line. Decided by signpost 4a: the HALT Protocol line is a fixed-format token run literally, like a command, so the format is the contract; and 4a's second clause forbids 1b while log freshness is unproven and no-log halts would lose their code. Rejected 1b (drops a real signal: stale DONE log, no-log halt notice). Rejected 1c (a new emitter contract for every halting skill with no report of a halt the protocol line misses). Standing dissent (B): any match on reply text still lets prose decide; a column-0 `HALT:` inside a quoted example still matches. Accepted cost: that narrower case stays.
- 2a. Every reader imports the one matcher, and the missing-input names come from the matched line only, so verdict and diagnostics agree. Reason: removing duplicate rules (systems thinking). Rejected 2b (leaves GATE_LOG_HALTED false positives).
- 3a. No migration, no clearing of stored `failure_evidence`. Reason: removing over adding; the operator's re-dispatch already superseded r8, and 5a keeps client `.spec` out of leaves. Rejected 3b.
- Out of scope: the `missing-halt` WARN heuristic in `analyzeToolOutput` (B,C).

Corrections after the focused final-shape check (slots/halt-signal-final-check-B.md: none; slots/halt-signal-final-check-C.md), A's, 2026-11-04. Restatements of scope, no new mechanism:
- `lib/satellite-trial-ledger.ts` `logFailed` imports the matcher for its halt part and keeps its own whole-line `status: partial` and `result: FAILED|PARTIAL` branch unchanged (C D1).
- `run-internal-gate-function-proof.ts` `HALT_RE` (accepts `:`, em dash, hyphen on live proof text) is out of scope and unchanged (C D2).
- `test-audit-satellite-network/test/run-fixtures.ts` gate-log assertion converts to the matcher (C D3). `check-context-acceptance.ts` `/^HALT:/m` already matches and stays.
- `analyzeToolOutput` stays exported with its `halt.missingInputs` shape; its missing-input pattern becomes line-anchored multiline, so `HALT: MISSING_INPUT: [scope]` on any line still yields `scope`, and `HALT: MISSING_INPUT units` (no brackets) still blocks with a null field (C (4)).

Leaf-review corrections (slots/leaf-review-B.md, slots/leaf-review-C.md), A's, 2026-11-04, restating 2a with no new mechanism: the matcher returns `{ kind: 'halt' | 'failed'; line }`; `completeDispatchResult` picks HALT or STATUS_FAILED from `kind` and keeps no halt regex; `analyzeToolOutput` reads `MISSING_INPUT: [...]` from the matched line only and `HALT_MISSING_INPUT_PATTERN` is removed (replaces the earlier "line-anchored multiline" wording); `admittedOutcome`'s HALT and `status: failed` branches use the matcher while its `status: partial` and `result: FAILED|PARTIAL` branches remain; the proof cases' test files are owned surfaces.
