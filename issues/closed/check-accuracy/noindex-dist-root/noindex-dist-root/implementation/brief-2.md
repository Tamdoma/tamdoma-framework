# Sub-brief 2: `project_root` described as the local build root

Worktree: /home/ivan/.akrogon/worktrees/framework/noindex-dist-root-u2

## 1. Goal

Implement plan decision D5 of leaf `noindex-dist-root`: the deploy config
doc's `project_root` description matches the code, which treats it as the
local build root, not the repository root.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
   lines ~49-50: the `project_root` `description:` reads
   "Local build root where wrangler.jsonc is written and where the built
   pages are read from" (one sentence; YAML string style may keep quotes).
2. Nothing else in the file changes.
3. `grep -n "local build root" <file>` returns a hit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
  lines 40-115 (the `project_root` input block and the scan prose).

## 4. Change list and needed interfaces

Owned path:

- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`

Change: replace `description: Repository root where wrangler.jsonc is written.`
with `description: Local build root where wrangler.jsonc is written and where
the built pages are read from.` Keep indentation and `path_class` untouched.

No prerequisite units; no interfaces.

## 5. Do-not, reasons and exceptions

- Do not touch `resolve-deploy-target.md`, `preflight.md`, `bring-up.md`,
  `go-live.md`, `review-deploy.md` or any other file: sibling docs' wording is
  excluded from this leaf by design.
- Do not "fix" the scan prose at line ~110: it is already consistent once
  `project_root` means the build root.
- Do not edit code or tests: unit 1 and the locked test file own those.
- Exception: none without a revised brief from A. If the criterion conflicts
  with what you find, return a mismatch with evidence.

## 6. Ordered steps

1. Read `ponytail.md`, then the file's `project_root` block and scan prose.
2. Apply the one-line description change.
3. Run the section-7 command.

Advisory size: 1 file, under 4 turns.

## 7. Commands

- `grep -n "local build root" .claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`

Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the
`check <label>: <exit> <path>` line in the report.

## 8. Done-when, evidence and report

Both acceptance criteria hold, the diff is the one description line, committed
on the worktree's detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
