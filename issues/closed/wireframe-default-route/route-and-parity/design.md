# Design: route-and-parity

## Binding decisions, verbatim

### Does the default route gain the manifest producer, or do the artifacts move?
Operator 2026-09-15: "1a".
- Add `prep/compute-template-batches` to the default route before the finalizers. Reason: the validator already accepts ordered in-phase producers, so this is the smallest change that removes the missing-file class. Foreclosed: moving artifacts or widening the output contract as a substitute for a producer.

### How do in-phase unit-specs artifacts pass output parity?
Operator 2026-09-16: "1a".
- Parity skips `outputs_written` whose normalized path is in the `context` spec-path family. Reason: one predicate on an existing classification; the files belong to a shared family and should not move. The leaf must confirm the context write lane permits those paths (parity is not write authority). Foreclosed: moving the files under the deliverable dir (O2), provenance-based exemption (O3), broadening the output contract.

### Prior binding decision, closed leaf `issues/closed/wireframe-context-lane/unit-specs-lane`
Operator 2026-09-13: "2a". Move the skill's declared patterns and prose under unit-specs/, hook unchanged, plus a test that every skill's unit_execution patterns pass the path lanes. Foreclosed: a new project-level metadata lane in the validator.
Interpretation here: that decision left `validate-spec-path.ts` lanes unchanged. This leaf adds no lane; it exposes the existing family classification for parity to read (B) and changes `validate-handoff-schema.ts` parity only.

Finalizer order is not a new decision: `kit/process-wireframing.md:178` and `SKILL.md:186` already require traceability before merge; the route list at `:145` is brought in line (B).

Excluded: all cf-workers, selftest, annotations and spec-write-gate decisions.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: no user-visible flow, no secrets, no browser. Verification is hook tests plus the blocking `parity` and `contracts` checks. Negative tests are criterion 2. Leaf is agent-owned with no human prerequisite.

## Leaf architecture
Owned surfaces: `arch-create-wireframe/SKILL.md` route list (:140-146), `subroutines/prep/compute-template-batches.md`, `subroutines/extraction/ia-deliverable.md`, `subroutines/research/page-section-intelligence.md` frontmatter `outputs_written`, `.claude/hooks/validation/validate-handoff-schema.ts` parity block (:292-309), `.claude/hooks/validation/validate-spec-path.ts` for one exported classifier only, no lane change (B), `declared-output-window.ts` only under criterion 5's condition, new hook tests.

Mechanism: parity filters `candidates` with the exported context-family classifier before computing `uncovered`. Do not duplicate the family regex. In-phase provenance (:337-365) is unchanged and now sees the three producers through their `outputs_written`.

Exclusions: no move of any file; no new lane in `validate-spec-path.ts`; no edit to `kit/process-wireframing.md` or the route table at `SKILL.md:186`.

Dependencies: none.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (/tmp/915ee1dd-chart/leaf-review-B.md R1-R4), A merged. Lines tagged (B) came from that review.
