# Chart: handoff-contract-gaps

## Destination
Handoff, path-lane and evidence-input contracts stop blocking correct dispatches, and every run leaves a cost record.

## Decisions So Far
- Closed by epic skill-lane-rebuild: the top-level subroutines field trap (validator rejects it), output directory creation (pretool-skill.ts:81-108), Route line and subroutines_read trace.
- stale-subroutines-field: 1a, strip plus scanner rule plus validator rejection of inputs.subroutines.
- wireframe-context-lane: 2a, move under unit-specs/, add lane test.
- objective-route-coverage: 3a, coverage reporting.
- evidence-inputs: 4a, frontmatter declarations plus narrowed deliverable_dir exemption, no degraded state.
- run-cost-record: 5a, measure the Skill tool_response then log per dispatch; delete the collector.
- grouping: 6a, five independent issues.

## Open Decisions
None. Resolved 2026-09-13: stale-subroutines-field, wireframe-context-lane, objective-route-coverage, evidence-inputs, run-cost-record, grouping.

## Not Yet Specified
None. Leaf contracts written 2026-09-13 after a two-slot review (slots/leaf-review-B.md, slots/leaf-consensus-B.md).

## Out Of Scope
- Restoring any handoff-level subroutine field, reopening output-directory ownership, or the Route trace (epic decisions).
- issues/token-ledger.yaml (old issue ledger, not a run record).
- Follow-up, not charted here: executable consumers still reading the dead `handoff.subroutines` field (`_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:6-7`, `design-bootstrap-image-slots/scripts/run-bootstrap.mjs:34,41`); found by B during leaf review after the tree was approved.

## Territory map
slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md.

Handed off 2026-09-13
