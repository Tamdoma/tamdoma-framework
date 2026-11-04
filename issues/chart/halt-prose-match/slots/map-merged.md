# Merged map: halt-prose-match (#545)

Sources: A's own reading, slots/map-B.md, slots/map-C.md. Read 2026-11-04.

## How it works today (A,B,C)

`completeDispatchResult` (skill-completion.ts) takes `evidence = toolOutput ?? terminalEvidence` (inline reply, fork handback or last message, recheck `'Log: <path>\n' + evidence`). Order: delivery failure, skill failure, no log (killed run), log facts (FAILED, residue, unresolved), then `/HALT:[^\n]*|status:\s*failed/i` over the whole reply, then gates. The match becomes `failure_evidence`, which advance-phase.ts refuses until superseded or accepted. Log facts know DONE/PARTIAL/FAILED only (log-facts.ts `OUTCOME_VALUES`; JSON `status: halt` maps to FAILED). A halt with no log is already blocked by NO_LOG. So the reply match matters only when a log exists.

## Q1. What carries a real halt when a log exists?

- O1 anchor the reply signal to the protocol line: `^HALT:` at a line start, case-sensitive, multiline; `^status:\s*failed\s*$` whole line, case-insensitive (C pick). Reason: the HALT Protocol in common-boilerplate.md fixes the format `HALT: [REASON_CODE]: [details]` as its own line, so the line token is a fixed-format protocol signal, not free prose; "no halt:" mid-sentence cannot match. In-tree precedent: check-context-acceptance.ts `/^HALT:/m`, satellite-trial-ledger.ts whole-line status. Cost: one regex plus tests. Break later: a quoted `HALT:` at column 0 inside a code fence still matches (narrower than today, same class).
- O2 remove the reply signal, log facts alone decide (B rejects as sole fix): drops a real catch. dispatch-outcome.test.ts and completion-result-notice.test.ts pin DONE-log plus terminal HALT as blocked; a reused earlier DONE log at the same `log_path` would hide a later early halt (B pitfall; freshness not proven).
- O3 structured records, plus a schema-validated terminal failure record for stops logs cannot represent (B pick, conditional on a producer audit). Cost: new schema, emitter changes across skills, replay changes. Break later: every skill must learn a new record.
- O4 first line only (C rejects): recheck prepends `Log:` so real halts sit on line 2.

## Q2. Fix one reader or every copy of the rule? (C)

Same unanchored `/HALT:/i` reads gate logs in `batch-lane.ts` (gate log rule, GATE_LOG_HALTED), `lib/satellite-trial-ledger.ts` (`logFailed`), and test-audit-satellite-network `run-fixtures.ts`. A gate log saying "no halt:" fails the same way.
- O1 one exported matcher in hooks infrastructure, imported by each reader (C pick). Lesson 2026-09-29 on one rule implemented twice.
- O2 skill-completion.ts only. Leaves the defect on gate logs.
- (A) open: gate logs carry log facts (`result:`), so under signpost 4a the log readers could use parsed facts instead of any HALT text match.

## Q3. Missing-input detail (B,C)

`recordSkillHalt` → `analyzeToolOutput` → `HALT_MISSING_INPUT_PATTERN` (posttool-core.ts) is unanchored and case-insensitive; it only fills the blocked result's field list after Q1's veto fires (C). Follow whatever Q1 decides (B,C). The `missing-halt` WARN heuristic stays out of scope (B,C).

## Q4. The already-stuck record (B,C differ)

- B: a later pass does not clear stored `failure_evidence` (hook-state-tracking.ts `finalizeDispatch`; advance-phase.ts `dispatchClear`); recovery is the sanctioned fresh dispatch that supersedes it (B pick). Clearing by wording is rejected.
- C: after the fix, `recheck-completion.ts` re-judges and the record clears; operator already re-dispatched.
- (A) 5a: client `.spec` is never leaf work; the operator's re-dispatch already superseded r8.

## Scope (B)

One evaluator serves inline, fork, held-stop, deferred and recheck paths; the fix lives there so outcomes cannot differ by route.

## Verification shape (B,C)

Benign prose ("passed with no halt: ...", lowercase `halt:` at line start, quoted HALT mid-line, "status: failed" inside a sentence) over a DONE log passes. Real failures stay blocked: `HALT: MISSING_INPUT: [x]` on line 1 and on line 2 after `Log:`, FAILED, residue, NO_LOG, host failure, delivery failure, failed or unrun gates.

## Where slots differ

- Q1: C picks O1 (protocol line is structured); B picks O3/O2 (any reply text match keeps the fragile part).
- Q4: B says a pass does not clear stored failure evidence; C says recheck clears it.
