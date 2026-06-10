# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `03-verification`
Issue root: `issues/open/extension-system/03-verification/06s-verify-gates/`
Execution mode: sequential (single-leaf verification phase)
Dependency barrier: `02-runtime` leaves merged so composition and selection semantics are fixed.

## User Intent Snapshot

Requested change: Add the four blocking `framework:verify` checks covering (a) attach-point id resolution, (b) extension schema validity, (c) Phase Contracts coverage for extension phases, and (d) downstream subroutine existence.

Outcome sought: Broken extension wiring fails at verify time with a named finding, never mid-client-project. Each failure mode - an unresolvable attach-point id, a schema-invalid definition, an uncovered extension phase boundary, a missing on-disk downstream subroutine - is individually detectable and individually fixture-proven.

Why this matters now: The contracts and runtime waves created surfaces that can silently rot (a renamed phase orphans an attach declaration; a refactored skill orphans a contributed subroutine). The operator locked blocking enforcement from day one; until this leaf lands, the mechanism is unguarded and the integration leaf cannot run its green/red proof.

Constraints and exclusions: Blocking from day one per operator decision - no advisory mode, no grace period. No runtime hook changes beyond what the checks need. Fixtures are dedicated check fixtures; live `issues/open/` data is never consumed as fixture input.

Decision trigger: Operator-locked decision 8 from the 2026-06-10 grill named exactly these four checks and made all four blocking; the runtime wave's merged semantics (composition rule, contribution merge) are the prerequisite this leaf encodes into checks.

## Observed Symptom

`framework:verify` cannot see dynamically attachable phases. It assumes a statically knowable phase set (`contracts-verify.ts` walks blueprint frontmatter), so a broken extension reference or missing integration subroutine would surface mid-client-project instead of at verify time - the exact failure class verification exists to prevent.

## Expected Behavior

Each of the following independently fails `framework:verify` with a finding naming the offending file, field, and extension id:

- (a) an attach declaration whose extension id resolves to no registry definition, or whose named phase does not exist in the declaring blueprint;
- (b) an extension definition that does not validate against the extension schema;
- (c) an extension phase boundary not covered by Phase Contracts;
- (d) a contribution referencing a consumer-skill subroutine that does not exist on disk.

All four pass on well-formed fixture-shaped definitions.

## Scope Of The Leaf

- Verification scripts wired into `bun run framework:verify` - either extending `.claude/workflow/scripts/contracts-verify.ts` or adding a sibling script (or a split: the ownership question is a leaf-planning decision).
- Failure fixtures: a pass case plus at least one mutated fail case per check, under the workflow fixtures convention.
- Regression coverage: whatever existing test lane covers `contracts-verify.ts` must cover the extension additions in the same change.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 8: exactly these four checks, all blocking from day one.
- Decision 5: check (d) enforces skill-owned, extension-referenced subroutines existing on disk - the verification half of "no runtime mutation of skills".
- Decision 2: check (a) enforces the registry id-resolution rule (folder name / manifest id / referenced id agreement) the contracts wave documented.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the schema file check (b) validates against and the registry layout check (a) resolves into.
- Consumes from `02p-blueprint-attach-fields`: the attach declaration fields check (a) reads.
- Consumes from `05p-walk-composition`: the composition semantics check (c) encodes - which phase boundaries an inserted bundle creates and therefore which Phase Contracts rows must exist.
- Provides to `07s-fixture-extension`: the gates the fixture's green/red proof runs against.
- Provides to `08s-meta-create-extension`: the acceptance bar the authoring skill's output must pass unedited.

## Recommended Direction

Follow the browser-pack verification precedent for id resolution and schema checks, splice extension Phase Contracts rows into contracts-verify coverage, and reuse the mini-blueprint on-disk subroutine validation rule for contributions.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Script ownership: all four checks in `contracts-verify.ts`, all four in one new sibling script, or split by natural owner (contract-coverage check with the contracts verifier, registry/schema/filesystem checks in a sibling)? Argue from what each existing script already does and from regression-test ownership.
2. Check (c) source of truth: where do an extension's Phase Contracts rows live (in the definition's prose doc per the blueprint precedent?) and how does the verifier read them alongside blueprint contract tables?
3. Check (d) resolution rule: exactly how a contribution's subroutine reference maps to an on-disk path, and whether it is byte-identical to the mini-blueprint subroutine validation rule or needs extension-specific handling.
4. Fixture corpus shape and placement: where check fixtures live per the workflow fixtures convention, and how this leaf's self-contained miniature fixtures relate to the integration leaf's real fixture extension (this leaf lands first; its fixtures cannot depend on 07s).
5. Failure-message contract: the exact finding format (file, field, extension id) so an operator debugs the right surface - especially for check (d), where a skill refactor legitimately breaks an extension and the message must name the extension, not just the missing path.

## Acceptance Criteria

- [ ] All four checks run inside `bun run framework:verify` and block on failure.
- [ ] Each check has a fixture-proven fail case: unresolvable id, schema-invalid manifest, uncovered extension phase boundary, missing on-disk subroutine.
- [ ] All four checks pass on fixture-shaped well-formed definitions.
- [ ] No live `issues/open/` data is consumed by any check or fixture.
- [ ] Failure findings name the offending file, field, and extension id.
- [ ] Existing verify behavior is regression-covered: the pre-existing check suite still passes, and the extension additions have test coverage in the same change.

## Constraints And Exclusions

Blocking from day one per operator decision, no advisory mode, and no runtime hook changes beyond what the checks need. This leaf encodes semantics; it does not define them - any gap discovered in the composition rule routes back as a 05p question, not an improvised rule inside a check.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/docs/browser-packs.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
