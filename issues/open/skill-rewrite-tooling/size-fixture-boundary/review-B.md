# Review B: size-fixture-boundary

Verdict: **nits**. No blocking Fix found.

Base/target (`origin/main`): `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.
Reviewed head: `6e587c3bc3a8ebde514efff7b83c089b2159eab9`.
Reviewed all eight changed files against the brief, locked design, final plan and implementation report. Earlier B positions/rebuttal informed inspection but supplied no additional acceptance criteria.

## Findings

N1. The singleton premise does not isolate total-context overflow. The added copyRenderPages helper returns a length lower bound when pageBodies fails. With four 56 KiB notes, the real copied render reports line-over-page (lineLength 57,369) before context-over-limit, and pagesNeeded=12 is a lower bound rather than twelve successfully cut pages. This still legitimately exercises singleton unit-over-limit, because fitSlot maps any singleton fit failure to that refusal. The prior five 44 KiB notes also exceeded the line budget, so the report's claim that this existing case shared the shorter-context fragility is incorrect. Deferred because neither the original singleton assertion nor the leaf's limit/split criteria require a singleton context-over-limit-only case. Promote to Fix if this case becomes the sole proof of total-context singleton refusal, or an actual criterion requires that specific reason. Clarify the report/premise wording when convenient.

N2. The implementation report says the equality batches span two pages, but a representative three-item equality-shaped handoff through the actual copied builder rendered 80,541 characters across three pages. This agrees with the fixed approximately 80 K pad and the passing `pages >= 2` assertion. Deferred because the locked proof is multipage equality, not an exact two-page result, and the test independently compares fit output with all ten injected pages. Promote to Fix only if a criterion depends on exact two-page sizing or the fit/render equality stops being checked.

## Verification

- Re-ran `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`: **24 pass, 0 fail, 142 expect calls**, 2.34 seconds. Baseline was 24/133. Counts do not shrink.
- Slot crosses at item 1061, with context fitting and render requiring 11 pages. The copied handoff-schema rule emits the specific context-over-limit refusal. Dispatch claim identity remains asserted.
- Inspected fixed fixture mappings, absent principles-size.md dependency, context_loading branch, real copied imports, Git-root verification and child cwd/environment alignment. Real-worker pool cases remain on the original tree. Production runtime sources are unchanged.
- Additional real-builder probes used makeSizeFitCopy/pinCopyEnv and copied production context-build/context-pages. Empty minimal handoff render: 79,750 characters. Three-item equality-shaped render: 80,541 characters / 3 pages. Singleton render: 310,382 characters, line-over-page plus context-over-limit. These probes explain N1/N2. All probe copies were removed in finally blocks.
- `git diff --check 852bf22...HEAD` passed. `context-paging-walk.test.ts` has no diff.
- Accepted reported criterion-1 scratch evidence: identical shortened production prose, old tests 3 fail/21 pass, repaired tests 24 pass/142 assertions. Failures were slot crossing, multipage assertion and 4+1 versus 3+2, with valid frontmatter and inject lines preserved.
- Accepted reported independent scratch mutations: context-over-limit refusal disabled, reported pages corrupted, repair cap forced to two. Each targeted assertion failed and mutations were reverted. Source inspection confirms these mutations exercise the retained independent assertions.
- Accepted final configured checks in report: hooks:selftest 2,172 pass/0 fail, hooks:parity 17 pass, contracts:verify successful. No missing check evidence or diff-related concern requires repeating the full suite. Reported unchanged context-paging-walk run passed 5 tests/3,078 assertions.

No documented behavior changed. Opened the hook area/test documentation describing selftest and sandbox behavior. No AREA.md is changed. Verified the cited Git-parent-discovery and Bun test-path lessons against their history evidence.

## Test-Change trailers

Reviewed `origin/main..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`:

- `9d5ddbe56`: `Test-Change: .claude/hooks/tests/slot-render-fit.test.ts brief done-criteria require the size test off real write-batch text (leaf plan D5/D9); no production behavior changed, the same rule+slot+limit are exercised on a fixed fixture`.
  Accepted: the brief directly requires removing real skill-size coupling, and the existing limit/dispatch assertions remain.
- `6e587c3bc`: `Test-Change: .claude/hooks/tests/batch-size-fit.test.ts brief done-criteria require the size tests off real write-batch text (leaf plan D5/D6); moved 3 size-boundary cases to fixed fixture, all other cases unchanged`.
  Accepted: fixture migration and retuned fixed note sizes preserve the independent page comparison and literal stable split. Singleton migration is expressly in the final plan, with its original generic refusal assertions retained.
- `177de1161`: only new fixture/helper files. No existing matched test file changes, so no trailer is required.

## Operator actions

None. No credentials, external calls or live resources are required.

## Merge attempt 2026-10-05

Rebase target at fetch/rebase: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`. Prior reviewed and rebased head: `6e587c3bc3a8ebde514efff7b83c089b2159eab9`. Rebase reported up to date, with no conflicts or source changes. Post-rebase config refreshed AKROGON_BASE to `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`. The shared origin/main ref subsequently advanced during checks; no push was attempted.

