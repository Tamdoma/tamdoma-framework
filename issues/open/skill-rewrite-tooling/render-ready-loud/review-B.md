# Review B: render-ready-loud

Verdict: fix.

Base and target (`origin/main`): `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.
Reviewed head: `94a4346c48a9bad94e386426a69cc4f75a4c3ab1`.
Worktree was clean. Reviewed both changed files against the brief, locked design, synthesized plan, implementation report and my earlier debate artifacts. No peer review was read.

## Fixes

### F1. Separator column count is not validated

Location: `.claude/skills/test-content-quality/scripts/render-ready-core.ts:83-85`.

The header requires two cells, but the separator only requires a nonempty list of dash cells. Consequently a one-column or three-column separator is accepted in the two-column classification table. These rows are malformed table structure, not valid header rows eligible for the named skip.

Source and consequence: the actual consumed input is `.claude/skills/arch-create-ia/SKILL.md:304`, whose classification table is explicitly subject to the pilot rewrite in the brief. The real reader consumes this file through `runContentQuality` → `validateRenderReadyFields` → `standardPageSlugs`, and the exported reader is also the future rewrite-proof-harness boundary. Altering only that separator's column count leaves malformed consumed text accepted. This is the malformed-table outcome named by the brief/design and planned by D4, so the blocking basis is that outcome rather than an asserted production incident.

Review reproduction: copied today's complete skill into unique system-temp files, changing only `|-----------|----------|` to each separator below, then called the real exported `standardPageSlugs` with those paths. Both calls completed normally:

```text
|-----------|
=> ["home","about","pricing","404","privacy","terms","contact"]

|-----------|----------|----------|
=> ["home","about","pricing","404","privacy","terms","contact"]
```

The temporary directory was removed in `finally`. Because the outputs equal the literal pin, that pin cannot detect either malformed variant. Existing negatives cover a missing separator and wrong data-cell counts, but not separator-cell counts.

Required repair: require exactly two separator cells before checking their dash/alignment syntax. Add a regression covering the malformed separator counts, show it failing on this reviewed head, and show the same test passing after the fix. Keep the existing valid alignment syntax and slug extraction unchanged.

## Other criteria and evidence

- Export, explicit path, default path, named error class, exact uncertainty skip, template skip and literal expected set match the design. The taxonomy call and extraction regexes are unchanged.
- The report's correction from `When uncertain about this page` to `When unsure` is valid. The former ends in `page` and is parseable under the locked regex. The replacement proves an unparseable reworded condition without changing extraction semantics. My earlier proposed example was unsuitable and is not an additional acceptance criterion.
- The retained fail-first log shows seven behavioral failures after the export-only change, then the report records ten passing tests. These are parser-result failures, not missing-import collection errors.
- Review rerun: `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` exited 0 with 10 pass, 0 fail. This rerun checked the specific malformed-table concern and confirmed the existing tests miss F1.
- `git diff --check 852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c...HEAD` exited 0.
- Implementation report records identical before/after content-quality verdicts, `hooks:selftest` 2182 pass/0 fail, parity 17 pass/0 fail and contracts exit 0. No new concern requires repeating those suites during this initial review. Repair must rerun the planned proofs and configured checks.

## Documentation and test changes

Opened `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` and traced its runner in `content-quality-core.ts`. No documented behavior changed by this internal reader export, and no AREA file changed.

`Test-Change:` trailers in `origin/main..HEAD`: none. Checked both commit messages and `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The only matched test file is newly added; no existing test, fixture or expectation changed, so no trailer is required.

The report's statement that hook test execution typechecks the new file is inaccurate: Bun executes TypeScript without static typechecking. This is not a blocking evidence gap because no required typecheck is omitted and the runtime imports and assertions passed.

No operator action, external grant or credential is needed. No code was changed during review.

## check.repair — 2026-10-05

F1 repaired. Review A had no Fixes. No items were handed to A and no operator action remains.

Prior reviewed head: `94a4346c48a9bad94e386426a69cc4f75a4c3ab1`.
Repaired head: `5c7274359c850ec97000a4002da0f9a240720b76`.

