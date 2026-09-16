# Plan: route-and-parity

Debate off (`debate: "no"`); synthesized directly from brief, design, and live surfaces. Brief and design agree; no conflict note needed.

## Decisions

- **D1 — Route list edit only.** In `.claude/skills/arch-create-wireframe/SKILL.md` `routes.default` (:140-146), insert `prep/compute-template-batches` after `patterns/section-referencing` and reorder the finalizers to `finalize/section-traceability` then `finalize/wireframe-merge`. Result: `extraction/ia-deliverable → research/page-section-intelligence → definition/section-skeleton → patterns/section-referencing → prep/compute-template-batches → finalize/section-traceability → finalize/wireframe-merge`. This matches `kit/process-wireframing.md:178` (HALT aborts before further finalize writes) and `SKILL.md:186`. Kit files and the subroutine table are not edited.
- **D2 — `outputs_written` keyed on consumer input names.** Declare:
  - `prep/compute-template-batches.md`: `outputs_written: [{path: "[manifest_path]", description: "Initial manifest at context/architecture/[project]/unit-specs/manifest.yaml"}]`
  - `extraction/ia-deliverable.md`: `outputs_written: [{path: "[ia_sections_path]", description: "Normalized IA sections at context/architecture/[project]/unit-specs/ia-sections.yaml"}]`
  - `research/page-section-intelligence.md`: `outputs_written: [{path: "[section_research_path]", description: "_section-research.yaml in the wireframe output directory"}]`
  Rationale: `substituteTemplateSegments` fills `[key]` only from `h.inputs`; `[workspace]`/`[project]` are not handoff inputs and would fail as `subroutine-output-placeholder-unresolved`. Keying on the consumer's input name makes provenance an exact-match tautology and parity family-checkable. Precedent: `test-audit-backlink-portfolio/analysis/competitor-discovery.md` declares `path: "[manifest_path]"`. `_batch-assignments.yaml` stays undeclared — brief scopes the producer declaration to `manifest.yaml` and no default-route consumer requires it.
- **D3 — Export one classifier from `validate-spec-path.ts`.** Add `export type SpecPatternFamily` (type already exists at :37) and `export function specPathFamily(normalized: string, workspace: string | null): SpecPatternFamily | null` implemented as: iterate `buildValidSpecPatterns(workspace)`, return `pattern.family` of the first `pattern.pattern.test(normalized)` match, else `null`. No lane, message, or `decideSpecPath` change.
- **D4 — Parity consumes the classifier.** In `validate-handoff-schema.ts` `validateSubroutineOutputParity` (:292-309), import `specPathFamily` and `normalizePath as normalizeSpecPath` from `./validate-spec-path`, and filter `candidates` before computing `uncovered`: drop candidates where `normalizeSpecPath(candidate.normalizedPath)` is non-null and `specPathFamily(specPath, activeWorkspace()) === 'context'`. `activeWorkspace` is already imported (:17). No regex duplication; provenance (:337-365) untouched.
- **D5 — `declared-output-window.ts` unchanged unless criterion 5 fails.** Expected pass: `decideSkillOutputPath` (:181-238) guards only `deliverables|qa|logs|browser-automation`, and `decideSpecPath` allows `context/architecture/<proj>/unit-specs/*.yaml` (`architecture` is a known category). If the write check refuses, extend `buildDeclaredOutputAuthority` so `exact_paths` also covers the resolved route's declared `outputs_written` paths that classify as context-family — bounded to those two declared paths, nothing broader.
- **D6 — Tests in `validate-handoff-schema.test.ts`.** Reuse the temp-root fixture (`createTempProjectRoot` copies `.claude/skills` at `beforeAll`, so edits are exercised), `writeActiveWorkspaceState`, `resolvedEffectivePhases`, `routeFixtureContext`, `writeParitySubroutine`, `writeProvenanceSubroutine`, `makeProvenanceHandoff`. New describe block; no new harness.
- **D7 — Checksums last.** Run `bun .claude/hooks/scripts/generate-checksums.ts` as the final hook-tree write before verification (lesson 2026-09-13).

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — parity :237-309, provenance :337-368, path-input existence :761-776, forward exemption :846-878, verified_inputs :894-1010
- `.claude/hooks/validation/validate-spec-path.ts` — `SpecPatternDef`/`SpecPatternFamily` :22-45, context patterns :189-204, `buildValidSpecPatterns` :369-377, `normalizePath` :381-395, `decideSpecPath` :584-632
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `OutputsWrittenEntry` :12-16, `substituteTemplateSegments`/`normalizeDeclaredOutputPath`/`outputPathSatisfiesDeclaredPath` :67-95, loader :127-152
- `.claude/hooks/pretool/declared-output-window.ts` :14-31 and `.claude/hooks/validation/validate-orchestrator-work.ts` `decideSkillOutputPath` :181-238, `validateWritePath` :295-320
- `.claude/hooks/index.ts` `preWriteValidation` :130-149
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — fixture helpers :3222-3420, provenance tests :3975-4110, parity tests :4200-4270; `harness/state-fixtures.ts`, `harness/temp-project-root.ts`
- `.claude/skills/arch-create-wireframe/SKILL.md` :125-150; the three subroutine frontmatters; `kit/process-wireframing.md` :175-195
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; leaf artifacts live in the registered checkout's issues tree; checksums regenerated last

