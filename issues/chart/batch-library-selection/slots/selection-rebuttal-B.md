# Selection rebuttal B

## R1. Q4: I still reject 4a as the complete proof

I still pick 4b. Rendering proves which instructions arrived, not that the
changed checker still finds the intended defect and accepts a valid variation.
“One parent entry restores it” describes a repair after a regression, not
evidence that the removal is safe.

Evidence: `.claude/skills/_shared/scripts/context-build.ts:buildContext` only
constructs text. `test-audit-deliverable/subroutines/checks/universal.md:Process`
and `checks/quality-criteria.md:Process` require judgments about supplied
artifacts. No current test-check recording supplies behavioral evidence for
the new input. Sources inspected 2026-11-11 in the map and notes exchanges.

The autopilot clarification removes any need to stop other chart work while
awaiting the paid grant. It does not change the evidence each option supplies.

Write instead: “Pick 4b. Free renders prove selection. One approved, bounded
check-worker run supplies behavioral evidence for its seeded case. The door
continues other charts while the grant waits. Report byte savings and candidate
usage separately, without claiming measured token savings.”

## R2. Q1: the missing-parent-entry line overstates B's position

The line tagged (A,B), “A subroutine with no parent entry prints no library,
which equals today's empty lists and stays valid,” is too broad.
I said that no-libraries workers and explicit empty assignments stay valid.
I did not endorse every missing parent target entry as a valid declaration.

Evidence: `hooks/tests/scan-context-loading.ts:validateConditional` reports
`library-target-uncovered` for callable subroutines missing from a conditional
map when the skill has a required library inventory. Its `main` skips those
checks for an empty inventory, explaining design-compose's current sparse map.
`context-build.ts:buildContext` currently renders a missing target list as
empty, but renderer behavior and accepted authoring contracts differ.
Sources inspected 2026-11-11, recorded in `map-B.md:F6,V2`.

Write instead: “No-libraries workers and explicit empty target lists remain
valid. The builder currently treats an absent target list as empty. Existing
conditional-map coverage still rejects missing assignments where it applies.
This leaf adds no new blocker.”

## R3. Q2: “no run changes” is not a valid shared reason

The 2a reason tagged (A,B) says “today's worker text is the tested one and no
run changes.” My position was preservation of assembly/extraction guidance,
not a claim that every run remains unchanged. The later What changes bullet
correctly identifies check workers and untyped site-annotations repairs as
changed. The reason should have the same scope.

Evidence: `context-build.ts:buildContext` unions selected target libraries.
Under 2a, universal/quality targets are empty and apply-site-annotations keeps
its smaller parent set. My notes Q2 explicitly distinguish those outcomes
from the five batch-only dev targets. Sources inspected 2026-11-11.

Write instead: “Preserve current assembly/extraction library content and order
for the five batch-only dev targets. Change universal/quality loading and
untyped site-annotations repairs as stated below. Do not infer unchanged model
behavior merely from preserving a library list.”

## R4. Q3: category transport is unproved, not categorically impossible

The 3a reason tagged (A,B) says “the category is not carried in the handoff.”
That overstates my evidence. The inspected prep contract does not establish
that category is transported. The generic unit emitter can carry it if a
producer supplies it.

Evidence: `test-audit-deliverable/subroutines/prep/compute-check-batches.md:
Step 4` omits category from its manifest example.
`skills/_shared/scripts/batch-size-fit.ts:batchHandoffJson` does not forward
category as a top-level input, while `batchItems` copies manifest unit fields.
Sources inspected 2026-11-11.

Write instead: “The current inspected prep contract does not establish an
authoritative category input available before rendering, and the worker forbids
library reads. Single-pack selection needs that input contract settled first.”

## R5. Q1: qualify the claim that a repo search found only four references

The statement “a repo search found it only in the builder, the replay script,
one test and one fixture” is unsafe as a whole-repository inventory. The live
worker frontmatters contain the key, and several synthetic tests construct it.
This matters when `batch.libraries` is to be deleted everywhere.

Evidence from the map exchange: live batch SKILL.md frontmatters, plus
`hooks/tests/slot-render.test.ts`, `step-commit.test.ts` and
`batch-scripts.test.ts` construct batch frontmatter with `libraries: []`.
`batch-size-fit.test.ts` constructs a nonempty fat-library list.
`context-paging-walk.test.ts` reads `fm.batch?.libraries`.
These sources were located on 2026-11-11 and recorded in `map-B.md:F6,V3`.

Write instead: “No inspected authoring guidance teaches a second library map.
Remove the key from live worker declarations, reader types, replay logic and
synthetic fixtures. Inventory references by syntax as well as by the literal
string batch.libraries.”
