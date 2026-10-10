# Review B: audit-errors

Date: 2026-10-10
Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`
Reviewed head: `54b0d964c79538b47dd6ec9cbac9f9a3e2b0737f`
Verdict: **fix**

## Inputs and scope

Read brief.md, design.md, plan.md, implementation/report.md, check-issue and ponytail guidance, reference-index.md, skills/AREA.md, audit SKILL.md, and the ecommerce blueprint's video-intake invocation. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. Reviewed all three changed files. No AREA.md changes or lesson removals occur in this diff. No documented behavior changed: audit docs do not specify fixture output formatting, and the video repair enforces the existing project-local binary contract.

## Fix F1: inner catches still discard the thrown cause

Location: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:2224-2227`, with the same mechanism in unexpected-error branches at :946, :1659, :1937, :1958, :2139-2140, :2423, :2434, :2576, :2604, :3001, :3025, :3363 and :3370.

Source and trace: `test:audit-satellite-network` runs the real Lighthouse fixture at :2220. It invokes `runNamedCheck('check-lighthouse', handoff)` with the existing command-output stub. An invalid JSON response is an existing real fixture input at :2235. `audit-core.ts:1310-1316` reads that command output and throws an `AuditHalt` whose message is the sampled page URL and whose stack points to :1316. The inner catch replaces it with `fail('runNamedCheck threw')` before the outer `capture` sees it. Other negative-fixture catches similarly replace unexpected error types or messages with a label.

Consequence today: when these fixtures fail through those paths, output contains the replacement condition and replacement stack, losing the original message and original throw location. This leaves precisely the missing-cause diagnostic gap the leaf addresses. It violates brief criterion 1 (a throwing fixture prints its message and stack), plan D1/D2/D4, and the brief's coverage of every failure site.

Proof: isolated copies under TMPDIR retained the real fixture body, helpers, imported audit implementation, and final reporting. Only the selected fixture ran, its stub stdout was changed to the existing `not json` input, and a following passing fixture verified continuation. Imports were anchored to the worktree and tempRoot was isolated under TMPDIR. The current catch produced:

```text
FAIL lighthouse accepts report json on non-zero exit
  condition failed: runNamedCheck threw
  Error: runNamedCheck threw
      at fail (.../current.ts:86:13)
PASS after-lighthouse
```

The otherwise identical copy with that catch removed produced:

```text
FAIL lighthouse accepts report json on non-zero exit
  error: http://127.0.0.1:38847/
  Error: http://127.0.0.1:38847/
      at <anonymous> (.../scripts/audit-core.ts:1316:53)
PASS after-lighthouse
```

Both exited 1. Logs: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-review-B-current.log` and `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-review-B-propagated.log`. All temporary probe scripts and sandbox trees were removed. No worktree code changed. The comparison was checked against the actual URL message and source stack. An initial probe assertion incorrectly expected the error's separate code property in the message, which `AuditHalt` does not include, and was corrected during evidence validation.

Repair: let unexpected exceptions reach `capture` unchanged, or preserve their original message and stack alongside the failed expectation. Keep genuinely expected throws as successful negative cases and retain condition-only labels when no underlying exception exists. Cover an existing inner-catch fixture in the regression test. The current selfcheck exercises only direct `capture` calls and passes despite this defect.

## Verification

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` passed, no dependency changes.
- `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`: 1 pass, 0 fail, 13 assertions. Direct synthetic capture/print and summary behavior work.
- Reviewed implementation's deliberate-break red/green evidence, 137-pass full runner, thrown gate-menu-peer cleanup probe, and configured parity/contracts/test/test_changed/selftest results. Cleanup remains inside finally and capture remains outside it. No missing evidence or specific concern requires repeating those green checks. No merge_checks run in this review.
- Video repair: absolute package resolution targets this checkout's node_modules. Existing C8 hides each local binary package and invokes the real CLI, matching the documented project-local contract. The report records the ancestor-resolution defect and green targeted/full checks after repair. No additional defect found in that repair.
- Worktree was clean and head unchanged after verification.

