# Repair rule

## Question

- Q1 Where does the rule that sends an agent's own in-phase defect back for repair live?
- Q2 When may the agent repair instead of stop (the can-supply test)?
- Q3 What is the bound, where are rounds counted, and what happens on exhaustion?
- Q4 What counts as a recheck?
- Q5 Which audited sites does this chart cover?
- Q6 What proof is enough?

### Carries

- Intake scope: lifecycle gates, phase-boundary checks, credentials, approvals, payments and real business decisions stay out (`INTAKE.md`, Scope).
- Operator switch-on: "Do it in the most elegant possible way, don't just cram and stack more code, see if you can cut something and make it simpler and easier to maintain first."

## Findings

- Audits: `slots/stop-audit-B.md` (H1-H21, U1-U11), `slots/stop-audit-C.md` (F1-F19, U1-U7), on main 1e3ac76d0.
- Maps: `slots/map-A.md`, `slots/map-B.md`, `slots/map-C.md`. Merge: `slots/map-merged.md`. Rebuttals: `slots/map-rebuttal-B.md`, `slots/map-rebuttal-C.md`.
- Root causes (A,B,C): the shared stop default (`.claude/skills/_shared/common-boilerplate.md` HALT Protocol "When in doubt, HALT", Acceptance Criteria Template "If ANY criterion fails: `HALT: INCOMPLETE`"); `.claude/workflow/orchestrator/halt.md` knows only missing inputs and ends at the user; local text forbids retry.
- Rebuttal corrections accepted:
  - B F1. The ownership test is about an agent-owned defect, not "this run". Authority applies to the meaning preserved.
  - C 1. Artifacts from earlier phases of the same blueprint qualify.
  - C 2. `halt.md` needs its own orchestrator step, not a pointer (`halt.md` STEP 1).
  - B F2. In-phase repair is local. It needs no `repairs.json` envelope.
  - B F3. Rerun the smallest safe operation that regenerates the artifact, not every script whole.
  - B F4. Cadence retry covers only the proposal refusals proven to run before any write (`run-drip-cadence.ts:495-513`, writes at `:603`, `:605`, `:614`, cycle guard `:428`). Other engine failures keep the stop.
  - C 3. dilutor-fit already holds the remedy at its other arm (`dilutor-fit.md:42`).
  - C 4. The fresh-handoff rerun precedent is at `halt.md:108`.
  - C 5. `BLOCKING_ERROR` has one live occurrence plus a transcript fixture copy (`.claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/transcript-child.jsonl:32`).

- A finding after the round (2026-10-22, better-than-training):
  - No file references `common-boilerplate.md#halt-protocol` or `#acceptance-criteria`.
  - 33 of 99 `SKILL.md` files point at `#dispatch-contract` and `#subroutine-execution-contract`.
  - Every skill HALT returns to the orchestrator, which routes it to `halt.md` (`.claude/workflow/orchestrator.md` routing table, "Skill returns HALT").
  - So the orchestrator step in `halt.md` is the one place every HALT passes. The Dispatch Contract is the widest skill-side reach.

## Taken

A's picks under autopilot (operator approvals not involved). Recorded 2026-10-22.

- Q1 → 1a. One repair rule in the shared HALT Protocol. Acceptance points to it. `halt.md` gets its own orchestrator step that re-dispatches the producer before any user question. Local text that forbids repair is deleted.
  - Reason: removes the whole class with mostly deletions.
  - Refinement (A, 2026-10-22, from the finding above):
    - The rule text lives once, in the HALT Protocol section.
    - The Dispatch Contract gets one line pointing to it, because the HALT Protocol has no reader today.
    - The `halt.md` step applies the same test from the orchestrator side, so every skill is covered, including those that cite no boilerplate.
    - `BLOCKING_ERROR` stays as a code and is redefined as "a cause the agent cannot supply". The transcript fixture copy is untouched.
    - Exhaustion reuses `HALT: INCOMPLETE`. No new code.
  - Rejected:
    - Per-site loops: about 40 copies that drift, and new detectors reopen the hole.
    - A new dispatcher script: adds routing state, and most producers are model dispatches.
- Q2 → 2a. The agent repairs when all four hold:
  1. The defect is in an artifact produced by an agent of this blueprint, in this or an earlier phase.
  2. The inputs that fix its meaning are on disk and authoritative.
  3. The repair needs no new fact or decision.
  4. The repair operation is safe, meaning it runs before any outside change or is an established resumable step.

  If the repair would void an accepted, closed phase, or if it is unknown whether the operator edited the artifact, the agent HALTs naming the producer.
  - Reason: B's wording covers C's earlier-phase case without silently deciding scope.
  - Rejected: current-run-only (C correction 1). A code allowlist (B,C).
