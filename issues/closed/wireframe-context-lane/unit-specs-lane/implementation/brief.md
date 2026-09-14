# Implementation brief: unit-specs-lane

## 1. Goal

Move `manifest_path_pattern`/`batch_assignments_pattern` declarations and all prose paths for `manifest.yaml`, `_batch-assignments.yaml`, `ia-sections.yaml` under `context/<category>/[project]/unit-specs/` in three skills; declare the `ia-sections.yaml` write location; add `output_dir` to manifest contracts so `make-batch-handoffs.sh`/`sync-manifest.sh` keep emitting identical deliverable paths; add a hook test asserting every skill's `unit_execution` patterns pass `decideSpecPath`. Plan decisions D1-D7.

## 2. Acceptance criteria

1. `decideSpecPath` allows `.spec/workspaces/website/context/architecture/<project>/unit-specs/{manifest.yaml,_batch-assignments.yaml,ia-sections.yaml}` and `.spec/workspaces/website/context/testing/<project>/unit-specs/manifest.yaml`; old project-level paths stay blocked; `validate-spec-path.ts` has no diff.
2. `grep -rn 'context/\(architecture\|testing\)/\[project\]/\(manifest\|_batch-assignments\|ia-sections\)' .claude/skills` prints nothing; `grep -rn '\.spec/architecture/_batch-assignments' .claude/skills` prints nothing.
3. Report contains the reader inventory per moved file and `make-batch-handoffs.sh` output for a representative pair at the new location, with generated deliverable paths identical to the pre-move run.
4. New hook test iterates every skill with `unit_execution` patterns, substitutes the placeholder map, submits a child file for directory patterns, asserts allow for each; passes on the shipped set with no exclusion list.
5. `bun run skills:scan`, `bun run hooks:selftest`, `bun run validators:verify-fixtures` exit 0.

## 3. Read-first

- `issues/open/wireframe-context-lane/unit-specs-lane/plan.md` (authoritative checkout) — decisions D1-D7, checklist
- `.claude/hooks/validation/validate-spec-path.ts` — lanes `:152-204`, `:300-315`, `decideSpecPath` `:584`, `normalizePath` `:381`
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` `:44-71`, `sync-manifest.sh` `:15-26` — `output_dir` derivation
- `.claude/hooks/tests/write-lane-reachability.test.ts` — test conventions
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`
- `ponytail.md` in this skill folder

## 4. Units

- `brief-1.md` — new test `unit-execution-lanes.test.ts`, demonstrated red.
- `brief-2.md` — all doc/frontmatter edits (9 files), test goes green.
- `brief-3.md` — reader inventory + `make-batch-handoffs.sh` pre/post proof, report evidence.

## 5. Do-not

- Do not edit `validate-spec-path.ts` or any hook validation file — the lane already admits the new paths; a hook diff violates done-criterion 1.
- Do not write leaf artifacts under the worktree `issues/` tree — `requireClean`/`requireCodeOnly` reject them; artifacts live in the registered checkout only.
- Do not add exclusion lists to the test — criterion 4 forbids them.
- Do not change `spec_path_pattern` values — they already end in `unit-specs/`.

## 6. Commands

