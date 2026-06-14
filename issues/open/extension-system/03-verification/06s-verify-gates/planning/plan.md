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
- (c) an extension-internal phase boundary not covered by its `extension.md` `## Phase Contracts` table;
- (d) a contribution or extension phase referencing a subroutine that does not exist on disk under the resolved target skill.

All four pass on well-formed fixture-shaped definitions.

## Scope Of The Leaf

- A new extension-aware verifier hosting checks (a), (b), (c), and (d), wired into `bun run framework:verify` through the existing `hooks:verify -> hooks:selftest` lane - the same lane the browser-pack reference checks already use. The contract-coverage engine that check (c) needs is reused from `contracts-verify.ts`, not re-implemented.
- An extension-registry infrastructure helper that enumerates and schema-validates registry definitions, returning structured errors.
- A one-line ratification of `extension.md`'s `## Phase Contracts` section as a machine-read surface in `.claude/extensions/README.md` and `.claude/docs/extensions.md`, in the same change (see Doc/Code Tensions).
- Failure fixtures: a pass case plus at least one mutated fail case per check, self-contained and miniature, under the same fixture convention the browser-pack reference tests use.
- Regression coverage: the existing `contracts-verify.ts` test lane must cover any coverage-engine refactor in the same change, and the new verifier ships its own test.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 8: exactly these four checks, all blocking from day one.
- Decision 5: check (d) enforces skill-owned, extension-referenced subroutines existing on disk - the verification half of "no runtime mutation of skills".
- Decision 2: check (a) enforces the registry id-resolution rule (folder name / manifest id / referenced id agreement) the contracts wave documented.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the schema file check (b) validates against and the registry layout check (a) resolves into (`.claude/schemas/extension.schema.yaml`).
- Consumes from `02p-blueprint-attach-fields`: the attach declaration fields check (a) reads (`extension_points[].after_phase`, `extension_points[].extension_ids`).
- Consumes from `05p-walk-composition`: the composition semantics check (c) encodes - which phase boundaries an inserted bundle creates and therefore which Phase Contracts rows must exist.
- Provides to `07s-fixture-extension`: the gates the fixture's green/red proof runs against; this leaf's miniature fixtures cannot depend on 07s.
- Provides to `08s-meta-create-extension`: the acceptance bar the authoring skill's output must pass unedited.

## Inputs Reviewed

- Both consultant independent positions, both rebuttal addendums, and the operator-requested second rebuttal round (`planning/claude.md`, `planning/codex.md`).
- Live verification surfaces confirmed this phase: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/schemas/extension.schema.yaml`, `.claude/schemas/blueprint.schema.yaml`, `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/workflow/orchestrator/extension-composition.md`, `.claude/extensions/README.md`, `package.json`.
- Parent seed `issues/open/extension-system.md` and the 2026-06-10 operator-locked decisions.

## Findings

- The Phase Contracts coverage engine is reusable, not blueprint-locked. `contracts-verify.ts` already separates the parse from the source: `findPhaseContractsSection` and `parseTable` operate on any markdown, and the row-level checks (`checkUnknownPhases`, `checkUnclassifiedPhases`, `checkBlockingRows`, `checkDuplicateFailureCodes`) consume a `phaseNames: Set<string>` plus parsed rows. Only `readPhaseInfo` (frontmatter) and `discoverBlueprints` are blueprint-specific (`.claude/workflow/scripts/contracts-verify.ts`). Check (c) can supply the extension's phase-name set from `extension.yaml phases[]` and the `## Phase Contracts` body from `extension.md`, reusing the same engine - no second table dialect.
- The host-codebase precedent for (a)/(b)/(d) is the hook-test reference-integrity lane, not a new `workflow/scripts` entry. Browser-pack schema and reference checks run as `.claude/hooks/tests/test-*.ts` production checks reached by `framework:verify` through `hooks:verify -> hooks:selftest`. Extension attach/reference/subroutine checks are the same shape, so they belong beside that precedent.
- The subroutine resolver already exists. `resolveSubroutinePath(skillName, subroutineId)` and `subroutineFileExists(skillName, subroutineId)` map a `(skill, partition/name)` pair to `.claude/skills/<skill>/subroutines/<partition>/<name>.md` (`.claude/hooks/infrastructure/subroutine-registry.ts`). Check (d) reuses these directly.
- A subroutine reference's on-disk path depends on the resolved target skill, not the manifest alone. A `contributions[].subroutines` entry resolves against the *blueprint target phase's* `skill`; an extension's own `phases[].subroutines` entry resolves against *that manifest phase's* `skill`. Both are in scope for "downstream subroutine existence" (`.claude/schemas/extension.schema.yaml`).
- One phase boundary is owned by no authored document. An extension's terminal inserted phase meets the resumed blueprint phase only in the runtime-composed sequence, which is derived and never persisted (`.claude/workflow/orchestrator/extension-composition.md`, Effective Sequence Derivation). Neither `extension.md` nor the blueprint table can author a row for that seam. Check (c) must scope its coverage demand to extension-internal boundaries and explicitly exclude the composed seam.
- Production enumeration is vacuous on day one. The registry is intentionally empty and no blueprint declares `extension_points[]` yet (`.claude/extensions/README.md`, Verification). The self-contained unit-fixture corpus is the day-one proof; production enumeration becomes load-bearing only after `07s-fixture-extension`.
- The blueprint schema delegates a precise check set to `framework:verify`. Check (a) must encode all of it: id-pattern, registry resolution, `after_phase` existence, duplicate `after_phase`, and non-empty `extension_ids` (`.claude/schemas/blueprint.schema.yaml`, `extension_points`).

