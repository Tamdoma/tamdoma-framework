# Chart: batch-and-bash-lane

## Destination
The batch lane runs one same-HEAD trace in a fixture consumer at the pinned slot tier: prep, 5 slots, finalize, a failing gate, a one-unit repair, a passing gate. Its helpers run under the Bash guard. Malformed handoffs halt with evidence. Create and repair use one partition rule. Completion, worker outcome and gate acceptance are separate signals. The guard's scanner returns a policy decision on process substitution instead of crashing. The lane's contract stays: prep, slot workers, finalize, gate with repairs_with, handoffs naming the real worker, five-slot pool.

## Forks taken
- helper-language Q17: port to one TypeScript module under bun ("17a").
- completion-authority Q18: three signals, gate-written run-bound repairs file ("18a").
- git-add-policy Q19: keep blocked ("19a").
- read-only-git Q20: keep current block ("20a").

## Open forks
None.

## Fog
None.

## Agreed core design (A, B, F; satellite-network-simplify/slots/lane-merged.md L2, slots/round1-merged.md)
- CD2: one tested partition rule for create and repair. Explicit groups with a size cap, exact coverage, unique membership, collision-free outputs. Prep supplies grouped units in the standard `_batch-assignments.yaml`. No satellite IDs in shared code. The variant planner already writes that file (design-create-mockup/subroutines/prep/variant-planner.md:44-50). Its `_variant-assignments.yaml` holds brief content, not partitions.
- CD3: handoff shape checked once at the boundary. A batch worker without work.items, an unmapped unit_type or repair kind, or missing per-mode reads halts with evidence (inject-context.ts:152-164). The unit's mode is normalized once at admission from the existing fields, repair first, then review_only, otherwise create (check-batch-reads.ts:41-46, inject-context.ts:208-211). No new `mode` field. The parallel.md:150-157 inputs.units example is removed.
- #43: the splitter returns spans and separators instead of the scanner re-deriving offsets (classify-spec-bash-mutation.ts:781-790). Nested process substitution followed by a guarded write is tested. Lands independently. Lock: issues/chart/hooks-reports-import/forks/bash-scan-crash.md:17.
- Bug fixes: dev-extract-batch reads and spec_path, the misleading parallel.md:290 citation (manifest-enforcement.ts exists but never checks batches), write-content prep order (SKILL.md:200-201) and the 5-batch formula (extract-unit-specs.md:740-744).

## Off route
- New workflow engine, real shell parser, per-worker slot pools, script-lane widening, Agent-child coordinator (lane-merged.md L2, all).
- Slot model and effort pins: merged at e12399723 (make-batch-slots.sh:19-20, pretool-skill.ts:32-33,73-76).
- make-batch-slots.sh and replay-injection.sh: framework-repo tools that never meet the guard.
- Satellite repair diagnostics and site grouping: satellite-network-simplify.
- #48 and #51: phase-completion.

## Related charts
- satellite-network-simplify content production waits on this chart's trace. Its producers may build against these interfaces in parallel.
- Website, landing-page and homepage-variant lanes use the same helpers (local-business-website.md:30-56, variant-planner.md:44,274,331).

## Constraints
- Operator 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- Operator 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- Operator 2026-09-26 Q13: "13a" selected this chart for the next round.

## Handoff choices
- Debate: no (operator 2026-09-26 "22a").
- Leaf exchange: A drafted, B reviewed as implementer (15 items), A accepted 14 and held item 14 in hero-subheadline design.

Handed off 2026-09-26
