# Position

Codex recommends treating this implementation as a dependency-ordered cutover, not as six loosely parallel edits. The planning decision is already specific enough to execute, but the current implementation brief is still a scaffold; the implementation synthesis should promote the synthesized planning checklist into a concrete execution contract with the lifecycle module first, then config, then skill prose, then docs and verification.

The root technical fact is that the module is the gatekeeper for every later edit. `writeIssuePhase` already performs a field-only transition, but `transitionSeriesLeaf` still accepts `renamedArtifactRepoPath`, parses the artifact basename, requires the physical prefix to equal the target phase, updates the `SERIES.md` State cell, and then calls `assertSeriesMatchesPhysical`. That assertion still requires physical prefix, `SERIES.md` State, and master `state.yaml` phase to agree. If any skill stops renaming before those functions are reshaped, the live bridge fails immediately. So Workstream A must be implemented and verified before the skill copies are changed.

The safest implementation shape is a single coordinated branch edit with clear internal checkpoints:

1. Reshape `issues/.scripts/lifecycle.ts` and both live `SERIES.md` indexes together.
2. Extend `issues/config.yaml` and its parser in the same commit-sized pass.
3. Fold the duplicate skill variants in both `~/.claude/skills` and `~/.codex/skills`.
4. Cut transition-write prose over to field-only state writes.
5. Refresh docs and run the full verification bundle.

That order keeps the executable law ahead of the prose that depends on it, and it reduces the chance of landing a mixed world where a skill says "no rename" while the module still requires one.

# Recommended Direction

Start with `issues/.scripts/lifecycle.ts` and make the final code accept only the new state-free series contract. I would not leave a permanent bilingual `SERIES.md` parser in place. The implementation can temporarily edit in an order that keeps local checks runnable, but the final module should have one canonical table shape and should reject stateful rows with a clear migration error. This matches the planning decision and prevents leaf 04 from inheriting a second undocumented format.

For the module pass:

- Replace `transitionSeriesLeaf(execRoot, config, series, leaf, to, renamedArtifactRepoPath)` with `transitionSeriesLeaf(execRoot, config, series, leaf, to)`.
- Preserve `isAllowedTransition`, contextual transition errors, and the post-write re-read assertion.
- Stop updating a `SERIES.md` State cell; the series master `state.yaml` is the only phase writer.
- Rework `parseSeriesRows` around the canonical stateless shape: `Order | Mode | Leaf | File`.
- Convert both live indexes in the same pass: `issues/issue-state-refactor/SERIES.md` and `issues/pr-blueprint-phasing/SERIES.md`.
- Rework `collectPhysicalArtifacts` to recognize both frozen prefixed artifacts and order-marker-only artifacts, resolving both to the clean leaf slug.
- Rework `assertSeriesMatchesPhysical` into a structural invariant: state record, row, and physical artifact agree on leaf identity and path, while phase comes only from `state.yaml`.
- Add `createIssueState` for initial issue creation, preserving the `{ slug, phase, created }` schema and refusing to overwrite an existing state file.
- Extend `runSelfTest` with the exact scenarios named by the planning brief, including stateful-row rejection.

Then add config grounding as a small typed schema change, not as stringly prose. `IssuesConfig` should gain a discriminated grounding value that is either the literal `none` or a mapping with at least one configured path-bearing field such as `index` or `docs`. Parse and validate it at the config boundary, then trust the parsed type downstream. The repo's `issues/config.yaml` should declare the framework grounding in the same edit that adds the parser field so no merged skill ever observes an undeclared required key.

For the skill fold, use the base lifecycle verb as the canonical body and move only the additive `tamdoma-*` grounding material into a config-gated section. Do this per verb in both trees, keeping the Claude and Codex copies behavior-equivalent:

- `seed-issue`
- `consult-issue`
- `implement-issue`
- `check-issue`
- `merge-issue`
- `explain-issue`

The `tamdoma-app-seed` skill should remain untouched because it is not one of the six lifecycle-verb pairs. The final count check should therefore count exactly twelve issue-verb skill folders across both trees, not twelve total skill folders.

For write cutover, update skill instructions after the module shape exists. Every durable transition should call the module writer and edit `state.yaml` or the series master `state.yaml` only. Existing legacy prefixes should stay where they are until leaf 04. Defense prose that still describes duplicate-state, name-sync, D3, D7, or NORMALIZE should remain textually present unless the specific line instructs a transition rename; the implementation should narrow those lines rather than deleting the defense concepts wholesale.