Commits:

- `52726e6dbad97014b4aef2f6a25f42c4697d5cfc`: added two regression cases using today's complete IA skill with only its separator changed to one or three columns. Ran before the fix and observed both returning the seven slugs instead of throwing. The commit has the required `Test-Change:` trailer naming the existing test path, review-B F1 and the reason. Existing assertions were retained.
- `5c7274359c850ec97000a4002da0f9a240720b76`: changed the separator check from nonempty to exactly two cells. The alignment regex and slug extraction are unchanged.

Before evidence, `implementation/repair-F1-before.log`, exit 1:

```text
error: expected standardPageSlugs to throw RenderReadyTableError, returned [home,about,pricing,404,privacy,terms,contact]
(fail) real classification table with one column in separator throws malformed-table
(fail) real classification table with three columns in separator throws malformed-table
10 pass / 2 fail
```

After evidence, `implementation/repair-F1-after.log`, exit 0:

```text
(pass) real classification table with one column in separator throws malformed-table
(pass) real classification table with three columns in separator throws malformed-table
12 pass / 0 fail
```

Final proof and configured checks all completed with exit 0:

| Proof/check | Result | Evidence under `implementation/` |
|---|---|---|
| Criteria 1-3: targeted reader test | 12 pass / 0 fail, including named errors and both literal-set pins | `repair-F1-after.log` |
| Criterion 4: `bun run test:content-quality` before/after repair | 68 PASS / 0 FAIL each; compared ordered verdict lines and asserted equality | `repair-F1-content-before.log`, `repair-F1-content-after.log` |
| `selftest`: `bun run hooks:selftest` | 2184 pass / 0 fail, 145 files, 115.32 seconds | `repair-F1-selftest.log` |
| `parity`: `bun run hooks:parity` | 17 pass / 0 fail | `repair-F1-parity.log` |
| `contracts`: `bun run contracts:verify` | `contracts: ok`, existing warnings retained | `repair-F1-contracts.log` |
| `test`: configured parity + contracts command | both green | `repair-F1-test.log` |
| `test_changed`: configured base assertion + parity + contracts command | base `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` supplied, both green | `repair-F1-test-changed.log` |

`git diff --check` from the prior reviewed head passed. Repair changes only the reader's separator predicate and the two regression cases in the existing test file. Worktree is clean, fixture directories were removed by teardown, and no temporary helper script was created. No merge check was run during repair. The accepted valid-table missing-row limitation remains unchanged.

Repair outcome: ready for merge.

## merge — 2026-10-05

Fetched `origin`, then rebased onto `origin/main` at `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`. Git reported the branch already up to date. Prior reviewed/repaired and rebased head both remain `5c7274359c850ec97000a4002da0f9a240720b76`; no conflict or integration change occurred. Refreshed `AKROGON_BASE` from `akrogon config`: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.

All configured `checks` reran and completed with exit 0: parity, contracts, test, test_changed (with refreshed base supplied), and selftest. Evidence: `implementation/merge-parity.log`, `merge-contracts.log`, `merge-test.log`, `merge-test-changed.log`, and `merge-selftest.log`. The full hook suite passed 2184 tests across 145 files with zero failures.

Started the configured `merge_checks.verify` command, `bun run framework:verify`, with evidence in `implementation/merge-verify.log`. Push awaits its completed result.

### Merge-check failure and repair handoff

`bun run framework:verify` completed with exit 2. The fast group exited 2 and the core group exited 1. Full failing output and terminal results are retained in `implementation/merge-verify.log`. No push or merged-phase check was attempted.

Run target: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.
Rebased/run head: `5c7274359c850ec97000a4002da0f9a240720b76`.
At the end of the run, the shared `origin/main` tracking ref was `e79e424daec082fc27a9aa2ea42dae0e704064d5`; this did not change this worktree's run head. The next merge attempt must fetch and rebase again.

Failed commands observed:

