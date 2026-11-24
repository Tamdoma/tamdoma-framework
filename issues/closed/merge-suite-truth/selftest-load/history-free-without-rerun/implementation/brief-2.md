# Sub-brief 2: delete the history reader in chrome-label-context.test.ts (plan D4)

## 1. Goal

`.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` loses its base-build comparison test and everything only that test used, per plan decision D4 of leaf history-free-without-rerun.

## 2. Acceptance criteria

- The test `contexts without chrome-copy writers carry only the display-rule delta over the base build` is deleted.
- Deleted with it: imports `execFileSync` (from `node:child_process`) and `createLinkedRepo` (from `../../../hooks/tests/harness/linked-repo`); constants `REPO_ROOT`, `CONTEXT_BUILD_REL`, `PROCEDURE_FILE`; the `noChromeBatchHandoff` and `routedHandoff` handoff constants; type `BuildArgs`.
- Everything else stays byte-identical: all four remaining tests (`the prep context carries the instruction once`, `a batch with a chrome repair unit carries the instruction once`, `the slot render the batch-size-fit measures carries the instruction`), the `describe`, `expectChromeWriterContext`, `countOccurrences`, `writeHandoff`, `tmp`/`afterAll`, `SKILL`, `INSTRUCTION`, `prepHandoff`, `chromeBatchHandoff`, and the satellite-spread-copy header note.
- The header comment drops item (b) (`contexts for batches and routes that write no chrome copy are byte-for-byte the base build's output.`); the remaining description collapses to the single instruction reaching the two chrome-copy writers (prep context and chrome-repair batch context each carrying `subroutines/shared/chrome-copy-instruction.md` once with no `Label limit:`/`## Chrome facts`), keeping the `satellite-spread-copy:` paragraph.
- `bun test ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` passes in the worktree.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` — the whole file is your scope.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` only. No shared test resource; no prerequisite chunks. Worker worktree created at commit `cd021adb3d21c6df66cba68f808a18ac873b86ec` (leaf HEAD).

Interfaces: none external; the file imports `buildContext`/`buildSlotRender` from `../../_shared/scripts/context-build` — kept untouched.

## 5. Do-not, reasons and exceptions

- Do not write or edit any other file. Exception: none.
- Do not delete `join`, `resolve`, `writeFileSync`, `readFileSync`, `mkdtempSync`, `rmSync`, `tmpdir`, `afterAll`, `describe`, `expect`, `test`, `buildContext`, `buildSlotRender` — all still used by the surviving tests. Exception: none.
- Do not leave `createLinkedRepo` or `execFileSync` imported: after the deletion nothing uses them, and `git show`/`AKROGON_BASE` history reads are what this leaf removes. Exception: none.
- Do not touch the surviving tests' bodies or the handoffs they use (`prepHandoff`, `chromeBatchHandoff`). Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft cd021adb3d21c6df66cba68f808a18ac873b86ec` and make the unit's returned commit once.
- A planned test that is wrong or red is a mismatch returned to A with evidence, never a test fix in your worktree. Exception: a revised brief from A.

Reasons restated: the leaf removes history reads a consumer repo cannot satisfy; surviving assertions keep the live-shape proof, so only the base-build comparison and its exclusive helpers go.

## 6. Ordered steps

1. Read the file; delete the base-build test (criterion: it is gone).
2. Delete the imports, constants, handoffs and type only it used (criteria: no dead references; surviving tests untouched).
3. Rewrite the header comment dropping item (b) (criterion: header matches contents).
4. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the command in §7 (criterion: green).
5. Commit once, message `test(history-free-without-rerun): delete chrome-label base-build comparison`, trailer block:
   `Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts leaf brief criterion 3: deleted base-build comparison that reads git show of AKROGON_BASE, a history a consumer repo lacks; live shapes stay asserted by the kept tests`

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` (through `akrogon run-check --name u2-chrome-label -- <cmd>`).

No other test command.

## 8. Done-when, evidence and report

Done when the file holds only its three kept tests plus header/helpers, the run-check is green, and the commit lands with the `Test-Change` trailer. Report the commit id, the run-check `check` line, and a short excerpt of the bun test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
