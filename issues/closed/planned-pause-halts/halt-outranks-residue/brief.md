# Brief: halt-outranks-residue

## What

In `.claude/hooks/posttool/skill-completion.ts`, when a run's output carries a `HALT:` line and its log records residue coverage, the completion result is `blocked: HALT` carrying the halt line (and missing inputs when the halt names them), instead of `blocked: LOG_RESIDUE`. Triage filing does not change: the run's residue obligations are still recorded as today. A FAILED log still reports `LOG_RESULT_FAILED`; a residue log with no `HALT:` line still reports `LOG_RESIDUE`.

## Why

#739: provision's planned operator pause logged honest residue for its unrun steps, and the hook reported `LOG_RESIDUE`, which reads as unfinished work. A HALT is the framework's path for "the operator acts, then re-run" (`.claude/workflow/orchestrator/halt.md`); the halt line names the reason and the operator action, so it is the more specific code. The residue log keeps the phase closed (`validate-phase-sequence.ts` admits no residue log as phase-done evidence).

## Done-criteria

1. A completion with a PARTIAL residue log and output `HALT: <CODE>` returns `blocked: HALT` whose notice names `<CODE>` and the log path (red before the change).
2. The same completion still records its residue obligations as triage problems, exactly as a LOG_RESIDUE completion does today.
3. A residue log with no `HALT:` line still returns `blocked: LOG_RESIDUE`; a FAILED log with a `HALT:` line still returns `blocked: LOG_RESULT_FAILED`; an unresolved-facts log with a `HALT:` line still returns `blocked: LOG_FACTS_UNRESOLVED`; a residue log with a failed-status line and no `HALT:` still returns `blocked: LOG_RESIDUE`. (A,C)
5. A completion with a residue log and output `HALT: REVIEW_EVIDENCE_MISSING` returns `blocked: HALT` naming `REVIEW_EVIDENCE_MISSING`: a real halt still blocks. (A,B)
6. The dispatch failure evidence of a completion reported as HALT names the halt line. (A,C)
4. A positional completion (no handoff, no log) whose output carries `HALT:` returns `blocked: HALT` (shared lines with leaf positional-fork-completion).
