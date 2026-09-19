# Impeccable placement

## Question
Q7 · Who mints the audit run id under `deliverables/testing/test-audit-design-impeccable/<run-id>/`: the skill from phase name, date and attempt, or the dispatching orchestrator in the handoff?

### Carries
- Lock: placement is the deliverables lane (`validate-spec-path.ts:155`, root twin 267), which accepts any extension and nested path; no lane change.
- Lock: the declared-output window grants only `log_path` and `outputs.deliverable_dir` (`declared-output-window.ts:22-27`); `run_root` grants nothing.
- Lock: a blocked artifact pair is a failed delivery, never `VALIDATION_OK` with the JSON embedded in the log (SKILL.md:112-121).

## Findings
- (B) Corrects the seed and map A: JSON is legal under deliverables; the qa lane is a dated Markdown log lane and stays so.
- (both) Set `outputs.deliverable_dir` to the run directory, make `inputs.run_root` resolve to the same directory while supported, add a canonical example to SKILL.md:29-31,57-60,128-130 and kit/quickref.md:10-17.
- (both) Readers (`design-create-mockup/…/visual-validation.md:105-106,137`, `design-create-components/…/visual-validation.md:136-137,164`) must identify the current run, not any matching basename.
- (A) No blueprint defines `run_root` (grep over .claude yaml/json/md outside the skill found none); the orchestrator invents it per dispatch today, which is why no convention exists.
- (B) Tests: accept the pair; reject a different run, a missing declaration, a malformed target and a cross-workspace target; keep traversal rejection (`validate-spec-path.test.ts:174-184`).
- Research: better-than-training · inspected files above, 2026-09-18 · the gate runs four times per blueprint · the run id must be unique across phases and retries.

## Taken
2026-09-18 operator: `7a`. The skill derives the run id `<phase>-<date>-<attempt>` from its handoff; outputs.deliverable_dir and inputs.run_root resolve to that directory; readers resolve the current phase run. Foreclosed: orchestrator-minted ids.
