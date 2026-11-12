# Sub-brief U1: entry skill + runbook log-location section

## 1. Goal

Implement plan decisions D1 and D2 of leaf `mini-blueprint-entry`: a new inline positional entry skill `.claude/skills/admin-mini-blueprint/SKILL.md` that lets the operator type `/admin-mini-blueprint <request>` to start a mini-blueprint walk, and a `## Planner Log Location` section in the runbook it points at. Addresses report #585: `/admin-design-mini-blueprint` is a handoff skill the typed-entry hook refuses; the typed positional entry does the drafting and dispatches the unchanged planner.

## 2. Acceptance criteria

1. `.claude/skills/admin-mini-blueprint/SKILL.md` exists with frontmatter carrying exactly these keys: `name`, `model: claude-opus-5-5`, `description`, `user-invocable: true`, `argument-kind: positional`. No `context`, `effort`, `output-type`, `lane`, `tools`, `allowed-tools`, `version`, `_schema_version`, `aliases`, `inputs`, `produces`, `kit` keys (an `effort` key without `context: fork` fails `contracts:verify`).
2. The body tells the main agent, in order: (a) draft the `admin-design-mini-blueprint` handoff through the existing drafting steps (`.claude/workflow/orchestrator/invoke-contract.md` + `handoff-drafting.md`); the typed text from `$ARGUMENTS` goes into `inputs.operator_prompt` as literal data inside a handoff file passed with `--existing-handoff`, never inside a shell `--overlay` argument; `outputs.log_path` follows `## Planner Log Location` in `mini-blueprint-plan.md` (pointer only — restate no path rule); the handoff's mode is whatever the existing drafting steps choose; (b) dispatch the unchanged planner through the `Skill` tool with the handoff path as the argument; (c) follow `mini-blueprint-plan.md`, whose `## Plan Approval` step runs before any phase handoff is written.
3. `.claude/workflow/orchestrator/mini-blueprint-plan.md` gains `## Planner Log Location` (insert it after `## Route Resolution`, before `## Malformed Plan Recovery`) naming both locations with `<date>` = `YYYY-MM-DD` and `<slug>` = the request lowercased, each run of characters outside `a-z` and `0-9` turned into one hyphen, leading and trailing hyphens removed:
   - active workspace: `.spec/workspaces/<active>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md`
   - no active workspace: `.spec/administration/logs/admin-design-mini-blueprint/<date>-<slug>.md`
4. `## Session-Crash Resume` step 1 points at `## Planner Log Location` instead of naming a path itself.
5. No other file changes; `typed-entry.ts`, the planner skill, `invoke-contract.md`, `handoff-drafting.md` stay untouched.

## 3. Read-first

- `.claude/skills/admin-select-extensions/SKILL.md` — the minimal-frontmatter precedent for an inline user-invocable admin skill (only `name`, `model`, `description`, `lane`, `user-invocable`, `argument-kind`; yours omits `lane` too).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — the file you edit; keep its heading style and section order.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the unchanged planner you name.
- `.claude/workflow/orchestrator/invoke-contract.md` Step 2/5 and `handoff-drafting.md` — the drafting steps your body references; the resolver flag is `--existing-handoff <json-file>`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — smallest-diff rules.

## 4. Change list and interfaces

- CREATE `.claude/skills/admin-mini-blueprint/SKILL.md` — frontmatter + body per criteria 1-2. Description 40-80 words naming typed request, drafting, dispatch, runbook.
- EDIT `.claude/workflow/orchestrator/mini-blueprint-plan.md` — new section + Session-Crash Resume step 1 repoint per criteria 3-4.
- Owned paths: exactly those two files. Prerequisite: none. Units needing this land in wave 2.

## 5. Do-not, reasons and exceptions

- Do not edit `typed-entry.ts` or any test file — hook stays byte-identical; a planned test that looks wrong is a mismatch return to A, never a test fix.
- Do not add `lane`, `effort`, `context`, `output-type` or `version` keys — absent `lane` is correct for the inline dispatching-entry shape; `effort` without `context: fork` fails contracts-verify; `version` is not runtime-enforced and the plan's exact key list binds.
- Do not restate the log path or slug rule inside the entry skill body — the entry points at the runbook section so a later leaf (log-path-rule) can replace it without touching the entry.
- Do not write the typed text into an `--overlay` shell argument in the body's wording — quotes/newlines/path-looking text must survive byte-for-byte; the file route (`--existing-handoff`) is the mechanism. Exception: a revised brief from A.

Reasons restated: the refusal the leaf removes lives in argument-kind parsing, the path rule's single home is the runbook, and byte-safety is a binding criterion. Any conflict: return a mismatch with evidence to A.

## 6. Ordered steps

1. Write `.claude/skills/admin-mini-blueprint/SKILL.md` (frontmatter then body, criteria 1-2). ~1 file, ~5 turns.
2. Edit `mini-blueprint-plan.md`: insert `## Planner Log Location` after `## Route Resolution` ends (before `## Malformed Plan Recovery`), then change Session-Crash Resume step 1 to reference it (criteria 3-4).
3. Run the targeted test command in section 7 and confirm the remaining failures are only the docs rows the wave-2 unit owns.

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent in your worktree, then from the worktree root:

`bun test ./.claude/hooks/tests/typed-entry.test.ts ./.claude/hooks/tests/mini-blueprint-entry.test.ts`

Expect: typed-entry file all pass; mini-blueprint-entry file green except the docs assertion (`/admin-mini-blueprint` in `.claude/docs/commands.md` and `llm-context.md`), which belongs to the next unit — report its output verbatim either way.

## 8. Done-when, evidence and report

Both files edited, one commit on your detached HEAD with a conventional message, test output pasted. Keep command output via `akrogon run-check --name u1-<label> --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/typed-planner-entry/mini-blueprint-entry -- <cmd>` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
