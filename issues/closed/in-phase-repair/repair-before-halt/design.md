# Design: repair-before-halt

## Binding decisions, verbatim

From `issues/chart/in-phase-repair/forks/repair-rule.md`, A's picks under autopilot, 2026-10-22.

### Q1 Where the rule lives

1a. One repair rule in the shared HALT Protocol. Acceptance points to it. `halt.md` gets its own orchestrator step that re-dispatches the producer before any user question. Local text that forbids repair is deleted.

- Reason: removes the whole class with mostly deletions.
- Foreclosed:
  - Per-site loops: about 40 copies that drift, and new detectors reopen the hole.
  - A new dispatcher script: adds routing state, and most producers are model dispatches.
- Refinement:
  - The rule text lives once, in the HALT Protocol section.
  - The Dispatch Contract gets one line pointing to it, because the HALT Protocol has no reader today. 33 of 99 `SKILL.md` files cite `#dispatch-contract`, and none cite `#halt-protocol`.
  - The `halt.md` step applies the same test from the orchestrator side, so every skill is covered, including those that cite no boilerplate.
  - `BLOCKING_ERROR` stays and is redefined as "a cause the agent cannot supply". The transcript fixture copy at `.claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/transcript-child.jsonl` is untouched.
  - Exhaustion reuses `HALT: INCOMPLETE`. No new code.

### Q2 Repair test

2a. The agent repairs when all four hold:

1. The defect is in an artifact produced by an agent of this blueprint, in this or an earlier phase.
2. The inputs that fix its meaning are on disk and authoritative.
3. The repair needs no new fact or decision.
4. The repair operation is safe, meaning it runs before any outside change or is an established resumable step.

If the repair would void an accepted, closed phase, or if it is unknown whether the operator edited the artifact, the agent HALTs naming the producer.

- Foreclosed: current-run-only, and a code allowlist.

### Q3 Bound and exhaustion

3a. The bound and its consequences:

- At most 2 repair rounds per check per artifact.
- The same finding returning ends the rounds early.
- Rounds are recorded in the existing execution log for in-dispatch rounds, and in the dispatch records for orchestrator re-dispatches (a fresh handoff and `log_path`, as in `halt.md` Missing Business Records STEP 5).
- Exhaustion is a HALT carrying every round's findings and naming exactly what the operator must supply. Exhaustion never counts as acceptance.
- Foreclosed: 1 round, 3 rounds, a new counter store.

### Q4 Recheck

4a. Rerun the same check on the repaired artifact, plus every freshness or binding check the repair invalidates. A producer's assurance or an old receipt is not a recheck.

### Q5 Scope

5a. Sites where the producing skill stops on its own output inside its own phase. Refinement: site edits are limited to text that routes to the operator or bars the rerun, because a local `HALT` already reaches the `halt.md` step.

- Excluded, owner: a later chart if the operator wants it.
  - gate-phase sites: test-verify, the composition slot audit, satellite rendered review
  - the `parallel.md` Repair Lane non-batch disposition
  - closed-phase re-entry: `PLAN_FIT_MISSING`, `BODY_H1_PRESENT`, body-binding rebind, post-deploy checks
- Standing dissent: C would include the H20 composition-slot-audit HALT-to-FAIL edit.

### Q6 Proof

6a. No paid run. The claim is narrowed to "the instructions direct repair and no text forbids it". Model compliance is not claimed.

- Standing dissent: C keeps one small paid run for the behavioral claim.

### Cadence retry boundary (B rebuttal F4, C leaf review 3)

Retry only proposal refusals that the producer can fix and that run before any write. Other engine failures keep the operator branch.

Evidence in `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`:

