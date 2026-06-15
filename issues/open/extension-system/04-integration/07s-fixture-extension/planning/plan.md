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

- One minimal fixture extension in the top-level registry `.claude/extensions/fixture-extension-proof/` (the smallest definition that still exercises one inserted phase and one downstream contribution).
- One fixture blueprint under `.claude/workspaces/global/blueprints/` declaring its attach point and offering the fixture extension - a new non-underscore fixture artifact, not an edit to any live blueprint.
- The end-to-end walk proof covering both selection outcomes, the contribution arrival, and the resume reconstruction - written as a replayable worked derivation even where steps are operator-driven.
- The docs sweep across `framework-overview.md`, `concepts.md`, and `reference-index.md` rows for the genuinely new files this leaf creates (not surfaces already indexed).

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 9: one hand-authored fixture extension proves the mechanism; no production content.
- Decision 11: exactly one new concept, named **extension**; divergent-fork, nesting, and authoring seams are documented as seams, not taught as features.
- Series-wide acceptance (parent seed): "no" yields the unchanged baseline walk; "yes" inserts phases and the downstream handoff carries the contribution; selections survive resume; verify blocks both ways.

## Cross-Leaf Dependencies

- Consumes from every prior wave: the schema and registry (01p), the attach fields (02p), the state fields (03p), the selection flow (04p), the composition rule (05p), and the verify gates (06s).
- Provides to `08s-meta-create-extension`: the proven fixture as the authoring skill's acceptance target (the skill must be able to regenerate an equivalent definition). Any reusable derivation logic is that leaf's to own, not this one's.
- Integration findings that reveal contract mismatches between merged leaves are recorded here and routed back to the owning leaf's surface - this leaf fixes integration wiring, not leaf-internal design.

## Inputs Reviewed

- Parent seed `issues/open/extension-system.md` (operator-locked decisions 9 and 11; series-wide acceptance).
- Both planning consultant positions plus two rebuttal rounds: `planning/claude.md`, `planning/codex.md`.
- Live framework surfaces (see `## Grounding Anchors` and `## Doc/Code Tensions`).

## Findings

The synthesis-time grounding pass against live surfaces established the facts the merged plan rests on:

- Extensions are registry-resident at top-level `.claude/extensions/<id>/` (`extension.yaml` + `extension.md`), and the registry is currently empty - `.claude/extensions/README.md:31` states "The current folder intentionally contains no registry-resident definitions." Landing a real fixture makes that line false; it must be corrected in the same pass.
- There is **no composition runtime**. The effective sequence is a pure function over blueprint + registry + state, "derived when needed, never persisted" (`.claude/workflow/orchestrator/extension-composition.md`). The only executable proof surface is `bun run framework:verify`; the no/yes/resume walks are documented worked derivations, not an orchestrator run.
- The verify gates validate **references only** - `after_phase` must name a real, unique blueprint phase and contributed subroutines must resolve on disk; the gates never splice a sequence or merge a handoff (`.claude/hooks/tests/test-extension-verify-gates.ts`). The production-clean assertion (`production extension registry and blueprint attach points verify cleanly`) runs the gates against the real registry/blueprints with zero tolerance, so the fixture is held to that bar the moment it lands.
- The framework-owned non-client workspace `global` exists and holds only `manifest.yaml` + `blueprints/_template.md`; underscore-prefixed blueprints are skipped by gate discovery, so the proof blueprint must be a real non-underscore `.md` there.
- `test-verify` carries the subroutines `verify/render-coverage.md` and `verify/invariant-adherence.md` on disk; it is the lowest-rot, read-only skill choice for both the inserted phase and the downstream target.
- The `06s` fail corpus (`.claude/hooks/tests/fixtures/extension-verify-gates/`) already supplies one red mutation per check inside the tmp test tree; the red half is referenced, never duplicated into production.
- `reference-index.md` already indexes the extension schema, registry, composition runbook, `extensions.md`, the verify-gates test, and the existing fixture corpus (`:191,210,318,346,368,377`); index rows are added only for genuinely new files.

## Judge Synthesis

Both consultants converged after two rebuttal rounds; no hard fork survives. Weighed through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY) and host-codebase fit, the merged decision is:

- **Placement (Q1).** Real registry definition at `.claude/extensions/fixture-extension-proof/`; fixture blueprint as a new non-underscore `.md` under `.claude/workspaces/global/blueprints/`. Codex's initial dedicated `.claude/workspaces/fixture/` package is rejected: it copied a tmp-test-tree naming convention into production; reusing `global` achieves the same non-client quarantine with one file instead of a whole workspace package. Both consultants landed here in round 2.
- **Skill (Q2).** `test-verify` for both the inserted phase and the downstream target, citing the on-disk `verify/render-coverage` and `verify/invariant-adherence` subroutines. Rationale recorded in `extension.md` so the rot decision is durable. Uncontested.
- **Proof form (Q3).** Split executable from documented. Executable: `framework:verify` green via the production-clean assertion (green half) plus the existing `06s` fail fixtures (red half). Documented: the no/yes/resume effective-sequence walks recorded as a concrete worked derivation in `extension.md` - exact baseline phase list, the selected-id state, the derived yes-selection phase list, the target handoff's own subroutines followed by the contributed subroutine, the contributed input key, and the resume re-derivation from blueprint + state alone. No composition helper is shipped, because none exists in the runtime and `08s` owns any reusable derivation. The optional fixture-proof-scoped assertion is **not** authored by default (see decision gate below).
- **06s relationship (Q4).** Sit alongside; reference the `06s` red corpus, do not duplicate it into production.
- **Docs sweep (Q5).** One `extension` concept added to `framework-overview.md` and `concepts.md` (both linking `extensions.md` for depth, which stays the authoring contract); `reference-index.md` rows added only for the genuinely new files; `.claude/extensions/README.md:31` corrected once the definition lands. Codex caught a real defect in Claude's round-1 checklist (rows for already-indexed surfaces); conceded.
- **Id naming.** `fixture-extension-proof` - domain-neutral and `fixture-`-prefixed. Claude's `fixture-cms` is withdrawn: a CMS-named fixture would teach a second domain story inside the leaf whose docs moment is exactly one concept.

## Decision

Build one fixture pair - a real `fixture-extension-proof` extension in `.claude/extensions/` and one fixture blueprint in `.claude/workspaces/global/blueprints/` - on `test-verify` with on-disk subroutines. Prove green with `framework:verify` (production-clean assertion), reference the `06s` corpus as the red half, and record the no/yes/resume walks as a concrete worked derivation in `extension.md`. Sweep one `extension` concept into `framework-overview.md` and `concepts.md`, correct the stale empty-registry line, and add index rows for new files only. No runtime composition primitive is created here.

One decision gate is deferred to implementation (cheap, non-blocking; both sides bound it identically): whether to author an optional fixture-proof-scoped derivation assertion. Default is **no** - the production-clean assertion already supplies the executable green proof and a bespoke splice/merge assertion would re-encode the seven-step algorithm for marginal confidence. If authored, it must be non-exported, fixture-scoped (a note in `extension.md` or a narrow test beside `test-extension-verify-gates.ts`), and must not create a shared composition API, a persisted composed sequence, or a second runtime lane.

## Detailed Checklist

### Registry definition

- [ ] `.claude/extensions/fixture-extension-proof/extension.yaml` - schema-valid manifest: `id: fixture-extension-proof`, `version`, `description`, `activation_mode: insert-or-skip`, `nesting: forbidden`, one `phases[]` entry on `test-verify`, one `contributions[]` entry targeting the downstream phase with subroutine `verify/invariant-adherence` and a neutral input key (e.g. `fixture_evidence_path`).
- [ ] `.claude/extensions/fixture-extension-proof/extension.md` - `## Phase Contracts` `### Coverage` table (`produced_by`/`consumed_by`) covering the inserted phase boundary; the `test-verify` skill-choice rationale; and the worked no/yes/resume derivation.
- [ ] `id` equals the directory name and matches `^[a-z][a-z0-9-]*$` (`.claude/extensions/README.md`; `.claude/schemas/extension.schema.yaml`).

### Fixture blueprint

- [ ] New non-underscore `fixture-*` blueprint under `.claude/workspaces/global/blueprints/` with a tiny baseline sequence, one downstream `test-verify` phase owning `verify/render-coverage`, and one `extension_points[]` entry (`after_phase` naming a real baseline phase; `extension_ids: [fixture-extension-proof]`).
- [ ] The contribution's `target_phase` names that downstream phase; the merged handoff carries `[verify/render-coverage, verify/invariant-adherence]` plus the contributed input with no key collision.
- [ ] Both subroutines resolve on disk: `.claude/skills/test-verify/subroutines/verify/render-coverage.md` and `.../invariant-adherence.md`.
- [ ] Blueprint name is unambiguously `fixture-`-prefixed and non-underscore (underscore-prefix would void verification).

### Proof