All configured checks completed successfully: parity, contracts, test, test_changed and selftest. Selftest: 2,172 pass / 0 fail / 17,791 assertions, 114.22 seconds.

Configured merge check `bun run framework:verify` completed with **exit 2**, 1,408.49 seconds. Full evidence: `implementation/merge-evidence/verify.log`; all command exits and durations: `implementation/merge-evidence/results.tsv`.

Failing component exits:

```text
framework:verify:fast | skills:typecheck                   | Exited with code 2
framework:verify:fast | Exited with code 2
framework:verify:core | test:render-satellite                          | Exited with code 1
framework:verify:core | test:renderer-colour                           | Exited with code 1
framework:verify:core | test:renderer-expectations                     | Exited with code 1
framework:verify:core | test:audit-satellite-network                   | Exited with code 1
framework:verify:core | test:satellite-content                         | Exited with code 1
framework:verify:core | test:emdash-kit                                | Exited with code 1
framework:verify:core | Exited with code 1
```

Concrete output includes:

```text
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
framework:verify:core | test:render-satellite                          | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:render-satellite                          | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:render-satellite                          | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:renderer-colour                           | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:renderer-expectations                     | [FAIL] current source reproduces frozen 1.6.3: Cannot find package 'markdown-it' imported from /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts
framework:verify:core | test:audit-satellite-network                   | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:satellite-content                         | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:emdash-kit                                | + error: Cannot find module 'astro/cache/memory' from '/tmp/akrogon-1000/size-fixture-boundar-2c1c9e182ac0/emdash-cold-install-1P62Yo/.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts'
framework:verify:core | test:emdash-kit                                | + error: Cannot find module '@playwright/test' from '/tmp/akrogon-1000/size-fixture-boundar-2c1c9e182ac0/emdash-cold-install-1P62Yo/.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts'
framework:verify:core | test:variant-parity                            | [FAIL] native:scenario:nav/init-count — z-index start: expected 1, got 4; z-index end: expected 1, got 4
framework:verify:core | test:variant-parity                            | [FAIL] native:scenario:faq/open — opacity end: expected 1, got 0.5
```

The missing markdown-it package blocks skills:typecheck and several renderer consumers. Additional completed failures include EmDash cold-install dependency resolution and variant-parity browser expectations. These failures are in the required whole-framework merge check, so the branch must not push. No base-defect claim is made. Hand back to A under the merge skill's red-check rule to diagnose and repair these failures, starting with project dependency resolution. The log preserves all failing names and terminal results.

No Test-Change preflight or merged transition was attempted because the merge check is red. No external grant was used and no broadcast was sent. Generated untracked Python bytecode was removed.

Reusable N1 saved as `learnings/history/2026-10-05-size-fit-singleton-line-budget.md` with its mechanism line appended to the registered checkout's learnings/LESSONS.md, left uncommitted for the operator as instructed.

## Re-check after check.fix — 2026-10-05

Verdict: **nits**, retaining N1/N2. No new blocking finding introduced by the repair.

Prior reviewed head and current head are both `6e587c3bc3a8ebde514efff7b83c089b2159eab9`. `git diff 6e587c3bc3a8ebde514efff7b83c089b2159eab9..HEAD` is empty and the checkout is clean. Repair is installation of the existing project dependencies with bun install, not a source or lockfile change. No new Test-Change trailers are needed. No documented behavior changed.

Independent verification this pass:

- markdown-it, @playwright/test and astro/cache/memory resolve from this worktree's node_modules.
- `bun run skills:typecheck`: completed exit 0, resolving the earlier TS2307 and consequent typing errors.
- `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`: completed exit 0, 24 pass / 0 fail / 142 assertions. Slot still crosses at item 1061 and emits the specific context-over-limit block.

Accepted the repair report's completed reruns of every previously failing component: skills:typecheck, render-satellite, renderer-colour, renderer-expectations, audit-satellite-network, satellite-content, emdash-kit and variant-parity all passed. The renderer/dependency failure is addressed by the installed dependencies. A successful variant-parity rerun establishes the current pass, but attributing its previous browser differences specifically to concurrent load remains an inference.