## Test-Change trailers

`eff52f7f19ee4afc5096dd494a49eb780e3220c5`:

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts source: plan.md D1-D8, issue #207 swallow sites dropped
```

Valid cited source: plan D1-D8 and brief #207 explicitly require converting existing failure returns and swallow handlers into labeled, captured failures. The file matches src/test-files.ts's `test` segment rule. Existing condition assertions are retained. The newly added fixture-reporting.test.ts requires no trailer for an existing file. The video repair changes no matched old test file.

## Nits and operator actions

None. One reusable judgment lesson recorded in the registered checkout's learnings, left uncommitted for the operator: synthetic wrapper tests do not establish diagnostics at callers with their own catches.


## check.repair — 2026-10-10

Repair base: `54b0d964c79538b47dd6ec9cbac9f9a3e2b0737f`
Repaired head: `c7624d1f50a9b8eac34e89f7fa4ba398b9a35655`

### Review B F1 repaired

- Test commit `30972aa17`: added a CLI regression requiring the real Lighthouse fixture's original error message and audit-core stack.
- Fix commit `d14604b0c`: removed error-replacing catches from passing cases and rethrows unexpected exceptions in every recorded negative-case branch. Expected exception predicates remain unchanged. Non-exception envelope checks still produce condition labels. Extracted the existing non-zero Lighthouse fixture once so normal execution uses the valid existing report and selfcheck uses the existing malformed command-output input. Selfcheck stages in its own directory.
- Red test on the reviewed runner: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-F1-red.log`, 1 pass / 1 fail, missing real fixture output.
- More specific fail-before proof: extracted the fixture into selfcheck while retaining its old catch, then ran `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`. `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-F1-catch-red.log`, 1 pass / 1 fail at the original-message assertion. Output contained `condition failed: runNamedCheck threw` and the replacement stack.
- After removing the catch and repairing the other branches, the identical test command passed: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-F1-green.log`, 2 pass / 0 fail / 18 assertions. The real malformed Lighthouse command response now prints its original page URL message and audit-core throw frame.

### Review A F1 repaired

- Test commit `cdbdb4a26`: the CLI regression confirms the real Lighthouse fixture throws and asserts its staged selfcheck directory is absent afterwards.
- Fix commit `c7624d1f5`: the fixture removes staged state in finally, inside the capture boundary, on success or exception. Existing other fixtures' finally blocks are unchanged.
- Before: `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`, `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-AF1-red.log`, 2 pass / 1 fail / 22 assertions. The cleanup assertion received `true` for directory existence.
- After: identical command, `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-AF1-green.log`, 3 pass / 0 fail / 22 assertions. Original throwing-fixture diagnostics remain green. Final filesystem read-back confirms `.temp/test-audit-satellite-network-selfcheck` is absent.

### Required verification on the repaired head

- `bun run test:audit-satellite-network`: exit 0, 137 PASS fixtures and no FAIL fixtures, then 21 passing tests across 4 files, 59 assertions. Recorded terminal result and exit in `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-full-audit-verified.log` and its `.exit` file. This proves criterion 1, the saved cleanup regression proves criterion 2, and the full command confirms unchanged fixture verdicts. The first full run also passed all fixtures and tests, but its log-recording wrapper mistakenly read an unexported shell variable and failed after the checks. The full command was rerun with subprocess return-code recording to remove that verification gap.
- Configured `parity`, `contracts`, `test`, `test_changed`, and `selftest` all completed with exit 0. Each ran its exact configured command, including frozen-lockfile setup under the install lock. `test_changed` had `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188`. Logs and recorded exits: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-B-check-<name>.log` and `.exit`.
- Parity: 23 pass / 0 fail. Contracts: `contracts: ok` with existing backlink-portfolio documentation warnings. Selftest: 3491 pass / 0 fail / 22933 assertions across 232 files, 216.3 seconds.
- The selftest's batch-scripts.test.ts:34-52 creates and deletes its temporary worker at a tracked path. It deleted `.claude/skills/test-bsf-scripts-batch/SKILL.md` during this run. Restored exactly that test-created deletion from HEAD after completion. Initial and final worktrees are clean. No unrelated edits or test-fixture changes committed.
- No merge_checks run. All four repair commits have the required Test-Change trailers for changed existing test files.

