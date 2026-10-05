# Slot B review: host-version-floor

Date: 2026-10-05
Phase: check.review
Base: `debdc6494c03d745c040ae63c22228400b524bb5`
Reviewed head: `ca1f4425591d5c307ca9ff6c57683db3e773aebd`
Verdict: fix

## Fixes

### F1: Latest-stamp acceptance outcome has no test that detects reading the oldest stamp

Location: `.claude/hooks/tests/pretool-skill.test.ts:922`, fixture helper at line 875.

Criterion: brief criterion 1 requires the parent's latest version-stamped line to govern refusal. Plan D2 requires latest-stamp-wins, including sessions with earlier stamps. This is a missing-test Fix under the acceptance-test rule, not a claim that the current backward scan is wrong.

Scenario: a parent session resumed after a Claude Code upgrade carries earlier below-floor stamps and a latest at-floor stamp. It must pass this check. Reversing those versions must refuse and name the latest version. An implementation that reads the oldest stamp would incorrectly block the upgraded session or admit the below-floor session.

Existing tests miss this outcome: the real fixture stamps every stamped entry `2.1.289`, and the helper replaces every stamp with the same variant. The test named “reads the latest stamp” therefore only proves skipping unstamped lines. No other test exercises `latestVersionStamp` with conflicting stamped versions.

Evidence: in a temporary detached checkout at the reviewed head, replacing only the backward loop with `for (let i = 0; i < entries.length; i++)` left the entire pretool-skill suite green: exit 0, 33 pass, 0 fail, 184 expectations. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/host-floor-review-7a9ddhr9/oldest-stamp.log`. This mutation is diagnostic evidence for the named acceptance outcome, not a production defect inferred from handcrafted input.

Repair: add hook-boundary cases using the real parent fixture with conflicting earlier/latest versions. Assert the latest stamp controls admission and refusal. Show the oldest-stamp mutation makes the added test fail, then the current backward scan passes. No production-code change is required.

## Verification

- Read the brief, binding design, plan, implementation report and ponytail guidance before reviewing the diff. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review read.
- Baseline rerun: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` exited 0: 33 pass, 0 fail, 184 expectations.
- Deliberate-break proof completed during review: in a temporary detached checkout at the reviewed head, changing only the evaluator's default floor to `2.1.279` made the existing below-floor hook test fail: exit 1, 32 pass, 1 fail. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/host-floor-review-7a9ddhr9/lowered-floor.log`. This supplies the standing design's required red test, which the report's alternate-parameter allow assertion did not itself demonstrate.
- Both mutation checkouts were removed. They reused the registered checkout's installed dependencies via a temporary node_modules symlink. Initial probes lacked dependency resolution and ended before running tests with `Cannot find package js-yaml`; their logs are under `host-floor-review-d_kg57ib` in the same TMPDIR and are not used as behavioral evidence.
- Fixture compared byte-for-byte with the first 20 lines of its real parent source: identical.
- Code trace: known framework Skill + nonempty transcript path reaches latestVersionStamp and evaluateHostVersion after the existing effort guard, before resume validation, slot claim, and output directory creation. Missing/unreadable/unstamped transcripts block using the existing decision-record and exit-2 path. At-floor/newer compare correctly. Unrelated Skill handling and the effort guard's evidence logic remain unchanged.
- One HOST_VERSION_FLOOR definition remains in effort-guard.ts, shared by evidence classification and the new default comparison. No claude --version call added.
- Accepted implementation evidence for hooks:typecheck, hooks:parity, contracts:verify, and the affected slot/session/phase suites. The configured parity/contracts/test/test_changed commands have their underlying command evidence in the report. Selftest evidence is recorded below after completion.

## Documentation and scope

Opened the changed invoke-contract.md and the hooks/workflow area entry points plus affected hooks documentation. The new refusal clause matches the live hook. No AREA.md is changed or deleted, so the changed-area path listing rule does not apply. No documented-behavior defect found. Scope exclusions remain intact. No operator actions, grants, credentials, or live mutations required.

## Test-Change trailers

Commit `53d5013cafd7e14a3f7d97371c4485e49cbd6992`:

`Test-Change: .claude/hooks/tests/pretool-skill.test.ts added host-version-floor tests and updated noentry/notranscript expectations for the new floor check; no other existing expectation changed`

This path matches src/test-files.ts. The changed existing noentry stamp is supported by plan D10 and keeps the unrelated no-entry behavior exercised at the supported floor. The missing-transcript expectation change is supported by plan D2/D10 and the design's missing-evidence refusal. New tests need no cited old-expectation source. No unjustified expectation deletion or change found.