- Q3 → 3a. The bound and its consequences:
  - At most 2 repair rounds per check per artifact.
  - The same finding returning ends the rounds early.
  - Rounds are recorded in the existing execution log for in-dispatch rounds, and in the dispatch records for orchestrator re-dispatches (a fresh handoff and `log_path`, `halt.md:108` precedent).
  - Exhaustion is a HALT carrying every round's findings and naming exactly what the operator must supply. Exhaustion never counts as acceptance.
  - Reason: no new store. Matches existing local bounds closely.
  - Rejected: 1 round (gives up early on model output). 3 rounds (cost without shown gain).
- Q4 → 4a. Rerun the same check on the repaired artifact, plus every freshness or binding check the repair invalidates. A producer's assurance or an old receipt is not a recheck. (A,B,C)
- Q5 → 5a. Cover sites where the producing skill stops on its own output inside its own phase, in four groups: website build, backlink audit, satellite, deploy prep before any outside change.
  - Off route, with reasons in CHART.md: gate-phase sites, the parallel.md non-batch lane, closed-phase re-entry, and low-confidence holes.
  - Reason: the intake scope excludes gates and phase-boundary checks.
  - Rejected: including H20 and other gate fixes (C).
  - Standing dissent:
    - C keeps H20, a HALT-to-FAIL edit that changes no acceptance rule.
    - B (accepted) excludes formal gate routing.
  - Refinement (A, 2026-10-22). A local `HALT` already returns to the orchestrator, so the `halt.md` step covers it without a site edit. Site edits are limited to text that routes to the operator or bars the rerun. A grep for such text (`operator fixes`, `do not retry`, `exactly once`, `surfaces to the operator`, `PREP-FAILED`) left four places:
    - cadence `admin-satellite-publish-cadence/SKILL.md` steps 4 and 5, and the "more than once" ban
    - `dev-build-astro/subroutines/prep/forms-provision.md` "The operator fixes the briefs"
    - `test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` step 6 and `diff-vs-prior-run.md` step 3, "do not retry"
    - `write-content/subroutines/prep/extract-unit-specs.md` purchase-facts check, which marks a unit failed with no HALT, so the orchestrator never sees it

  Split round, A's pick: one leaf `repair-before-halt`. Rejected: the 5-leaf split, whose site leaves would mostly rewrite HALT lines the orchestrator step already covers.
- Q6 → 6a. No paid run. Leaves prove their edits with the destination's existing checks and review. The claim is narrowed to "the instructions direct repair and no text forbids it". Model compliance is not claimed.
  - Reason: price, and standing design allows a fresh call only under a grant.
  - Rejected: one small paid run (C). It is smoke evidence only and needs a grant the operator has not given.
  - Standing dissent: C keeps the paid run for a behavioral claim. B accepts it only as optional evidence.
- Leaf-review refinements (A, 2026-10-22, from slots/leaf-review-B.md and slots/leaf-review-C.md). These do not reopen Q1-Q6. They close gaps in how the leaf delivers them:
  - Failed steps that are not HALTs go to `residue-triage.md` (`orchestrator.md` routing rows "Skill returns HALT" and "Step ends with problems"). The leaf also owns those routing rows and the triage Scope, so both routes reach the `halt.md` step first. Gate findings and the acceptance rules stay unchanged. (A,B,C)
  - The Q3 bound is one budget per check per artifact, shared by local and orchestrator rounds. A `HALT: INCOMPLETE` from the rule arrives already exhausted. (A,B)
  - A self-producer is re-dispatched once. The halted skill is re-dispatched separately only when it is a different, unfinished operation. (A,B)
  - Exhaustion names the missing operator input, or "none". With none, it goes to residue triage, not missing-input gathering. (A,B)
  - The `halt.md` step references the rule and never copies it. (A,C)
  - The Q5 grep missed two sites, which are added: `build-providers-file.md` "do not retry, patch inputs" (A,B,C) and `dilutor-fit.md` "Surface it verbatim and stop" (A,C).
  - The backlink diff repair belongs in `whole-skill-analysis.md` steps 13-14 and HALT Propagation, because that route calls the script directly. (A,C)
  - The cadence retry keys on code plus detail, with a fresh handoff and `log_path`. (A,C)
  - The purchase-facts repair covers checker exit 1 only. Exit 2 is routed by its cause. (A,B)
