# Plan: batch-read-inputs

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md.

## Dependency

`batch-log-contract` must merge first. This leaf's item validation runs inside the preflight (validate-all-then-write-all) stage that leaf introduces in both generators; the staged-handoff control flow it builds is the integration point. Do not implement against the current streaming loop shape.

## Decisions

- **D1 — `batch.reads` interface.** SKILL.md frontmatter gains `batch.reads: { create: [key…], review: [key…], repair: [key…] }`. Each key names a `work.items[]` field holding a repo-rooted path (string) or a list of repo-rooted paths. A `null` field value means the conditional input is absent for that unit and is skipped; a present string or list entry must exist on disk at generation time. Mode classification per item: `repair` field present → `repair`; `review_only: true` → `review`; otherwise `create`.
- **D2 — Frontmatter access.** Both generators read `batch.reads` through `extractFrontmatter` from `.claude/hooks/infrastructure/frontmatter-utils.ts` via a `bun -e` helper (same pattern as the existing `lane_check`), never `yaml2json` on the whole SKILL.md. A skill with no `batch.reads` block emits handoffs unchanged.
- **D3 — Preflight validation.** Inside the preflight stage, every item of every batch is checked before any handoff file is copied to the handoff dir. On a missing key or a path absent on disk: exit 1, stderr names `unit_id`, mode, and key; no handoff file and no `.batches.yaml` sidecar exists afterward.
- **D4 — `path` repo-rooted in every mode.** Generators rewrite `item.path` to `outdir_rel + "/" + path` (same resolution as `output_path` today). `path` is a declared read input only for `review` and `repair`; for `create` it is the future output and is never existence-checked.
- **D5 — Repair field preservation.** `make-repair-handoffs.sh` stops dropping fields: the projection at lines 75–82 passes through every repair-entry field (including `spec_path`) instead of selecting only `unit_id`/`path`/`unit_type`, still adding `repair: {kind, items}` and `output_path`.
- **D6 — Declared key sets.**
  - `write-batch`: create `[spec_path]`; review `[spec_path, path]`; repair `[spec_path, path]`.
  - `arch-template-build-batch`: create `[research_path]`; review `[research_path, path]`; repair `[research_path, path]`. `research_path` is the repo-rooted `_section-research.yaml` the unit's template-type slice comes from.
  - `design-compose-batch`: create `[content_files, component_map_path, tokens_path, wireframe_path, mockup_path]`; review `[path, content_files, component_map_path, tokens_path, wireframe_path]`; repair `[path, content_files, component_map_path, tokens_path, wireframe_path]`. `content_files` is a list: the page's content file for `custom` units, the 2–3 sample pages for `template` units. `wireframe_path` is the template type's wireframe file (required for `template` units; `null` allowed for `custom` when wireframes are absent). `mockup_path` is `null` or the approved mockup file for `custom` units, `null` for `template` units.
- **D7 — Registry validation.** `skill-registry.ts` gains `batchReads` on `SkillInfo`, parsed by a `parseBatchReads` helper: `batch` present with a non-object `reads`, or any mode value that is not a list of strings, rejects the skill (`parseSkillFile` returns null, WARN `registry-batch-reads-invalid` with path and value). Absent `reads` → `null`, no rejection.
- **D8 — Prep writes the keys.**
  - `write-content/subroutines/prep/init-manifest.md`: every `units[]` row gains `spec_path`, the repo-rooted path to that unit's spec YAML under the `spec_path` input directory; documented as consumed by the worker turn-1 read and the `units/*.md` `unit_spec_path` input.
  - `arch-create-wireframe/subroutines/prep/compute-template-batches.md`: every row gains `research_path`, the repo-rooted `_section-research.yaml`; documented as consumed by the injected subroutine's research slice.
  - `design-create-compositions/subroutines/prep/page-planner.md`: every row gains `content_files`, `component_map_path`, `tokens_path`, `wireframe_path`, `mockup_path` (repo-rooted; `null` where a conditional input is absent); each key documented with the consuming subroutine line.
- **D9 — Worker text.** The three batch SKILL.md files declare `batch.reads`; turn-1 text reads exactly the declared keys for the unit's mode; the prohibition line is rewritten so declared inputs are not forbidden (workers still read nothing outside `work.items`). The injected subroutine docs are rewritten only in their input tables and read steps: `write-content/subroutines/units/*.md` allowed-reads tables name `spec_path`; `arch-create-wireframe/subroutines/patterns/section-referencing.md` (and the definition path it feeds) consumes `research_path`; `design-create-compositions/subroutines/build/page-composition.md` and `template-composition.md` consume `content_files`/`component_map_path`/`tokens_path`/`wireframe_path`/`mockup_path` as concrete files. No directory listing or discovery read anywhere.

