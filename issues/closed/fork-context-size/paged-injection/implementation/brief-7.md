# Sub-brief U7: static gate for page lines, settings and contract wording

## 1. Goal

One static test file proving the shipped page-line shape, the settings rule, and the contract wording — done-criteria 5, 6, 8. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u7`.

Lane HEAD already ships: ten `--page N` `!` lines in every SKILL.md, `EXPECTED_WORKER_PAGE_LINES = 10`, `"Bash(bun:*)"` in `.claude/settings.json`, and the rewritten `skill-shape-contract.md`.

## 2. Acceptance criteria

1. New file `.claude/hooks/tests/page-line-contract.test.ts`, runnable by `bun test --isolate ./.claude/hooks/tests/page-line-contract.test.ts`.
2. For every `.claude/skills/*/SKILL.md` whose body contains `inject-context` inside a `!` line: exactly ten `!` lines match the strict shape, each starts with `bun `, their `--page` numbers are ascending 1..10 in file order, and no `!` line matching `inject-context` fails the shape. Positional skills (no inject `!` line) are skipped. The strict shape is:
   - ordinary: `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS" --page N` ``
   - slot: `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render <slot> "$ARGUMENTS" --page N` ``
   Match the body lines by regex that tolerates the skill/slot name; assert name equals the directory name.
3. `.claude/settings.json` parses and `permissions.allow` contains `"Bash(bun:*)"`.
4. `skill-shape-contract.md` contains no `BEGIN INJECTED LIBRARIES`, no `single` immediately followed by a `!`-line claim (grep the whole file for `/single.{0,20}!.?`/` and for `one inject line`), and contains both the ten-page ordered contract (assert presence of `page 1` or `--page` wording plus `ten`/`10` near `!` in the contract) and the Claude-Code delivery sentence. Keep wording assertions loose but real: assert the marker sentence is gone and at least two distinctive phrases exist, not exact text.
5. `make-batch-slots.sh` emits the same ten-line shape (assert the file contains `--page` and that its emitted count per member is 10 — parse the heredoc or count `--page` occurrences).
6. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/write-batch/SKILL.md`, `.claude/skills/meta-batch-slot-1/SKILL.md`, `.claude/skills/_template/SKILL.md` — the three shapes the regex must cover (`_template` uses `[skill-name]`).
- `.claude/workflow/skill-shape-contract.md` — post-rewrite wording.
- `.claude/skills/_shared/scripts/context-pages.ts` — import `PAGE_COUNT` for the count; no other constants needed.
- `.claude/hooks/tests/slot-render.test.ts` — file-walking and frontmatter patterns to reuse.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/page-line-contract.test.ts` (new). Nothing else.

## 5. Do-not / reasons / exceptions

- Do not edit SKILL.md files, settings, docs, or source — a real defect found here returns as a mismatch with the file and evidence.
- Do not assert prose claims in docs outside `skill-shape-contract.md` — other docs' wording is reviewed by a human; the test only owns the contract file.
- Do not re-check `EXPECTED_WORKER_PAGE_LINES` — U6's file and the render test own that contract.
- The exception is a revised brief from A.

## 6. Ordered steps

1. Read the three sampled SKILL.md files and the contract file; write the test with criteria 2–5.
2. Run `bun test --isolate ./.claude/hooks/tests/page-line-contract.test.ts` — green.
3. Deliberate break: delete one `--page` line from a copy under `$TMPDIR` or invert one assertion; confirm red, revert.
4. Run the changed-test command; commit once. New file, no `Test-Change:` trailer.

Advisory size: 1 file, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/page-line-contract.test.ts`.

## 8. Done-when, evidence, report

Criteria green, checks pass, one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