| Reference | Command | Exit | Evidence |
|---|---|---|---|
| M1 | `skills:typecheck` | 2 | `render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations`, followed by implicit-any errors |
| M2 | `test:render-satellite` | 1 | 6 pass, 19 fail, 8 errors; missing `markdown-it`, missing runner result, and subsequent contact-fixture `EEXIST` errors |
| M3 | `test:renderer-colour` | 1 | `Cannot find package 'markdown-it'` from the live satellite renderer |
| M4 | `test:renderer-expectations` | 1 | Current-source reproductions of frozen renderer expectations cannot import `markdown-it` |
| M5 | `test:audit-satellite-network` | 1 | Same unresolved renderer import |
| M6 | `test:satellite-content` | 1 | Unhandled renderer import error: `Cannot find package 'markdown-it'` |
| M7 | `test:emdash-kit` | 1 | 115 pass, 1 fail: `EmDash cache and worker responses pass with fixture dependencies initially absent`; nested cold-install test run exited 1 |

Representative failing output:

```text
skills:typecheck | .claude/skills/dev-render-satellite/scripts/render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
test:renderer-colour | error: Cannot find package 'markdown-it' from '.../.claude/skills/dev-render-satellite/scripts/render-page.ts'
test:render-satellite | error: runner produced no result.json
test:render-satellite | code: "EEXIST"
test:emdash-kit | (fail) EmDash cache and worker responses pass with fixture dependencies initially absent
framework:verify:fast | Exited with code 2
framework:verify:core | Exited with code 1
```

The final visual-review self-test completed successfully (13 cases, 472.33 seconds), followed by passing spec-contract and invariant-adherence checks. The framework run therefore reached its normal terminal result rather than being interrupted.

Handed to A: diagnose and resolve M1-M7, beginning with the installed project dependencies behind the unresolved `markdown-it` import, then prove the remaining failures resolved. Several errors share that import, but no base reproduction was performed and no baseline-defect claim is made. Inspect the complete cold-install failure output before assuming M7 has the same cause. All declared checks were green before the full merge check, and the leaf reader/test repair remains unchanged.

Removed only the untracked Python `__pycache__` directory created by this suite under `test-audit-backlink-portfolio/scripts/`. Worktree is clean. No scoped code change, remote resource, broadcast or completion action occurred during this merge attempt.

## check.review after check.fix — 2026-10-05

Verdict: ready.

Prior reviewed/merge head and current head are both `5c7274359c850ec97000a4002da0f9a240720b76`. `git diff --exit-code` between them completed with exit 0 and no output. A's repair installed the declared project dependencies using `bun install`; no code, test, dependency manifest or lockfile changed, and the worktree is clean. Confirmed that `node_modules/markdown-it/package.json` now exists.

M1-M7 are resolved for the individual commands that failed. Read A's repair report and retained command logs/results. Saved the previously temporary logs under `implementation/check-fix-evidence/` so the next merge pass can inspect them:

- M1: independently reran `bun run skills:typecheck`, exit 0. Evidence: `implementation/recheck-skills-typecheck.log`.
- M2: recorded real renderer suite completed with exit 0, 145 pass / 0 fail, 482.32 seconds.
- M3-M4: recorded colour allowlist/self-test and all frozen/current renderer expectation reproductions passed, exit 0.
- M5-M6: recorded satellite audit and content suites completed with exit 0, respectively 14 and 258 pass / 0 fail.
- M7: recorded EmDash suite completed with exit 0, 116 pass / 0 fail, including the previously failing cold-install case. This verifies M7 independently rather than assuming it shares the renderer cause.

`check-fix-evidence/rerun-results.txt` retains exit 0 for M2-M7, each alongside its full command log. `check-fix-evidence/fix-proofs.log` records the targeted reader test (12 pass / 0 fail), full hook selftest (2184 pass / 0 fail), parity (17 pass / 0 fail) and contracts, all exit 0. No new code or integration concern warrants repeating those already completed runs during recheck.

No repair commit or new `Test-Change:` trailer exists or is required. No documented behavior changed. No new defect, unresolved earlier finding, operator action or repair handoff remains.