For docs, make the docs describe the new authority split instead of restoring old scattered material. `reference-index.md` should stop pointing at the absent `issue-series-structure.md`, keep `issues/.scripts/lifecycle.ts` and `issues/config.yaml` accurate, and record that `consult-issue` owns materialization templates while `lifecycle.ts` owns parser/writer law. `llm-context.md` should define "issue lifecycle phase" as state in `state.yaml`, not a filename prefix.

# Risks

1. **Module/prose order regression.** If skill prose stops renaming before `transitionSeriesLeaf` and `assertSeriesMatchesPhysical` are reshaped, series transitions fail by design. Mitigation: module and live index conversion first, then skill cutover.

2. **Only one live series converted.** The repo has two live master-state series: `issue-state-refactor` and `pr-blueprint-phasing`. `discoverSeriesStates` walks both. Converting only the active issue series leaves `--audit-bridge` red over the other. Mitigation: make both indexes part of Workstream A and verify both explicitly.

3. **Permanent format drift.** A final bilingual parser would make leaf 04 responsible for guessing which `SERIES.md` contract is real. Mitigation: allow implementation-order tolerance only locally if needed, but final code rejects stateful rows.

4. **Grounding becomes implicit again.** Replacing hardcoded `tamdoma-*` folders with auto-discovery would preserve the old hidden trigger instead of the planned explicit config. Mitigation: skills read `issues/config.yaml`; missing or malformed grounding fails loudly, and `grounding: none` is the only opt-out.

5. **Behavior lost during variant fold.** The Tamdoma variants contain behaviors beyond generic grounding text, especially implement reference-index row updates and merge drift audit. Mitigation: carry those into configured-index behavior before deleting folders.

6. **Scope bleed into leaf 04.** It will be tempting to strip prefixes while touching series paths. That is outside this leaf. Mitigation: final scans should prove names are frozen, not stripped.

7. **Weak TypeScript boundary.** `issues/.scripts/lifecycle.ts` is not covered by the hook typecheck project. Mitigation: keep types explicit, avoid `any`/untyped maps in new code, and rely on `bun issues/.scripts/lifecycle.ts --self-test` plus `--audit-bridge` as required checks.

# Simpler Alternative

The smallest viable execution is to implement only the module freeze and `SERIES.md` conversion first, then stop for review before touching global skills. That reduces blast radius, but it does not complete this leaf's acceptance criteria because the user asked for the write cutover and variant unification in one leaf.

I would use that smaller path only if implementation uncovers a blocking ambiguity in the lifecycle module. Otherwise the better path is the full ordered cutover, with module-first checkpoints inside the same implementation phase.

# Checklist

## Lifecycle Module And Live Series

- [ ] Update `IssuesConfig` only after deciding the exact `grounding` type shape; keep the existing four config keys unchanged.
- [ ] Replace the series transition signature with `transitionSeriesLeaf(execRoot, config, series, leaf, to)`.
- [ ] Preserve allowed-transition validation and contextual errors for illegal series transitions.
- [ ] Remove basename phase parsing and the renamed-artifact existence requirement from `transitionSeriesLeaf`.
- [ ] Write only the master `state.yaml` leaf phase during a series transition.
- [ ] Remove `updateSeriesRow` if no final caller remains.
- [ ] Replace `SeriesRow.state`, `stateIndex`, and State-cell handling with the stateless row shape.
- [ ] Make stateful `SERIES.md` rows fail loudly in final parsing.
- [ ] Convert `issues/issue-state-refactor/SERIES.md` to `Order | Mode | Leaf | File`.
- [ ] Convert `issues/pr-blueprint-phasing/SERIES.md` to the same canonical stateless shape.
- [ ] Teach artifact discovery to resolve frozen prefixed files and marker-only files to clean leaf slugs.
- [ ] Keep `createdForCurrentRepresentative` working for staged rename residue and marker-only artifacts.
- [ ] Rework `assertSeriesMatchesPhysical` to compare row, physical artifact, and state record structurally by leaf slug and artifact path.
- [ ] Add `createIssueState` for first-write state creation with `{ slug, phase, created }`.
- [ ] Add self-test fixtures for rename-free series transition, marker-only artifact discovery, frozen-prefix artifact discovery, initial-state write, illegal transition rejection, and stateful-row rejection.

## Config Grounding

- [ ] Add the `grounding` config field as `none` or a strict path-bearing mapping.
- [ ] Validate the config once in `parseIssuesConfig`; downstream code should use the typed value.
- [ ] Update `issues/config.yaml` with this repo's framework grounding values in the same edit.
- [ ] Ensure `grounding: none` is a real opt-out, not an error or auto-discovery path.

