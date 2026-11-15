# Sub-brief U3: delete Coverage sections from extension.md files + fail-contracts fixture

## 1. Goal

Implement plan decisions D5 and D6: remove the `## Phase Contracts` + `### Coverage` block from the 5 real `extension.md` files and the 11 fixture `extension.md` files that carry one, then delete the `fail-contracts` fixture directory.

## 2. Numbered acceptance criteria

1. `.claude/extensions/emdash-add-offer/extension.md`, `.claude/extensions/emdash-cms/extension.md`, `.claude/extensions/fixture-extension-proof/extension.md`, `.claude/extensions/journey-strategy-buildout/extension.md`, `.claude/extensions/redirect-continuity/extension.md` no longer contain `## Phase Contracts` or `### Coverage`.
2. The 11 fixture `extension.md` files under `.claude/hooks/tests/fixtures/extension-verify-gates/*/.claude/extensions/*/` no longer contain `## Phase Contracts` or `### Coverage`. (`fail-schema` and `fail-subroutines-key` already carry none — verify, do not edit.)
3. `.claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/` is deleted entirely.
4. `! grep -rln "Phase Contracts" .claude/extensions .claude/hooks/tests/fixtures/extension-verify-gates` exits 0.

## 3. Read-first list

- Each file's `## Phase Contracts` block. It always contains `### Coverage` with a `produced_by|consumed_by` table. Deletion range: the `## Phase Contracts` line through the line before the next `## ` heading, or EOF.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):

Real extension docs:
- `.claude/extensions/emdash-add-offer/extension.md`
- `.claude/extensions/emdash-cms/extension.md`
- `.claude/extensions/fixture-extension-proof/extension.md`
- `.claude/extensions/journey-strategy-buildout/extension.md`
- `.claude/extensions/redirect-continuity/extension.md`

Fixture extension docs (only those carrying a `## Phase Contracts` block; leave the ones without it):
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-attach/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-ext/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-ext/.claude/extensions/quality-extra/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-phase/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-self/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-subroutine/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/fail-target-absent/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass-input-dedupe/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass-mixed-attach/.claude/extensions/quality-audit/extension.md`

And delete the whole directory `.claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/` (both files inside it).

Shared test resource: none. Depends on: nothing. Must land before: U4's sweep.

## 5. Do-not, reasons and exceptions

- Do NOT delete the `fail-schema` or `fail-subroutines-key` fixture `extension.md` files — they have no table and are still needed.
- Do NOT delete fixture `extension.yaml` files — manifests stay.
- Do NOT delete the `fail-contracts` fixture's parent directory — only that one fixture dir.
- Do NOT edit the test `.ts` files — another unit owns them.
- Exception: if a fixture extension.md contains a `## Phase Contracts` block plus other `### ` content that is NOT inside the block, return a mismatch with the file and line.

## 6. Ordered steps

1. Delete the `## Phase Contracts` block from each of the 16 files.
2. Verify each file still ends cleanly.
3. Delete `.claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/` entirely.
4. Run the `! grep` command.

Advisory size: 17 paths (16 files + 1 dir), ~10-14 turns.

## 7. Commands

- `! grep -rln "Phase Contracts" .claude/extensions .claude/hooks/tests/fixtures/extension-verify-gates`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- `! grep` exits 0.
- `git diff --stat` shows only the expected deletions (no stray edits, no added files).
- Commit on this detached worktree with message `chore(phase-contract-tables): delete Phase Contracts sections from extension.md files and drop fail-contracts fixture` and a `Test-Change:` trailer for the deleted fixture path under `src/test-files.ts` matching if applicable.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
