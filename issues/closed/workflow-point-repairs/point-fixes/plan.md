# Plan: point-fixes

Four root fixes, each proven by one test that fails at HEAD and passes after. Debate is off (`debate: no`); this synthesis is direct from brief and locked design.

## Reconciliation with live HEAD

The worktree branch is ahead of design base `09f8b8047`. Commit `1fd31c445` already applied the #144 `validate-spec-path.ts` Write-lane patterns and added `batch-assignment-staging.test.ts` covering `validateSpecPath`/`decideSpecPath`/`classifySpecBashMutation` for all three filenames plus the undeclared sibling refusal. The remaining gap for criterion 4 is the criterion's own wording — "through the real Write hook" — so the unit extends that test file with `preWriteValidation` assertions. The spec-path regex itself needs no change; keep the already-landed lanes, do not re-add them.

The other three bugs are live at HEAD:

- F1 (#134): `hook-state-checkpoint.ts:638-641` — `/active_skill:\s*\S*/` lets `\s*` cross the newline, so an empty `active_skill:` line swallows `phase_entered_at:` (and, on the next advance, `blueprint_bindings:`).
- F2 (#173): `subroutine-registry.ts` `normalizePath` (repo-paths `normalizePath`) strips quotes/backslashes but not a leading `/`. `outputPathSatisfiesDeclaredPath` normalizes both sides, but `deliverableDir` is passed raw to it in `validate-handoff-schema.ts:320`; declared candidates carry a leading `/` while a repo-relative `deliverable_dir` does not, producing a false `output-parity-mismatch`.
- F3 (#135): `batch-lane.ts:497-505` `sync` binds `- unit_id:` only at column 0 and `path:`/`status:` only at exactly two-space indent. The `compute-content-batch-assignments` manifest form nests units under `units:` with two-space item indent, so `sync` never rewrites them and the pending-unit guard is bypassed.

## Decisions

- D1 (#134): In `advancePhase`'s `write` callback, replace the `if (/active_skill:/.test(rewritten)) { rewritten = rewritten.replace(/active_skill:\s*\S*/, 'active_skill:'); }` block with `rewritten = upsertProgressionField(rewritten, 'active_skill', '')`. `upsertProgressionField` operates line-by-line, so an empty `active_skill:` stays empty and the next frontmatter line is untouched. No other key changes shape.
- D2 (#173): Normalize `deliverableDir` through `normalizeDeclaredOutputPath` before it reaches `outputPathSatisfiesDeclaredPath`. Apply at the single comparison site (`validate-handoff-schema.ts` `resolveInPhaseInputProvenance`/parity block, `deliverableDir` in the parity filter at ~:320 and the `deliverableDir` captured in `resolveInPhaseInputProvenance`'s result). Root cause is the shared `normalizePath` not stripping leading `/`; the minimal correct fix is canonicalizing the dir value at the parity boundary, matching how candidates are already canonicalized via `normalizedPath`. Do not change `normalizePath` itself — it is the shared cross-module helper and stripping there would alter every caller.
- D3 (#135): Make `sync` item-local binding indent-aware. Track the item anchor by indent depth: any line matching `^(\s*)- unit_id:` opens a unit record; `path:` and `status:` lines nested deeper than that item's indent bind to it; a new top-level key or a shallower line closes the record. The `status:` rewrite and the summary count both use the bound path. Column-0 manifests keep working because the logic is a generalization, not a special case.
- D4 (#144): No source change to `validate-spec-path.ts` (already landed in `1fd31c445`). Extend `batch-assignment-staging.test.ts` so criterion 4's Write-hook wording is proven through `preWriteValidation` (the real hook in `.claude/hooks/index.ts`), matching the existing `validate-handoff-schema.test.ts` `preWriteValidation` precedent.

## Read-first paths

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `advancePhase` write callback (~:635) and `upsertProgressionField`/`renderProgressionField` (~:506-541)
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `normalizeDeclaredOutputPath` (:79-81), `outputPathSatisfiesDeclaredPath`
- `.claude/hooks/validation/validate-handoff-schema.ts` — parity comparison block (~:280-335) and `resolveInPhaseInputProvenance` (~:353-388)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `normalizePath` (:79-84)
- `.claude/skills/_shared/scripts/batch-lane.ts` — `sync` (:484-520)
- `.claude/hooks/validation/validate-spec-path.ts` — `buildWorkspaceContextPatterns` (:194-215), `decideSpecPath` (:610)
- `.claude/hooks/tests/batch-assignment-staging.test.ts` — existing #144 lane tests to extend
- `.claude/hooks/tests/hook-state.test.ts` — `advancePhase` fixture pattern (:184-230)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — manifest fixture + `run`/`writeFixture` helpers (:1-55)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — parity fixture scaffolding (:3140+) and `preWriteValidation` precedent (:5510)

## Interfaces

- `upsertProgressionField(frontmatter: string, key: string, renderedValue: string): string` — hook-state-checkpoint.ts
- `normalizeDeclaredOutputPath(outputPath: string): string` — subroutine-registry.ts
- `outputPathSatisfiesDeclaredPath(declaredPath, shape, targetPath): boolean` — subroutine-registry.ts
- `preWriteValidation(filePath, content, context?): { allowed, results }` — .claude/hooks/index.ts (exported)
- `batch-lane.ts sync <manifest>` CLI — derives unit status from `outdirAbs + '/' + unitpath`
- `createTempProjectRoot`, `writeFixture`, `run` test harnesses — existing test files

## Units and waves

Four units in two waves; wave cap is 3, so the lowest-risk unit waits.

### Wave 1

**U1 — #134 state advance fix**
- Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, test additions in `.claude/hooks/tests/hook-state.test.ts`
- Change: D1
- Test: state frontmatter `active_skill:` empty, followed by `phase_entered_at:` then `blueprint_bindings: {}`; run `advancePhase()` twice; assert `active_skill` empty and both `phase_entered_at` and `blueprint_bindings` keys intact. Fails at HEAD.

**U2 — #173 output-parity fix**
- Owns: `.claude/hooks/validation/validate-handoff-schema.ts`, test additions in `.claude/hooks/tests/validate-handoff-schema.test.ts`
- Change: D2
- Test: finalize/forms-declaration handoff with `outputs.deliverable_dir: .spec/workspaces/<ws>/deliverables/development/` (repo-relative, no leading slash) passes output parity where the leading-slash form does; a directory not covering declared outputs still fails. Fails at HEAD.

**U3 — #135 batch-lane sync fix**
- Owns: `.claude/skills/_shared/scripts/batch-lane.ts`, test additions in `.claude/hooks/tests/batch-lane-fixtures.test.ts`
- Change: D3
- Test: manifest in `compute-content-batch-assignments` two-space-indented form (`units:` then `  - unit_id:` items); `sync` marks each unit `complete` when its `path` file exists under `output_dir`/`outdir` and `pending` when absent; a column-0 manifest syncs unchanged. Fails at HEAD.

### Wave 2

**U4 — #144 Write-hook proof extension**
- Owns: `.claude/hooks/tests/batch-assignment-staging.test.ts`
- Depends on: none; placed in wave 2 only because the wave cap is 3.
- Change: D4 — extend the content-batch test block to call `preWriteValidation` on `_content-batch-assignments.yaml`, `_content-batch-assignments.candidate.yaml`, `manifest.yaml` (expect allowed) and `_content-batch-assignments.other.yaml` (expect refused).
- If the assertions already pass at HEAD, record that as design-vs-HEAD drift, not a defect — the fix is already merged.

## Verification

All criteria run under `bun run hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`). Targeted reruns:

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (#134) | `bun test ./.claude/hooks/tests/hook-state.test.ts` | `advancePhase` swallowing the line after empty `active_skill:` | seconds | after editing hook-state-checkpoint.ts |
| 2 (#173) | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | repo-relative `deliverable_dir` false `output-parity-mismatch`; uncovered dir still fails | seconds | after editing validate-handoff-schema.ts |
| 3 (#135) | `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` | indented manifest units never leaving `pending` | seconds | after editing batch-lane.ts |
| 4 (#144) | `bun test ./.claude/hooks/tests/batch-assignment-staging.test.ts` | Write-hook refusal of declared content-batch paths; undeclared sibling still refused | seconds | after editing the test |
| Leaf-wide | `bun run hooks:selftest` | any hook regression | minutes | before phase finish |

No `merge_checks` or whole-repo suite is added; the brief names `hooks:selftest` only. No restart boundaries — all tests are seconds-to-minutes single runs.

## Doc checklist

No doc affected. `handoff-schema.md` already documents leading-slash `deliverable_dir`; `AREA.md`'s one-line `sync` description ("derives unit status from disk") stays true; `state-template.md` is a template, not a behavioral claim. One line each:

- `.claude/workflow/orchestrator/handoff-schema.md` — no change; parity normalization does not alter the contract it documents.
- `.claude/skills/AREA.md` — no change; `sync` description remains accurate.
- `.claude/workflow/templates/state-template.md` — no change; `active_skill` field shape unchanged.

## Risks

- R1: U3 indent-aware binding must not bind `path:`/`status:` keys belonging to a deeper nested structure (e.g., `context_paths:` list items have no `status`, so safe; a hypothetical nested map under a unit that itself carries `path`/`status` keys would still bind to the enclosing unit, which matches manifest contract where only units carry `status`).
- R2: U2 normalizing `deliverableDir` inside `resolveInPhaseInputProvenance` changes the stored `deliverableDir` in the provenance result; check the single consumer treats it as display/comparison only.
- R3: U4's `preWriteValidation` assertions may pass at HEAD (fix already merged). If so, the criterion is proven, not broken — record drift and move on.

## Credential check

Design names no credential variables; `readiness.yaml` declares no `produces`/`grants`; `akrogon status point-fixes` shows no `Missing:` lines. No human-only blockers.

## Implementation notes

- 2026-10-07: #144's `validate-spec-path.ts` lane patterns already landed on this branch in `1fd31c445`. U4 is test-only proof through `preWriteValidation`; no source change. This refines D4's scope, not the locked design.
- 2026-10-07: D2 applies `normalizeDeclaredOutputPath` to `deliverableDir` at the parity comparison boundary in `validate-handoff-schema.ts`, not inside `repo-paths` `normalizePath` (shared helper, other callers would change shape).
