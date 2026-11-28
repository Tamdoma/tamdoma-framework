# Sub-brief 2: handoff stream forwarding and install stdin (round 2)

## 1. Goal

Repair the round-2 `Handed to A` items in `review-B.md`: the delegated CLI must enforce the stream contract at the parent boundary (F1 round 2 — an explicit older release ref hands to a generation that writes failure text to both streams), and `runInstall` must forward the caller's stdin to bun (F5). Both reproduction tests are committed red at `6e1f8685b3`; this unit makes them green with the smallest correct product change. Both changes are in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` exits 0 printing all five `-ok` lines including `release-runner-older-ref-ok`. That case ships an older-generation runner variant (failBoth writes to both streams): a successful `--check` keeps the banner and preview lines on stdout with stderr empty; the plain stop keeps stdout empty with the path and seed line exactly once on stderr; the dirty refusal likewise. Argument forwarding (the positional release ref) and exit-status propagation are exercised by the same case.
2. `bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` exits 0 printing both `-ok` lines including `install-stdin-forwarding-ok`: the root postinstall reads the piped probe line and the update completes exit 0.
3. The previously green stream behavior stays green: `bun .claude/skills/admin-factory-update/test/install.fixtures.ts` exits 0 (empty stdout on failed install, success surface byte-identical per stream).

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `runReleaseRunner` (around line 790–830), `runInstall` (around line 733–755), `failBoth`, `GIT_MAX_BUFFER`, `SpawnSyncReturns` usage.
- The three fixture files above — locked, do not edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`:

1. `runReleaseRunner`: stop inheriting the child's streams. Spawn with piped stdout and stderr, `encoding: "utf8"`, `maxBuffer: GIT_MAX_BUFFER`. After the child exits: when `child.status === 0`, write the banner (`"Running the release updater from " + incoming + "."` plus NL) and the captured stdout to `process.stdout`, and the captured stderr to `process.stderr`; when status is null or non-zero, write the banner and both captured streams to `process.stderr` and nothing to `process.stdout`. Keep the guard env var, `process.argv.slice(2)` forwarding, exit-status propagation, the temp-dir cleanup in `finally`, and the `child.error` `failBoth` branch exactly as they are. Do not print the banner before the child runs — its stream depends on the outcome.
2. `runInstall`: forward the caller's stdin by setting `stdio: ["inherit", "pipe", "pipe"]` on the `bun install` spawn (verified: bun supports mixed stdio and inherited stdin carries piped input). Everything else in `runInstall` — the capture, failure-path stderr re-emit, success-path per-stream re-emit, `rmSync` cleanup, `result.error` branch — stays exactly as it is.

The worker commits exactly one commit containing both repairs. Owned paths: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` only. Creation commit: `6e1f8685b3` (the worktree HEAD).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or harness helper: the reproductions are locked; a test that stays red once the product is correct is a mismatch returned to A with evidence. Exception: none.
- Do NOT change `failBoth`, `outLine`, `printStop`, the top-level catch or `planUpdate`; do not move the banner string's text or drop the period. Exception: none.
- Do NOT alter what counts as delegation (the `differs` check, the guard env) or which files are copied. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as WIP and, before returning, `git reset --soft 6e1f8685b3` and make the unit's one commit.
- Run commands unattended: no command waits on a human, no poll or sleep loops, slow commands run once in the foreground with the tool timeout above the expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. No env file paths on command lines. These rules reach you only here; there is no exception.

## 6. Ordered steps

1. Read the runner sections.
2. Apply the `runReleaseRunner` repair; run `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` — expect exit 0 (before: the older-ref case fails with `older-ref --check: stdout missing banner or preview lines`).
3. Apply the `runInstall` stdin line; run `timeout 300 bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` — expect exit 0 (before: `stdin-forwarding update failed: exit=1`).
4. Run `timeout 300 bun .claude/skills/admin-factory-update/test/install.fixtures.ts` — expect exit 0 (regression guard).
5. Run `timeout 110 bun run skills:typecheck` at the worktree root — expect exit 0.
6. Commit both repairs in ONE commit: `fix(factory-update): pipe delegated streams at the parent boundary, forward stdin to bun install`, body naming the round-2 F1 and F5 from review-B.md; no `Test-Change` trailer (no test file touched).

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts`
- `timeout 300 bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts`
- `timeout 300 bun .claude/skills/admin-factory-update/test/install.fixtures.ts`
- `timeout 110 bun run skills:typecheck` (at worktree root; run `bun install --frozen-lockfile` there first if node_modules is absent)

Run no other test command; the suite and checks belong to A.

## 8. Done-when, evidence and report

All three fixtures exit 0, typecheck exit 0, one commit on the worktree HEAD. Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/update-consumer-path/consumer-path-take --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
