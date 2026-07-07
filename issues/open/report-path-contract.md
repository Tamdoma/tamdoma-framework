# Seeded Issue

## User Intent Snapshot

- **Requested change:** Make the Journey Strategy report deliverable path a single-source contract so the report-building subroutine, the phase handoff, and the promote leaf all name the same location instead of each re-declaring a path shape that has drifted.
- **Outcome sought:** A producer writes the report where every downstream consumer expects it; no agent has to interpret "under run_path," record a tension, or choose between two contract statements to avoid a false HALT.
- **Why this matters now:** In a live journey-strategy-audit run, the same path mismatch had to be resolved by judgment twice — once by the report-build producer and once by the promote leaf — and both worked around it rather than executing a clean contract.
- **Constraints and exclusions:** The completed run's artifacts stay where they are (`report/report.md` under the run root, operator-approved and promoted); this seed covers only the framework contract.
- **Decision trigger:** Operator directed seeding after the promote phase recorded the tension a second time, 2026-07-07.

## Observed Symptom

The skill's report subroutine declares its output as `<client-slug>/report.md` — the report file directly at the run root ("Write `report.md` under `run_path`", verification "`report.md` exists under the client run path"). The finalize/promote subroutine's HALT condition names the same shape: `HALT: REPORT_MISSING: [run_path]/report.md`. But the operator-confirmed report-build handoff carried `deliverable_path: <run_path>/report/` (a subdirectory), so the producer resolved the conflict by writing `report/report.md` — subroutine filename inside handoff directory — and recorded a doc/contract tension. The promote leaf then met the same conflict from the other side: a literal reading of its HALT condition would have failed the run even though the approved, verified report existed; it proceeded by treating the nested path as satisfying "under run_path" and recorded the tension again.

## Expected Behavior

One authority defines the deliverable path shape for a phase output, and every surface that mentions it — the producer subroutine's `outputs_written[]`, the handoff `outputs.deliverable_path` authored at dispatch, and any downstream subroutine's input validation or HALT condition — derives from or matches that authority. A downstream leaf validates the artifact where the upstream contract put it, not where a separately-authored string says it should be.

## Violated Intent

The handoff-v1 contract exists so each phase transition carries verified inputs and declared outputs between agents — the handoff is the runtime source of truth for where a deliverable lands. The subroutine frontmatter's `outputs_written[]` exists so hooks and readers know a leaf's write surface. When those two surfaces disagree, the framework's own dispatch mechanism instructs the producer to violate the subroutine it is executing (or vice versa), and downstream HALT conditions written against the subroutine literal become false alarms against handoff-compliant artifacts.

## Why This Is Systemic

- The path shape is re-declared independently in at least three places (producer subroutine body + frontmatter, dispatch-time handoff, downstream promote subroutine's validation/HALT), with no derivation rule between them; nothing prevents drift, and drift already occurred in the first full run of the blueprint.
- The failure mode is generic to the handoff architecture, not to the report: any producer whose subroutine hardcodes an output path literal, paired with any downstream leaf that re-hardcodes the same literal in a HALT condition, reproduces it whenever a handoff author chooses a legal but different `deliverable_path`.
- The cost lands on run agents as judgment calls under HALT pressure: a strict-compliance agent HALTs a healthy run; a pragmatic agent works around it and the contract erodes silently. Both happened to be handled pragmatically this run — that is luck, not design.

## Broken Systemic Contract

A phase deliverable's path is declared once and consumed everywhere: downstream subroutines must validate against the upstream handoff's declared `deliverable_path` (the runtime authority), and a producer subroutine's `outputs_written[]` must be stated in a form the handoff can satisfy — or the handoff schema must be constrained to the subroutine's literal. Two independently-authored literals for the same artifact is the defect, whichever side is chosen as canonical.

## Scope Of The Problem

- The report path triple: the report subroutine's output declaration, the report-build handoff's `deliverable_path` convention, and the promote subroutine's step-3 check plus `REPORT_MISSING` HALT literal.
- The pattern audit: any other subroutine pair in the skill (and sibling skills) where a downstream leaf's input validation names an upstream output by re-declared literal instead of by the upstream handoff's declaration.
- The handoff schema/validation hook, insofar as the canonical side may want enforcement (the hook checking `deliverable_path` against the dispatched subroutine's `outputs_written[]`).

## Recommended Direction

1. Pick one canonical side and make the other derived. The natural choice: the subroutine's `outputs_written[]` is the design-time contract; the handoff's `deliverable_path` must satisfy it; downstream validators resolve the artifact through the handoff chain (read the upstream phase's handoff and validate at its declared path), never through a re-typed literal.
2. Restate downstream HALT conditions in contract terms (`HALT: REPORT_MISSING: <path declared by the report-build handoff>`) so they cannot disagree with a compliant upstream run.
3. Add the parity check to the existing handoff validation hook: at dispatch, a handoff's declared outputs must be consistent with the target subroutine's `outputs_written[]` (equal, or within its declared directory), failing loudly at authoring time instead of at the downstream phase.
4. Decide and document the report's actual home (`report.md` at the run root vs a `report/` subdirectory able to hold future assets like the HTML render) — then align all three surfaces to that one decision.
5. Sweep the skill's subroutine catalog for other re-declared output literals and convert them to the same rule.

## Acceptance Criteria

- The report path is declared in exactly one authoritative place; the other two surfaces are derived from or validated against it.
- A run whose handoff-compliant report lands where the handoff declared it passes the promote leaf's validation with no tension recorded and no judgment call required.
- A handoff authored with a `deliverable_path` inconsistent with the target subroutine's `outputs_written[]` is rejected at dispatch time by the validation hook.
- No subroutine in the skill names another phase's output by an independently-typed path literal in a HALT condition.
- The completed tamdoma run's artifacts are not moved; the new contract tolerates or grandfathers the existing promoted layout.

## Constraints And Exclusions

- No bespoke path-resolution layer or new schema version unless handoff-v1 cannot express the parity rule; prefer tightening the existing validation hook.
- The completed run's local layout and its two recorded tension log entries are evidence, not scope — no retroactive artifact moves.
- Excluded: the report's content contracts, the verify/review/promote phase semantics, and shared-promotion infrastructure behavior.

## Sanitized Evidence Summary

- During a full blueprint run, the report-producing phase received a dispatch handoff declaring a subdirectory deliverable path while its subroutine's own contract named a file at the run root; the producer wrote the subroutine's filename inside the handoff's directory and recorded the mismatch.
- Two phases later, the finalize leaf's hardcoded HALT condition named the run-root literal; a strict reading would have HALTed a run whose report had passed coverage verification and operator review at the handoff-declared location. The leaf proceeded on an interpretive reading and recorded the same mismatch a second time.
- Both workarounds were performed by run agents under explicit orchestrator instruction to record rather than silently absorb the tension — the contract held only because every party chose to be pragmatic in the same direction.

## Grounding Anchors

- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md

## Doc/Code Tensions

- `report/build-report.md` `outputs_written[]` and body ("Write `report.md` under `run_path`") name `<client-slug>/report.md` at the run root, while the run's operator-confirmed handoff declared `deliverable_path: <run_path>/report/` — the artifact landed at `report/report.md`, satisfying neither literal exactly.
- `finalize/promote-deliverable.md` `HALT: REPORT_MISSING: [run_path]/report.md` re-declares the run-root literal independently, so it can (and did) disagree with a handoff-compliant upstream artifact.
