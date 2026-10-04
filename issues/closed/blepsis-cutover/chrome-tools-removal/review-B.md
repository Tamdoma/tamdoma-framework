# Review B: chrome-tools-removal

Date: 2026-10-04
Phase: check.review
Base: `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`
Reviewed head: `fc6e5014e25ad91ef5a65fa107ff7cf72c5e62af`
Verdict: **fix**

Read the brief, plan, design, implementation report, reference index, affected browser-default doc, hooks area entry and check-issue/ponytail instructions. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. Reviewed the entire base-to-head diff blind. Worktree was clean. No AREA.md changed. No credentials or live browser mutation are required.

## Fixes

### F1: Whole-file deletion removes integration tests for behavior that remains

Location: deleted `.claude/hooks/tests/pretool-web-surface.test.ts`, especially the Bash/Skill tests preceding the web-surface-specific tests.

Source: real Bash calls reach `pretool-bash-astro-init.ts`; real Skill calls reach `pretool-skill.ts`. The deleted tests exercised those surviving entrypoints using `hook-cases.json`: blocked and allowed Bash families, blocked browser skills, unrelated skills bypassing pending halts, lifecycle-gate precedence, Astro scaffolding, and configured Bash timeout. Those behaviors remain documented in `.claude/docs/browser-default.md` and G8 explicitly retains raw engine blocks.

Consequence today: their spawned-hook integration coverage is removed as part of a Chrome-only removal. `browser-policy.test.ts` and `browser-path-policy.test.ts` still test classifiers and the rule directly, but cannot detect an adapter bypassing the engine or losing lifecycle precedence. The remaining variant tests cover worker-specific Bash behavior, not these browser-policy adapter scenarios. Searching the remaining tests for `hook-cases.json`, `blockedBash`, `allowedBash`, `allowedSkills` and `scaffoldingCommand` found no consumers. The fixture is now unused.

Gap: check-issue's existing-test deletion rule requires a brief outcome or real source that contradicts the old expectation, or a named equivalent test for duplicates. The deletion trailer cites a deleted web-surface hook, but this does not justify deleting tests of surviving Bash and Skill hooks. Design's batch rule permits removing tests for removed behavior, not every test in a mixed file.

Repair: retain the surviving-entrypoint tests in an appropriately named integration test file, or identify existing equivalent tests and remove only demonstrated duplicates. Remove Chrome/web-surface-specific cases. Keep assertions about functional results, exit statuses and fixed policy codes rather than unnecessary prose wording.

### F2: The no-Chrome-hook outcome has no remaining regression test

Location: `.claude/settings.json` matcher removal and deletion of its only Chrome matcher assertion in `.claude/hooks/tests/pretool-web-surface.test.ts`.

Scenario: a real `mcp__claude-in-chrome__read_page` or `mcp__claude-in-chrome__navigate` call must match no framework hook registration. Done-criterion 2 explicitly requires this outcome to be proven by `bun run hooks:selftest`.

Consequence today: the live settings correctly match neither tool, but selftest has no remaining test that catches a matcher being restored or broadened to cover these calls. `hook-syntax.test.ts` verifies configured scripts resolve, not that this tool family has no registered hook. Classifier and rule tests do not inspect settings. No `mcp__claude` references remain in test source.

Gap: the no-hook half of done-criterion 2 lacks a test that would catch its failure. This blocks under the skill's done-criterion test rule, independently of any hypothetical incident.

Repair: add a small settings-boundary test that checks actual matcher applicability to representative Chrome MCP tool names and requires no framework matches. Show one deliberate registration break turning that test red, then restore settings and show it green. Preserve the already passing unrelated/blocked skill classifier coverage.

## Verification

- Reviewed hook registration, deleted adapter, both enforcement rules, classifier, fixtures, remaining tests, checksum diff and affected docs.
- Live settings probe for `mcp__claude-in-chrome__read_page`: no matches in PreToolUse, PostToolUse or any other configured event.
- Scoped `.claude` search: only ignored classifier set and the two required skill fixtures remain outside `.claude/browser-core/`. The excluded browser-core files retain historical mentions. No removed hook, warning kind or tool classifier references remain.
- `bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/variant-builder-no-browser.test.ts`: exit 0, 15 pass, 0 fail, 539 assertions. Rerun justified by the concrete deleted-coverage concern.
- Existing implementation evidence for this exact head: selftest 2037 pass / 0 fail, parity 17 pass / 0 fail, contracts pass and hooks:typecheck pass. Reused those completed checks under the rerun rule. No merge checks run.
- Documentation removes personal/user-skill routes and describes a harness-default path without a gate. Remaining browser-core instructions belong to blepsis-link. No newly broken doc/index pointer identified.
- The explicit ignored-skill set is justified: the regex matches the `-chrome` suffix, so deletion alone cannot satisfy G4. No new allowance or warning lane remains.
- Full checksum regeneration also updates pre-existing stale hashes for unchanged files. This is consistent with plan D6 and creates no behavior change.

