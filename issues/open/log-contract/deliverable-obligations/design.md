# Design: deliverable-obligations

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From log-contract chart fork deliverable-list, Taken
Operator 2026-10-06: Round 22 "1a | 2a".

Reason (recommended, A,B): the files a run owes come from its declared obligations, not from how its log lists them.

- Verification checks the resolved output obligations of the dispatched route and units (route outputs_written via validate-handoff-schema.ts:259-298 and subroutine-registry.ts:67-97, work.items[].output_path) plus the existing handoff.outputs checks (deliverable-verification.ts:195-214, posttool-core.ts:201). A directory is a directory obligation, not proof of contents. Dynamic outputs come from the producer's structured inventory or unit outcomes. Every skill owes its log and every declared route, unit and handoff obligation, whatever its output-type label. Bullet parsing (:36-89) and the 20-file scan (:25,107-109) retire. The log's deliverables section is prose for people.
- A failed or unknown check is saved with origin, phase/dispatch and evidence revision in the phase-outcomes triage mechanism (accepted-residue.md:31-36). The singleton pending gate (hook-state-tracking.ts:900-911) is not reused.
- Visibility: the background completion notice says verification failed, names phase/skill and failed paths, points to evidence (replaces the "complete" notice at skill-completion.ts:350-355). Typing A with an unresolved failure gets a plain reply naming the phase and failed check, and the phase stays put. The notice drain no longer swallows A (userprompt-controls.ts:288-292). Direct mode gets the same notice. A failure clears only on rechecked current evidence or a scoped acceptance.
- Tests: the exact #130 log, a missing declared output, a log-only batch with unit outputs, nested outputs, two failed attempts, A with no armed checkpoint, a scoped repair clearing only its own failure.
- Placeholder scanning stays with placeholder-scope.

Foreclosed: tolerant bullet parsing (2b); background WARN as the only signal.

Note: `accepted-residue.md:31-36` is phase-outcomes chart fork accepted-residue. The mechanism it names is built by the residue-triage leaf.

### From log-contract chart fork log-template, Taken (the part that binds here)
- Composes with phase-outcomes close-rule, review-outcome, accepted-residue: accepted residue is not complete, no parallel acceptance store.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.
- Tree decision: deliverable-obligations is blocked by log-facts-reader and residue-triage.

### Explicit exclusions
- The log frontmatter facts, the shared reader and contract injection belong to log-facts-reader.
- The triage store, gate identity per finding and the close/admission disposition belong to residue-triage. This leaf writes records into that store and reads its clear rule. It adds no parallel store.
- Placeholder scanning stays with placeholder-scope.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: hook-boundary tests with real handoff, log and file trees for each Taken test case. The notice and the A reply are tested through the real `skill-completion` and `userprompt-controls` entry points with stdin payloads. No browser and no live run are needed, because every behavior is visible at the hook CLI boundary.
- Fail-first: the exact #130 log case is green (silent skip) at HEAD and red after the change, until the missing output exists.
- Negative cases each tie to a criterion: a missing declared output, two failed attempts, a scoped repair clearing only its own record, A with no armed checkpoint.
- Deleting tests: the bullet-parser tests are deleted with the parser because they assert retired behavior.

## Leaf architecture
- Owned surfaces:
  - `.claude/hooks/infrastructure/deliverable-verification.ts`
  - `posttool-core.ts` call site
  - `.claude/hooks/posttool/skill-completion.ts` (notice text and the failure path)
  - `.claude/hooks/userprompt/userprompt-controls.ts` (A reply and notice drain)
  - the direct-mode notice path
- Interfaces consumed:
  - `readLogFacts(logPath, context)` from log-facts-reader (`units[].outputs`, `inventory[]`), with the context built from the dispatched handoff (B)
  - the route `outputs_written` resolution in `subroutine-registry.ts`
  - residue-triage's per-finding record write and scoped clear API
- Record written per failed or unknown check: origin (`deliverable-verification`), phase and dispatch id, skill, failed paths, evidence revision.
- Not changed: placeholder scanning, the singleton pending gate, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047.