Workers run: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`, plus the targeted `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` where the brief says so.

B runs at the end: `bun run skills:scan`, `bun run hooks:selftest`, `bun run validators:verify-fixtures`.

## 7. Done-when

All five acceptance criteria verified with pasted command output; code committed on `unit-specs-lane` branch with a clean worktree.

Changed files and reasons:
- `.claude/hooks/tests/unit-execution-lanes.test.ts` (new): iterates every skill's `unit_execution` patterns, substitutes the placeholder map, submits a child file for `spec_path_pattern`, asserts `decideSpecPath` allows each. Red first (3 skills failed on project-level patterns), green after the move.
- `arch-create-wireframe/SKILL.md`, `test-audit-technical-seo/SKILL.md`, `test-audit-deliverable/SKILL.md`: `manifest_path_pattern`/`batch_assignments_pattern` under `unit-specs/`.
- `compute-template-batches.md`, `compute-audit-batches.md`, `compute-check-batches.md`: prose paths to `unit-specs/`; manifest contracts gain `output_dir` (wireframe/seo → `output_path`; deliverable-audit → `deliverables/testing/qa-reports/`).
- `ia-deliverable.md`, `process-wireframing.md`, `section-traceability.md`: declare `context/architecture/[project]/unit-specs/ia-sections.yaml` as the write/input location.
- `parallel.md`: example frontmatter to workspace `unit-specs/` form.

Tests run:
- `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts`: red (3 fails: the three moved skills) → green (8 pass, 0 fail).
- `decideSpecPath` pure calls: ALLOW unit-specs/{manifest,_batch-assignments,ia-sections}.yaml under architecture and manifest under testing; BLOCK old project-level paths. `validate-spec-path.ts` diff: empty.
- Greps: `context/(architecture|testing)/[project]/(manifest|_batch-assignments|ia-sections)` and `.spec/architecture/_batch-assignments` under `.claude/skills` → empty.
- `make-batch-handoffs.sh` pre/post: `inputs.output_path`, `outputs.deliverable_dir`, `work.items[].output_path` identical; only `manifest_path`/`batch_assignments_path` differ (the move).

Reader inventory (per moved file, verified by reading each):
- `manifest.yaml`: `make-batch-handoffs.sh:55-62,72,81,84-85,103` (parses `units`, derives output root from `output_dir` or manifest dir — path-agnostic); `sync-manifest.sh:20-26,29-35` (same `output_dir` logic); `wireframe-merge.md:10,41` and `section-traceability.md:10,41,53` (read `manifest_path` input — path-agnostic); `verify-section-traceability.ts:108,110-112,201,210` (reads via `--manifest` — path-agnostic); `manifest-enforcement.ts:114,124,137-147` (reads handoff `inputs.manifest_path`, only checks under `.spec/` — path-agnostic); `arch-template-build-batch/SKILL.md:44` forbids reading — not a reader. Writer: `compute-template-batches.md` (updated). `make-repair-handoffs.sh:110` emits `manifest_path` but reads only the repairs file — not a reader.
- `_batch-assignments.yaml`: `make-batch-handoffs.sh:68-69,72,76,79,81,104` is the only runtime reader (parses `batches[].unit_ids` — path-agnostic); batch skills forbidden from reading it. Writer: `compute-template-batches.md` (updated).
- `ia-sections.yaml`: `verify-section-traceability.ts:108,114,172,201,210` reads via `--ia` (path-agnostic); `section-traceability.md` declares `ia_sections_path` (updated to name the canonical location). Writer: `ia-deliverable.md` (updated — declares the write; none existed before).

`make-batch-handoffs.sh` output, representative pair at new location:
```
$ bash .claude/skills/_shared/scripts/make-batch-handoffs.sh .temp/unit-specs-lane/post/unit-specs/manifest.yaml .temp/unit-specs-lane/post/unit-specs/_batch-assignments.yaml .temp/unit-specs-lane/post/handoffs pfx 1 .temp/unit-specs-lane/objective.txt .temp/unit-specs-lane/logs wireframing arch-template-build-batch
.temp/unit-specs-lane/post/handoffs/pfx-r1-b1.json 2
exit=0
```
Pre-move run (manifest in output dir, no `output_dir`) emitted `pfx-r1-b1.json 2` identically. Post handoff `inputs.output_path` = `/.temp/unit-specs-lane/pre/`, `outputs.deliverable_dir` = `/.temp/unit-specs-lane/pre/`, `work.items[].output_path` = `/.temp/unit-specs-lane/pre/wireframes/{service,location}.md` — all identical to pre-move; only `manifest_path`/`batch_assignments_path`/`log_path` differ (the move itself). Fixtures cleaned; `.temp/` empty after.
- `bun run hooks:parity` 13/0, `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings), `bun run skills:scan` compliant=79 failures=0, `bun run hooks:selftest` 1337 pass 0 fail, `bun run validators:verify-fixtures` all PASS.

Known limitations: `ia_sections_path` stays handoff-supplied — the skill declares the location but cannot force an upstream dispatcher to pass it. `design-create-components`/`design-create-mockup` declare no `produces[].output_path_pattern`; the test's `[output_path]` for them rests on a per-skill constant.
Unverified criteria: none
