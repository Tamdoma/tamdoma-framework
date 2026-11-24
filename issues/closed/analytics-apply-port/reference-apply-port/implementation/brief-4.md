# Brief 4: U4 — regenerate context-loading coverage (plan D4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/reference-apply-port-u4`, created detached at commit `7594fb2fb9`.

## 1. Goal

Regenerate `.claude/hooks/tests/context-loading-coverage.md` with the scanner after the port landed (copies, deletions, merges are all on your worktree's HEAD). Plan decision D4; brief criterion 2 (`scan-context-loading.ts --check` exit 0).

## 2. Acceptance criteria

1. `bun .claude/hooks/tests/scan-context-loading.ts` (no flag) rewrites the coverage file from the live tree.
2. `bun .claude/hooks/tests/scan-context-loading.ts --check` exits 0 (PASS, no `coverage-drift`, no `library-target-uncovered` for `api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`).
3. The only changed file is `.claude/hooks/tests/context-loading-coverage.md`, in one commit.

## 3. Read-first list

- Leaf `plan.md` (D4): `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-port/reference-apply-port/plan.md`.
- `.claude/hooks/tests/scan-context-loading.ts` — the scanner; `--check` compares without writing (verified line ~241).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/context-loading-coverage.md` only.

Steps: `bun install --frozen-lockfile --backend=copyfile` first (the scanner requires `js-yaml`; worktree node_modules may be absent), then `bun .claude/hooks/tests/scan-context-loading.ts`, then `--check`.

Must land first: U1 copies, U2 deletions, U3 merges — all present on your creation commit; verify `git log --oneline -4` shows them before running.

## 5. Do-not, reasons and exceptions

- Do not hand-edit the coverage file — it is generated; a hand edit is exactly the defect D4 prevents.
- Do not edit SKILL.md or any other file to make the scan pass — a `library-target-uncovered` or `coverage-drift` failure against a correct regeneration is a mismatch back to A (it means the merged SKILL.md frontmatter still names removed subroutines).
- Do not run `git stash` — worktrees share one stash; set work aside as a WIP commit, and before returning `git reset --soft 7594fb2fb9` and commit once.
- Write no test and edit no test file; the coverage file is regenerated output, not a test edit, but if your diff shows anything beyond the regenerated content, that's a mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `bun .claude/hooks/tests/scan-context-loading.ts` — observe the PASS/count output.
3. `akrogon run-check --name u4-coverage-check -- bun .claude/hooks/tests/scan-context-loading.ts --check`.
4. `git add` only the coverage file; commit once: `feat(analytics-apply): regenerate context-loading coverage for ported subroutines`.
5. Report per section 8.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```
akrogon run-check --name u4-coverage-check -- bun .claude/hooks/tests/scan-context-loading.ts --check
```

No other test command is named; run none.

## 8. Done-when, evidence and report

Done when `--check` exits 0 (PASS line), the diff is only the coverage file, and the commit ID is returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