## Judge Synthesis

Both consultants converged through two rebuttal rounds. The split is settled: checks (a), (b), and (d) live in a dedicated extension-aware verifier on the hook-test lane, and check (c) reuses the `contracts-verify.ts` Phase Contracts coverage engine. The five planning questions resolve as follows.

1. Script ownership (Open Question 1). Resolved: one new hook-test verifier hosts all four checks, with check (c) calling a shared coverage engine extracted from `contracts-verify.ts`. Claude's independent position framed (a)/(b)/(d) as a standalone `workflow/scripts/verify-extensions.ts`; Claude conceded Codex's hook-test placement in rebuttal because the browser-pack reference checks already establish that lane. Hosting check (c) in the same verifier (rather than inside `contracts-verify.ts`) keeps all extension enumeration in one place and honors Codex's own top risk - that folding extension logic into `contracts-verify.ts` turns it into a mixed-purpose verifier. The reuse requirement is satisfied by extracting the coverage engine, not by duplicating it.

2. Check (c) source of truth (Open Question 2). Resolved, with operator ratification at approval: extension Phase Contracts rows are authored in `extension.md`'s `## Phase Contracts` section, validated against the phase-name set from `extension.yaml phases[]`. Both consultants landed here on the blueprint prose-doc precedent (blueprints carry their contract table in the blueprint markdown). This promotes `extension.md` from "rationale doc" to a machine-read contract surface - a real role change recorded in Doc/Code Tensions and ratified by a one-line docs update in the same change. Check (c) demands rows only for extension-internal phase boundaries and explicitly excludes the runtime-composed extension-terminal-to-resumed-blueprint seam, which no authored document owns.

3. Check (d) resolution rule (Open Question 3). Resolved: reuse `resolveSubroutinePath` / `subroutineFileExists`. Validate `contributions[].subroutines` against each attaching blueprint's `target_phase` skill (a per-blueprint loop, since one extension can attach to several blueprints) and `phases[].subroutines` against that manifest phase's own skill. This is the merge of Claude's "phase-level subroutines too" addition and Codex's "resolve through the target phase skill" point; each conceded the other's half in rebuttal.

4. Fixture corpus shape (Open Question 4). Resolved: a self-contained miniature corpus - one well-formed pass definition plus one mutated fail definition per check - under the same fixture convention the browser-pack reference tests use, never sourcing live `issues/open/` data. The corpus is the day-one acceptance proof; production enumeration runs but passes vacuously until `07s` lands a real fixture, and the plan states that explicitly rather than presenting the two as co-equal evidence.

5. Failure-message contract (Open Question 5). Resolved: adopt Codex's explicit four-part finding contract (attach-point, schema, Phase Contracts, subroutine), each naming file, field, and extension id, with subroutine findings additionally naming the blueprint, target phase, target skill, and resolved missing path so an operator debugging a skill refactor is pointed at the extension, not just the missing file.

Check (a)'s enumeration is the merged superset: id-pattern, registry directory plus manifest-id plus directory-name agreement, `after_phase` existence in the declaring blueprint, no duplicate `after_phase`, and non-empty `extension_ids`. Codex conceded the duplicate-`after_phase` and empty-`extension_ids` additions in rebuttal as schema-delegated, not scope creep.

The only residual runtime-merge checks the composition runbook lists - duplicate final `subroutines` after contribution merge and contributed `inputs` key collisions - are enforced at handoff drafting, not as static manifest checks, and stay out of this static-gate leaf per Decision 8's four-check boundary. The plan records that mapping so the boundary is not read as a coverage gap.

## Decision

Build one extension-aware verifier on the hook-test lane that runs all four checks and blocks from day one, reusing the existing subroutine resolver and the existing Phase Contracts coverage engine.

