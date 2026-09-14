# Plan: unit-specs-lane

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — Hook unchanged.** `validate-spec-path.ts` gets no diff. The workspace context lane (`:191-201`) already admits `unit-specs/<name>.yaml` for any `[a-z0-9-]+` filename (covers `manifest.yaml`, `ia-sections.yaml`) plus `unit-specs/_batch-assignments.yaml`. Root lane mirrors this at `:304-313`.
- **D2 — Frontmatter moves.** In `arch-create-wireframe/SKILL.md:135-136`, `test-audit-technical-seo/SKILL.md:266-267`, `test-audit-deliverable/SKILL.md:86-87`: insert `unit-specs/` before the filename in `manifest_path_pattern` and `batch_assignments_pattern`. `spec_path_pattern` already ends in `unit-specs/` in all three; untouched.
- **D3 — Manifest gains `output_dir`.** `make-batch-handoffs.sh:50-56` and `sync-manifest.sh:19-26` derive the unit output root as the manifest's own directory unless the manifest carries `output_dir`. Moving the manifest to `unit-specs/` without `output_dir` would relocate every generated `output_path`/`deliverable_dir` into `unit-specs/`. Each prep subroutine's manifest contract adds `output_dir` set to the skill's real output directory: `output_path` input for wireframe and technical-seo; the QA report directory (`deliverables/testing/qa-reports/`) for deliverable-audit. Unit `path` values stay relative to that root, so emitted handoff paths are byte-identical to pre-move.
- **D4 — `ia-sections.yaml` canonical location declared.** No writer exists today (extraction returns the data in memory; only the traceability gate consumes a file). `extraction/ia-deliverable` persists its normalized sections to `context/architecture/[project]/unit-specs/ia-sections.yaml`; `process-wireframing.md` Step 2 output and Step 7 gate inputs name that path; `section-traceability.md`'s `ia_sections_path` description names it. Shape per fixture: `templates.<TYPE>.sections[].{name,section_key}`.
- **D5 — Prose path rewrites.** `compute-template-batches.md`: outputs description (`.spec/architecture/_batch-assignments.yaml` → workspace unit-specs path), Step 3 write locations for both files, manifest example gains `output_dir`. `compute-audit-batches.md` and `compute-check-batches.md`: same for their `.spec/testing/` declarations. `parallel.md:307-309` example frontmatter shows the same blocked project-level pattern and is the canonical block skills copy — update to the `unit-specs/` form. `skill-partitioning-migration.md:157-158` already shows valid forms (`unit-specs/` spec root, `[output_path]` manifest); untouched.
- **D6 — New hook test** `.claude/hooks/tests/unit-execution-lanes.test.ts`: enumerate `.claude/skills/*/SKILL.md`, skip `_template` (its `unit_execution` is commented out), parse frontmatter via `extractFrontmatter`, and for each `unit_execution` object substitute the placeholder map — `[workspace]`→`website`, `[project]`→`site`, `[output_path]`→the skill's declared deliverable dir from `produces[].output_path_pattern`, falling back to a per-skill constant map for `design-create-components`/`design-create-mockup` which declare none. Treat `spec_path_pattern` as a directory root and append a child file (`unit-1.yaml`); file patterns are exercised verbatim. Normalize via `normalizePath`, call `decideSpecPath(normalized, 'website')`, assert `allowed === true` for every pattern. No exclusion list.
- **D7 — Reader inventory + move proof.** Readers of the moved files: `make-batch-handoffs.sh` (parses both, joins `unit_ids`, derives output root), `sync-manifest.sh` (same `output_dir` logic), `finalize/wireframe-merge` and `finalize/section-traceability` (read `manifest_path` input — path-agnostic), orchestrator `parallel.md` (passes paths through handoffs). `arch-template-build-batch/SKILL.md:44` forbids reading either file — not a reader. Proof: run `make-batch-handoffs.sh` on a representative manifest+assignments pair at the old project-level location and at `unit-specs/` with `output_dir` pinned; assert emitted `output_path`/`deliverable_dir` are identical. Fixture files go in a temp dir, never the live worktree.