## Test-Change trailers

Commit `fc6e5014e25ad91ef5a65fa107ff7cf72c5e62af` contains these trailers, all citing `leaf brief-1 (chrome-tools-removal)`:

| Exact path | Trailer reason | Judgment against brief/design |
| --- | --- | --- |
| `.claude/hooks/tests/browser-policy.test.ts` | Drop classifyBrowserToolName import and warned-classifier test for removed personal-browser surface | Supported by G4 and the brief's removed classifier. |
| `.claude/hooks/tests/browser-path-policy.test.ts` | Drop warned-lane MCP test for removed personal-browser surface | Supported by G4's removed warning behavior. |
| `.claude/hooks/tests/hook-syntax.test.ts` | Remove deleted pretool-web-surface.ts from hook lists | Supported by explicit adapter deletion. |
| `.claude/hooks/tests/variant-builder-no-browser.test.ts` | Remove web-surface hook constant, header lines, and mcp__claude-in-chrome__navigate case; keep Bash blocks | Supported by G5. Surviving bound and claimed-window Bash tests remain. |
| `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` | claude-in-chrome -> unrelated, chrome-cdp -> blocked | Supported by brief and G4/G8. |
| `.claude/hooks/tests/fixtures/browser-policy/hook-cases.json` | Drop chrome-cdp and claude-in-chrome from allowedSkills | Supported by changed classifier outcomes, but the surviving fixture needs its integration consumer restored under F1. |
| `.claude/hooks/tests/pretool-web-surface.test.ts` | Delete test file for deleted pretool-web-surface.ts hook | Only the web-surface-specific subset is justified. Mixed surviving-entrypoint tests make the whole-file deletion a Fix under F1. |

All seven changed existing test/fixture files match `src/test-files.ts` and have trailers. No changed old test file lacks a trailer.

## Nits

None.

## Operator actions

None.

## 2026-10-04 check.repair

Starting head: `fc6e5014e25ad91ef5a65fa107ff7cf72c5e62af`.
Repaired head: `31d8603b976607d3714b1abab6ef04f1cafb0138`.
Read both initial reviews. A reported no Fixes. Both B Fixes were doable, with no operator actions or items handed to A.

### F1 repaired

Commit: `821f40b820f9c94a1c45c0ab9881456bec3ad97d`.

Restored the seven surviving Bash/Skill integration tests from the base file as `.claude/hooks/tests/browser-policy-hooks.test.ts`. Kept their fixtures, sandbox setup, subprocess timeout, functional assertions and cleanup. Omitted the deleted web-surface hook and its tests. The unrelated-skill test title now describes the remaining fixture. No production behavior changed.

Before evidence: the reviewed head had no consumer of `hook-cases.json`; the deleted file's Bash/Skill tests were absent. `git cat-file -e fc6e5014e:.claude/hooks/tests/browser-policy-hooks.test.ts` exits 128 with “path ... does not exist”. After evidence: the same tree check at HEAD exits 0, and `bun test --isolate ./.claude/hooks/tests/browser-policy-hooks.test.ts` exits 0 with 7 pass, 0 fail, 164 assertions. This repairs deleted coverage, not an observed production behavior bug, so there is no claimed fail-before production reproduction.

### F2 repaired

Commit: `31d8603b976607d3714b1abab6ef04f1cafb0138`.

Added `.claude/hooks/tests/browser-hook-registration.test.ts` and a native tool fixture. The test checks matcher applicability for read_page and navigate across PreToolUse, PostToolUse and PostToolUseFailure, including match-all registrations. It tests registration behavior rather than output wording or a particular matcher spelling.

Deliberate break: temporarily restored the actual removed PreToolUse entry from base settings. The new test exited 1 with 0 pass / 1 fail at `PreToolUse:mcp__claude-in-chrome__read_page`, showing the matched registration instead of an empty list. Restored the original settings bytes in finally. The test then exited 0 with 1 pass / 0 fail / 6 assertions. Settings has no repair diff. The additional MCP names occur only in a test fixture for criterion 2, with no hook, rule or documentation instruction for using them.

### Final proof