### Remaining findings

No Fixes, handoffs, or operator actions remain. Review A N1's discarded actual halt messages are addressed by preserving the original exception when expected details mismatch. Other condition labels meet the brief, and B retains no reusable Nit requiring further work. The previously recorded judgment lesson remains active because one regression path does not guard every caller mechanically.

Requested destination: merge.


## merge — 2026-10-10, base-red verification

Attempt: `b1767390-4900-4a2d-b93a-3f7cbfd56b0e`
Applied top: `c7624d1f50a9b8eac34e89f7fa4ba398b9a35655`
Refreshed AKROGON_BASE: `5cb74c3c6002f12a5d463e5728dd5763cd828188`
No carried members. No fetch, rebase, or commit during this applied-top pass. HEAD matched the recorded top before and after verification.

Exact configured merge command, on the top and once on the detached base:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'
```

All configured checks are named in merge_covers, so framework:verify is the required merge-check set. No advisory commands are configured.

### Leaf terminal result

Exit 1, completed in 622.8 seconds. Log: `merge/leaf-verify.log`, originally `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-merge-verify.log`; independently recorded exit: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-merge-verify.exit`.

The failing command inside the aggregate was `test:motion-probe` (`bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`). Its four Playwright tests passed, then the real blepsis probe disagreed with the recorded observation:

```text
MISMATCH reveal/reveal-section after.visible: expected true, got false
motion-probe: FAILED
Exited with code 1
```

The aggregate's final tail was:

```text
352 pass
0 fail
Ran 352 tests across 3 files. [437.02s]
framework:verify:core | test:cf-workers-deploy | Done in 437.03s
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

The audit fixture runner and reporting tests passed within this run. Variant-parity's individual `[FAIL]` observations were expected negative-fixture output: its selfTest reads expect.json, confirms the intended failure, and printed passing fixture outcomes and `Done in 51.70s`. They were not a red check.

### Base terminal result

The diff touches only the audit runner, reporting tests, and video binary resolution. No changed file or plausible input/data path reaches the motion probe's fixture pages, mapped targets, Playwright spec, or probe implementation. Its own runner serves the fixed fixture directory into isolated browser sessions and compares its own scratch records; it does not consume the audit runner's results or sandbox. This triggered exactly one full-command base comparison.

Detached worktree: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-merge-base-11bb1oy7`, at `5cb74c3c6002f12a5d463e5728dd5763cd828188`, allocated under TMPDIR. Same full command, arguments and scope, frozen-lockfile dependency setup under the install lock, same AKROGON_BASE and inherited environment. Both runs used top-level Bun revision `744846f844374847c902b5e7fd59b4342a51ef99` and child Bun `1.4.3-canary.1 (620b50f6a)` from the pinned dependency. Both logs include before/after /proc/loadavg and CPU/memory/IO pressure totals.

Base exit 1, completed in 620.7 seconds (622.7 seconds including worktree cleanup). Log: `merge/base-verify.log`, originally `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-merge-base-verify.log`; independently recorded exit: `/tmp/akrogon-1000/audit-errors-b430aa9f8306/audit-errors-merge-base-verify.exit`.

The base had the identical motion-probe failure and failed rest-a/core aggregate:

```text
MISMATCH reveal/reveal-section after.visible: expected true, got false
motion-probe: FAILED
Exited with code 1
```

Its terminal tail also included:

```text
352 pass
0 fail
Ran 352 tests across 3 files. [437.45s]
framework:verify:core | test:cf-workers-deploy | Done in 437.49s
framework:verify:core | Exited with code 1
[root-state-guard] Root activation sentinel preservation violation ... .spec/orchestrator/state.md: was absent and was materialized; child exited with code 1
error: script "framework:verify" exited with code 1
```

