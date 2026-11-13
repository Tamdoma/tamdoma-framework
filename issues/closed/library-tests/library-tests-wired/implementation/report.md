# Implementation report: library-tests-wired (slot A)

## Base / head

- Prior base: `b0af639281` · prior head: `49955e480b`
- Refresh: rebased onto `origin/main` `d610227a89` (fetch clean, no conflicts). New merge-base `d610227a89`, committed head `171c6733aa`.
- Commits on branch: `90ace7eabc` test files (tests-first, two `Test-Change` trailers) and `171c6733aa` package.json operands — the package.json change rides in the rebased second commit whose `test(libraries)` subject covers both edits; the net diff is the three frozen paths only.

## Changed files

- `package.json` — appended the 11 named `./.claude/skills/_shared/libraries/<name>.test.ts` operands to `test:audit-satellite-network`'s `bun test --isolate` call (D1); `run-fixtures.ts &&` kept first, the five already-wired files untouched (D2).
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts` — replaced the three machine-wide `/tmp` reads: child-reported `LAUNCHED {link, real}` paths asserted gone (D3a), child's own TMPDIR scanned after both refused launches (D3b), and the `tamdoma-browser-dirs` registry diffed before/after the failing launch (D3c). `tmpPmEntries` deleted.
- `.claude/hooks/tests/verify-aliases.test.ts` — new case counting covering package.json scripts per top-level shared-libraries test file, asserting exactly one (D4; extends the guard's own file so criterion 2a has committed proof).

## Commands and proof results

All through `akrogon run-check`; kept logs under `implementation/` in the leaf folder. Wall times for minute-sized runs noted.

| Proof | Command | Commit | Result |
|---|---|---|---|
| C1 green | `bun run test:audit-satellite-network` | pre-rebase same tree | 271 pass 0 fail, 23 files, 199 s; output names all 11 added files (`check c1-green: 0`) |
| C1 red | same, temporary `expect(false).toBe(true)` in build-record.test.ts | same | 1 fail, script exits 1 (`check c1-red: 1`); reverted, not committed |
| C2 red | `AKROGON_BASE=<old base> bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` | pre-wiring | new case fails naming all 11 `none` (`check guard-c2-red-before: 1`) |
| C2 green | `AKROGON_BASE=d610227a89 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` | `171c6733aa` | 30 pass 0 fail, nothing orphaned or unwired (`check c2-guard-newbase: 0`) |
| C3 fail-before | HEAD file + `/tmp` churn loop, `--test-name-pattern "a throw between runtime mint"` | base | 1 fail naming six foreign churn paths (`check churn-red-before2: 1`) |
| C3 green | edited file + churn loop | pre-rebase same tree | 5 pass 0 fail, 33.75 s (`check runtime-churn-green: 0`) |
| C3-R1 | drop `removeBrowserRuntime` from `closeBrowser` | same | long-TMPDIR test red (`check break-close-leak: 1`); reverted |
| C3-R2 | `mkdtempSync` above XDG check in `mintBrowserRuntime` | same | refusal test red, own-TMPDIR names 2 dirs (`check break-refuse-leak: 1`); reverted |
| C3-R3 | drop `removeBrowserRuntime` from launch catch | same | post-mint-throw test red on `pm-00f5d4c6` (`check break-throw-leak: 1`); reverted |
| C3-R4 | mint under literal `/tmp` | same | `real dir escaped TMPDIR` red (`check break-tmp-mint: 1`); reverted |
| checks | `akrogon verify` (runs `framework:verify:cheap` on fresh checkout) | `171c6733aa` | green |

Criterion-proof reruns at implement end: C1 and C3 carried over — the base delta `b0af639281..d610227a89` touches no file any proof reads (checked: no package.json/script, page-measure, browser-owner, contracts-verify or lockfile overlap). C2 rerun because `AKROGON_BASE` itself moved.

## Notes and limitations

- Worktree had no `node_modules`; ran configured setup `bun install --frozen-lockfile --backend=copyfile` (845 packages, blocked 3 postinstalls — same as main).
- All work done inline (this pass resumed with every unit already landed); no workers, no worker worktrees, no grant-covered operations (`grants: []`), no `Missing:` env lines.
- The churn loop is uncommitted proof setup per design (six `mktemp`+0.15 s-hold loops); single fast churn does not trip the snapshot — lesson recorded at `learnings/history/2026-11-13-churn-snapshot-race-window.md` in the main checkout (operator-committed).
- Limitation: `page-measure.test.ts` is also edited by in-flight leaf `label-lines`; whichever version lands runs under the new operands (design's named consumer note). `ps`-scanning page-measure tests may still race under full `framework:verify:core` parallel load — watched via `akrogon flaky`, per design exclusions.
- No docs affected (plan's doc line verified: `test-audit-satellite-network/SKILL.md:136` names the script, not operands).
