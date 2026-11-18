# Plan: skill-template-patterns (slot A, plan.synthesis)

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-template-patterns/skill-template-patterns`
Repo: framework. Worktree: `/home/ivan/.akrogon/worktrees/framework/skill-template-patterns`, branch `skill-template-patterns`, base `AKROGON_BASE=4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd`.

## Read-first

- `.claude/skills/_template/SKILL.md` — commented `unit_execution` example at lines ~124–141; `deliverable_path` at ~258.
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — live frontmatter `unit_execution:` at lines 36–44; `deliverable_path` at ~171.
- `.claude/skills/meta-create-skill/kit/skill-template.md` — `deliverable_path` at ~134 (outputs list) and ~180 (deliverable location); has NO `unit_execution` section.
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — fenced `unit_execution:` example at ~377–381; `deliverable_path` at ~185.
- `.claude/skills/arch-create-wireframe/SKILL.md` lines ~134–142 — workspace-context lane pattern the pointers name.
- `.claude/skills/design-create-mockup/SKILL.md` lines ~116–124 — `[output_path]` output-local lane pattern the pointers name.
- `.claude/hooks/tests/unit-execution-lanes.test.ts` — checks `*_pattern` keys in every skill's live `unit_execution` frontmatter through `decideSpecPath`; does not read templates or kit files.
- `.claude/hooks/scripts/scan-skill-shape.ts` — walks all skill `.md` files for `singular_residue`/`plural_residue`; `subroutine_path:` does not match the `subroutine:` key regex.
- `learnings/LESSONS.md` line 57 + `learnings/history/2026-09-14-template-path-convention-drift.md` — lesson to retire.
- `issues/config.yaml` — checks: `bun run framework:verify:cheap`; merge_checks: `bun run framework:verify`.

## Decisions

- **D1** `_template/SKILL.md`: inside the existing `# Unit Execution` comment block, replace the commented `unit_execution:` example lines (`spec_path_pattern` through `allowed_prep`) with comment lines pointing at two live, lane-checked patterns: `arch-create-wireframe` (workspace-context lane) and `design-create-mockup` (`[output_path]` output-local lane), naming `unit-execution-lanes.test.ts` as the checker. Keep the surrounding header comments, the `parallel_mode` warning, the `Batch allowed-tools rule` block and the `---` close.
- **D2** `kit/partitioned-skill-template.md`: replace the live frontmatter `unit_execution:` block (lines 36–44) with `#` comment lines inside the frontmatter carrying the same two pointers. Keep `context_loading` above and the `# NOTE: One control plane only` + `parallel_mode: internal` alternative below; `parallelizable: true` and `context_loading.targets.subroutines` stay.
- **D3** `whole-skill-default.md`: in the Step 6a fenced `yaml` block, replace the `unit_execution:` block (including the stale `subroutine_path: "subroutines/batch/"`) with `#` comments naming the same two pointers. The prose mention at ~line 111 and the `parallelizable` rule at ~line 355 stay (field mentions, not copied patterns; `subroutine_path:` does not hit the `singular_residue` regex).
- **D4** All four files: every `handoff.outputs.deliverable_path` mention becomes `handoff.outputs.deliverable_dir` only; the "(single-file output) OR" alternative is deleted — `deliverable_dir` is required for single-file output too. In `skill-template.md` line ~180: "Write to a path under `handoff.outputs.deliverable_dir` as provided by orchestrator." No file keeps the string `deliverable_path` anywhere.
- **D5** `learnings/LESSONS.md`: delete the 2026-09-14 template-path-convention-drift line (line 57). `learnings/history/2026-09-14-template-path-convention-drift.md`: append `Applied <implementation-date> by <implementation-commit>: authoring templates point at live unit_execution patterns instead of copying them`; date and commit are filled at implementation time.
- **D6** No new committed tests. Standing-design interpretation: prose change proven by the brief's grep + the reviewing seat's reading + the existing lane test; no committed test asserting absent strings.
- **D7** Pointer wording names both skills with their lane role ("workspace-context" / "`[output_path]` output-local") and the checker `unit-execution-lanes.test.ts`, written as `#` comments so no literal `subroutine:` key appears inside a yaml fence (`singular_residue` boundary in scan-skill-shape).

## Open-for-the-plan answer

Grep at base for tests/scans reading the four files: `context-paging-walk.test.ts` skips `_template` (front matter does not parse); `batch-scripts.test.ts` includes `_template/SKILL.md` only in a log-path regex sweep that matches `.spec/...logs...` strings — unaffected; `scan-skill-shape.test.ts` writes its own fixture `_template/SKILL.md`; `audit-phase-inputs.test.ts` resolves `meta-create-skill`'s route map, not the subroutine file's body; `parallel-execution-mandate.test.ts` discovers via `fm.unit_execution !== undefined` on `SKILL.md` files only; `unit-execution-lanes.test.ts` reads only `SKILL.md` frontmatter. No test or scan pins a removed line.

## File checklist (docs: none beyond the owned files)

Affected agent/human docs: none outside the owned list — `.claude/docs/*` and `.claude/workflow/*` hits for `deliverable_path`/`spec_path_pattern` document the removed field and the live contract, not template teaching, and are outside the design's `Owned:` list.