- The writes are `updateNetworkLedger` and the log `appendFileSync`.
- The ledger writer runs its mutate callback before writing (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`), so even the commit-path binding assert writes nothing.
- `UPDATE_CYCLE_OPEN` guards against a second cycle.

The caller sees only the stderr code and detail, and some codes are raised at both fixable and unfixable sites:

- `MISSING_INPUT` covers the CLI, persona, sitemap and proposal.
- `NETWORK_ID_MISMATCH` covers config versus CLI and proposal versus config.

So the caller names code-and-detail pairs. Producer-unfixable codes raised before the first write stay with the operator, for example `UPDATE_BASELINE_MISSING` and `DRIP_APPLY_FROZEN_LEDGER`. (A,C)

### Leaf-review corrections (A, 2026-10-22, from slots/leaf-review-B.md and slots/leaf-review-C.md)

- Failed steps that are not HALTs reach `residue-triage.md`, not `halt.md` (`.claude/workflow/orchestrator.md` routing rows "Skill returns HALT" and "Step ends with problems"). So both routes enter the producer-defect step. Residue triage keeps the operator's acceptance rules and reports only what remains. Gate findings keep the `parallel.md` Repair Lane. (A,B,C)
- The bound is one budget per check per artifact, shared by the skill's rounds and the orchestrator's. `HALT: INCOMPLETE` from the rule is already exhausted. (A,B)
- When the producer is the halted skill, one re-dispatch is the repair. The halted skill is re-dispatched separately only when it is a different, unfinished operation. (A,B)
- An exhausted repair with no missing input is reported through residue triage. It does not enter missing-input gathering. (A,B)
- The `halt.md` step references the rule and never restates it. (A,C)
- Two more local texts bar the in-skill repair and are in scope:
  - `build-providers-file.md` "do not retry, patch inputs, or re-rank" (A,B,C)
  - `dilutor-fit.md` "Surface it verbatim and stop" (A,C)
- The backlink whole-skill route calls the diff script directly and propagates every leaf HALT. So the repair sits in `whole-skill-analysis.md`. `diff-vs-prior-run.md` only narrows "do not retry" to the hand-edit ban. (A,C)
- Purchase-facts repair applies to checker exit 1 against a complete record only. Exit 2 is routed by cause. (A,B)

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

How it applies to this leaf:

- Most of the change is instruction text with no runtime. Its proof is the leaf's review against done-criteria 1-4 and 6-8. No paid or fresh model call is made (Q6).
- Done-criterion 5 is a code property that the new cadence text relies on. It is proven by the engine's own boundary tests at the real CLI boundary, with one deliberate break (a write moved before a retried check) turning a test red.
- No machinery is built.
- A test whose expectation names deleted text is updated with its reason. A test guarding a real past regression is kept.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/common-boilerplate.md`: HALT Protocol, Acceptance Criteria Template, Dispatch Contract.
- `.claude/workflow/orchestrator/halt.md`:
  - Scope line.
  - A new section before Missing-Input HALT.
  - The HALT Handling Flow diagram, if it would otherwise contradict the new step.
- `.claude/workflow/orchestrator.md`: the routing rows for "Skill returns HALT" and "Step ends with problems".
- `.claude/workflow/orchestrator/residue-triage.md`: Scope.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`: steps 3-5 and the Must Not line on running the engine more than once.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`: the halt-collection paragraph and "The operator fixes the briefs and reruns".
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`: steps 13-14 and HALT Propagation.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`: step 6.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`: step 3.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md`: the exit-1 line.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`: the exit-1 sentence.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: the `check-purchase-facts.ts` paragraph.
- `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts`: refusal no-write assertions per retried code-and-detail pair.

Exclusions:

- No change to any `.ts` product code.
- No change to `parallel.md`, `batch-lane.ts`, gate subroutines, or any per-site `HALT:` line that already returns to the orchestrator.
- No new HALT code, script, counter store or repair kind.

States the change alters, with their consumers:

- The orchestrator's response to a HALT (consumer: the orchestrator reading `halt.md` via the `.claude/workflow/orchestrator.md` routing row "Skill returns HALT").
  - The failed-record supersede rule in `halt.md` ("A failed record blocks phase close until a later same-skill dispatch supersedes it") still holds. The re-dispatched halted skill is that later same-skill dispatch.
  - Open for the plan: whether a producer re-dispatch of a different skill needs its own record to supersede anything. Current reading: no.
- The cadence caller's engine run count (consumer: the operator receipt in step 5).
  - A rerun after a proposal refusal must still produce exactly one receipt from the final engine run.
  - A producer re-dispatch needs a fresh handoff and `log_path`, because a DONE log at a handoff's `log_path` blocks re-dispatch (`common-boilerplate.md` Execution Log Requirements).
  - Open for the plan: list the code-and-detail pairs the producer can fix, read from the engine source and `proposal-inputs.ts`. (A,C)
- The failed-step route (consumers: the orchestrator reading `orchestrator.md` routing and `residue-triage.md`, and `record-residue-acceptance.ts`). Only the order changes: the producer-defect step runs before the triage report. The triage report schema, the acceptance script and hard-break refusal are untouched. Open for the plan: confirm no hook or script asserts the routing-table text. (A,B,C)
- The forms-provision halt (consumer: the provision call, which must still see zero problems before any create).
  - Open for the plan: confirm from `integrations/formspark/input.ts` and the subroutine which listed problems prep derives itself (key format, owner string) versus reads from operator-owned `goals/conversion.md`.
- The purchase-facts failed status (consumer: the Step 7 PREP-FAILED UNITS report and batch exclusion). Only the timing of the failed rewrite changes.

Hook validation: `.claude/hooks/` validators may read the boilerplate or skill text. Open for the plan: run `bun run hooks:verify` and update any expectation that names deleted wording, with its reason.