## Read-first

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — item pass-through at the `jq -c … del(.status)` line, staged write loop.
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — field-dropping projection at lines 75–82.
- `.claude/skills/write-batch/SKILL.md`, `arch-template-build-batch/SKILL.md`, `design-compose-batch/SKILL.md` — `batch:` frontmatter and turn-1/prohibition text.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — manifest row shape, Step 2.
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — manifest row shape, Step 3.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — manifest write section.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`, `template-composition.md` — input tables and read steps.
- `.claude/hooks/infrastructure/skill-registry.ts` — `skillInfoFromFrontmatter`, `parseSkillContent`.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`.
- `.claude/hooks/tests/batch-scripts.test.ts`, `skill-registry.test.ts` — fixture and probe patterns.
- `issues/open/batch-dispatch-lane/batch-log-contract/design.md` — preflight stage contract this leaf plugs into.

## Interfaces

- `batch.reads` frontmatter block (D1), consumed by both generators and `skill-registry.ts`.
- `SkillInfo.batchReads: { create: string[]; review: string[]; repair: string[] } | null`.
- Preflight stage in both generators (owned by batch-log-contract): this leaf adds the per-item read-input check there.

## Checklist (ordered)

1. `skill-registry.ts`: `parseBatchReads` + `batchReads` field + rejection path. → criterion 4
2. `skill-registry.test.ts`: negative cases (non-object `reads`, non-list mode) and a test parsing the three real SKILL.md files. → criterion 4
3. Three batch SKILL.md files: `batch.reads` frontmatter, turn-1 text, prohibition rewrite. → criterion 2
4. Three prep subroutines: write declared keys per unit, each key documented with its consuming line. → criterion 1
5. Injected subroutine docs: input tables and read steps consume item fields; no discovery reads. → criterion 2
6. `make-batch-handoffs.sh`: `batch.reads` load, mode classification, repo-rooted `path`, preflight item validation in the staged stage. → criteria 2, 3
7. `make-repair-handoffs.sh`: same plus field pass-through replacing the 75–82 projection. → criteria 2, 3
8. `batch-scripts.test.ts`: all criterion-3 cases for both generators. → criterion 3

## Acceptance criteria

Mirrors brief done-criteria 1–4: declared keys written per unit and documented; `batch.reads` declared with per-mode lists, turn-1 reads exactly those keys, no discovery reads, prohibitions don't forbid declared inputs; generator tests cover spec_path pass-through, missing create key, missing review artifact, missing repair `spec_path`/`path`, absent-on-disk path, repo-rooted `path` in all modes, no-`batch.reads` passthrough, repair field preservation; registry rejects malformed `batch.reads` and parses the three real skills; `bun run contracts:verify` and `bun run hooks:parity` pass.

## Verification

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` (`./` prefix required — bare path is a name filter that runs zero tests).
- `bun test ./.claude/hooks/tests/skill-registry.test.ts`
- `bun run contracts:verify && bun run hooks:parity`
- Concrete scenario: a `design-compose-batch` manifest row for template unit `service` carries `content_files: [<3 sample pages>]`, `component_map_path`, `tokens_path`, `wireframe_path`, `mockup_path: null`; generation emits the handoff with `path` repo-rooted; deleting one sample page file makes generation exit 1 naming `service`, `create`, `content_files` with no handoff written.

## Open limitation

Repair producers (gate-phase `repairs` blocks) must supply `spec_path` on repair entries; this leaf does not write it upstream. A repairs file without it fails generation loudly, naming unit, mode and key — intended, but the first real repair round may surface producers that never recorded it.

## Operator actions

None. Standing design: agent-owned, no `.env` key.

## Implementation notes

2026-09-19, constraints found at implement time:

- D6 refined: `design-compose-batch` repair gains `spec_path` — `targeted/missing-slots.md` reads it (`missing-slots.md:24,43`). Repair list is `[path, spec_path, content_files, component_map_path, tokens_path, wireframe_path]`.
- `media_path` is a photo directory; listing it is a discovery read and no declared key covers it. Batch units skip media checks; image sections keep `suggestion` without media verification. Recorded as a limitation.
- `path` repo-rooting (D4) is unconditional, not gated on `batch.reads` — the brief says "emit `path` repo-rooted in every mode".
- Validation logic lives in one shared helper `.claude/skills/_shared/scripts/check-batch-reads.ts` called by both generators (DRY; the scripts already share duplicated helpers, but this one needs `extractFrontmatter` + `fs.existsSync`, cleaner in TS than inlined `bun -e`).
- `write-content/subroutines/units/*.md` serve direct dispatch (routes) and batch injection; edits keep both modes coherent — batch reads `work.items[].spec_path`, direct reads the `unit_spec_path` input, and manifest reads/writes are marked direct-only.