The additional root-state guard error occurred only on the detached base, where its activation sentinel began absent. It does not explain or obscure the matching motion-probe mismatch: that command had already completed with exit 1 on the same isolated static fixture, independently of root activation state. The repeated motion mismatch explains the leaf failure and establishes a base-red result. No base rerun or leaf code change was made.

### Cleanup and disposition

Both failed motion-probe scratch trees were removed after saving their Playwright observation JSON, reveal probe JSON, and reveal Playwright trace under `merge/leaf-motion-*` and `merge/base-motion-*`. Filesystem read-back proved scratch absence. The detached worktree was removed with git worktree remove --force before this disposition. Verification-generated changes to tracked context-loading-coverage.md and the temporary test-bsf worker were restored from HEAD, and the newly generated backlink Python bytecode cache was removed. Final worktree is clean, with HEAD unchanged.

Both full-run logs and matching failure records are retained under this authoritative leaf's merge folder. No tested-top authorization or push was attempted. The merge-gate owner still has other open leaves, so this batch cannot complete it and no broadcast is due.

Required ending: record a repository hold against the failing fetched base using the current attempt and exact command. The leaf stays in merge until the default branch advances and the command admits a new merge turn.


Actual phase result: `held framework on 5cb74c3c6002f12a5d463e5728dd5763cd828188` for the exact configured framework:verify command. The command accepted attempt `b1767390-4900-4a2d-b93a-3f7cbfd56b0e`, cleared the batch and kept audit-errors in merge. No push or completion occurred. Next: no merge run until origin/main advances beyond the held base.

## Solo merge attempt 42dd01de-094e-42db-b4a7-e30f6e475606

Rebased without conflicts onto 4584cf7cb3f09041f99a22251b2fe2cf08342d7c. Prior base: 5cb74c3c6002f12a5d463e5728dd5763cd828188. Prior reviewed head: c7624d1f50a9b8eac34e89f7fa4ba398b9a35655. Resolved head: 279180f213b6dbc46d3f8a6a0244da05ec670098. Refreshed AKROGON_BASE to the rebase target. Retired-lessons helper returned none.

```text
1:  eff52f7f1 = 1:  df115d8d1 fix(test): audit runner prints failure causes per fixture
2:  54b0d964c = 2:  0d45bb3fd fix(shared): anchor video-intake binary resolution to project root
3:  30972aa17 = 3:  23e0458a9 test(audit): cover failure reporting through Lighthouse fixture
4:  d14604b0c = 4:  d72c2e7c2 fix(audit): preserve original exceptions at every failure boundary
5:  cdbdb4a26 = 5:  2df42ec1b test(audit): verify cleanup after a throwing fixture
6:  c7624d1f5 = 6:  279180f21 fix(audit): clean staged Lighthouse fixture state in finally
```

Full configured command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`. AKROGON_BASE=4584cf7cb3f09041f99a22251b2fe2cf08342d7c, tested head=279180f213b6dbc46d3f8a6a0244da05ec670098. Exit 0 in 701.57 seconds. Required checks are all covered by this merge command. No advisory checks. Full log with Bun revision and before/after load and pressure metrics: merge/solo-verify.log. 3491 hook selftests passed. Motion probe passed (51.62s). Audit runner and all 21 audit tests passed (63.23s). Deployment suite: 352 pass, 0 fail. Restored only verification-generated tracked changes and removed its generated Python bytecode. Worktree clean before tested-head authorization. Other merge-gate leaves remain open, so this solo merge cannot complete the owner.

Actual result: merged --check accepted the tested head. Final merged command exited 0 and printed `moved merged`. Remote main read-back equals tested head 279180f213b6dbc46d3f8a6a0244da05ec670098, and akrogon status reports merged. Worktree clean. No issue complete or epic complete line was printed, so no broadcast was due.