## Read-first

- `.claude/hooks/validation/validate-spec-path.ts` — lane patterns `:152-204`, `:300-315`; `decideSpecPath` `:584`; `normalizePath` `:381`
- `.claude/skills/arch-create-wireframe/SKILL.md` — `produces` `:119-123`, `unit_execution` `:133-142`
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — outputs `:21-26`, Step 3 `:83-100`
- `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md` — output contract
- `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` — `ia_sections_path` input
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` — `manifest_path` consumer
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` — Step 2 output `:28-31`, Step 7 gate inputs `:178-186`
- `.claude/skills/test-audit-technical-seo/SKILL.md` `:264-272` + `subroutines/prep/compute-audit-batches.md`
- `.claude/skills/test-audit-deliverable/SKILL.md` `:84-92`, `:269`, `:305` + `subroutines/prep/compute-check-batches.md` + `subroutines/finalize/check-merge.md`
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` `:44-71` and `sync-manifest.sh` `:15-26` — `output_dir` derivation
- `.claude/workflow/orchestrator/parallel.md` `:295-320` — canonical frontmatter example
- `.claude/hooks/tests/write-lane-reachability.test.ts`, `batch-scripts.test.ts` — harness conventions (`createTempProjectRoot`, `decideSpecPath` import)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`
- `.claude/schemas/skill.schema.yaml` `:207-235` — `unit_execution` contract

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `arch-create-wireframe/SKILL.md` | `unit-specs/` into manifest + batch patterns | 1, 2 |
| 2 | `test-audit-technical-seo/SKILL.md` | same | 1, 2 |
| 3 | `test-audit-deliverable/SKILL.md` | same | 1, 2 |
| 4 | `compute-template-batches.md` | outputs desc, Step 3 paths, `output_dir` in manifest example | 2, 3 |
| 5 | `compute-audit-batches.md` | `.spec/testing/` → unit-specs paths, `output_dir` | 2, 3 |
| 6 | `compute-check-batches.md` | same + `output_dir` → QA report dir | 2, 3 |
| 7 | `ia-deliverable.md`, `process-wireframing.md`, `section-traceability.md` | declare `unit-specs/ia-sections.yaml` write + input path | 1 |
| 8 | `parallel.md:307-309` | example frontmatter → `unit-specs/` form | 2 (spirit) |
| 9 | `.claude/hooks/tests/unit-execution-lanes.test.ts` | new test per D6 | 4 |
| 10 | Leaf report | reader inventory + pre/post `make-batch-handoffs.sh` output | 3 |

## Verification

- `decideSpecPath` pure calls: allow `unit-specs/manifest.yaml`, `unit-specs/_batch-assignments.yaml`, `unit-specs/ia-sections.yaml` under `context/architecture|testing/<project>/`; old project-level paths still blocked. Hook file diff empty.
- `grep -rn 'context/\(architecture\|testing\)/\[project\]/\(manifest\|_batch-assignments\|ia-sections\)' .claude/skills` → empty; `grep -rn '\.spec/architecture/_batch-assignments' .claude/skills` → empty.
- `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` (`./` prefix required — bare path is a name filter).
- `bun run skills:scan`, `bun run hooks:selftest`, `bun run validators:verify-fixtures` → exit 0.
- `make-batch-handoffs.sh` pre/post run with identical emitted paths, output captured in the report.

## Open limitation

`ia_sections_path` remains a handoff-supplied input; the skill can declare where the file lives but cannot force an upstream dispatcher to pass it. Separately, `design-create-components` and `design-create-mockup` declare no `produces[].output_path_pattern`, so the test's `[output_path]` substitution for them rests on a per-skill constant, not a declared contract.

## Dependencies

None.
