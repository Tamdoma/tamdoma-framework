# Brief 3: registration + docs for admin-client-handover (U3)

## 1. Goal

Register the new script-lane skill `admin-client-handover` (landed in this worktree at `.claude/skills/admin-client-handover/`) in every registry and doc surface so the framework's own checks pass. Plan unit U3.

## 2. Numbered acceptance criteria

1. `'admin-client-handover'` added to `SCRIPT_LANE_SKILLS` in `.claude/workflow/scripts/contracts-verify.ts`, sorted with its neighbors.
2. `skill-effort-pins.test.ts` unpinned-name list gains `'admin-client-handover'` (the skill pins `model:` but no `effort:`, like `admin-factory-update`), list stays sorted.
3. `package.json`: new script `"client:handover": "bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts"` placed with the other `client:`/skill entries by neighbors' convention; every `.ts` file under `.claude/skills/admin-client-handover/scripts/` appended to the `skills:typecheck` file list.
4. Commands tables: one row for `/admin-client-handover` in `.claude/docs/commands.md` (admin section + matching `/admin-…` section style, e.g. the `/admin-factory-update` block) and one row in `.claude/workflow/orchestrator.md`'s Commands table.
5. `.claude/hooks/tests/context-loading-coverage.md` regenerated via `bun .claude/hooks/tests/scan-context-loading.ts` (its `--check` fails 'coverage-drift' otherwise); new skill appears as `no_libraries`.
6. `bun run generate:deps` run; keep the `skill-dependencies.yaml` diff only if it actually changes (script-lane skills have no handoff inputs).
7. `bun run contracts:verify`, `bun run skills:scan`, `bun run skills:typecheck`, `bun run hooks:typecheck`, and `bun test ./.claude/hooks/tests/skill-effort-pins.test.ts` all pass.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.
- `.claude/workflow/scripts/contracts-verify.ts` lines ~327-338 (`SCRIPT_LANE_SKILLS` and its comment).
- `.claude/hooks/tests/skill-effort-pins.test.ts` lines ~120-140 (unpinned list).
- `package.json` — `skills:typecheck` list and script table conventions.
- `.claude/docs/commands.md` `/admin-factory-update` block and table; `.claude/workflow/orchestrator.md` Commands table.
- `grep -rn "admin-client-handover" .claude/` after edits to confirm coverage.

## 4. Change list and interfaces

Owned paths: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/skill-effort-pins.test.ts`, `package.json`, `.claude/docs/commands.md`, `.claude/workflow/orchestrator.md`, `.claude/hooks/tests/context-loading-coverage.md`, `.claude/workflow/skill-dependencies.yaml` (only if regenerated content differs). U1's `run-client-handover.ts` and U2's `SKILL.md`/`kit/` already exist in this worktree — read-only inputs. No shared test resource.

## 5. Do-not

- Do not edit `SKILL.md`, `kit/`, `scripts/**` (script code is landed), the planned `client-handover.test.ts`, or files outside your owned paths.
- `skill-effort-pins.test.ts` is a test file: adding the one list entry is the sanctioned registration step, not a test-logic change; do not touch assertions or other cases. Its commit carries a `Test-Change:` trailer in the final trailer block naming the added entry and that no expectation changed (trailer rule in section 8).
- Do not hand-edit `context-loading-coverage.md`; regenerate it.
- Do not create rows for skills that don't exist or change neighboring entries.
- A scope conflict returns as a **mismatch** with evidence; the only exception is a revised brief from A.
- Restated: these exclusions stand for the reasons given; only a revised brief overrides them.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in this worktree.
2. Edit contracts-verify.ts, skill-effort-pins.test.ts, package.json, commands.md, orchestrator.md.
3. Run `bun .claude/hooks/tests/scan-context-loading.ts` to regenerate the coverage doc; run `bun run generate:deps`.
4. Run the commands in section 7; fix what they surface.
5. Commit your chunk. If `skill-effort-pins.test.ts` is in the commit (it will be), end the message with:
   `Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts added 'admin-client-handover' to the unpinned-name list (registration step); no existing expectation changed`

Advisory size: 5-7 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-skills-scan -- bun run skills:scan`
- `akrogon run-check --name u3-typechecks -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'`
- `akrogon run-check --name u3-pins -- bun test ./.claude/hooks/tests/skill-effort-pins.test.ts`
- `akrogon run-check --name u3-coverage -- bun .claude/hooks/tests/scan-context-loading.ts --check`
Cite each `check <name>:` line.

## 8. Done-when, evidence and report

All commands green, one commit holding only owned paths, trailer as section 6 step 5. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
