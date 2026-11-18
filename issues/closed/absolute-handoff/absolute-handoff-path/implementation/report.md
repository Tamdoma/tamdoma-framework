# Implementation report: absolute-handoff-path

Mode: serial-solo (plan's single-unit wave; `implement: subagents` config, every wave holds one unit → A implements inline, no workers).

## Base and head

- Base: `f6d78babaae90643224328b13a5a95ee9bab769d` (= `origin/main` at both refreshes; AKROGON_BASE unchanged)
- Head: `0178f6de0982fc1109d7e796cf8c1eb07a7fd4af`
- Refresh 1 (before first unit): fetch ok, rebase onto `origin/main` no-op (already at f6d78babaa).
- Refresh 2 (after last unit): fetch ok, rebase no-op. Branch did not move; no prior/new base pairs to record.

## Changed files and reasons

- `.claude/hooks/infrastructure/handoff.ts` — D1/D4: new `path.isAbsolute(p0)` branch between the `.spec` regex and the leading-slash join; longest-first raw boundary match against `repoRoot()` and `rootSpecDir()` (forward-slash normalized, trailing slashes stripped); on match, `realpathSync` input and the matched root, return `resolved` iff it stays inside `realpath(matchedRoot)`; no match falls to the unchanged leading-slash join; nonexistent/non-resolving match returns null (fail-closed, same as before). Convention comment line added for absolute in-root paths.
- `.claude/hooks/tests/handoff.test.ts` — plan pass, commit `fdc33bcb4`: 3 criterion tests (committed red-first with `Test-Change` trailer, before product code).
- `learnings/LESSONS.md` — D3: removed the `2026-10-29` absolute-`handoff_path` line (was line 243).
- `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md` — appended `Applied 2026-11-18 by .claude/hooks/infrastructure/handoff.ts (resolveRepoPath): in-repo absolute paths resolve to their file`.

## Commits

- `fdc33bcb4` test(handoff): criterion tests (red-first, plan pass)
- `0178f6de09` fix(handoff): resolver change + lesson retirement (one diff per D3)

## Commands run (kept output)

- `akrogon run-check --name handoff-abs-green -- bun test ./.claude/hooks/tests/handoff.test.ts` on uncommitted fix: `check handoff-abs-green: 0 implementation/check-handoff-abs-green-1794959076789-2030830.log` — 10 pass 0 fail.
- `akrogon run-check --name handoff-abs-final -- bun test ./.claude/hooks/tests/handoff.test.ts` on committed head `0178f6de09`: `check handoff-abs-final: 0 implementation/check-handoff-abs-final-1794959091269-2032985.log` — 10 pass 0 fail.
- `akrogon verify` on committed head `0178f6de09`: `verify leaf 0178f6de0982fc1109d7e796cf8c1eb07a7fd4af: green` (runs configured `checks`: `bun run framework:verify:cheap`, which covers the whole hooks suite including all `parseHandoffFile` consumer tests). Wall time ~4 min (whole-suite run).
- C4 diff proof: `git diff f6d78b...HEAD -- learnings/` — LESSONS.md loses only the named line; history file ends with the `Applied` line above.

## Criterion → proof result

1. Same handoff for absolute/relative/slash-rooted spellings — test `parses one handoff given as absolute...` green on head (was red pre-fix: `handoff-abs-red` log in plan.md).
2. Absolute path under `TAMDOMA_TEST_SPEC_ROOT` outside repo resolves — test green on head (red pre-fix).
3. Sibling-root prefix + symlink escape → null — test green on head; condition cases were shown red pre-commit via discarded wrong-fix edits (logs `handoff-abs-sibling-violation`, `handoff-abs-symlink-violation`, `handoff-abs-convention-violation` in plan.md).
4. Lesson retired in same diff — verified in `git diff` output above; lands in `0178f6de09` alongside the fix.

## Design inaccuracy noted for review

Design said `handoff.test.ts` is "the only test importing `infrastructure/handoff`"; nine test files import it. No scope change: owned-file list still applied, all consumer tests green under `akrogon verify`.

## Limitations

- Windows drive/UNC absolute paths are untested on POSIX; the branch uses `path.isAbsolute` on the un-normalized input and the same directory-boundary logic, so `C:/repo/...` after `\`→`/` normalization takes the same path. Linux-only evidence.
- Raw boundary match is case-sensitive (consistent with the pre-existing realpath check); `normalizeRepoRelative`'s case-insensitive prefix compare was deliberately not reused.
- No operator actions needed; no grants consumed; no `Missing:` env lines.
