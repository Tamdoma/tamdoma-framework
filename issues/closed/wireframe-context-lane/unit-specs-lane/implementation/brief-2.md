# Brief 2: move declarations and prose under unit-specs/

## 1. Goal

Apply plan D2-D5: repoint `manifest_path_pattern`/`batch_assignments_pattern` under `unit-specs/` in three skills, rewrite every prose path for `manifest.yaml`, `_batch-assignments.yaml`, `ia-sections.yaml`, add `output_dir` to manifest contracts, declare the `ia-sections.yaml` write location, fix the `parallel.md` example. Acceptance criteria 1-2; makes the brief-1 test green.

## 2. Acceptance criteria

1. `grep -rn 'context/\(architecture\|testing\)/\[project\]/\(manifest\|_batch-assignments\|ia-sections\)' .claude/skills` prints nothing.
2. `grep -rn '\.spec/architecture/_batch-assignments' .claude/skills` prints nothing.
3. `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` exits 0.
4. Each prep subroutine's manifest contract carries `output_dir` naming the skill's real output root (see step details).

## 3. Read-first

- `issues/open/wireframe-context-lane/unit-specs-lane/plan.md` — D2-D5 wording
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` `:50-56` — `output_dir` semantics: absent → manifest dir; leading `/` → repo-rooted; bare relative → relative to manifest dir
- `.claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass/ia-sections.yaml` — file shape (`templates.<TYPE>.sections[].{name,section_key}`)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list

| File | Change |
|------|--------|
| `.claude/skills/arch-create-wireframe/SKILL.md:135-136` | `manifest_path_pattern` → `.../context/architecture/[project]/unit-specs/manifest.yaml`; `batch_assignments_pattern` → `.../unit-specs/_batch-assignments.yaml` |
| `.claude/skills/test-audit-technical-seo/SKILL.md:266-267` | same under `context/testing/[project]/unit-specs/` |
| `.claude/skills/test-audit-deliverable/SKILL.md:86-87` | same under `context/testing/[project]/unit-specs/` |
| `arch-create-wireframe/subroutines/prep/compute-template-batches.md` | `:23` outputs description → `context/architecture/[project]/unit-specs/_batch-assignments.yaml`; Step 3 (`:84-85`) writes both files under `context/architecture/[project]/unit-specs/`; manifest example gains `output_dir` = repo-rooted `output_path` value |
| `test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` | `:23` description and Step 3 (`:82-83`) → `context/testing/[project]/unit-specs/`; manifest example gains `output_dir` = repo-rooted `output_path` value |
| `test-audit-deliverable/subroutines/prep/compute-check-batches.md` | `:26` description and Step 4 (`:89-90`) → `context/testing/[project]/unit-specs/`; manifest example gains `output_dir` = `/.spec/workspaces/[workspace]/deliverables/testing/qa-reports/` (check reports land beside the QA report dir; unit `path` values like `checks/universal.md` stay unchanged) |
| `arch-create-wireframe/subroutines/extraction/ia-deliverable.md` | Output section: persist normalized sections to `context/architecture/[project]/unit-specs/ia-sections.yaml` in the fixture shape |
| `arch-create-wireframe/kit/process-wireframing.md` | Step 2 output (`:28-31`) names the `ia-sections.yaml` write; Step 7 gate inputs (`:178-186`) name `context/architecture/[project]/unit-specs/ia-sections.yaml` as `ia_sections_path` |
| `arch-create-wireframe/subroutines/finalize/section-traceability.md` | `ia_sections_path` descriptions (`:19-21`, `:44`) name the canonical `unit-specs/ia-sections.yaml` location |
| `.claude/workflow/orchestrator/parallel.md:307-309` | example frontmatter → `/.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/` forms for all three patterns |

`output_dir` prose rule to state once per file: `output_dir` is the repo-rooted output directory the manifest's unit `path` values resolve against; required because the manifest no longer lives in the output directory.

## 5. Do-not

- Do not edit `validate-spec-path.ts` or any hook file — lane already admits the new paths.
- Do not touch `spec_path_pattern` — already ends in `unit-specs/`.
- Do not change unit `path` values (`wireframes/<stem>.md`, `meta-tags/<page>.md`, `checks/<category>.md`) — they stay relative to `output_dir`.
- Do not edit `skill-partitioning-migration.md` — its examples are already lane-valid.
- Do not write anything under the worktree `issues/` tree.
- Mismatch: return evidence to B instead of changing scope; exception is a revised brief from B.

Restated: hook files untouched, spec_path_pattern untouched, unit paths unchanged, no worktree issues/ writes; deviations need a revised brief.

## 6. Ordered steps

1. Edit the three SKILL.md frontmatter blocks (criteria 1).
2. Edit the three prep subroutines: descriptions, write steps, `output_dir` in manifest examples (criterion 4).
3. Edit `ia-deliverable.md`, `process-wireframing.md`, `section-traceability.md` for the `ia-sections.yaml` location.
4. Edit `parallel.md` example.
5. Run both greps (criteria 1-2) — expect empty.
6. Run `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` — expect PASS (green).
7. Run the changed-test command (section 7).

Advisory size: ~10 files, ~45 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```
with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`.

## 8. Done-when, evidence and report

Both greps empty (pasted), test green (pasted), changed-test command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