Module shape:

- `.claude/hooks/infrastructure/extension-registry.ts` (new): enumerate `.claude/extensions/<id>/`, require `extension.yaml` + `extension.md`, parse and schema-validate the manifest, and return structured errors (`extension_id`, `file`, `field`, reason). No string printing from helper code.
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (new): the coverage engine extracted from `contracts-verify.ts` - given a `phaseNames` set, a markdown body containing `## Phase Contracts`, and a source path, return the same `CoverageFinding[]`. `contracts-verify.ts` is refactored to consume it for blueprints with its blueprint behavior unchanged. Default placement is shared infrastructure (both `contracts-verify.ts` and the extension verifier already depend on `hooks/infrastructure`); if extraction proves to destabilize blueprint coverage during implementation, fall back to exporting the engine from `contracts-verify.ts` and importing it - the non-negotiable is one parser, not two.
- `.claude/hooks/tests/test-extension-verify-gates.ts` (new): runs checks (a), (b), (c), (d) over the unit-fixture corpus and over live registry/blueprint enumeration, wired into `hooks:selftest`.
- `.claude/workflow/scripts/contracts-verify.ts` (modify): consume the extracted engine; no behavior change to blueprint coverage.
- `.claude/hooks/tests/test-contracts-verify.ts` (modify): regression-cover the refactor in the same change.
- `.claude/extensions/README.md` and `.claude/docs/extensions.md` (modify): ratify `extension.md` `## Phase Contracts` as a required machine-read surface.

This decision is ready for approval. Approving it also ratifies promoting `extension.md` to a machine-read contract surface (Doc/Code Tensions, item 1); that is the one framework-shape consequence to confirm before implementation planning begins.

## Detailed Checklist

### Workstream A - Extension registry helper (`.claude/hooks/infrastructure/extension-registry.ts`)

- [ ] Enumerate `.claude/extensions/<id>/` directories; tolerate an empty registry without error.
- [ ] Reject a definition directory missing `extension.yaml`.
- [ ] Reject a definition directory missing `extension.md`.
- [ ] Parse `extension.yaml` with `js-yaml`.
- [ ] Validate the manifest against `.claude/schemas/extension.schema.yaml`: required fields (`id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`), enum values, and nested `phases`/`contributions` item shapes including the `^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$` subroutine pattern.
- [ ] Enforce directory name equals manifest `id` and id matches `^[a-z][a-z0-9-]*$`.
- [ ] Return structured errors (`extension_id`, `file`, `field`, reason); never print strings from helper code.

### Workstream B - Coverage engine extraction (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`)

- [ ] Extract a coverage primitive taking (`phaseNames: Set<string>`, markdown content, source path) and returning `CoverageFinding[]`, built from the existing `findPhaseContractsSection` / `parseTable` / row-check functions.
- [ ] Refactor `contracts-verify.ts` to call the extracted engine for blueprints; preserve its exact current blueprint findings and exit behavior.
- [ ] Add or extend `test-contracts-verify.ts` cases so the refactor is regression-proven (existing blueprint fixtures still produce identical findings).

### Workstream C - Extension verify-gates test (`.claude/hooks/tests/test-extension-verify-gates.ts`)

- [ ] Check (a) - attach-point id resolution. Encode all five delegated sub-checks: id-pattern, registry directory + manifest-id + directory-name agreement, `after_phase` exists in the declaring blueprint's `phases[]`, no duplicate `after_phase`, non-empty `extension_ids`.
- [ ] Check (b) - schema validity. Validate every registry `extension.yaml` via the Workstream A helper.
- [ ] Check (c) - Phase Contracts coverage. Build the phase-name set from `extension.yaml phases[]`, read `extension.md` `## Phase Contracts`, run the Workstream B engine. Scope coverage to extension-internal boundaries; do not demand a row for the runtime-composed extension-terminal-to-resumed-blueprint seam.
- [ ] Check (d) - subroutine existence. Resolve `contributions[].subroutines` against each attaching blueprint's `target_phase` skill (per-blueprint loop) and `phases[].subroutines` against that manifest phase's own skill, using `resolveSubroutinePath` / `subroutineFileExists`.
- [ ] Failure findings follow the four-part contract: attach-point (blueprint, `extension_points[index]`, `after_phase`/`extension_ids[index]`, extension id); schema (`extension.yaml`, field, extension/dir id); Phase Contracts (`extension.md`, row or missing section, extension id, referenced phase); subroutine (blueprint, target phase, target skill, extension id, `subroutines[index]`, resolved missing path).
- [ ] Wire the test into `hooks:selftest`; confirm whether the lane auto-discovers `test-*.ts` or needs an explicit registration entry, and register if required.

