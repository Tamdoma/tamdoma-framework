# Design: halt-line-signal

## Binding decisions, verbatim

From issues/chart/halt-prose-match/forks/halt-signal.md, Taken (A's pick under full autopilot, 2026-11-04):

- 1a. One exported matcher in hooks infrastructure accepts a halt only as a line that starts with `HALT:` (uppercase, multiline), and a failed status only as a whole line `status: failed` (case-insensitive, trimmed). It returns the matched line. Decided by signpost 4a: the HALT Protocol line is a fixed-format token run literally, like a command, so the format is the contract; and 4a's second clause forbids 1b while log freshness is unproven and no-log halts would lose their code. Rejected 1b (drops a real signal: stale DONE log, no-log halt notice). Rejected 1c (a new emitter contract for every halting skill with no report of a halt the protocol line misses). Standing dissent (B): any match on reply text still lets prose decide; a column-0 `HALT:` inside a quoted example still matches. Accepted cost: that narrower case stays.
- 2a. Every reader imports the one matcher, and the missing-input names come from the matched line only, so verdict and diagnostics agree. Reason: removing duplicate rules (systems thinking). Rejected 2b (leaves GATE_LOG_HALTED false positives).
- 3a. No migration, no clearing of stored `failure_evidence`. Reason: removing over adding; the operator's re-dispatch already superseded r8, and 5a keeps client `.spec` out of leaves. Rejected 3b.
- Out of scope: the `missing-halt` WARN heuristic in `analyzeToolOutput` (B,C).
- Corrections after the final-shape check: `logFailed` keeps its own whole-line `status: partial` and `result: FAILED|PARTIAL` branch; `run-internal-gate-function-proof.ts` `HALT_RE` is out of scope and unchanged; the `run-fixtures.ts` gate-log assertion converts to the matcher and `check-context-acceptance.ts` `/^HALT:/m` stays; `analyzeToolOutput` stays exported with its `halt.missingInputs` shape. Leaf-review correction (A's, 2026-11-04, from slots/leaf-review-C.md R3, R4, restating 2a): the matcher returns `{ kind, line }`; `completeDispatchResult` picks the result code from `kind` with no halt regex of its own; `analyzeToolOutput` reads missing-input names from the matched line only and `HALT_MISSING_INPUT_PATTERN` is removed.

Signposts carried (issues/chart/halt-prose-match/forks/signposts.md, Taken): 4a structured records decide, free prose never decides, a fix never widens what passes or drops a real failure signal; 5a framework code, instructions, schemas and framework fixtures only, never client `.spec`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: this is a bug fix, so the #545 reply case is shown failing on the base and passing after; each done-criterion is proven in the existing hooks and skill test suites through the real `completeDispatchResult` entry and the real `batch-lane.ts` and `satellite-trial-ledger.ts` functions; existing tests that pin today's blocking behavior stay and keep passing; no new machinery, no model or outside call.

## Leaf architecture

Owned surfaces:
- a new exported matcher in `.claude/hooks/infrastructure/` (module for the plan) returning `{ kind: 'halt' | 'failed'; line: string } | null` for the earliest matching line (A,C);
- `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`: the veto comes from the matcher, and the result ladder picks HALT or STATUS_FAILED from `kind`, keeping no halt regex of its own (C);
- `.claude/hooks/posttool/posttool-core.ts` `analyzeToolOutput`: takes the halt line from the matcher and reads `MISSING_INPUT:\s*\[([^\]]+)\]` from that line only; `HALT_MISSING_INPUT_PATTERN` is removed; exported return shape `halt.missingInputs` stays (`hook-runtime-overhead.test.ts` reads it) (C);
- `.claude/skills/_shared/scripts/batch-lane.ts` `repair` route gate-log rule (C);
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` `admittedOutcome`: its HALT and `status: failed` branches use the matcher; its whole-line `status: partial` and `result: FAILED|PARTIAL` branches remain (B,C);
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` gate-log assertion;
- the existing test files where each criterion's proof case lands, chosen by the plan: completion cases beside the existing `completeDispatchResult` suites under `.claude/hooks/tests/`, the gate-log case beside the existing `GATE_LOG_HALTED` cases, the trial-ledger case beside the existing `collectAttempts` cases. No recording or outside call is needed. (B,C)

Consumers of the changed state: `advance-phase.ts` and `residue-triage.ts` read `failure_evidence` set by `recordDispatchFailure`; their behavior is unchanged, they stop receiving prose-derived evidence. `recheck-completion.ts` builds `'Log: ' + path + '\n' + evidence`, so the matcher finds a halt on any line, not only the first. `subagentstop-skill.ts`, `effort-evidence.ts` and `posttool-skill.ts` pass the raw reply or handback (C). In `batch-lane.ts` `parseLogFacts(gateLog, null)` runs after the gate-log rule with no catch, so a halted log with no facts must still stop at GATE_LOG_HALTED before it (C).

Exclusions: `run-internal-gate-function-proof.ts` `HALT_RE`, `check-context-acceptance.ts`, the `missing-halt` WARN heuristic, the stored r8 record on the client network, and any change to how `failure_evidence` is cleared.

Open for the plan: which existing infrastructure module holds the matcher, given that `batch-lane.ts` and `satellite-trial-ledger.ts` already import hooks infrastructure modules.
