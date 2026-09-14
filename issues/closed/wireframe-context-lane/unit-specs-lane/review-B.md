# Review B: unit-specs-lane

Base: `1b033431059ad5a9fb4ff483c9bf68164ba5acec` — Reviewed head: `eb2346f3b`

## Scope checked

11 files: three SKILL.md `unit_execution` repoints, three prep subroutine rewrites with `output_dir`, `ia-sections.yaml` location declarations in `ia-deliverable.md`/`process-wireframing.md`/`section-traceability.md`, `parallel.md` example fix, new `unit-execution-lanes.test.ts`.

## Verification evidence

- `git diff` on `validate-spec-path.ts`: empty (criterion 1).
- `decideSpecPath` pure calls: ALLOW `unit-specs/{manifest,_batch-assignments,ia-sections}.yaml` under `context/architecture/site/` and `unit-specs/manifest.yaml` under `context/testing/site/`; BLOCK `context/architecture/site/{manifest,_batch-assignments}.yaml` and `context/testing/site/manifest.yaml`.
- Both criterion-2 greps empty (plus `.spec/testing/_batch-assignments` empty).
- `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts`: 8 pass, 0 fail; `bun run hooks:selftest`: 1337 pass, 0 fail; `skills:scan` compliant=79 failures=0; `validators:verify-fixtures` all PASS; `hooks:parity` 13/0; `contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warnings).
- `tsc --noEmit -p tsconfig.tests.json`: no errors in the new test file.
- `make-batch-handoffs.sh` pre/post proof: `inputs.output_path`, `outputs.deliverable_dir`, `work.items[].output_path` identical; only the two moved paths differ. Reader inventory verified in the report — all readers path-agnostic; `arch-template-build-batch` is a contractual non-reader.

## Findings

None at Fix level. Checks performed:

- `output_dir` semantics verified against `make-batch-handoffs.sh:50-56` and `sync-manifest.sh:19-26`: leading-slash value is repo-rooted; without it the moved manifest would relocate every emitted `output_path` into `unit-specs/`. The added `output_dir` is required, not decorative.
- `test-audit-deliverable` `output_dir` → `deliverables/testing/qa-reports/` puts `checks/universal.md` at `deliverables/testing/qa-reports/checks/universal.md`, admitted by the generic workspace deliverable pattern; the old `.spec/testing/checks/` target was never lane-admitted — this also repairs a latent block.
- Test exercises all `*_pattern` keys (`subroutine_path` correctly excluded — not a path pattern), appends a child file for the directory `spec_path_pattern`, substitutes `[output_path]` per skill, detects workspace vs root form, and has no exclusion list. `loadKnownAgents` fallback covers all categories when `orchestrator.md` is absent, so the test is environment-robust.
- `ia-sections.yaml` had no prior writer; the leaf declares `unit-specs/ia-sections.yaml` as the canonical write location in `ia-deliverable.md` and names it in the gate inputs — the only reading of "move any write" consistent with a file that was never written by the skill.
- `parallel.md` example previously showed the blocked project-level pattern; now shows the workspace `unit-specs/` form. `skill-partitioning-migration.md` examples were already lane-valid.
- No AREA.md in the diff names moved paths; no index updates owed.

Nits considered and rejected: test file header comment describes the red state conditionally (accurate); `ia_sections_path` remaining handoff-supplied is a documented limitation, not a defect.

## Verdict

ready
