# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `04-integration`
Issue root: `issues/open/extension-system/04-integration/07s-fixture-extension/`
Execution mode: sequential (single-leaf integration phase)
Dependency barrier: `03-verification` merged so the gates exist before the end-to-end proof.

## User Intent Snapshot

Requested change: Author the hand-built fixture extension, prove the whole mechanism end to end (selection, composition, contribution, state recording, resume, all four verify checks), and sweep the docs so the framework's mental model gains exactly one new concept.

Outcome sought: A registry-resident fixture extension and a fixture blueprint demonstrate the complete operator journey both ways: selecting "no" reproduces the baseline walk unchanged; selecting "yes" inserts the fixture phases and the named downstream handoff visibly carries the contributed subroutine and inputs; resume reconstructs the same effective sequence from blueprint plus state alone; `framework:verify` is green on the fixture and red on its mutated fail variants.

Why this matters now: Until one real definition exercises every surface together, the mechanism is unproven wiring - each prior leaf proved its own surface in isolation, and integration risk (contract mismatches between leaves) is exactly what this phase exists to surface. This is also the series' designated docs moment: the concept enters the documented mental model only once it demonstrably works.

Constraints and exclusions: Fixture only - no production extension content, no WordPress content (the seed's CMS scenario stays a motivating example, not a deliverable). The mental model adds exactly one concept, named extension. No existing live blueprint is edited for the proof.

Decision trigger: Operator-locked decision 9 from the 2026-06-10 grill: "Mechanism proven by one hand-authored fixture extension; no production extension content." The verification barrier has lifted, so the green/red proof is now possible.

## Observed Symptom

Until a real definition exercises selection, composition, contribution, state recording, and all four verify checks together, the mechanism is unproven wiring. Per-leaf acceptance proved each contract in isolation; nothing yet proves they compose.

## Expected Behavior

- Selecting "no" reproduces the baseline walk - byte-identical effective sequence to the blueprint without the mechanism.
- Selecting "yes" inserts the fixture phases at the declared attach point, and the named downstream phase's handoff visibly carries the contributed subroutine and inputs through the ordinary handoff lanes.
- After a session boundary, resume reconstructs the same effective sequence from blueprint plus state alone.
- `framework:verify` is green on the fixture and red on each mutated fail variant (one per check).
- The docs describe the extension concept once, in the established docs surfaces, with no second new term introduced.

## Scope Of The Leaf

- One minimal fixture extension in the registry (the smallest definition that still exercises an inserted phase and a downstream contribution).
- One fixture blueprint declaring its attach point and offering the fixture extension - a new fixture artifact, not an edit to any live blueprint.
- The end-to-end walk proof covering both selection outcomes, the contribution arrival, and the resume reconstruction - written as a replayable procedure even where steps are operator-driven.
- The docs sweep across `framework-overview.md`, the concepts surface, and `reference-index.md` rows for every new file this series created.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 9: one hand-authored fixture extension proves the mechanism; no production content.
- Decision 11: exactly one new concept, named **extension**; divergent-fork, nesting, and authoring seams are documented as seams, not taught as features.
- Series-wide acceptance (parent seed): "no" yields the unchanged baseline walk; "yes" inserts phases and the downstream handoff carries the contribution; selections survive resume; verify blocks both ways.

## Cross-Leaf Dependencies

- Consumes from every prior wave: the schema and registry (01p), the attach fields (02p), the state fields (03p), the selection flow (04p), the composition rule (05p), and the verify gates (06s).
- Provides to `08s-meta-create-extension`: the proven fixture as the authoring skill's acceptance target (the skill must be able to regenerate an equivalent definition).
- Integration findings that reveal contract mismatches between merged leaves are recorded here and routed back to the owning leaf's surface - this leaf fixes integration wiring, not leaf-internal design.

## Recommended Direction

Build the smallest honest fixture (one inserted phase plus one downstream contribution), wire it as the verification corpus for the gates leaf, and update the three docs surfaces with the one new concept.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Fixture placement: which workspace package hosts the fixture extension and fixture blueprint so they never pollute a client-facing workspace, consistent with where existing fixture/template artifacts live.
2. Skill choice for the fixture's inserted phase: which existing skill is stable and harmless enough that the fixture does not rot when skill contracts evolve - and where that rationale is recorded.
3. Proof form: which proof steps are scriptable (deterministic derivation, verify runs) versus documented operator procedure (selection ask, resume), and what artifact records the replayable procedure.
4. Relationship to the 06s fixture corpus: does this fixture replace, extend, or sit alongside the verification leaf's self-contained miniature fixtures?
5. Docs sweep boundaries: exactly which sections of `framework-overview.md` and the concepts surface gain the extension entry, keeping the sweep to the three named surfaces plus reference-index rows.

## Acceptance Criteria

- [ ] Fixture extension definition is registry-resident and schema-valid.
- [ ] Fixture blueprint declares one attach point offering the fixture extension; no live blueprint edited.
- [ ] "No" walk proof: effective sequence equals the baseline sequence.
- [ ] "Yes" walk proof: inserted phase present; downstream handoff visibly carries the contributed subroutine and inputs.
- [ ] Resume proof: the same effective sequence reconstructs from blueprint plus state alone across a session boundary, recorded as a replayable procedure.
- [ ] `framework:verify` green on the fixture; red on a mutated fail variant per check (shared or coordinated with the 06s corpus).
- [ ] Docs gain exactly one new concept (extension) across `framework-overview.md`, the concepts surface, and `reference-index.md`; reference-index rows exist for every new series file.

## Constraints And Exclusions

Fixture only with no production extension; the mental model adds one concept named extension. No deeper docs restructuring - three surfaces plus index rows. No new mechanism behavior: anything the proof cannot demonstrate with the merged waves as-is is an integration finding routed to the owning leaf, not patched here.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/browser-packs.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
