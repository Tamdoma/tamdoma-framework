# Review A: unit-specs-lane

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: eb2346f3b (plus lesson commit 6f13490f4, learnings only)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `git diff 1b03343..HEAD`: 11 files, matches plan checklist rows 1-9. `validate-spec-path.ts` untouched (criterion 1 hook-diff clause holds).
- `decideSpecPath` pure calls: ALLOW `unit-specs/{manifest,_batch-assignments,ia-sections}.yaml` under `context/architecture/site/` and `unit-specs/manifest.yaml` under `context/testing/site/`; BLOCK all five old project-level forms (`Malformed structured context path`).
- Greps: `context/(architecture|testing)/[project]/(manifest|_batch-assignments|ia-sections)` and `.spec/architecture/_batch-assignments` under `.claude/skills` → both empty (criterion 2).
- `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` → 8 pass, 0 fail; covers all 7 skills with live `unit_execution` (`_template` correctly skipped — commented out). No exclusion list (criterion 4).
- `bun run hooks:parity` 13/0; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `bun run skills:scan` compliant=79 failures=0; `bun run hooks:selftest` 1337 pass 0 fail; `bun run validators:verify-fixtures` exit 0 (criterion 5).
- Criterion 3 reproduced: ran `make-batch-handoffs.sh` on a manifest+assignments pair at the old location vs `unit-specs/` with `output_dir` pinned — emitted `inputs.output_path`, `outputs.deliverable_dir`, `work.items[].output_path` byte-identical; only `manifest_path`/`batch_assignments_path` differ. `sync-manifest.sh:19-26` carries the same `output_dir` derivation. Reader inventory confirmed by reading: `make-batch-handoffs.sh:50-56`, `sync-manifest.sh`, `verify-section-traceability.ts` (`--ia` flag, path-agnostic), `manifest-enforcement.ts:113-130` (handoff `inputs.manifest_path`, path-agnostic), `wireframe-merge`/`section-traceability`/`check-merge` (`manifest_path` input, path-agnostic), `arch-template-build-batch/SKILL.md:44` non-reader by contract.
- `output_dir` manifest examples: wireframe/seo → `[output_path]`; deliverable-audit → `deliverables/testing/qa-reports/` per plan D3 (deliberate relocation of check reports out of context/, plan-sanctioned).
- `ia-sections.yaml` declared shape `templates.<TYPE>.sections[].{name,section_key}` matches `test/section-traceability/fixture-pass/ia-sections.yaml`.
- `parallel.md:307-309` example now shows the workspace+category `unit-specs/` form.
- No AREA.md files in the diff; area check not applicable.
- Worktree clean; no leaf artifacts under worktree `issues/`; `.temp/` fixtures cleaned.

## Findings

### Nits

- **N1 — Authoring templates still teach the blocked pattern.** `meta-create-skill/kit/partitioned-skill-template.md:37-38` and `_template/SKILL.md:124-125` show `/.spec/[workspace]/context/[project]/manifest.yaml` + `.../_batch-assignments.yaml`, which `decideSpecPath` blocks and the new test would reject in any generated skill. Pre-existing staleness the plan's verification grep could not see (it keys on `context/(architecture|testing)/[project]/`, templates use `[workspace]`-only paths). Not a diff defect — the checklist named the touched files — but the first consumer of these templates hits a wall. Recorded as lesson `learnings/history/2026-09-14-template-path-convention-drift.md`.
- **N2 — New prose paths drop the `/.spec/workspaces/[workspace]/` prefix.** The edited docs write `context/architecture/[project]/unit-specs/manifest.yaml` while sibling docs (`dev-build-astro/compute-batch-assignments.md:118`, `design-create-mockup/variant-planner.md:153`, `write-content/extract-unit-specs.md:18`) spell the full `/.spec/workspaces/[workspace]/context/...` form. A literal `context/...` write resolves repo-rooted and is blocked. Brief-specified wording, so not a defect; worth normalizing later.
- **N3 — Criterion-3 report carries the conclusion, not the output.** `brief.md` summarizes the pre/post run ("identical; only manifest_path/batch_assignments_path differ") without pasting the script output the criterion names. Reproduced independently above, so verification does not depend on the report; gap is not material to correctness.
- **N4 — Seed map shadows a declared `produces` pattern.** `OUTPUT_PATH_BY_SKILL['write-content']` (`deliverables/writing/pages/site/`) wins over the skill's declared `output_path_pattern` (`pages/[project]/[content-type]-pages/[slug].md` → `pages/site/sample-pages/`). Both land in the same deliverables lane so the assertion still holds, but the test exercises the seed, not the declared contract, for that skill.
- **N5 — "beside" wording.** `compute-check-batches.md` says check reports "land beside the QA report dir"; with `output_dir` = `qa-reports/` and unit `path` `checks/<cat>.md` they land under it. Cosmetic.

### Fixes

None.

## Verdict

nits — all five acceptance criteria verified with command evidence; no defect, broken contract, or failed blocking check found.

## Merge evidence (slot A)

- Rebase onto `origin/main` 741442894: clean, no conflicts. New head `f1106f593`.
- Post-rebase checks (`AKROGON_BASE=741442894c570226d3ae13f4f98eb28bab3a4d17`): `bun run hooks:parity` 13/0; `bun run contracts:verify` ok (same pre-existing backlink-portfolio warnings); `bun run hooks:selftest` 1428 pass 0 fail.
- Push: `741442894..f1106f593 HEAD -> main`, fast-forward; `git merge-base --is-ancestor f1106f593 origin/main` confirmed.