## Skill Fold And Write Cutover

- [ ] Fold each base + `tamdoma-*` lifecycle verb into the base skill body in `~/.claude/skills`.
- [ ] Apply the same fold in `~/.codex/skills`.
- [ ] Preserve configured-index behavior for implement reference-index maintenance.
- [ ] Preserve configured-index behavior for merge drift audit.
- [ ] Delete only the twelve `tamdoma-*` lifecycle-verb folders.
- [ ] Leave `tamdoma-app-seed` intact.
- [ ] Remove transition rename instructions from the six lifecycle verbs in both trees.
- [ ] Update `seed-issue` to emit state-free `issues/<slug>.md`.
- [ ] Update `consult-issue` import/materialization to create slug-only roots, initial `state.yaml`, state-free `SERIES.md`, and marker-only leaf artifacts.
- [ ] Preserve defense wording unless the specific instruction requires a transition rename.

## Docs And Index

- [ ] Remove or replace the dangling `issue-series-structure.md` reference in `.claude/docs/reference-index.md`.
- [ ] Update the `issues/.scripts/lifecycle.ts` root artifact row for stateless series parsing and field-only writers.
- [ ] Update the `issues/config.yaml` row for grounding config.
- [ ] Add the lifecycle authority split in the existing Root Artifacts prose or adjacent row context.
- [ ] Refresh `.claude/docs/llm-context.md` with state-free naming, issue lifecycle phase, and config-grounded skills.

## Verification

- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Run `bun run framework:verify`.
- [ ] Scan for transition write instructions that still rename paths.
- [ ] Scan for hardcoded Tamdoma grounding blocks that bypass `issues/config.yaml`.
- [ ] Count exactly twelve lifecycle-verb skill folders across the two global trees.
- [ ] Diff the six Claude/Codex lifecycle skill pairs for behavior parity.
- [ ] Confirm no existing legacy prefix was stripped.
- [ ] Confirm no D3, D7, NORMALIZE, duplicate-state, issue-state-sync, or active-worktree defense was removed.
- [ ] Confirm no worktree relocation or `init-issues` precondition was added.

## Rebuttal Addendum

Claude's implementation position is directionally compatible with mine, and it improves the execution contract in three concrete places that should be carried into synthesis.

First, I accept Claude's correction that the module/config split is not a real green boundary. `parseIssuesConfig` lives in `issues/.scripts/lifecycle.ts`, and the self-test currently builds four-key fixture configs with no `grounding` key. Once `grounding` becomes mandatory, parser tightening, fixture updates, this repo's `issues/config.yaml`, the lifecycle freeze rework, and the two live `SERIES.md` conversions have to land as one keystone edit group. My "module first, then config" wording was meant as dependency order, but the implementation plan should spell this as one indivisible checkpoint, not two separately green workstreams.

Second, I accept Claude's `framework:verify` edge. `package.json` wires `docs:check-merge-recipe-coverage` to `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md`. Deleting those folders without repointing the checker to the merged `merge-issue/SKILL.md` copies will break the repo verification chain. The merge-skill fold must preserve the coverage markers scanned by `.claude/workflow/scripts/check-merge-recipe-coverage.ts` and repoint the package script in the same edit group that deletes `tamdoma-merge-issue`.

Third, I accept Claude's table-shape correction for `pr-blueprint-phasing`. The active `issue-state-refactor` table becomes canonical by dropping `State`; `pr-blueprint-phasing` needs a real reshape: drop `State`, add `Mode` from the existing marker in each path, rename its path column to the canonical `File`, and keep the currently prefixed paths frozen. Treating it as a simple State-column drop would leave the final parser with two stateless shapes, which contradicts the planning decision.

Where I would narrow Claude's position is the proposed optional wiring of `lifecycle.ts --self-test && --audit-bridge` into `framework:verify`. The planning brief preserves the leaf-02 boundary: verify-wired scripts may import `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as durable law/config, but must not source canonical live issue data. `--audit-bridge` enumerates live series under `issues/*/state.yaml` and validates their current physical materialization, so adding it to `framework:verify` would make the global verifier depend on mutable issue workspace state. Keep `--self-test` and `--audit-bridge` as explicit implementation gates for this leaf. If a future verifier wants lifecycle coverage inside `framework:verify`, it should be fixture-only and not read live `issues/`.

I also think Claude's `createSeriesState` suggestion is a good synthesis candidate, with a tight boundary. Series materialization does need to create a first master `state.yaml`; putting that in a small refuse-overwrite module writer would match `createIssueState` and make the state-free birth path testable. It should stay a first-write helper, not a generalized materializer or alternate transition path.

