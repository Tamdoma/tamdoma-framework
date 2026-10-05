# Sub-brief U4: ten page lines in every SKILL.md + generator + render-test update

## 1. Goal

Replace the single inject line with ten ordered page lines in all 72 SKILL.md files that carry one, update the slot generator, flip `EXPECTED_WORKER_PAGE_LINES` to `10`, and update `slot-render.test.ts` fixtures to the new worker shape. Plan decision D7. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u4`.

You start from a lane HEAD that already contains the U1 commit: `inject-context.ts` accepts `--page N`, and `context-pages.ts` exports `EXPECTED_WORKER_PAGE_LINES = 1`.

## 2. Acceptance criteria

1. Every `.claude/skills/*/SKILL.md` whose body matches `inject-context` carries exactly ten `!` lines, consecutive in the same position the single line occupied, N ascending 1..10:
   - ordinary skills: `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS" --page N` ``
   - the ten `meta-batch-slot-*` skills: `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render <slot> "$ARGUMENTS" --page N` ``
   `<skill>`/`<slot>` is each file's own name. No other inject line remains; no other line changes. `_template/SKILL.md` is included.
2. `.claude/skills/_shared/scripts/make-batch-slots.sh` emits the same ten-line shape for `--render` slots (unroll or loop the heredoc into the literal ten lines).
3. `EXPECTED_WORKER_PAGE_LINES` in `.claude/skills/_shared/scripts/context-pages.ts` is `10` (one-line change plus remove the `ponytail:` transition comment).
4. `.claude/hooks/tests/slot-render.test.ts` updated: `expectedFor` derives expected output from the 10-page-line worker shape (first line replaced by context, other nine dropped); `writeTempSkill` emits 10 page lines for the success fixture; count tests still refuse 0 and 2 lines and may add an unordered-10 refusal. `bun test --isolate ./.claude/hooks/tests/slot-render.test.ts ./.claude/hooks/tests/inject-context.test.ts` passes.
5. `bun run hooks:parity && bun run contracts:verify` passes; `grep -c 'inject-context'` per edited SKILL.md is 10.

## 3. Read-first list

- `.claude/skills/write-batch/SKILL.md` and `.claude/skills/meta-batch-slot-1/SKILL.md` — the two line shapes.
- `.claude/skills/_shared/scripts/inject-context.ts` (post-U1) and `.claude/skills/_shared/scripts/context-pages.ts` — the flag you are targeting and the const you flip.
- `.claude/skills/_shared/scripts/make-batch-slots.sh`, `.claude/hooks/tests/slot-render.test.ts` — the generator and test contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: all 72 `.claude/skills/*/SKILL.md` carrying an inject line (list via `grep -rln 'inject-context' .claude/skills/*/SKILL.md`), `.claude/skills/_shared/scripts/make-batch-slots.sh`, `.claude/hooks/tests/slot-render.test.ts`, `.claude/skills/_shared/scripts/context-pages.ts` (constant flip only).

Do the rewrite with a small `$TMPDIR` script (Bun or shell): read each file, find the inject line, emit the ten lines. Verify with `grep -n` on a sample (one ordinary skill, one slot, `_template`) and the count grep. Delete the helper after use; it is not committed.

## 5. Do-not / reasons / exceptions

- Do not touch `inject-context.ts`, `context-build.ts`, the validator, settings, or contract docs — other units own them (context-pages.ts only for the constant flip).
- Do not change any non-inject line in SKILL.md files — frontmatter, prose and other `!` lines (e.g. `cat` loaders) stay byte-identical.
- Do not add guards, `|| true`, or extra shell to page lines — strict injector call only.
- If a SKILL.md carries an inject line that matches neither shape, return a mismatch naming it; do not improvise a third shape.
- These exclusions keep the diff mechanical and collision-free; the exception is a revised brief from A.

## 6. Ordered steps

1. Write and run the rewrite script over the 72 files; verify counts and three sampled files (criterion 1).
2. Update `make-batch-slots.sh` heredoc to emit the ten lines (criterion 2); do not run it — compare its emitted shape to the rewritten `meta-batch-slot-1/SKILL.md` manually.
3. Flip `EXPECTED_WORKER_PAGE_LINES` to `10` and drop the transition comment (criterion 3).
4. Update `slot-render.test.ts` (criterion 4).
5. Run the changed-test commands; commit once with a `Test-Change: .claude/hooks/tests/slot-render.test.ts <reason>` trailer naming the page-line shape change; note in the trailer that no existing expectation's intent changed, only the fixture shape.

Advisory size: ~75 files (72 mechanical), under 30 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/slot-render.test.ts ./.claude/hooks/tests/inject-context.test.ts`.

## 8. Done-when, evidence, report

Criteria green; grep counts 10 per file; checks pass; one commit on the worktree HEAD with the `Test-Change:` trailer. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
