# Checkpoint deliverable list format

## Question
Q1: Where does deliverable verification get its list of deliverables, and how does a blocked verification reach the operator?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- B C05-Q1 recommends structured declared paths; A: parse bullet path and make blocked verification a visible failure.
- Round 22 exchange (2026-10-06, taken together with the sibling fork): A view slots/log-facts-A.md, B blind round slots/log-facts-B.md, merged slots/log-facts-merged.md (B rebuttal F1-F3 applied), rebuttal slots/log-facts-rebuttal-B.md. A moved to B's frontmatter facts (1a). Recommend 1a facts in log frontmatter with one shared reader and injected contract, 2a verify declared obligations, visible blocked verification (A,B).

## Taken
Operator 2026-10-06: Round 22 "1a | 2a".

Reason (recommended, A,B): the files a run owes come from its declared obligations, not from how its log lists them.

- Verification checks the resolved output obligations of the dispatched route and units (route outputs_written via validate-handoff-schema.ts:259-298 and subroutine-registry.ts:67-97, work.items[].output_path) plus the existing handoff.outputs checks (deliverable-verification.ts:195-214, posttool-core.ts:201). A directory is a directory obligation, not proof of contents. Dynamic outputs come from the producer's structured inventory or unit outcomes. Every skill owes its log and every declared route, unit and handoff obligation, whatever its output-type label. Bullet parsing (:36-89) and the 20-file scan (:25,107-109) retire. The log's deliverables section is prose for people.
- A failed or unknown check is saved with origin, phase/dispatch and evidence revision in the phase-outcomes triage mechanism (accepted-residue.md:31-36). The singleton pending gate (hook-state-tracking.ts:900-911) is not reused.
- Visibility: the background completion notice says verification failed, names phase/skill and failed paths, points to evidence (replaces the "complete" notice at skill-completion.ts:350-355). Typing A with an unresolved failure gets a plain reply naming the phase and failed check, and the phase stays put. The notice drain no longer swallows A (userprompt-controls.ts:288-292). Direct mode gets the same notice. A failure clears only on rechecked current evidence or a scoped acceptance.
- Tests: the exact #130 log, a missing declared output, a log-only batch with unit outputs, nested outputs, two failed attempts, A with no armed checkpoint, a scoped repair clearing only its own failure.
- Placeholder scanning stays with placeholder-scope.

Foreclosed: tolerant bullet parsing (2b); background WARN as the only signal.