- [ ] `bun run framework:verify` green with the fixture present; the `production ... verify cleanly` assertion passes.
- [ ] Red proof referenced, not duplicated: the existing `06s` fail fixtures (`fail-attach`, `fail-schema`, `fail-missing-doc`, `fail-contracts`, `fail-subroutine`), one per check.
- [ ] Worked derivation in `extension.md`: exact baseline phase list ("no" = baseline unchanged); selected-id state; derived "yes" phase list (inserted `test-verify` phase after `after_phase`); target handoff = own subroutines then contributed subroutine; contributed input key; resume re-derivation from blueprint + `selected_extension_ids` state across a simulated session boundary yielding the identical sequence.
- [ ] Decision gate: optional fixture-proof-scoped assertion - default not authored; if authored, non-exported and fixture-scoped only.

### Docs sweep

- [ ] One `extension` concept row in `framework-overview.md` (currently zero mentions), linking `extensions.md`.
- [ ] One `extension` glossary entry in `concepts.md` (currently zero mentions), linking `extensions.md`.
- [ ] `reference-index.md` rows for the genuinely new files only (`.claude/extensions/fixture-extension-proof/{extension.yaml,extension.md}`, the new `global/` fixture blueprint, any new proof artifact); existing rows touched only if a description goes stale.
- [ ] Correct `.claude/extensions/README.md:31` empty-registry line once the definition exists.
- [ ] Exactly one new concept name ("extension") across all docs; no second term; `extensions.md` not re-documented.

### Preservation / regression

- [ ] No live (non-fixture) blueprint edited.
- [ ] No runtime composition primitive, persisted composed sequence, or second runtime lane created.
- [ ] `06s` corpus left intact and self-contained in the tmp test tree.
- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts` and `bun run framework:verify` both pass.

## Acceptance Criteria

- [ ] Fixture extension definition is registry-resident at `.claude/extensions/fixture-extension-proof/` and schema-valid.
- [ ] Fixture blueprint under `global/blueprints/` declares one attach point offering the fixture extension; no live blueprint edited.
- [ ] "No" walk proof: effective sequence equals the baseline sequence.
- [ ] "Yes" walk proof: inserted phase present at the attach point; downstream handoff visibly carries the contributed subroutine and input.
- [ ] Resume proof: the same effective sequence reconstructs from blueprint plus state alone across a session boundary, recorded as a replayable worked derivation.
- [ ] `framework:verify` green on the fixture (production-clean assertion); red half referenced in the `06s` corpus, one per check.
- [ ] Docs gain exactly one new concept (extension) across `framework-overview.md` and `concepts.md`; `reference-index.md` rows exist for every genuinely new file; the stale empty-registry line is corrected.

## Constraints And Exclusions

Fixture only with no production extension; the mental model adds one concept named extension. No deeper docs restructuring - two concept surfaces plus index rows plus the README correction. No new mechanism behavior: anything the proof cannot demonstrate with the merged waves as-is is an integration finding routed to the owning leaf, not patched here. No runtime composition helper, shared composition API, or persisted composed sequence.

## Done Means

A real `fixture-extension-proof` extension and a `global/` fixture blueprint exist, `framework:verify` is green with the fixture and the `06s` corpus proves red per check, `extension.md` records the worked no/yes/resume derivation, and the docs carry exactly one new `extension` concept with the registry README corrected and index rows for new files.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/concepts.md`
- `.claude/docs/extensions.md`
- `.claude/extensions/README.md`
- `.claude/schemas/extension.schema.yaml`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/workspaces/global/manifest.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/tests/fixtures/extension-verify-gates/`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `.claude/extensions/README.md:31` ("The current folder intentionally contains no registry-resident definitions") is currently true but becomes false the moment this leaf lands `fixture-extension-proof`; the merged plan requires correcting it in the same pass (diverged-on-completion, tracked as a checklist item).
- No other tension observed during the planning synthesis grounding pass.

## Addendum Log

- 2026-06-10: Materialized from parent seed during series creation; Claude wrote its first independent planning position.
- 2026-06-15: Codex independent planning position written; both rebuttal rounds (round 1 and operator-requested round 2) completed on both consultant files.
- 2026-06-15: Planning synthesis. Merged both converged positions into one decision brief: real `fixture-extension-proof` registry definition + `global/` fixture blueprint on `test-verify`; `framework:verify` green with `06s` as the referenced red half; documented worked no/yes/resume derivation; one `extension` concept docs sweep with index rows for new files only and the README empty-registry line corrected. No hard fork remained; one cheap non-blocking implementation gate (optional fixture-scoped assertion, default off). Phase stays `P-synth` pending operator approval to begin implementation planning.
