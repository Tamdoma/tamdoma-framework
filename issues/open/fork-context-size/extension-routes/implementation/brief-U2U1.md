# Sub-brief U2+U1 — Validator rejects `subroutines` + tests/fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/extension-routes-u2` (you run inside it; paths below are relative to it). Lane already carries wave 1: shipped `extension.yaml` files are `subroutines`-free and `route:`-named; docs are rewritten. This unit lands atomically: new rejection + the fixture/test rewrite that exercises it.

## 1. Goal

Plan decisions D1, D2, D6, D7 (implementation note merges U1+U2). The extension validator rejects `subroutines` on contributions and inserted phases, naming extension, phase and key; obsolete contribution-merge expectations are deleted; the shipped tree still verifies green.

## 2. Numbered acceptance criteria

1. `extension.schema.yaml` declares `subroutines: {reject: true, required: false}` under `phases.item_fields` and `contributions.item_fields`; the old `contributions.item_fields.subroutines` block (~:102-108) is gone.
2. `ExtensionSchemaFieldRules` gains `reject?: boolean`; `validateArrayItems` emits a finding when an item carries a rejected key, with `field` = `phases[<i>].subroutines` / `contributions[<i>].subroutines` and `reason` naming the key and the item's `name`/`target_phase` when a string (e.g. `key "subroutines" is not allowed on phase "quality-prep"` / `…on contribution target_phase "build"`). Check runs inside the `isRecord(item)` branch so a present value of any type trips it.
3. `ExtensionContribution.subroutines` (:47) and `coerceContribution`'s `subroutines: stringArray(raw.subroutines)` (:307) are removed.
4. `extension-verify-gates.test.ts`: `BlueprintPhase.subroutines` + its `readBlueprint` mapping removed; `contributionSubroutineFindings` drops the subroutine-existence loop keeping only the `target_phase` existence check (rename to `contributionTargetFindings`); `mergeConflictFindings` drops `subroutineOwners` and the duplicate-contribution-subroutine block (~:334-361); the three `fail-merge-subroutine-*` tests deleted; the `fail-subroutine` test loses its contribution-subroutine assertions.
5. Fixtures: `pass`, `pass-input-dedupe`, `fail-merge-input-{ext,phase,self}` manifests drop phase `subroutines:` keys (they would now be schema-rejected and mask the fixture's real failure); `fail-subroutine` keeps `route: missing-phase-route` and drops the contribution `subroutines`; the three `fail-merge-subroutine-*` trees deleted; new `fail-subroutines-key` fixture (extension.yaml + extension.md, one phase with `subroutines:`, one contribution with `subroutines:`) exists.
6. New assertions: `fail-subroutines-key` produces exactly two `extension-schema` findings, fields `phases[0].subroutines` and `contributions[0].subroutines`, reasons naming the key and phase/target; `fail-subroutine` still produces the `phases[0].route` subroutine-check finding.
7. `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` passes, including the production-registry test (shipped manifests are clean because wave 1 landed).
8. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/extension-registry.ts` — schema rules interface (:8-21), `validateRule` (:233), `validateArrayItems` (:178-208), `validateExtensionManifest` (:256-278), `ExtensionContribution` (:45-48), `coerceContribution` (:305-309). Pattern to copy: existing `finding()` call sites and how `field` paths are built (`${fieldPath}[${index}].${itemField}`).
- `.claude/schemas/extension.schema.yaml` — `phases.item_fields` ends at `invokes_blueprint` (~:90); `contributions.item_fields` has `subroutines` at :102-108.
- `.claude/hooks/tests/extension-verify-gates.test.ts` — `BlueprintPhase` (:12-16), `readBlueprint` phase mapping (:96-105), `phaseSubroutineFindings` (:241, keep), `contributionSubroutineFindings` (:264-307), `mergeConflictFindings` (:309-386), `collectExtensionVerifyFindings` (:393-410), failing-fixture test style (~:480-545).
- `.claude/hooks/tests/fixtures/extension-verify-gates/` — copy the `pass` tree shape for `fail-subroutines-key` (extension.yaml + extension.md only is enough; no blueprint/workspace needed since schema findings fire before blueprint checks).
- `.claude/hooks/infrastructure/skill-registry.ts` — only if an unused-import question arises; `resolveSubroutinePath`/`subroutineFileExists` imports may become unused in the test file and must go.
- `ponytail.md`: delete over rewrite; do not port the deleted checks.

## 4. Change list and needed interfaces

- `extension-registry.ts`: `reject?: boolean` on `ExtensionSchemaFieldRules`; in `validateArrayItems`' `item_fields` loop, before `validateRule`, emit `finding(root, extensionId, filePath, \`${fieldPath}[${index}].${itemField}\`, reason)` when `itemRules.reject === true && item[itemField] !== undefined`; reason format: `key "<itemField>" is not allowed` + ` on phase "<item.name>"` when `typeof item.name === 'string'`, else ` on contribution target_phase "<item.target_phase>"` when `typeof item.target_phase === 'string'`. Keep `required: false` in the schema so the absent case emits nothing.
- `extension.schema.yaml`: replace `contributions.item_fields.subroutines` with `subroutines: {reject: true, required: false, description: "Removed: contributions carry target_phase and inputs only."}`; add the same entry under `phases.item_fields` (description: "Removed: inserted phases name route: instead.").
- `extension-verify-gates.test.ts` per criterion 4; new `fail-subroutines-key` test per criterion 6; `hasCheck(findings,'merge-conflict')` assertions for the three deleted tests are removed with them.
- Fixture rewrites: each `quality-audit`/`quality-extra` `extension.yaml` in `pass`, `pass-input-dedupe`, `fail-merge-input-{ext,phase,self}` loses its phase `subroutines:` block (keep `route:` where present, keep `contributions.inputs`); `fail-subroutine/.claude/extensions/quality-audit/extension.yaml` keeps `route: missing-phase-route`, drops the contribution `subroutines` (its contribution may carry inputs or be `[]` — verify the fixture's `subroutine`-check assertions still hold).
- New fixture `fail-subroutines-key/.claude/extensions/quality-audit/extension.yaml`: valid manifest shape (id/version/description/activation_mode/nesting/phases/contributions) with `phases[0]` carrying `subroutines: [validation/x]` and `contributions[0]` carrying `target_phase: build` + `subroutines: [validation/x]`; plus a minimal `extension.md` containing `## Phase Contracts` + `### Coverage` table if the runner requires it (check `fail-schema`/`fail-contracts` fixture for the minimal acceptable doc — `fail-missing-doc` shows what happens without one).

Prerequisites landed: wave 1 (shipped manifests + docs). Owned paths: `extension-registry.ts`, `extension.schema.yaml`, `extension-verify-gates.test.ts`, `fixtures/extension-verify-gates/**`. Shared test resource: the test file itself is why this is one unit. Consumed output: wave-1 manifest/doc state.

## 5. Do-not, reasons and exceptions

- Do not touch `phaseSubroutineFindings` or the `phases[i].route` finding logic — unknown-route checks are still live behavior.
- Do not port the deleted `phase.subroutines` merge-dup check elsewhere — the design says delete, not port; production blueprints carry no `subroutines:` field.
- Do not touch `handoff-resolver.ts`, `validate-handoff-schema.ts`, `inject-context.ts`, `phase-actor.ts` — handoff-level `subroutines` rejection already exists (`handoff-subroutines-removed`, `inputs-subroutines-removed`); extension scope only.
- Do not touch shipped `.claude/extensions/**`, SKILL.md routes, or docs — wave 1 landed them; a manifest edit here collides.
- Do not weaken the `production extension registry` test or any surviving fixture assertion — green means green.
- Return a mismatch with evidence instead of changing scope/interface; exception is a revised brief from A.

Restated: confined to the two source files, one test file, and the fixture tree; no porting, no unrelated edits.

## 6. Ordered steps

1. Write the `fail-subroutines-key` fixture + its test assertions first (red under old code: schema check `extension-schema` findings absent today since `subroutines` silently passes — actually it produces 0 findings today, so the test is red).
2. Add `reject?: boolean` + the `validateArrayItems` check in `extension-registry.ts`; update `extension.schema.yaml`.
3. Remove `ExtensionContribution.subroutines` + `coerceContribution` line.
4. Rewrite the test file per criterion 4; rewrite the five fixture manifests; delete the three `fail-merge-subroutine-*` trees.
5. Run `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` — all green.
6. Run the commands (section 7).
7. Commit; message: `feat(extensions): reject subroutines in phases and contributions` ending with `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts removed obsolete contribution-merge expectations per leaf design (contribution subroutines rejected upstream, duplicate check deleted not ported); added fail-subroutines-key assertions`.

Advisory size: ~10 files (2 source + 1 test + ~7 fixture paths incl. deletions), under 50 turns.

## 7. Commands

Run in this worktree:

```
bun test ./.claude/hooks/tests/extension-verify-gates.test.ts
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold, the commit exists with the `Test-Change:` trailer, and `git status` is clean. Report: commit ID, test counts, the `fail-subroutines-key` findings output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