Net: synthesize toward Claude's four ordered edit groups as execution checkpoints, with two adjustments: describe them as atomic edit/checkpoint groups rather than literal commit requirements, and do not wire live `--audit-bridge` into `framework:verify`.

### Operator-Requested Deeper Round

Claude's rebuttal mostly strengthens the same merged implementation shape rather than creating a new fork. I accept four additional tightenings from it and would carry them directly into synthesis.

First, the `docs:check-merge-recipe-coverage` repair should be promoted from an accepted edge to a named gate inside the variant-merge checkpoint. The live `package.json` still points the checker at both `tamdoma-merge-issue/SKILL.md` files, and `.claude/workflow/scripts/check-merge-recipe-coverage.ts` scans literal recipe markers such as `audit-reference-index-drift.ts`, `SERIES.md`, `reconcile`, `-X theirs`, `OWNED`, `SHARED-REGISTRY`, and `SHARED-LOGIC`. The merged `merge-issue` prose must preserve those markers, and `package.json` must point at the merged `merge-issue/SKILL.md` copies in the same checkpoint that deletes `tamdoma-merge-issue`. Deferring this to a final verification bundle is avoidable churn.

Second, Claude is right to name the `pr-blueprint-phasing` conversion as a real reshape. The canonical final table is `Order | Mode | Leaf | File`; `issue-state-refactor` reaches that by dropping `State`, but `pr-blueprint-phasing` must drop `State`, add `Mode` from each existing `01p`/`02p` marker, rename `Issue Root` to `File`, and keep its frozen prefixed directory paths. The artifact collector also has to prove both frozen prefixed files and frozen prefixed directories, because the two live series do not use the same physical artifact kind.

Third, I accept Claude's correction on the grounding fixture coupling. I still think the implementation plan should speak in checkpoints rather than literal commits, but whichever packaging the implementer chooses, the moment `grounding` becomes mandatory the two in-module self-test config literals must gain the key alongside the parser and repo `issues/config.yaml`. Otherwise `bun issues/.scripts/lifecycle.ts --self-test` fails before testing the lifecycle work. This is a concrete checklist item, not a philosophical ordering preference.

Fourth, `createIssueState` should take `created` explicitly. At state-free birth there is no committed representative and no staged rename source, so `createdForCurrentRepresentative` cannot derive a timestamp. The first-write helper should remain pure and refuse overwrite; the caller supplies the timestamp. I would also include Claude's `createSeriesState(execRoot, series, leaves, created)` as the symmetric module helper for series-master birth, with the same narrow boundary: first write only, refuse overwrite, no transition behavior and no materialization policy.

The only point I continue to narrow is framework verification wiring. Claude's rebuttal keeps the `--self-test && --audit-bridge` addition soft, but I would still exclude live `--audit-bridge` from `framework:verify` because it enumerates mutable live issue data under `issues/*/state.yaml`, crossing the leaf-02 durable-artifact boundary. If synthesis wants extra hardening, the maximum safe version is fixture-only module coverage such as `--self-test`; the live bridge audit should remain an explicit leaf gate.

Net: the deeper round does not need an operator fork. The synthesis should merge Claude's concrete tightenings into the four checkpoint structure, retain the no-live-issue-data verification boundary, and describe checkpoints as execution gates rather than literal commits.

## Addendum Log

- 2026-05-31: Placeholder file created during `03-write-cutover-unify` planning-scaffold materialization. No Codex implementation position written yet (implementation phase not open).
- 2026-05-31: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repo grounding. Did not read Claude's implementation file. Recommended a module-first field-only cutover, strict final stateless `SERIES.md` parsing over both live series, config-grounded skill folding across both global trees, and verification that proves no transition rename, no prefix strip, and no defense removal.
- 2026-05-31: Codex implementation rebuttal addendum written against Claude's independent implementation position only. Accepted the keystone module/config atomicity, the `docs:check-merge-recipe-coverage` repoint requirement, and the `pr-blueprint-phasing` table reshape; narrowed the `framework:verify` proposal because `--audit-bridge` reads live issue data.
- 2026-05-31: Operator-requested deeper implementation rebuttal written after reading Claude's rebuttal addendum. Accepted the merge-coverage repair as an in-checkpoint gate, the `pr-blueprint-phasing` Mode-column reshape plus file/dir artifact distinction, the mandatory-grounding fixture update, explicit birth-time `created`, and a narrow `createSeriesState` helper; retained the objection to wiring live `--audit-bridge` into `framework:verify`.
