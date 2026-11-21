# Brief 1: inject the shared apply-change skeleton into rendered context

## 1. Goal

Plan decisions D1-D5 and D7. When a selected subroutine file names `_shared/subroutines/targeted/apply-change.md`, the context builder adds the shared skeleton as its own section, once, right after that wrapper's section. Then every apply-change worker receives Steps 1-6, including "Step 6: Write the Standard Log", without reading the file.

## 2. Acceptance criteria

1. For each of the 11 wrapper routes (read from route maps by the test), `inject-context.ts <skill> <handoff>` exits 0. The output holds `## Shared subroutine: targeted/apply-change` once, after `## Subroutine: targeted/apply-change`, and "Step 6: Write the Standard Log" once, after that title. The same render with `--page 1` exits 0.
2. `arch-research-keywords` route `targeted` renders no `## Shared subroutine: targeted/apply-change` section and no "Step 6: Write the Standard Log".
3. `.claude/workflow/skill-shape-contract.md:54` gains one sentence stating the injection.

The planned tests already exist in `.claude/hooks/tests/apply-change-routes.test.ts` (committed). Run them, and do not edit them.

## 3. Read first

- `.claude/skills/_shared/scripts/context-build.ts:236-241` (`section(title, file)` helper: pushes `## <title>\n\n<file text trimmed>\n`, and fails if the file is missing)
- `.claude/skills/_shared/scripts/context-build.ts:323-343` (subroutine loop, and the forms/formspark precedent)
- `.claude/skills/write-content/subroutines/targeted/apply-change.md:19-25` (wrapper text)
- `.claude/workflow/skill-shape-contract.md:54`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `.claude/skills/_shared/scripts/context-build.ts`, in the `for (const s of selected)` loop. Read the file text once. Push the wrapper section as today. Then, if the text includes `_shared/subroutines/targeted/apply-change.md` and no section titled `Shared subroutine: targeted/apply-change` has been pushed yet, call `section('Shared subroutine: targeted/apply-change', join(root, '.claude', 'skills', '_shared', 'subroutines', 'targeted', 'apply-change.md'))` and return its failure if it returns one. Add a short comment like the formspark one, explaining that the key is the selected file's text.
- `.claude/workflow/skill-shape-contract.md:54`: append one sentence. Example: "A selected subroutine whose text names `_shared/subroutines/targeted/apply-change.md` gets that shared file printed as its own context section right after it, so the worker does not read it."
- Owned paths: those two files only. No prerequisites. No shared live test resource. Created at commit `511349c9de286624ca4dcbee3cd98c781fc5c679`.

## 5. Do not

- Do not edit any test, wrapper file, parent SKILL.md, `_shared/common-boilerplate.md`, the log-facts contract, hooks, or `.claude/skills/_shared/subroutines/targeted/apply-change.md` (unit 2 owns it). The design excludes them, and unit 2 runs in parallel.
- Do not key on the skill name or the subroutine id. The design locks keying on file text, and arch-research-keywords' own `targeted/apply-change` must stay without the skeleton.
- If a planned test is wrong or stays red with correct code, return a mismatch with evidence instead of changing scope or tests. The exception is a revised brief from A.
- Never run any `git stash` subcommand. Worktrees share one stash. To set work aside, make a WIP commit, then `git reset --soft 511349c9de286624ca4dcbee3cd98c781fc5c679` before returning and make one commit for the unit.

Reasons restated: the excluded files are out of design scope or owned by unit 2, keying on file text is a locked decision, tests are A's, and the stash is shared.

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `context-build.ts` (criteria 1 and 2).
3. Edit `skill-shape-contract.md:54` (criterion 3).
4. Run the command in section 7. All 30 tests should pass.
5. Commit once, without a Co-Authored-By line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-routes -- bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when and report

Both commands exit 0, and one commit is returned. Cite the `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
