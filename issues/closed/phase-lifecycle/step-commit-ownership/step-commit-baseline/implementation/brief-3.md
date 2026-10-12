# Sub-brief 3 — U3: update existing tests to the frozen-list contract

## 1. Goal

Update the step-commit-related test files for the new `commitStepOutputs` signature and baseline semantics (plan U3, widened to sibling consumers of the commit contract). Worker worktree: `/home/ivan/.akrogon/worktrees/framework/step-commit-baseline-u3`. Depends on U1+U2 (landed): `commitStepOutputs({files, unproven?, commitKey, ...}) → {outcome, committed, sha, holds}`, `openDeclaredOutputAuthority` captures baselines only when a `git_automation`-enabled git repo exists, `FrozenStepFile` type, holds never mark `step_commits` — and a key is marked ONLY after a real git commit succeeds.

## 2. Acceptance criteria

1. `step-commit.test.ts` compiles and passes against the new API: its `stepCommit()` helper builds `files: FrozenStepFile[]` (entries `{path, sha256: <sha256 of worktree bytes>, state:'commit'}`; absent files use `sha256:null`) instead of `outputPaths`. Behavioral assertions stay green: blueprint/direct subjects, exact-file commits, staged-sibling isolation, blocklist → 'nothing-changed', no-changes → 'nothing-changed', batch isolation, `.git`-removed → 'git-failure' carrying command + exit + stderr, index.lock → 'git-failure' bounded retries, duplicate key → 'duplicate' on second call (mark happens only after a clean commit, so the dup test's first call must actually commit — it does), disabled → 'disabled' silent + key unmarked + re-enable commits, literal `[draft]` filename.
2. `step-commit-disposition.test.ts` `seedDispatch` goes through real admission (`openDeclaredOutputAuthority(relHandoffPath, handoff, {sessionId, skillName, toolUseId})`) so records carry baselines; handoff JSON must exist at the rel path before admission; files the step "wrote" are created AFTER admission. Four tests keep their assertions.
3. `dispatch-outcome.test.ts` 'clean run records no failure_evidence and progresses': the old proxy `expect(stepCommits()).not.toEqual([])` is replaced by a proxy that still proves completion/progression ran (e.g., `record.completed_at !== undefined` plus record finalized) — this fixture has no git repo and no declared outputs, so a step COMMIT legitimately never happens; the assertion's intent (progression ran) is preserved, the commit proxy is not. Reason for the change: a key is now marked only after a successful git commit; no repo → no mark.
4. `posttool-skill.test.ts` expects `\[step-commit\] git .* failed exit` on its non-git root: this is now produced via the inline unproven path (no dispatch record → `unproven` roots → `git status` fails → 'git-failure'). If it passes untouched, leave it; if the message shape differs, update the regex to the actual emitted failure line and record the reason.
5. `effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `subagent-stop-completion.test.ts`: these fixtures have no git repo, so under the new contract `stepCommits()` is always `[]`. Every `expect(stepCommits()).not.toEqual([])` / `.length).toBeGreaterThan` is the same stale proxy from AC3 — replace each with a progression-equivalent assertion (the record's `completed_at`/`claimed_at`, `deferred_progressions` consumed, the progression observable the test already has). `expect(stepCommits()).toEqual([])` stays valid. Do NOT delete the assertions; rename their intent. Record each replacement in the report.
6. No other test file is touched; `step-commit-baseline.test.ts` is NOT yours (A owns it — leave it). If your runs reveal another suite red on the same contract, report it, do not fix.
7. All updated files pass individually: `bun test ./.claude/hooks/tests/<file>` green per file.

## 3. Read-first list

- `.claude/hooks/tests/step-commit.test.ts`, `step-commit-disposition.test.ts`, `dispatch-outcome.test.ts` (target files)
- `.claude/hooks/tests/step-commit-baseline.test.ts` (`admit`/`FrozenStepFile` style — copy, don't import)
- `.claude/hooks/tests/effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `subagent-stop-completion.test.ts` (`stepCommits()` usages and what each test actually proves)
- `.claude/hooks/tests/posttool-skill.test.ts` ~317-336 (the git-failure expectation)
- `.claude/hooks/infrastructure/step-commit.ts`, `step-baseline.ts` (landed contract)
- `.claude/hooks/pretool/declared-output-window.ts` (`openDeclaredOutputAuthority` signature)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly:
- `.claude/hooks/tests/step-commit.test.ts`
- `.claude/hooks/tests/step-commit-disposition.test.ts`
- `.claude/hooks/tests/dispatch-outcome.test.ts`
- `.claude/hooks/tests/posttool-skill.test.ts` (only if the regex genuinely needs it)
- `.claude/hooks/tests/effort-failures.test.ts`
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`

`openDeclaredOutputAuthority(handoffPath, handoff, {sessionId, skillName, toolUseId})` — handoffPath repo-relative, file on disk first for blueprint records.
`FrozenStepFile = {path, sha256: string|null, state: 'commit'|'hold', reason?}`.
`commitStepOutputs` result: `{outcome: 'committed'|'held'|'disabled'|'duplicate'|'nothing-changed'|'git-failure', committed, sha, holds: {path, reason}[]}`.

## 5. Do-not, reasons and exceptions

- Do NOT weaken coverage: each replaced proxy must still prove what the test intends (completion/progression happened) — an assertion that just always passes is a finding.
- Do NOT touch production code or `step-commit-baseline.test.ts`; a red caused by production behavior is a mismatch back to A.
- Do NOT add test cases or files: contract maintenance only.
- Do NOT seed `frozen` on records: freeze must derive from the captured baseline through the real path.
- Return a mismatch with evidence rather than changing scope; exception: revised brief from A.
- Reasons restated: `step_commits` marks only after a real commit — fixtures without git honestly produce `[]`; assertions about progression must observe progression, not commit side-effects.

## 6. Ordered steps (~7 files, ~25 turns)

1. `step-commit.test.ts`: frozen-entry helper + signature swap; outcome/message updates (AC1).
2. `step-commit-disposition.test.ts`: real-admission `seedDispatch`, write order (AC2).
3. `dispatch-outcome.test.ts`: proxy replacement (AC3).
4. `posttool-skill.test.ts`: verify or minimal regex fix (AC4).
5. `effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `subagent-stop-completion.test.ts`: proxy replacements (AC5).
6. Run each file green (AC7); run `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` — all 7 still green.

## 7. Commands

```sh
AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed
```
Run inside the worker worktree after `bun install --frozen-lockfile --backend=copyfile`. Targeted: per-file `bun test` of every owned file plus the baseline file.

## 8. Done-when, evidence and report

Every owned file green; report lists each expectation/proxy change with its reason, pasted test output, limitations, unverified criteria. Commit on the worker worktree HEAD; return the SHA. All files match `src/test-files.ts` → your commit message ends with one `Test-Change: <path> <reason>` trailer per changed file (reason: `commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
