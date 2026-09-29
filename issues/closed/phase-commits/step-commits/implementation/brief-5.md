# Brief U5: migrate remaining tests off the queue surface

## 1. Goal

Convert every surviving test assertion off `git_queue`/`git-signals`/
`drainQueue` onto the step-commit behavior (sandbox-disabled git no-ops;
fail-open preserved). No intent change beyond the git migration.

## 2. Numbered acceptance criteria

1. `dispatch-outcome.test.ts`: the `gitQueueLength` helper and its 7 asserts
   become `stepCommits()` (`readHookState(true).step_commits ?? []`); all
   cases (incl. the clean run, formerly `>0`) assert `[]` because the sandbox
   preload disables git automation. All non-git asserts unchanged.
2. `effort-evidence-reconcile.test.ts`, `effort-failures.test.ts`,
   `posttool-progression.test.ts`, `subagent-stop-completion.test.ts`: same
   helper-to-`step_commits` conversion; expectations stay empty-side
   (`toBe(0)` becomes `toEqual([])` or equivalent).
3. `posttool-skill.test.ts`: drop the `git-signals` require; determine from
   `runHook`'s env whether the spawned hook reads the sandbox config
   (disabled: assert `step_commits` empty + exit 0) or the temp root without
   config (enabled default on a non-git root: assert exit 0 fail-open plus
   the git-failure warning on stdout). Residue/deferred cases keep their
   empty-side asserts in the new form.
4. `hook-state.test.ts` repeated-approval case: replace the `git_queue` merge
   count with `step_commits` idempotency (disabled sandbox: `[]` after two
   approvals; statuses unchanged).
5. `hook-runtime-overhead.test.ts`: rewrite the two `drainQueue` source-shape
   tests to assert `skill-completion.ts` wraps `commitStepOutputs` in a
   fail-open try/catch (same `indexOf` style); keep the settings assertion
   (`posttool-git-executor.ts` absent); drop the `git-executor.ts` CLI test
   (file deleted).
6. `hook-syntax.test.ts`: remove `posttool-git-executor.ts`,
   `infrastructure/git-signals.ts`, `infrastructure/git-messages.ts` from the
   file list and `posttool-git-executor.ts` from entrypoints; add
   `infrastructure/step-commit.ts` to the syntax file list.
7. `bun test --isolate` on all 9 touched files is green; section 7 passes.

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (4 lines: sandbox
  writes `git_automation: enabled: false`, so in-process completions no-op).
- U1's landed `step-commit.ts` (disabled-first behavior) and U2's landed
  `skill-completion.ts` (exact fail-open call shape under test in AC5).
- Each owned file's git-assert site (grep `git_queue\|peekGitQueue\|
  drainQueue\|git-signals` in it first; convert only those lines plus the
  now-unused requires/helpers).

## 4. Change list and needed interfaces

Owned paths (9 test files, U4-independent): `dispatch-outcome.test.ts`,
`effort-evidence-reconcile.test.ts`, `effort-failures.test.ts`,
`posttool-progression.test.ts`, `posttool-skill.test.ts`,
`subagent-stop-completion.test.ts`, `hook-state.test.ts`,
`hook-runtime-overhead.test.ts`, `hook-syntax.test.ts`. Prerequisites:
U1-U3 landed. Independent of U4 (different files; may run in the same wave).

`step_commits` is `string[]` on hook state; read via
`(readHookState(true).step_commits ?? [])`.

## 5. Do-not, reasons and exceptions

- Do not touch source files. Test-only unit; a source defect is a mismatch
  with failing-test evidence to B. Exception: none.
- Do not touch U4's files (`git-ops.test.ts`, `step-commit.test.ts`, deleted
  git tests), `checksums.json`, or docs. Exception: none.
- Do not weaken non-git asserts to green. Convert git asserts only; any other
  failure is reported, not edited away. Exception: none.
- Do not enable git automation in these 9 files' fixtures. Disabled-default
  coverage belongs here; enabled real-git coverage belongs to U4.
  Exception: none.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: test-only, git asserts only, fixtures stay disabled, no
  weakening; mismatch with evidence rather than scope drift, unless B revises
  this brief.

## 6. Ordered steps

1. Convert the five `git_queue`-length files (AC1, AC2, AC4): helper swap,
   keep every other line. Run each file targeted after conversion.
2. Convert `posttool-skill.test.ts` (AC3): read `runHook` env first, then
   write the assert the live surface supports.
3. Rewrite the source-shape tests (AC5) and syntax lists (AC6).
4. Verify: `bun test --isolate` on all 9 files green, then section 7. About
   9 files, under 20 turns; beyond that return a mismatch with per-file
   status.

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

Targeted evidence (development runs, not substitutes):
`bun test --isolate` on each owned file.

## 8. Done-when, evidence and report

Done when AC1-AC7 hold with pasted targeted + section 7 results. Commit
owned paths only. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
