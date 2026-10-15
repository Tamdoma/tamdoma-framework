# Comparison record — check.fix round 5 (F7 repair)

## First run

- command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`
- args/scope: verbatim recorded merge-rejected command; whole configured check, full suite scope
- cwd: `/home/ivan/.akrogon/worktrees/framework/technical-pack-selection`
- run: `5a9f9100-f113-4b74-849f-818f83ae3965`, exit 1
- base/head: `f3076a06b80f15b1b35376561d96da014ff8aa47` / `4d6ec7828aaedfc54a4fc609c079532ffe899bcb`
- material conditions: locked install green; `framework:verify:cheap` green; `hooks:selftest` 3770 pass / 1 fail; `framework:verify:core` not_run (fast stage exited 1)
- log: `implementation/check-verify-1791994448298-1381958.log`

## Failing units (first run)

| unit | runner/stage | file/suite | outcome |
|------|--------------|------------|---------|
| `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` | hooks:selftest (bun test, 8x parallel, 30s timeout) | `.claude/hooks/tests/batch-size-fit.test.ts` | fail — timed out after 30000ms |

No cause in the leaf diff: `git diff f3076a06b..HEAD --name-only` touches `test-audit-backlink-portfolio`, `test-audit-technical-seo` recording, `backlink-audit-spine` fixtures/test, `skill-dependencies.yaml`, `package.json`; `batch-size-fit.test.ts` and hook infrastructure are untouched. 36498ms runtime vs 30000ms timeout is a load-shaped timeout; sibling lanes run concurrently on this host.

## Retry

- Retry run: `da7b8b1b-5ed4-4c40-8595-1a7730bd5540`, same command/args/scope verbatim, same cwd, same head `4d6ec7828aaedfc54a4fc609c079532ffe899bcb`, exit 0. Log: `implementation/check-verify-1791995220788-2412446.log`.
- Outcome: `framework:verify:fast` exit 0 (228.3s), `framework:verify:core` exit 0 (361.0s), 0 `(fail)` lines; `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` passed in 2442.55ms (first-run 36498.66ms timeout — load-shaped).
- Disposition: `inconsistent` — the check is green at this head on the verbatim retry; no base run needed.