| Criterion/check | Evidence |
| --- | --- |
| Done 1: no operational Chrome routes or warnings | Scoped search leaves the ignored classifier case and test fixtures outside the excluded browser-core tree. No deleted adapter, matcher, tool classifier or warning-kind references remain in operational code/docs. |
| Done 2: no matching hooks, unrelated/blocked skills | Registration test passes after demonstrated red break. Existing classifier/rule fixture tests pass in selftest, including claude-in-chrome unrelated and chrome-cdp blocked. |
| Done 3: variant worker Bash blocking remains | Selftest passes all five bound/claimed-window/main-session variant tests. |
| Done 4: no personal/user-browser-skill doc route | `rg -n 'personal|chrome-cdp|claude-in-chrome' .claude/docs/browser-default.md` has no matches. Existing harness-default/no-gate paragraph remains. |
| `bun run hooks:parity` | Exit 0, 17 pass / 0 fail. |
| `bun run contracts:verify` | Exit 0; existing backlink-portfolio warnings remain. |
| `bun run hooks:parity && bun run contracts:verify` | Exit 0. |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | Exit 0 with configured base set. |
| `bun run hooks:selftest` | Exit 0, 2045 pass / 0 fail, 13078 assertions, 134 files, 92.93 seconds. |
| `bun run hooks:typecheck` | Exit 0. |
| Checksum integrity | Regenerated after each test addition, preserving existing key order. 256 entries, no mismatched hashes. |

Each Fix has its own commit. All test/fixture files added in repair are new paths, so neither commit changes an existing path matched by `src/test-files.ts` and no Test-Change trailer is required. The only existing code-tree artifact changed is the checksum manifest. No plan/design edits, production code changes, credentials, live mutations or merge checks. Worktree clean after commits. Test sandbox fixtures cleaned up. Settings mutation restored byte-for-byte.

Persistent command logs: `implementation/repair-evidence-B/{matcher-restored,matcher-removed,parity,contracts,test,test_changed,typecheck,selftest}.log`. Temporary evidence directory removed after copying these logs to the leaf.

Handed to A: none.
Open operator actions: none.
Repair outcome: both Fixes resolved, ready for merge.

## 2026-10-04 merge: verification failed

Prior reviewed/repaired head and resolved head: `31d8603b976607d3714b1abab6ef04f1cafb0138`.
Fetched rebase target: `origin/main`, `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`.
`git rebase origin/main` reported the branch already up to date. No conflicts or integration changes. Refreshed config after rebase: AKROGON_BASE remains `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`. No range-diff needed because rebase changed no commit.

Ran every configured check after rebase: parity, contracts, test, test_changed and selftest all exited 0. Selftest: 2045 pass / 0 fail, 13078 assertions, 134 files, 92.62 seconds. Configured merge check `bun run framework:verify` completed with exit **2**, with its fast group exiting 2 and core group exiting 1.

### F3: Merge checks cannot resolve declared root dependencies

Blocking check: `bun run framework:verify`.

Observed failures:

```text
skills:typecheck: render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
test:render-satellite: error: Cannot find package 'markdown-it' from '.../dev-render-satellite/scripts/render-page.ts'
test:renderer-colour: error: Cannot find package 'markdown-it' ...
test:renderer-expectations: [FAIL] current source reproduces frozen 1.6.3: Cannot find package 'markdown-it' ...
test:audit-satellite-network: error: Cannot find package 'markdown-it' ...
test:satellite-content: Unhandled error between tests; Cannot find package 'markdown-it' ...
```

`test:render-satellite` ended with 6 pass, 19 fail, 8 errors. Contact-page follow-on failures included `EEXIST` for a dangling node_modules symlink. `test:satellite-content` ended with 246 pass, 1 fail, 1 error. skills:typecheck also reported implicit-any errors following the unresolved import.

Worktree `node_modules` directory is absent (`test -d node_modules` exits 1). Root package.json already declares markdown-it and its types. The leaf did not change renderer code, package.json or the lockfile. This is a failing required merge check, not a claim that the Chrome removal introduced a renderer defect or that the base has been proven red.

Handed to A: establish the worktree's declared dependencies with the repository's locked installation, then rerun the failing checks before considering any source change. Do not weaken the existing assertions.

### F4: EmDash cold-install test fails its real clean-install scenario

Blocking check: `bun run framework:verify`, `test:emdash-kit`.

Observed test: `EmDash cache and worker responses pass with fixture dependencies initially absent`, `.claude/skills/dev-build-astro/test/emdash-kit/cold-install.test.ts:40`.

```text
Expected subprocess status: 0
Received subprocess status: 1
Cannot find module 'astro/cache/memory' .../emdash-cold-install-.../cache-response.test.ts
Cannot find module '@playwright/test' .../emdash-cold-install-.../e2e.spec.ts
Cannot find package 'typescript' .../emdash-cold-install-.../verify-emdash-seed.ts
```

The outer EmDash suite ended with 115 pass / 1 fail across 15 files. Its child cold-install run reported 15 failures. The full output, including successful fixture-site installation and missing child dependencies, is preserved in the merge log. No cause in this leaf's Chrome diff has been established.