| File | Edits |
|---|---|
| `.claude/skills/_template/SKILL.md` | D1 pointer; D4 deliverable_dir |
| `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` | D2 pointer; D4 deliverable_dir |
| `.claude/skills/meta-create-skill/kit/skill-template.md` | D4 deliverable_dir (2 sites) |
| `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` | D3 pointer; D4 deliverable_dir |
| `learnings/LESSONS.md` | D5 remove line 57 |
| `learnings/history/2026-09-14-template-path-convention-drift.md` | D5 append Applied line |

## Waves

Serial-solo — one unit, A implements the plan itself (implement-issue serial-solo rule): all six owned paths, disjoint owned set, no shared test resource, no prerequisites. Overlap with `catalog-columns` is file overlap only (catalog section, untouched by D1–D4). `learnings/LESSONS.md` is `merge=union` (`.gitattributes:3`); the merge seat checks the removed line stays absent after rebase — union merge keeps added lines, not deleted ones, so no plan-side guard is needed.

## Done-criteria → observation

| # | Criterion | Boundary / before → after | Product failure it catches | Proof command | Expected | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | Three `unit_execution` authoring sections point at `arch-create-wireframe`/`design-create-mockup`; none of the four files teaches `outputs.deliverable_path` | The four owned text files at head; before: copied pattern blocks + 5 `deliverable_path` mentions → after: pointers only | A copied stale pattern or `deliverable_path` surviving the edit | `grep -nE "spec_path_pattern\|manifest_path_pattern\|batch_assignments_pattern\|deliverable_path" .claude/skills/_template/SKILL.md .claude/skills/meta-create-skill/kit/partitioned-skill-template.md .claude/skills/meta-create-skill/kit/skill-template.md .claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` | empty output, exit 1; report records the empty result | seconds | any edit to the four files |
| 1 (pointer presence) | Pointers actually present in the three `unit_execution` surfaces | Same files, presence side | Pointer dropped or renamed silently | `grep -n "arch-create-wireframe\|design-create-mockup" .claude/skills/_template/SKILL.md .claude/skills/meta-create-skill/kit/partitioned-skill-template.md .claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` | both skill names present in each of the three files | seconds | same |
| 2 | Pointed skills' patterns pass the lane check; skill shapes stay valid | Existing `unit-execution-lanes.test.ts` + `scan-skill-shape.ts` on the leaf head; before (base): both green → after: still green | Pointer text introducing a residue violation; a pointed skill's pattern drifting out of `decideSpecPath` lanes | `bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts` and `bun run skills:scan` | both exit 0; lane test shows `arch-create-wireframe` and `design-create-mockup` allow lines | seconds | any SKILL.md/subroutine .md change in the leaf |
| 3 | Lesson stops: LESSONS.md line gone; history file carries the Applied line | The diff itself | Lesson surviving while its cause is retired; re-addition under rebase (merge seat) | `git --no-pager diff "$AKROGON_BASE"...HEAD -- learnings/` | shows the line-57 removal and the appended `Applied <date> by <commit>: ...` line | seconds | before merge |

### Checked conditions per decision

- **D1/D2/D3 vs criterion 1**: the three pointers could name a skill the lane test does not cover — traced: `arch-create-wireframe` and `design-create-mockup` both appear as `unit_execution lanes allow:` test names in the base run (log `check lanes-base: 0`), so the named targets are the checked ones. Pointer lines could reintroduce a copied pattern — covered by the criterion-1 grep, which matches any `*_pattern`/`deliverable_path` string left in the four files. A pointer line could break scan rules — `subroutine_path:` inside a `#` comment does not match the `singular_residue` `subroutine:` key regex, and yaml comments parse; covered by criterion-2 `skills:scan`.
- **D4 vs criterion 1**: replacement could leave one `deliverable_path` spelling — covered by the same grep (the pattern has no word-boundary escape; any occurrence fails the edit).
- **D5 vs criterion 3**: removing the LESSONS line while leaving the history file unchanged, or vice versa — covered by the diff check, which shows both sides of the pair. Re-addition under `merge=union` rebase cannot resurrect a deleted line unless a sibling adds it verbatim — traced, no reachability from D1–D4; recorded for the merge seat.
- **D6**: no case — the standing-design interpretation is locked.

## Verification record (this pass)

- `check lanes-base: 0` — 7 pass 0 fail, includes `arch-create-wireframe` and `design-create-mockup` (`implementation/check-lanes-base-1795005908978-1511599.log`); first attempt failed on missing `node_modules`, fixed by configured `setup` (`bun install --frozen-lockfile --backend=copyfile`).
- `check scan-base: 0` — `compliant=98 exempt=0 failures=0` (`implementation/check-scan-base-1795005910589-1511768.log`).

## Grants, env, blockers

`env_names: []` — no credential names to check. No paid, live or outside operation; all proofs are local greps and existing repo commands. No operator blockers. No model-choice criteria.

## Notes

- Brief vs design: no conflict found; design's file list and the brief's grep targets agree.
- Deliberate limitation kept: no scraper extends `unit-execution-lanes.test.ts` to templates (design, foreclosed E dissent); the pointers carry the drift-proof property instead.