The full `framework:verify` command was not rerun in check.fix or this review. It remains required at the next merge attempt, after fetch/rebase and the refreshed base. This review approves the environment repair and its completed individual failure proofs; it does not claim the full merge gate has passed.

## merge retry — 2026-10-05

Fetched `origin` and rebased onto `origin/main` at `e79e424daec082fc27a9aa2ea42dae0e704064d5`, without conflicts. Prior reviewed head: `5c7274359c850ec97000a4002da0f9a240720b76`. Rebased head: `4340110caa4ecdbda142f5190214054926474ea6`. Refreshed `AKROGON_BASE` from config to the new target. `bun install --frozen-lockfile` completed with exit 0 and no package or lockfile changes.

Range comparison `git range-diff 852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c..5c7274359c850ec97000a4002da0f9a240720b76 e79e424daec082fc27a9aa2ea42dae0e704064d5..4340110caa4ecdbda142f5190214054926474ea6` confirms all four leaf patches unchanged:

```text
de30f4c81 = 0159253bc export/path interface
94a4346c4 = da535ea79 reader fix and original tests
52726e6db = c42c87f55 separator-width regressions
5c7274359 = 4340110ca separator-width fix
```

Rerunning all configured checks against this integration, with logs `implementation/merge-2-*.log`.

All configured checks completed with exit 0: parity, contracts, test, test_changed and selftest (2196 pass / 0 fail across 146 files, 151.64 seconds). `bun run framework:verify` completed with exit 0; the core group finished in 1860.98 seconds. Full evidence: `implementation/merge-2-verify.log`. No previously failing M1-M7 command failed in this run.

Removed the suite-created untracked Python cache directory. `git diff --check` against the rebase target passed, and `akrogon phase render-ready-loud merged --slot B --check` returned `ok`. Before push, head remains `4340110caa4ecdbda142f5190214054926474ea6`; the shared remote tracking ref has advanced to `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce`. The ordinary push will establish whether another merge requires a new integration run.

### Non-fast-forward retry

`git push origin HEAD:main` refused `4340110caa4ecdbda142f5190214054926474ea6` with `[rejected] HEAD -> main (non-fast-forward)`, exit 1. No force push was attempted.

Fetched and rebased onto `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce`, without conflicts. Refreshed `AKROGON_BASE` to this target. New head: `84c8c7be4928e11665545f9fa03e5a471e362ca1`. Range-diff from `e79e424daec082fc27a9aa2ea42dae0e704064d5..4340110caa4ecdbda142f5190214054926474ea6` to `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce..84c8c7be4928e11665545f9fa03e5a471e362ca1` shows all four leaf patches unchanged:

```text
0159253bc = ba0bf7682
da535ea79 = 0140e1555
c42c87f55 = dc7260151
4340110ca = 84c8c7be4
```

The new integration includes an upstream spec-contract reader/test change. `bun install --frozen-lockfile` again completed with exit 0 and no package changes. Repeating all configured checks and merge checks, preserving logs as `implementation/merge-3-*.log`.

All configured checks completed with exit 0 on head `84c8c7be4928e11665545f9fa03e5a471e362ca1`: parity, contracts, test, test_changed and selftest (2196 tests across 146 files, 156.80 seconds). `bun run framework:verify` completed with exit 0; its core group finished in 1825.33 seconds. Evidence is retained in `implementation/merge-3-verify.log` and the corresponding check logs. All previously failing commands passed, including the upstream spec-contract integration.

Removed the suite-created Python cache, leaving the worktree clean. `git diff --check` against `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce` passed. The pre-push invocation `akrogon phase render-ready-loud merged --slot B --check` returned `ok`. `origin/main` still points to the tested base `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce` immediately before push.

Confirmed `git push origin HEAD:main` completed with exit 0: `b82c67d78..84c8c7be4 HEAD -> main`. Pushed/tested head: `84c8c7be4928e11665545f9fa03e5a471e362ca1`. Completion-owner leaf briefs were gathered before invoking the lifecycle completion command. No outstanding scoped change or operator action remains.