### Workstream D - Fixtures

- [ ] One well-formed pass corpus: a miniature blueprint + extension definition that all four checks accept.
- [ ] Fail fixture (a): unresolvable / duplicate / empty-list attach id case.
- [ ] Fail fixture (b): schema-invalid manifest.
- [ ] Fail fixture (c): an extension phase boundary with no `## Phase Contracts` row.
- [ ] Fail fixture (d): a contribution and a phase-level subroutine missing on disk under the resolved skill.
- [ ] Fixtures are self-contained and miniature, under the browser-pack test fixture convention; no live `issues/open/` data is read by any check or fixture.

### Workstream E - Docs ratification

- [ ] Update `.claude/extensions/README.md` so `extension.md` is described as carrying a required machine-read `## Phase Contracts` section, not rationale only.
- [ ] Update `.claude/docs/extensions.md` to match, pointing at the blueprint `## Phase Contracts` authoring discipline as the shared grammar.

### Preservation constraints

- [ ] `contracts-verify.ts` blueprint coverage output is byte-identical before and after the refactor.
- [ ] No advisory mode anywhere; every finding blocks.
- [ ] No runtime composition semantics change; no persisted composed-sequence state.
- [ ] No runtime mutation of skill folders.
- [ ] Runtime-merge checks (duplicate merged `subroutines`, contributed `inputs` key collisions) are documented as Decision-8 non-goals, not implemented here.

### Verification to run after implementation

- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts`
- [ ] `bun .claude/hooks/tests/test-contracts-verify.ts`
- [ ] `bun run contracts:verify`
- [ ] `bun run framework:verify`

## Acceptance Criteria

- [ ] All four checks run inside `bun run framework:verify` and block on failure.
- [ ] Each check has a fixture-proven fail case: unresolvable id, schema-invalid manifest, uncovered extension-internal phase boundary, missing on-disk subroutine.
- [ ] All four checks pass on fixture-shaped well-formed definitions.
- [ ] Check (a) encodes all five schema-delegated sub-checks.
- [ ] Check (c) reuses the extracted Phase Contracts coverage engine and excludes the runtime-composed seam from its coverage demand.
- [ ] Check (d) validates both contribution subroutines (per attaching blueprint target skill) and extension phase-level subroutines (per manifest phase skill).
- [ ] No live `issues/open/` data is consumed by any check or fixture.
- [ ] Failure findings name the offending file, field, and extension id, with the four-part contract honored.
- [ ] Existing verify behavior is regression-covered: blueprint coverage output is unchanged and the extension additions have test coverage in the same change.
- [ ] `extension.md`'s `## Phase Contracts` role is ratified in `README.md` and `docs/extensions.md` in the same change.

## Constraints And Exclusions

Blocking from day one per operator decision, no advisory mode, and no runtime hook changes beyond what the checks need. This leaf encodes semantics; it does not define them - any gap discovered in the composition rule routes back as a `05p` question, not an improvised rule inside a check. Runtime-merge-time checks belong to handoff drafting, not this static-gate leaf.

## Done Means

`framework:verify` blocks on any broken extension wiring - unresolvable attach id, schema-invalid manifest, uncovered extension-internal phase boundary, or missing on-disk subroutine - each with a named finding, proven by a self-contained fixture corpus, with blueprint coverage unchanged and `extension.md`'s contract role ratified in the docs.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/schemas/extension.schema.yaml`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/infrastructure/blueprint-resolution.ts`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/extensions/README.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

1. `extension.md` role promotion. `.claude/extensions/README.md` (line 15) documents `extension.md` as a rationale doc only, but check (c) reads its `## Phase Contracts` section as a machine-read contract surface. Resolution: ratify the promotion with a one-line docs update in `README.md` and `docs/extensions.md` in the same change; this is the one framework-shape consequence the operator confirms at approval.
2. Composed-seam ownership. The extension-terminal-to-resumed-blueprint phase boundary exists only in the runtime-derived sequence (`extension-composition.md`, Effective Sequence Derivation) and is authored by no single document. Resolution: check (c) scopes coverage to extension-internal boundaries and explicitly excludes this seam, rather than demanding a row no file may author.

## Addendum Log

- 2026-06-10: Materialized from parent seed `issues/open/extension-system.md` during series materialization.
- 2026-06-14: Claude and Codex independent planning positions and one rebuttal round each completed; operator ran an additional rebuttal-of-rebuttal round (`planning/claude.md`).
- 2026-06-14: Planning synthesis - resolved all five Open Questions, set the one-verifier + reused-coverage-engine shape, recorded the `extension.md` role-promotion tension for operator ratification at approval, and rewrote this brief as the merged decision.
