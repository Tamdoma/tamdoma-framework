## 1. Goal
U4, wave 2: terminal completion only removes the admitted batch's scratch folder, D5/D5a and validation docs in D7.

## 2. Numbered acceptance criteria
1. C1 cleanup: bad declared paths and paths resolving outside the repository's scratch lane never delete anything. A-owned test verifies `src/`, the scratch root itself, and a scratch root symlink into `src/` using sentinels.
2. C4: normal completion and the terminal no-log branch remove the current batch's folder without removing siblings. No field means no change. The full A-owned proof is `bun test --isolate ./.claude/hooks/tests/batch-scratch-completion.test.ts`.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, `.claude/hooks/posttool/skill-completion.ts` (claim then evaluate then finalize), `.claude/hooks/infrastructure/{path-security,deliverable-verification,hook-logger}.ts`, and `.claude/docs/validation.md`. `per-batch-scratch-early-implementation` shows the two terminal branches but its resolved-root check fails the symlink proof. Do not copy that assumption.

## 4. Change list and needed interfaces
Own `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/docs/validation.md`. Worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u4` created at `c7ba943930a8823b5800d205d140b3f288d8779d`. U1 is landed. Import `BATCH_SCRATCH_ROOT` and `normalizeBatchScratchDir(value: string): string | null` for lexical validation. The completion handoff is re-parsed, so use the helper again. Anchor at `realpathSync(repoRoot())`, compare the existing target against `<canonical repo>/.temp/batch-scratch`, and refuse redirected root or target rather than trusting a redirected root. Prefer refusing any redirected target (avoid deleting a different batch via a link). Refuse non-directories. Missing scratch is clean; report unexpected filesystem failures with `emit` structured path and error, without masking the completion verdict. Use the minimum placement covering all terminal returns after the relevant attempt evaluation, skipping unclaimed/deferred branches. `runDeliverableVerification` must ignore scratch only, leaving existing obligations alone. Document the distinction. No shared test resources.

## 5. Do-not, reasons and exceptions
Do not edit tests or other units' files. No shell guards, sandbox changes, or code to enforce model behavior. Do not rely on an unanchored resolved scratch root. Return a mismatch with evidence unless A revises this brief. Never use `git stash`; if needed set work aside by WIP commit then `git reset --soft c7ba943930a8823b5800d205d140b3f288d8779d` before making your one returned commit. Keep scope, tests and refusal guarantees intact.

## 6. Ordered steps
Confirm terminal paths and verify ordering. Add the guarded deletion and verifier exemption, update validation documentation, run the targeted regression and commit. Advisory three files, under 16 turns.

## 7. Commands
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` then `akrogon run-check --name pbs-u4-target -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts`. No full criterion or configured verification.

## 8. Done-when, evidence and report
Return a single commit ID and explain which terminal paths call cleanup and why the earlier candidate's external sentinel survives now. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/report-u4.md` with four contents and the kept check line, read back with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