The prior full framework:verify failure is not replaced by a full successful run yet. The configured merge check must rerun after rebase in the merge phase. Initial criterion proofs and configured-check evidence remain valid for the unchanged source; no new acceptance scenario is introduced by this environment repair.

No operator action is required. Move back to merge for the required full integration check and push preflight.

## Merge retry 2026-10-05

Clean rebase onto e79e424daec082fc27a9aa2ea42dae0e704064d5. Prior reviewed head 6e587c3bc3a8ebde514efff7b83c089b2159eab9; rebased head e201ba3cb93358f72e828e39c9761e5de6c1a9ba. Range-diff shows all three leaf patches identical. Refreshed AKROGON_BASE=e79e424daec082fc27a9aa2ea42dae0e704064d5. Frozen dependency install completed with no changes. Checks recorded under implementation/merge-evidence-2/.

All configured checks passed at e201ba3cb93358f72e828e39c9761e5de6c1a9ba: parity, contracts, test, test_changed, selftest (2,184 pass / 0 fail / 17,844 assertions, 155.37 seconds). Configured framework:verify completed exit 0 in 2,021.97 seconds; core exit 0 in 1,858.76 seconds. Full logs and exact exit/duration table are in implementation/merge-evidence-2/. The renderer suite passed 145 tests. Generated Python bytecode made the first clean-tree preflight refuse; removed only that generated untracked cache, without changing source or integration. No scoped outstanding source changes remain.

Push of e201ba3cb was rejected non-fast-forward. Fetched and rebased cleanly onto b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce, yielding 740cb67f643a8f766a4117fff20d1e7196c299fb. All three leaf patches remain identical by range-diff. Config refreshed AKROGON_BASE=b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce. Repeating checks under implementation/merge-evidence-3/.

All configured checks passed at 740cb67f643a8f766a4117fff20d1e7196c299fb after the competing push: parity, contracts, test, test_changed, selftest (2,184 pass / 0 fail / 17,844 assertions, 150.76 seconds), framework:verify (exit 0, 1,991.43 seconds). Full evidence: implementation/merge-evidence-3/ with results.tsv and per-command logs. Removed generated untracked Python bytecode only. No source changed during verification.

Second competing push rejected 740cb67f6. Fetched/rebased cleanly onto 84c8c7be4928e11665545f9fa03e5a471e362ca1, yielding a25233142ebb90f9cceaabf7f9ab4cf6509f15ac. Range-diff confirms all three leaf patches unchanged. Refreshed AKROGON_BASE=84c8c7be4928e11665545f9fa03e5a471e362ca1. Repeating required checks under implementation/merge-evidence-4/.

All configured checks passed at a25233142ebb90f9cceaabf7f9ab4cf6509f15ac: parity, contracts, test, test_changed, selftest (2,196 pass / 0 fail / 17,858 assertions, 156.76 seconds), framework:verify (completed exit 0, 2,003.94 seconds). Exact command outcomes and logs are recorded in implementation/merge-evidence-4/. Framework output remained buffered/truncated at its renderer section despite a completed successful command; the Python runner retained the actual exit status independently of log tail output. Generated untracked bytecode removed without source changes.

Third non-fast-forward refusal resolved by clean rebase onto 55f0024670122e113f22056cbbc5aa67f88025f7, yielding ff2a33bd4600c42f48c5ee1fe7308efd1d9abafe. Refreshed AKROGON_BASE=55f0024670122e113f22056cbbc5aa67f88025f7. New upstream commit changes only issues/** and learnings/**. `git diff --name-only 84c8c7be4..origin/main -- . :(exclude)issues/** :(exclude)learnings/**` is empty. Framework .claude tree hash is identical at checked head a25233142 and current head: 442e54967f49ea3c085ac2728758b57af134de97. All three leaf patches are identical by range-diff. No code, dependency/configuration, integration input or environment changed. Reusing successful full selftest/framework checks under the merge skill exception for unchanged code and integration. Re-running short configured checks with the refreshed base before trailer preflight.
All four short configured checks passed on the final rebase; logs in implementation/merge-evidence-5/. Full green run reused from merge-evidence-4 as justified above.

Final trailer preflight returned ok. Fast-forward push confirmed successful: origin/main advanced from 55f0024670122e113f22056cbbc5aa67f88025f7 to ff2a33bd4600c42f48c5ee1fe7308efd1d9abafe. Completion-owner leaf briefs were gathered before the merged transition. No external fixture or credential was used.