## Interfaces

- `specPathFamily(normalized: string, workspace: string | null): SpecPatternFamily | null` — new export, `validate-spec-path.ts`.
- `SpecPatternFamily` — newly exported type, same file.
- `OutputsWrittenEntry` frontmatter: `outputs_written: [{path: string, description: string}]` (existing shape, `subroutine-registry.ts:12`).

## Ordered checklist

1. `validate-spec-path.ts`: export `SpecPatternFamily` and add `specPathFamily` (D3). → criterion 1
2. `validate-handoff-schema.ts`: context-family filter in `validateSubroutineOutputParity` (D4). → criteria 1, 2
3. `SKILL.md`: route list per D1. → criteria 1, 4
4. Three subroutine frontmatters per D2. → criteria 1, 3
5. Tests in `validate-handoff-schema.test.ts` (D6):
   - Positive: blueprint-mode handoff, `skill: 'arch-create-wireframe'`, `phase: 'wireframing'`, context `resolvedEffectivePhases('website/local-business-website', [{name:'wireframing', skill:'arch-create-wireframe', checkpoint:false, actor:'skill', scope:null, parallelizable:false, parallel_with:null, route:'default'}])`, workspace seeded `website`. Inputs: `ia_path`/`navigation_path` = created placeholder files; `business_type: 'PLB'`; `output_path` = `deliverable_dir`; `business_data_path` = seeded `.spec/shared/business/`; `template_types: ['SERVICE','LOCATION']`; `section_research_path` = `<deliverable_dir>/_section-research.yaml`; `manifest_path`/`ia_sections_path` = `.spec/workspaces/website/context/architecture/<proj>/unit-specs/{manifest,ia-sections}.yaml` (non-existent). Outputs: `deliverable_dir: '.spec/workspaces/website/deliverables/architecture/wireframes/<proj>/'`, `log_path: '.spec/workspaces/website/logs/architecture/arch-create-wireframe/<id>.md'`. `verified_inputs` lists every path input; `user_confirmation: {proceed: true}`. Assert `valid`, zero `output-parity-mismatch`, zero `references non-existent file`. → criterion 1
   - Negative parity: fixture route + `writeParitySubroutine` declaring `[run_path]/outside.md` (outside deliverable_dir, not context family) → `output-parity-mismatch`. → criterion 2
   - Negative external input: positive handoff minus `ia_path` → missing/non-existent error. → criterion 2
   - Negative order: `resolveInPhaseInputKeys(handoff, [...real default entries reversed so wireframe-merge precedes prep/compute-template-batches])` → `manifest_path` absent from keys; declared order → present. Directly exercises :353-365. → criterion 2
   - Worker write check: `preWriteValidation('.spec/workspaces/website/context/architecture/<proj>/unit-specs/manifest.yaml', '<minimal yaml>')` and same for `ia-sections.yaml`, workspace `website` seeded → `allowed: true`. → criterion 5
6. `declared-output-window.ts` only if step 5's write check fails (D5). → criterion 5
7. `bun .claude/hooks/scripts/generate-checksums.ts` (D7), then verification below. → criterion 6

## Verification

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — `./` prefix required (lesson 2026-09-13).
- `grep -n "compute-template-batches\|section-traceability\|wireframe-merge" .claude/skills/arch-create-wireframe/SKILL.md` — default route shows producer, traceability, merge order (criterion 4).
- `bun run hooks:parity && bun run contracts:verify` — exit 0 (criterion 6).

## Acceptance criteria

Mirrors brief done-criteria 1-6: green default-route handoff with no pre-existing in-phase artifacts; three negative tests; `_section-research.yaml` stays under the wireframe output dir; route order producer→traceability→merge; worker write check allows both unit-specs paths; `hooks:parity` + `contracts:verify` exit 0.

## Open limitation

`_batch-assignments.yaml` (also written by `compute-template-batches`) remains undeclared — no default-route consumer requires it; batch handoffs consume it in a later phase. Parity now trusts the declared path's family classification; actual write authority is separately enforced by the pretool lane and pinned by the criterion-5 test.

## Dependencies

None.