## Nits

None.

## Configured selftest result

`bun run hooks:selftest` exited 0: 2050 pass, 0 fail, 13280 expectations across 134 files in 96.05 seconds. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/host-floor-review-selftest-B.log`. Required command evidence is complete.

## 2026-10-05 check.repair

Prior reviewed head: `ca1f4425591d5c307ca9ff6c57683db3e773aebd`.
Repair commit: `d23c0807cb347bc78ac3ce02cb7631898703d241`.

F1 repaired. Added two hook-boundary cases derived from the existing real parent transcript. Earlier stamps are below-floor and the final assistant stamp is at-floor in the admission case. The refusal case reverses those stamps. Both retain an unstamped tail. Refusal asserts the latest running version, required floor, exit 2, decision record, and absence of a slot claim.

Only the test file changed, with 29 added lines. Existing expectations and the checked-in fixture remain unchanged. No production fix commit was needed because F1 was missing acceptance coverage and the current backward scan already implements the required behavior. The test commit carries the required Test-Change trailer citing F1 and brief criterion 1.

### Fail-before / pass-after evidence

Temporarily reversed the production transcript scan to read the oldest stamp, ran the new tests, then restored the file before any commit. Mutation run exited 1: 33 pass, 2 fail. Both new conflicting-stamp tests failed. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-oldest-stamp.log`.

Restored production scan: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` exited 0: 35 pass, 0 fail, 197 expectations. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-pretool.log`. The earlier review's lowered-floor run remains the deliberate-break proof for the standing design.

### Done-criteria proof

1. Below-floor/latest stamp: the original below-floor case and the new conflicting-stamp refusal case pass, asserting both versions and no slot claim.
2. At-floor/newer: existing 2.1.280 and 2.1.281 cases pass, plus the new latest-at-floor case despite earlier below-floor stamps.
3. Unstamped/no stamp: original unstamped-tail, all-stamps-deleted, and missing-file cases pass. New conflicting cases also retain an unstamped tail.
4. One floor/no shell-out: live search finds the sole definition at effort-guard.ts:10 and no claude --version or spawn.*claude in the hook. hooks:typecheck passes.

### Required checks

All commands run from the leaf worktree with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5` for configured checks.

- `bun run hooks:typecheck`: exit 0. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-typecheck.log`.
- `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts`: exit 0, 13 pass. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-slot.log`.
- Check parity, `bun run hooks:parity`: exit 0, 17 pass. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-parity.log`.
- Check contracts, `bun run contracts:verify`: exit 0, contracts: ok. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-contracts.log`.
- Check test, `bun run hooks:parity && bun run contracts:verify`: exit 0. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-test.log`.
- Check test_changed, `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-test_changed.log`.

Contract warnings remain confined to the unchanged test-audit-backlink-portfolio files already recorded during implementation/review. No advisory commands configured. No merge checks run in this phase. No handed-to-A items or operator actions remain. Production mutation restored, worktree clean after commit, and no temporary helper files retained in the checkout.

Check selftest, `bun run hooks:selftest`: exit 0, 2052 pass, 0 fail, 13293 expectations across 134 files in 94.68 seconds. Log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/repair-B-selftest.log`. All configured checks and done-criteria proofs passed. F1 is closed.

## 2026-10-05 merge

Prior reviewed/repaired head: `d23c0807cb347bc78ac3ce02cb7631898703d241`.
Fetched origin and rebased onto `origin/main` at `debdc6494c03d745c040ae63c22228400b524bb5`; git reports the branch is already up to date. Resolved head is unchanged, with no conflicts and no outstanding changes. Refreshed akrogon config after rebase: AKROGON_BASE remains `debdc6494c03d745c040ae63c22228400b524bb5`.

The completion owner is the fork-context-size epic. All ten current leaf briefs were gathered before any completed-folder move. No Nit remains for a learning entry, and no grants or operator actions are needed for this pass.

### Merge check results

Configured parity, contracts, test, test_changed, and selftest each exited 0 at the unchanged rebased head. Selftest: 2052 pass, 0 fail, 13293 expectations, 134 files, 95.25 seconds. Logs: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/merge-B-{parity,contracts,test,test_changed,selftest}.log`.

Merge check `bun run framework:verify` completed with exit 2. Full log: `/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/merge-B-verify.log`. Rebase target: `debdc6494c03d745c040ae63c22228400b524bb5`. Rebased head: `d23c0807cb347bc78ac3ce02cb7631898703d241`. No push or merged command was attempted.

Failing subcommands, with their recorded terminal results:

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

Representative failing output:

