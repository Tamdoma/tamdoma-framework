# Brief 1: route-and-parity implementation

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/route-and-parity` — edit only inside it. This brief lives in the registered checkout; do not write anything under `issues/` in the worktree.

## 1. Goal

Make the default `wireframing` route of `arch-create-wireframe` self-sufficient and validator-clean. Plan decisions D1-D7 in `issues/open/wireframe-default-route/route-and-parity/plan.md` (registered checkout) are binding.

## 2. Acceptance criteria

1. A blueprint-mode handoff for `arch-create-wireframe` phase `wireframing` (default route) with `outputs.deliverable_dir` under `deliverables/architecture/wireframes/[project]/`, existing `ia_path`/`navigation_path`, and no pre-existing in-phase artifacts passes `validateHandoffSchema` with zero `output-parity-mismatch` and zero missing/non-existent in-phase input errors — proven by a new test.
2. Negative tests: an `outputs_written` path outside both deliverable_dir and the context spec-path family still produces `output-parity-mismatch`; a missing `ia_path` still fails; a finalizer before its producer still fails in-phase provenance.
3. `_section-research.yaml` is not moved; its declared path stays under the wireframe output directory.
4. `grep -n "compute-template-batches\|section-traceability\|wireframe-merge" .claude/skills/arch-create-wireframe/SKILL.md` shows the default route ordered producer, traceability, merge.
5. `preWriteValidation` allows Write to `.spec/workspaces/website/context/architecture/<proj>/unit-specs/manifest.yaml` and `ia-sections.yaml` — proven by a hook test. `declared-output-window.ts` changes only if this fails, and then only to cover those two declared paths.
6. `bun run hooks:parity && bun run contracts:verify` exit 0 (B runs this; you run the changed test file).

## 3. Read-first

- `ponytail.md` in this skill folder.
- `issues/open/wireframe-default-route/route-and-parity/plan.md` (registered checkout `/home/ivan/Work/infra/tamdoma/framework/`) — decisions D1-D7, read-first list, ordered checklist.
- `.claude/hooks/validation/validate-handoff-schema.ts` — parity `:237-309`, provenance `:337-368`, forward-path exemption `:846-878`.
- `.claude/hooks/validation/validate-spec-path.ts` — `SpecPatternDef`/`SpecPatternFamily` `:22-45`, `buildValidSpecPatterns` `:369-377`, `normalizePath` `:381-395`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — fixture helpers `:3222-3420`, provenance tests `:3975-4110`, parity tests `:4200-4270`. Copy these patterns.
- `.claude/hooks/tests/harness/state-fixtures.ts` (`writeActiveWorkspaceState`, `resolvedEffectivePhases`, `resetWorkspaceCache`) and `harness/temp-project-root.ts`.
- `.claude/skills/arch-create-wireframe/SKILL.md` `:125-150` and the three subroutine frontmatters.

## 4. Change list and interfaces

1. `validate-spec-path.ts`: `export type SpecPatternFamily` (type exists at :37) and add `export function specPathFamily(normalized: string, workspace: string | null): SpecPatternFamily | null` — return `pattern.family` of the first `buildValidSpecPatterns(workspace)` pattern matching `normalized`, else `null`. No lane or `decideSpecPath` change.
2. `validate-handoff-schema.ts`: in `validateSubroutineOutputParity`, import `specPathFamily` and `normalizePath as normalizeSpecPath` from `./validate-spec-path`; before computing `uncovered`, drop candidates where `normalizeSpecPath(candidate.normalizedPath)` is non-null and `specPathFamily(...) === 'context'`. `activeWorkspace` already imported at :17.
3. `SKILL.md` `routes.default`: `extraction/ia-deliverable → research/page-section-intelligence → definition/section-skeleton → patterns/section-referencing → prep/compute-template-batches → finalize/section-traceability → finalize/wireframe-merge`.
4. `subroutines/prep/compute-template-batches.md` frontmatter: `outputs_written: [{path: "[manifest_path]", description: "Initial manifest at context/architecture/[project]/unit-specs/manifest.yaml"}]`.
5. `subroutines/extraction/ia-deliverable.md`: `outputs_written: [{path: "[ia_sections_path]", description: "Normalized IA sections at context/architecture/[project]/unit-specs/ia-sections.yaml"}]`.
6. `subroutines/research/page-section-intelligence.md`: `outputs_written: [{path: "[section_research_path]", description: "_section-research.yaml in the wireframe output directory"}]`.
7. New describe block in `validate-handoff-schema.test.ts` covering criteria 1, 2, 5. Handoff shape per plan checklist step 5: `mode:'blueprint'`, `blueprint` string equal to the fixture's, `phase:'wireframing'`, context `resolvedEffectivePhases(<same blueprint>, [wireframing phase with route:'default'])`, workspace seeded `website` via `writeActiveWorkspaceState` + `resetWorkspaceCache`. Inputs: `ia_path`/`navigation_path` = `createPlaceholder` files; `business_type:'PLB'`; `output_path` = `deliverable_dir` value; `business_data_path` = seeded `.spec/shared/business/`; `template_types:['SERVICE','LOCATION']`; `section_research_path` = `<deliverable_dir>/_section-research.yaml`; `manifest_path`/`ia_sections_path` = `.spec/workspaces/website/context/architecture/<proj>/unit-specs/{manifest,ia-sections}.yaml` (must not exist). `verified_inputs` lists every path input present; `user_confirmation:{proceed:true}`; `outputs.log_path` = `.spec/workspaces/website/logs/architecture/arch-create-wireframe/<id>.md`.
   - Negative parity: reuse fixture route `parity-directory` + `writeParitySubroutine('report/parity-directory-test', '[run_path]/outside.md')` → `output-parity-mismatch`.
   - Negative input: positive handoff minus `ia_path` → missing-input error.
   - Negative order: `resolveInPhaseInputKeys(handoff, [...defaultEntries].reverse())` → `manifest_path` absent; declared order → present.
   - Write check: `preWriteValidation` on both unit-specs paths with minimal yaml content, workspace `website` seeded → `allowed:true`. If it fails, apply D5's bounded `declared-output-window.ts` extension and retest.
8. Last write to the hook tree: `bun .claude/hooks/scripts/generate-checksums.ts` (checksums must be regenerated after hook edits).

## 5. Do-not

- Do not edit `kit/process-wireframing.md`, the subroutine table at `SKILL.md:186`, or `decideSpecPath` lanes — design forecloses them; exception: none.
- Do not move `_section-research.yaml` or any artifact path — foreclosed; exception: none.
- Do not declare `_batch-assignments.yaml` in `outputs_written` — plan D2 scopes the producer declaration to `manifest.yaml`; exception: a revised brief from B.
- Do not add `[workspace]`/`[project]` placeholders to `outputs_written` — they are not handoff inputs and fail as unresolved; exception: none.
- Do not write under `issues/` in the worktree — `akrogon phase` rejects it; exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces; exception: revised brief from B.

Reasons restated: the design locks the lane set and artifact locations; the validator rejects unresolved placeholders and `issues/` files on the branch.

## 6. Ordered steps

1. Write the new tests first (criterion 1, 2, 5 cases); run them red against the unedited code. ~4 files, ~25 turns.
2. `validate-spec-path.ts` export + `specPathFamily` (D3).
3. `validate-handoff-schema.ts` parity filter (D4).
4. `SKILL.md` route list (D1).
5. Three subroutine frontmatters (D2).
6. Run the changed test file green; if criterion 5 fails, apply D5 then retest.
7. `bun .claude/hooks/scripts/generate-checksums.ts` last (D7).

## 7. Commands

- Red/green: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (`./` prefix required — bare path is a name filter that runs zero tests).
- Changed-tests gate: `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria green with pasted command output; checksums regenerated after the last hook edit; no `issues/` files in the worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
