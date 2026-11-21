# Brief 2: spec check accepts the redesign object (U2)

## 1. Goal

`check-design-instructions.ts --spec` accepts a site spec carrying `redesign` with the declared keys and refuses an undeclared key inside it. Plan decision D7.

## 2. Numbered acceptance criteria

1. Committed test `a redesign spec carrying declared redesign keys passes and an undeclared redesign key fails (redesign-carries-reason)` in `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` passes.
2. The rest of design-instructions.test.ts stays green.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` :24-26 (key sets), :110-148 (`checkSpec`, the `repair` block is the pattern to copy).

## 4. Change list and needed interfaces

Owned path: `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` only. No prerequisite, no shared test resource. Worktree created at `f3d434c8ba63ccd2be8df442ed3b71ba50037f8e`.

- Add `"redesign"` to `SITE_KEYS`.
- Add `const REDESIGN_KEYS = new Set(["replaced_revision", "operator_reason", "gate_reasons"]);`
- In `checkSpec`, mirror the repair block for `value.redesign`: when the unit is `site` and `redesign` is defined, refuse a non-mapping (`redesign must be a mapping`) and each undeclared key (`undeclared redesign key <k>`). Extend the header comment's `--spec` line only if needed to stay true.

## 5. Do-not, reasons and exceptions

- Do not touch design-prep.ts or any subroutine/doc file (U1/U3 own them).
- Do not change `--check-subroutines`.

Standing exclusions: never run any `git stash` subcommand (all worktrees share one stash; a pop can lift a sibling worker's edit); to check base behaviour use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft f3d434c8ba63ccd2be8df442ed3b71ba50037f8e` and make the unit's one returned commit. Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>`. Write and edit no test file: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence. Do not change scope or interfaces outside this brief; return a mismatch naming the conflicting requirement, the evidence and the smallest brief correction. No commit co-author lines.

Reasons and exceptions restated: the stash ban protects sibling workers (no exception); tests are locked after planning (exception: none for workers); scope changes need a revised brief from A.

## 6. Ordered steps

1. Edit the key sets and checkSpec (criterion 1).
2. Run section 7.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` once in the worktree first.

- `akrogon run-check --name u2-spec -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when both commands pass.

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read logs back with `akrogon log <path>`. Paste at most a short excerpt.

End your return with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