```text
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
framework:verify:core | test:render-satellite                          | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/host-version-floor/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:renderer-colour                           | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/host-version-floor/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:renderer-expectations                     | [FAIL] current source reproduces frozen 1.6.3: Cannot find package 'markdown-it' imported from /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/host-version-floor/.claude/skills/dev-render-satellite/scripts/render-page.ts
framework:verify:core | test:audit-satellite-network                   | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/host-version-floor/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:satellite-content                         | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/host-version-floor/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:emdash-kit                                | + error: Cannot find module 'astro/cache/memory' from '/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/emdash-cold-install-ZOYqe8/.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts'
framework:verify:core | test:emdash-kit                                | + error: Cannot find module '@playwright/test' from '/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/emdash-cold-install-ZOYqe8/.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts'
framework:verify:core | test:emdash-kit                                | + error: Cannot find package 'typescript' from '/tmp/akrogon-1000/host-version-floor-0b76c1e5ec45/emdash-cold-install-ZOYqe8/.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts'
framework:verify:core | test:emdash-kit                                | (fail) EmDash cache and worker responses pass with fixture dependencies initially absent [998.27ms]
```

Satellite rendering and its consumers fail resolving markdown-it. The EmDash cold-install test fails resolving Astro cache, Playwright, and TypeScript in its temporary fixture. These checks touch no file changed by this leaf; no base run or base-defect claim was made in merge. The next repair should resolve the concrete dependency failures and rerun the mandatory merge check.

Variant-parity and offer-tracking emitted expected negative-fixture FAIL lines but their commands completed successfully. They are not blockers. Earlier progress commentary identifying variant-parity as a blocker was corrected after reading its terminal result.

Removed only the new untracked Python __pycache__ directory produced by verification. No scoped code changed. Required merge gate remains red, so the skill routes this pass to check.fix.

## 2026-10-05 check.review after check.fix

Prior reviewed/rebased head: `d23c0807cb347bc78ac3ce02cb7631898703d241`.
Current reviewed head: `d23c0807cb347bc78ac3ce02cb7631898703d241`.
Base: `debdc6494c03d745c040ae63c22228400b524bb5`.
Verdict: ready.

The repair diff is empty and the worktree is clean. A repaired the environment with `bun install --frozen-lockfile`, installing declared dependencies in this worktree without package or lockfile changes. No existing tests, assertions, documentation, or production code changed. No new Test-Change trailers exist in the repair interval, and the previously reviewed trailer remains unchanged.

Confirmed the implementation report's repair against the actual full log `/tmp/hvf-framework-verify.log`: fast verification completes in 141.58 seconds and core verification completes in 1837.62 seconds. No subcommand reports Exited with code and no missing-package/TS2307 failure appears. The seven previously red subcommands now complete successfully: skills:typecheck, test:render-satellite, test:renderer-colour, test:renderer-expectations, test:audit-satellite-network, test:satellite-content, and test:emdash-kit. The specific EmDash cold-install test now passes. This matches the report's exit-0 result.

Live package-resolution probe using bun resolves markdown-it, astro/cache/memory, @playwright/test, and typescript under this worktree's node_modules. Read the actual cold-install boundary: it symlinks root entries into scratch, including node_modules when installed. This explains both the prior failure and the successful environment repair without changing that test.

F1 remains closed by the previously committed conflicting-stamp hook tests and their fail-before/pass-after evidence. The recorded merge failures are resolved by the complete passing verifier run. No new blocking finding was introduced by the repair, and no operator action remains. No check rerun is warranted because code is unchanged and the repair supplies complete passing evidence at this exact head. Merge must account for any later integration changes before reusing this run.

## 2026-10-05 resumed merge

Fetched origin and rebased: already up to date. origin/main and refreshed AKROGON_BASE remain `debdc6494c03d745c040ae63c22228400b524bb5`; reviewed head remains `d23c0807cb347bc78ac3ce02cb7631898703d241`. Worktree is clean.

Reusing the recorded successful checks and full framework:verify from the repaired environment, verified during B's latest re-review. Neither code, dependencies, nor remote integration changed since that passing run. The full run covers configured parity/contracts/selftest and the same parity/contracts pair used by test/test_changed; the earlier explicit configured command runs also remain at this exact head and base. No advisory commands exist. No new commits or trailer changes require verification reruns.

Completion-owner briefs were gathered earlier in this merge session for the ten-leaf fork-context-size epic. No completion broadcast is sent unless the phase command prints issue complete or epic complete.

`akrogon phase host-version-floor merged --slot B --check` returned ok. Fast-forward push succeeded: origin main advanced from `debdc6494` to `d23c0807c`, with git exit 0.
