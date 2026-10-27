# Plan: call-phase-checkpoint

Bug: `journey-strategy-audit-call` in `journey-strategy-buildout` is `skill: manual` + `checkpoint: false`, so no gate ever arms for it (#393). Fix: flip the manifest to `checkpoint: true` and make `validateExtensionManifest` refuse the manual + non-checkpoint combination for every manifest, shipped or hand-authored.

## Decisions

- **D1** `.claude/extensions/journey-strategy-buildout/extension.yaml`: `journey-strategy-audit-call` `checkpoint: false` → `checkpoint: true`. `actor: system` and `invokes_blueprint: strategy/journey-strategy-audit` unchanged, matching `seo-audit-call` in `website/national-brand-website`.
- **D2** `extension-registry.ts` `validateExtensionManifest`: after the existing schema loops, one pass over `raw.phases` (when an array): an item whose `skill` is a string and `skill.toLowerCase() === 'manual'` and whose `checkpoint === false` produces one finding via `finding(root, extensionId, manifestPath, `phases[${i}].checkpoint`, `skill "manual" requires checkpoint: true on phase "${name-or-unknown}"`)`. Design open-Q answered: `phaseIdentity` in `phase-actor.ts` lowercases `skill`, so `skill: Manual` is caught by the same normalization. Design open-Q answered: `validateRule` is strictly per-field (no cross-field form), so the rule lives in the validator, not `extension.schema.yaml`. Absent `checkpoint` keeps its required-field finding; non-boolean keeps `validateBooleanRule`'s; the new rule fires only on literal `false`, so nothing is reported twice.
- **D3** Entry-arm test (criterion 1a): in `manual-phase-close.test.ts`, seed `website` at `info-gathering-research` with `selected_extension_ids: [journey-strategy-buildout]`, then `completeWorkerPhase` with `skill: 'write-research-voc'` — the real production path through `checkedProgression`'s advance+arm tail. Assert `wsPhase` lands on `journey-strategy-audit-call`, gate `phase`/`skill: 'manual'`/`status: 'awaiting_user'`, `phaseIndex` = research index + 1 (the composed insertion index). Fixture needs `['skills', 'write-research-voc']` added to the temp-root copy list (default route resolves to entries `discovery/gather-quotes`, `finalize/save-research`, neither declaring `outputs_written`, so verification contributes no obligations); `seedWorkspaceAt` gains an optional `extensionIds` param.
- **D4** Reconcile-arm test (criterion 1b): same file; sentinel `workspace: website` + `blueprint_call: null`; seed at `journey-strategy-audit-call` (index researchIdx+1) with the extension selected and no gate; drive `reconcileChecked` inside `withProgression`; assert `realigned`, `armed === 'journey-strategy-audit-call'`, and the armed gate. `reconcileChecked` and `ReconcilePhaseResult` join the hook-state imports.
- **D5** Validator/selection tests (criterion 2): in `extension-verify-gates.test.ts` on `mkdtemp` roots with the schema copied (existing pattern): planted `skill: manual` + `checkpoint: false` manifest → finding `phases[0].checkpoint` naming the phase, extension absent from `extensions`; same root through `composeEffectivePhases` → `invalid-selection` `reason: 'invalid-manifest'` carrying that finding; `skill: Manual` also fires (normalization); `checkpoint: true` → no checkpoint finding and the extension registers; absent `checkpoint` → only `required field is missing`, `checkpoint: "yes"` → only `must be true or false`. `composeEffectivePhases` joins the imports.
- **D6** Criterion 3 is already proven: `extension-verify-gates.test.ts`'s `production extension registry and blueprint attach points verify cleanly` runs `collectExtensionVerifyFindings(process.cwd())`, which reads the real `.claude/extensions` — never a copied list. No new test.
- **D7** Criterion 4: `intent-normalization.md` step-2 `checkpoint` row states a `skill: manual` inserted phase carries `checkpoint: true`; Validation checklist gains the same line. No writer/checker agreement test: the doc carries no executable copy (design). Proof is direct review of the field table and checklist, not a prose test — see Implementation notes.
- **D8** Fixture corrections: `blueprint-call-refs.test.ts` `ext-local-call` (same-package refusal asserts extension phases compose; `checkpoint: false` would now record `parse_failed` instead of `same_package`) → `checkpoint: true`; `user-phase-gate.test.ts` `test-shift-ext` `inserted-phase` (asserts index shift, independent of checkpoint) → `checkpoint: true`. Grep audit: no other `extension.yaml` fixture uses `skill: manual` (`context-paging-walk`, `extension-selection-flow`, `gate-input-sources`, `inject-context`, `phase-actor` manifests are non-manual or in-memory; blueprint `skill: manual` phases are out of scope by design).
- **D9** Unchanged per design: `resolvePhaseActor`, `manual-gate-entry.test.ts`'s non-checkpoint case, `checkedProgression`, the blueprint-call return path, `blueprint-checkpoint-cadence` (blueprints keep their own cadence guard), `extension.schema.yaml` types, `posttool-core` verification skip for `manual` skills.

Brief vs design: no conflicts found.

## Read-first

- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/hooks/infrastructure/extension-registry.ts` — `validateExtensionManifest`, `validateArrayItems`, `finding`, `readExtensionRegistry`
- `.claude/hooks/infrastructure/phase-actor.ts` — `phaseIdentity`, `composeEffectivePhases`, `selectionFailures`, `formatInvalidSelection`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `armManualCheckpointGateForPhase`, `reconcileChecked`, `resolveGateTransition`, `enterBlueprintChecked`
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` (advance+arm tail)
- `.claude/hooks/tests/manual-phase-close.test.ts` — `completeWorkerPhase`, `seedWorkspaceAt`, sentinel/seeding harness
- `.claude/hooks/tests/extension-verify-gates.test.ts` — temp-root + schema-copy pattern, `collectExtensionVerifyFindings`
- `.claude/hooks/tests/blueprint-call-refs.test.ts`, `.claude/hooks/tests/user-phase-gate.test.ts` — fixtures to correct
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — the analogous blueprint rule (context, untouched)
- `.claude/skills/meta-create-extension/subroutines/analysis/intent-normalization.md`
- `.claude/schemas/extension.schema.yaml` — confirms no cross-field form
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `seo-audit-call` shape, `extension_points`

## Interfaces

- `validateExtensionManifest(raw, root, manifestPath, extensionId, schema?)` — signature unchanged; new findings carry the existing `ExtensionRegistryFinding` shape.
- `armManualCheckpointGateForPhase(state, blueprint, entered, index, enteredAt)` — arms only `skill === 'manual' && checkpoint === true`; already shared by advancement (`checkedProgression`, `advance-phase`), blueprint entry, gate transition, and reconcile.
- `composeEffectivePhases({blueprint, baselinePhases, extensionPoints, selectedExtensionIds, registry})` — `invalid-selection`/`invalid-manifest` path unchanged; `selected_extension_ids` reaches composition through `WorkspaceStateSnapshot.selectedExtensionIds` (design open-Q answered).

## Checklist by wave

### Wave 1 — red-first tests (owns test files only; commits before product code)

- U1: `manual-phase-close.test.ts` — copy `write-research-voc` into the temp root; `seedWorkspaceAt` gains `extensionIds`; add the two C9 tests (entry arm, reconcile arm). `blueprint-call-refs.test.ts` `ext-local-call` → `checkpoint: true` (same_package case stays valid post-rule). `user-phase-gate.test.ts` `test-shift-ext` → `checkpoint: true` (index-shift case stays valid post-rule). `extension-verify-gates.test.ts` — add the `manual-checkpoint:` validator/selection/doc tests and the `composeEffectivePhases` import.

### Wave 2 — product (owns product files; lands after Wave 1 red is recorded)

- U1: `extension.yaml` flip (D1); `extension-registry.ts` rule (D2); `intent-normalization.md` (D7).

Serial-solo: every wave holds exactly one unit — under implement-issue's rule, A implements the plan itself with no workers.

Affected agent/human docs: `intent-normalization.md` (rule line added). No other doc changes.

## Criterion → proof

- **C1** (entry arms gate; reconcile arms gate): the two new C9 tests in `manual-phase-close.test.ts`. Observation: `getCheckpointGate()` and workspace `state.md` after `completeWorkerPhase`/`reconcileChecked` — the real boundary where the operator's close path is created. Product failure caught: a manual call phase with no armed gate leaves every walk stalled (#393). Command: `bun test --test-name-pattern 'journey-strategy-audit-call' ./.claude/hooks/tests/manual-phase-close.test.ts` (minutes). Rerun trigger: changes to the manifest checkpoint, the arm predicate, `reconcileChecked`, or phase composition. Red recording: below.
- **C2** (finding names phase, extension excluded, `invalid-manifest` refusal; `checkpoint: true` clean): new `manual-checkpoint:` tests in `extension-verify-gates.test.ts`, including the planted-manifest deliberate break and the `skill: Manual` normalization case. Observation: `ExtensionRegistryFinding`s, `result.extensions`, and `composeEffectivePhases` status on a temp root — the load-time refusal boundary. Command: `bun test --test-name-pattern 'manual-checkpoint' ./.claude/hooks/tests/extension-verify-gates.test.ts` (seconds). Rerun trigger: changes to `validateExtensionManifest`, `selectionFailures`, or schema phase fields. Red recording: below.
- **C3** (every shipped manifest loads clean): existing `production extension registry and blueprint attach points verify cleanly` reads the real `.claude/extensions`. Command: `bun test --test-name-pattern 'production extension registry' ./.claude/hooks/tests/extension-verify-gates.test.ts` (seconds). This test is green today and must stay green after the rule lands — it proves no shipped manifest trips the new rule. Rerun trigger: any shipped `extension.yaml` edit.
- **C4** (writer states the rule): direct review of `intent-normalization.md`'s field table and Validation checklist — the rule text must state that a `skill: manual` inserted phase carries `checkpoint: true`. No command; a prose-substring test is rejected evidence (see Implementation notes).

No model runs, no browser, no outside calls; no restart boundaries needed. No new proof machinery: all commands are `bun test` on the leaf branch.

## Implementation notes

- 2026-10-25: B review F1 — check-issue rejects tests of prose wording except literal executable commands, numbers or fixed references. The `manual-checkpoint:` doc test's two `includes` assertions do not prove the writer states the rule (forbidding text would also satisfy them) and over-constrain wording. The doc test is removed; C4's proof is direct review of `intent-normalization.md`'s field table and checklist, whose text the reviewer confirms states the rule.

## Red-run records

- **C1** (`check c1-entry-reconcile-arm: 1`, log `implementation/check-c1-entry-reconcile-arm-1792918447124-38733.log`): C9a fails with `journey-strategy-audit-call gate armed on entry` Received `null` — the progression advanced to the phase but armed no gate; C9b fails with `Expected: "realigned", Received: "noop"` — reconcile arms nothing.
- **C2/C4** (`check c2-c4-validator-doc: 1`, log `implementation/check-c2-c4-validator-doc-1792918449222-39019.log`): validator test fails `expected phases[0].checkpoint finding, got []`; selection test fails `Expected: "invalid-selection", Received: "resolved"`; `skill: Manual` normalization test fails `expected Manual-normalized finding, got []`; C4 doc test fails `writer rule names the manual skill condition` (no `skill: manual` in the instructions). The `checkpoint: true` and absent/non-boolean tests pass already — they pin the registry-stays-clean and no-double-report invariants.