Handed to A: resolve the clean-install test's dependency setup after establishing root dependencies under F3, then prove its original expected outcome. This handoff does not authorize deleting the test or changing its expected success to failure.

### Terminal evidence and disposition

Persistent evidence: `implementation/merge-evidence-B/` contains complete logs and `.exit` statuses for parity, contracts, test, test_changed, selftest and merge-verify. The final verification tail is:

```text
test:invariant-adherence: Results: 7 passed, 0 failed
framework:verify:core: Exited with code 1
merge-verify exit: 2
```

The final browser-review tests passed all 13 browser cases and eight summary cases, taking 453.21 seconds. No browser-review failure is claimed. Existing contracts warnings remain non-blocking.

No code was edited during merge. The tracked fixture output generated by an EmDash test was restored by the configured test run. Removed the single newly generated untracked Python bytecode cache. Worktree clean. Copied command logs to the leaf and removed the temporary log directory.

Completion-owner context gathered before any move: both chrome-tools-removal and blepsis-link briefs plus the parent ISSUE.md. No push, merged --check, completion or broadcast occurred because the merge check is red. Per merge-issue's red-check rule, return this leaf to slot A's check.fix with F3 and F4 and the complete evidence.

## 2026-10-04 check.review after check.fix

Previous reviewed/rebased head: `31d8603b976607d3714b1abab6ef04f1cafb0138`.
Current reviewed head: `31d8603b976607d3714b1abab6ef04f1cafb0138`.
Base remains `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`.
Verdict: **ready**.

Reviewed only A's repair and the earlier F3/F4 evidence. The repair diff is empty and the worktree is clean. A installed the declared root dependencies with `bun install`; package.json, lockfile, source and tests did not change. No documented behavior changed. No new Test-Change trailers exist, and the earlier trailer judgments remain unchanged.

F3 resolved: a live Bun resolution probe finds markdown-it and its type package inside this worktree's node_modules. Inspected A's completed logs: skills:typecheck passes, render-satellite 145/0, renderer-colour passes, renderer-expectations reproduces current frozen 1.6.3 and both migration scenarios, audit-satellite-network 14/0 and satellite-content 256/0.

F4 resolved: inspected emdash-kit.log. The original cold-install success assertion now passes without editing it, and the complete suite reports 116 pass / 0 fail / 624 assertions across 15 files. This confirms the missing installation caused the earlier child-test cascade.

Reused completed repair checks under the rerun rule: parity 17/0 and contracts ok, plus the unchanged head's 2045/0 hook selftest from merge-evidence-B. No missing evidence or remaining specific concern warrants another review rerun. Full framework:verify remains the merge seat's required check and was not rerun during review.

Copied the inspected A logs from its temporary ctr-fix folder to `implementation/check-fix-evidence-B/` so the evidence survives temporary cleanup. No code changes, commits, live mutations, operator actions or new findings. F1/F2 remain resolved by B's existing repair commits; F3/F4 are resolved by A's installation and successful reruns.

## 2026-10-04 merge retry: checks green

Head: `31d8603b976607d3714b1abab6ef04f1cafb0138`.
Fetched target: `origin/main` at `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`.
Rebase reported up to date, with no changed commits or conflicts. Refreshed AKROGON_BASE remains the target SHA. No scoped outstanding source changes.

Reran every configured check under the installed dependencies: parity, contracts, test, test_changed and selftest all exited 0. Selftest: 2045 pass / 0 fail, 13078 assertions, 134 files, 122.84 seconds.

`bun run framework:verify` completed with exit **0**. The core group completed in 1763.98 seconds. Confirmed the previously failing scenarios inside this full run: skills:typecheck passes, render-satellite 145/0, renderer-expectations passes the frozen-current-source check, audit-satellite-network passes, satellite-content 256/0 and emdash-kit 116/0 including cold-install. Browser-review and invariant checks also pass. Existing contract and Lighthouse warnings did not fail their checks.

Persistent full logs and terminal exit statuses: `implementation/merge-retry-evidence-B/{parity,contracts,test,test_changed,selftest,merge-verify}.{log,exit}`. Temporary command-log directory removed after copying.

The first merged --check refused only the Python bytecode cache generated by the configured verifier. Removed the same single test-generated untracked cache as in the previous run, leaving the worktree clean. No code or integration changed, so the green checks remain applicable. `akrogon phase chrome-tools-removal merged --slot B --check` then returned `ok`, including its Test-Change trailer gate.

Completion-owner context already gathered: both epic leaf briefs and the parent ISSUE.md. Ready for fast-forward push; final push and phase result follow below.

Push confirmed: `git push origin HEAD:main` exited 0 with `89714d0ae..31d8603b9 HEAD -> main`. The intended head landed by fast-forward, with no competing-push rejection or lost reply.
