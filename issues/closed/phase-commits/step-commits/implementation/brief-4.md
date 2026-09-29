# Brief U4: step-commit + git-ops tests on real git

## 1. Goal

Plan D10 + AC1-AC8 evidence. Replace the deleted modules' tests with
`step-commit.test.ts` (real git in temp repos, no git mocks) and rewrite
`git-ops.test.ts` for the new primitives.

## 2. Numbered acceptance criteria

1. Deleted: `git-executor.test.ts`, `git-signals.test.ts`,
   `git-messages.test.ts`.
2. New `.claude/hooks/tests/step-commit.test.ts` follows the deleted
   `git-executor.test.ts` isolation pattern (mkdtemp repo, `git init`,
   user config, initial commit, `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`
   override, cache invalidates, afterAll restore + rm).
3. Real-commit cases assert via `git log --format=%B` / `git show --stat`:
   blueprint subject `<blueprint>: <phase> done (<i>/<total>)` with exactly
   the declared files; direct subject `<skill>: done`; no message contains
   `Co-Authored-By`; commit lands on the current branch including main/master
   (branch unchanged, no new branch).
4. Scoping cases: pre-staged unrelated file stays staged and out of HEAD;
   `.spec/`-rooted and `*.token` outputs commit nothing with one stdout line;
   empty changes commit nothing with one stdout line.
5. Batch isolation: two real handoffs from `batch-lane.ts create` sharing one
   parent outdir outside blocked prefixes; each `commitStepOutputs` with its
   handoff's `resolveStepOutputs` commits only its assigned files while the
   sibling's outputs sit uncommitted.
6. Negative cases: forced git failure (e.g. repo with `.git` removed after
   setup), planted `.git/index.lock` (bounded: whole test file finishes well
   under hook budget; failure mentions index.lock), and duplicate delivery
   (same key twice commits once) each print command + exit code + stderr and
   leave work uncommitted. Disabled config (`enabled: false`) runs no git and
   marks nothing.
7. `git-ops.test.ts` rewritten for keepers only: status/add/commit-only
   incl. `--only` semantics, `timeoutMs`, `exitCode`, never-throws. No
   branch/merge/scan/commit-old cases remain.
8. `bun test --isolate` on both files is green; section 7 passes.

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md` (bun test from repo root; preload sandbox; never
  spawn hooks against the checkout cwd).
- U1's landed `step-commit.ts` + `git-ops.ts` (exact names under test).
- U3's base still contains the deleted `git-executor.test.ts` header to copy
  (your worktree starts at the pre-U3 HEAD only if U3 has not landed; if it
  has, use `git show <base>:path` with base below to read the pattern).
  Base: `ead88a1771f93144035299920451266ebdd3d63d`.
- `.claude/hooks/tests/batch-scripts.test.ts:1-120` (how to invoke
  `batch-lane.ts create` in a test).
- `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`
  (why temp repos, never the checkout).

## 4. Change list and needed interfaces

Owned paths: the 3 deleted test files, `git-ops.test.ts` (rewrite),
`step-commit.test.ts` (new). Prerequisites: U1-U3 landed. Independent of U5
(different files; may run in the same wave).

`commitStepOutputs` + `resolveStepOutputs` signatures are U1's landed shape;
batch handoff `work.items[].output_path` values look like
`/.temp/<case>/out/<file>` (leading slash, strip before git pathspec or pass
through `resolveStepOutputs` which already normalizes).

## 5. Do-not, reasons and exceptions

- Do not mock git. Standing design requires real git in temp repos.
  Exception: none.
- Do not touch source files. Test-only unit; a source defect is a mismatch
  with failing-test evidence to B. Exception: none.
- Do not touch other test files (U5 owns them), `checksums.json`, or docs.
  Exception: none.
- Do not run the suite against the checkout root. Temp repos only; a test
  that commits outside mkdtemp is a defect. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: real git in temp repos, test-only, no source edits, no checkout
  writes; mismatch with evidence rather than scope drift, unless B revises
  this brief.

## 6. Ordered steps

1. Derive the case list from AC3-AC6 before code; write `step-commit.test.ts`
   isolation header first and watch one case fail red (e.g. directly against
   a bogus expectation), then green it (AC2-AC6).
2. Rewrite `git-ops.test.ts` (AC7); delete the 3 obsolete files (AC1).
3. Verify: `bun test --isolate` on both files green; full-file elapsed time
   recorded (AC8 + lock-bounded evidence); then section 7. About 5 paths,
   under 16 turns; beyond that return a mismatch.

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

Targeted evidence (development runs, not substitutes):
`bun test --isolate ./.claude/hooks/tests/step-commit.test.ts
./.claude/hooks/tests/git-ops.test.ts`

## 8. Done-when, evidence and report

Done when AC1-AC8 hold with pasted targeted + section 7 results and elapsed
time. Commit owned paths only. Limitations and unverified criteria stay
explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
