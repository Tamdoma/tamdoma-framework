# Brief U2: remove `handoff` input declarations — backlink portfolio

Worktree: /home/ivan/.akrogon/worktrees/framework/audit-phase-inputs-u2

## 1. Goal

Remove the invocation-envelope `handoff` input declaration from the four backlink phase subroutines (plan D1, D6). The validator reads `inputs[input.key]`, so a declared `handoff` input can never be satisfied.

## 2. Acceptance criteria

1. `grep -nE 'key: *"?handoff"? *$'` over the four files returns zero hits (these files use quoted `key: "handoff"`).
2. Each file keeps every other `inputs` content byte-identical: remaining `required` entries (`target_url`, `manifest_path`, `backlink_pull_result`, `scope` is NOT declared in these files), `optional` entries, and variants unchanged.
3. The `inputs:` frontmatter block is never deleted.
4. In each file's body "Required Inputs" table, remove only the `| handoff | object | ... |` row (setup line ~66, pull ~33, analysis ~40, review ~35 — verify by grep, not line number). Every other body mention of `handoff` stays: `handoff.inputs.*` and `handoff.outputs.*` are envelope reads, not input declarations.

## 3. Read-first

- The four owned files (below).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff.
- `/home/ivan/.akrogon/worktrees/framework/audit-phase-inputs-u2/.claude/hooks/infrastructure/subroutine-registry.ts:168` — why `inputs:` stays.

## 4. Change list

Owned paths:
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md`

Change: delete the `required:` list item `- key: "handoff"` plus its `type:`/`description:` continuation lines; delete the `| handoff |` table row in the body's Required Inputs section.

No prerequisites inside the wave; no shared test resources.

## 5. Do-not

- Do not touch `outputs`, `outputs_written` (including its known malformed entries — pre-existing warnings, other leaf's scope), variants, or other `required`/`optional` entries.
- Do not reword body text other than removing the one table row per file.
- Do not write, edit, or delete any test file.
- `contracts:verify` currently prints `contracts: warn - <path> has malformed outputs_written[i]` for two of these files (analysis, review) plus sibling backlink files; those warnings are pre-existing and NOT yours to fix. The command must still exit 0.

Restated: scope is the `key: "handoff"` list-item deletion plus its table row; anything else returns to A as a mismatch.

## 6. Ordered steps

1. For each of the four files: read frontmatter, remove the `handoff` list item, remove the `| handoff |` table row. (4 files)
2. `grep -nE 'key: *"?handoff"? *$' <the four files>` → empty; `grep -n '| handoff |' <the four files>` → empty.
3. `git diff` sanity: only the list item and table row removed per file.

Advisory size: 4 files, under 20 turns.

## 7. Commands

Run after editing:

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=23cd3d8c949af473e4149891b251131ce530754b`. Expected: parity and contracts exit 0 (warnings printed are fine).

## 8. Done-when, evidence and report

All four files edited, greps clean, changed-test command green, single commit on the worktree's detached HEAD. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
