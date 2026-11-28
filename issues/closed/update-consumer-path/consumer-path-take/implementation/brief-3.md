# Sub-brief 3: preserve unique child stdout diagnostics on delegated failure (F6)

## 1. Goal

Repair F6 from `review-B.md` round 3: on a non-zero delegated exit, the parent currently forwards only the child's captured stderr, so diagnostics the child wrote to stdout alone (real case: an older-generation updater whose `bun install` inherits streams, with a root postinstall printing its diagnosis to stdout) are lost entirely. The reproduction test is committed red at `884419b185`; this unit makes it green with the smallest correct change in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the `runReleaseRunner` non-zero branch only.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` exits 0 printing all three `-ok` lines including `install-delegated-diag-ok`: exit 1, parent stdout empty, the stdout-only diagnosis `Cannot build assets: generated input missing` exactly once on stderr, the mirrored `bun install failed (exit 1)` exactly once on stderr (it reaches the parent on both child streams), the recovery line present on stderr.
2. `bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` exits 0 printing all five `-ok` lines — the older-ref stop/refusal/preview streams and the exit-7 stub must not change behavior.
3. `bun .claude/skills/admin-factory-update/test/install.fixtures.ts` exits 0 (direct-run install behavior untouched).

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the `runReleaseRunner` outcome branch (around line 814–845).
- `.claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` — the red F6 case at the bottom (locked).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, one branch. In `runReleaseRunner`, the non-zero-exit branch currently writes banner plus captured stderr to `process.stderr` and drops captured stdout. Change it to additionally forward the child's captured stdout lines that are not already present in the child's captured stderr, so unique diagnostics survive while mirrored text stays once:

- Compute the line multiset of `child.stderr` (split on NL, exact string comparison per line).
- From `child.stdout` split on NL, keep each line whose exact text does not appear in the stderr multiset (a line consumed per occurrence is unnecessary — presence/absence is enough; mirrored failure text is byte-identical across streams in every generation).
- Emit order on stderr: banner first, then the filtered stdout lines (each with trailing NL, skipping the empty tail element), then the captured stderr verbatim. Rationale: the parent's own line first, then the child's output in its original stream order — the stdout-unique lines precede the stderr body, which is the order the inherited child would have shown them (install output precedes the updater's failure lines).
- If nothing survives the filter, write nothing extra.
- The exit-0 branch, banner text, exit-status propagation, spawn options, guard env and cleanup stay exactly as they are.

The worker commits exactly one commit. Owned paths: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` only. Creation commit: `884419b185`.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or helper; locked. A test red once the product is correct is a mismatch returned to A. Exception: none.
- Do NOT touch `runInstall`, `failBoth`, the exit-0 branch of the handoff, or the banner text. Exception: none.
- Do NOT deduplicate within the child's stderr itself — only filter stdout against stderr. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Never run any `git stash` subcommand (shared stash across worktrees). To set work aside: WIP commit, then `git reset --soft 884419b185` before the final single commit.
- Run commands unattended: nothing waits on a human, no poll or sleep loops, slow commands once in the foreground with timeouts above expected run time. Re-express harness denials inside the same grant and identity; otherwise return a mismatch with the denial verbatim. No env file paths on command lines. No exception.

## 6. Ordered steps

1. Read the outcome branch.
2. Apply the filtered-forward change with a brief comment naming the mirrored-generation case.
3. Run `timeout 300 bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` — expect exit 0 (before: `delegated install failure: diagnostic line count 0 on stderr`).
4. Run `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` — expect exit 0, all five lines.
5. Run `timeout 300 bun .claude/skills/admin-factory-update/test/install.fixtures.ts` — expect exit 0.
6. Run `timeout 110 bun run skills:typecheck` at the worktree root (`bun install --frozen-lockfile` first if needed) — expect exit 0.
7. ONE commit: `fix(factory-update): forward unique child stdout diagnostics on delegated failure`, body naming F6 from review-B.md; no `Test-Change` trailer.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `timeout 300 bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts`
- `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts`
- `timeout 300 bun .claude/skills/admin-factory-update/test/install.fixtures.ts`
- `timeout 110 bun run skills:typecheck`

No other test command; the suite and checks belong to A.

## 8. Done-when, evidence and report

All three fixtures exit 0, typecheck exit 0, one commit. Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/update-consumer-path/consumer-path-take --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
