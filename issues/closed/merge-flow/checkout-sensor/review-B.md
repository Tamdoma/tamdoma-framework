# Slot B review — 2026-10-11

Base: `7100f918cd8bcc3af89b92d063aec9e89bac4ecf`
Reviewed head: `93fb5c6acffc141d65bb69b72a8f5dd1d20f76ca`
Verdict: **fix**

Reviewed the complete six-file diff against brief.md, plan.md, design.md, implementation/report.md and the live wrapper/root-detection contracts. Debate is off, so no positions or rebuttal artifacts were expected. No peer review was read. No code was changed or committed.

## Fixes

### F1 — A dirty tracked file becoming clean escapes the guard

Location: `.claude/hooks/scripts/run-with-checkout-guard.ts:90-96`, with the changed-path-only snapshot at lines 32-58.

Criterion: brief done-criterion 1 requires failure when a tracked file's content changes, including a file already modified before the run. This is an explicitly required outcome, not an additional acceptance criterion.

Source and trace: run the actual guard around the real `git restore tracked.txt` command in a temporary Git checkout whose committed file contains `original` and whose working file contains `pre-modified`. Before the child, Git lists the file and the snapshot hashes `pre-modified`. The child replaces that content with `original`. After the child, Git reports a clean tree, so `after.tracked` is empty. `diffCheckouts` iterates only `after.tracked` and never compares the file that disappeared from the status output.

Consequence today: the guard silently passes a child that overwrites an existing tracked edit. This violates criterion 1 and can hide loss of a developer's pre-existing changes. The passing existing second-write test covers dirty-to-dirty only.

Live reproduction on the reviewed head, using the guard process, real Git and `CLAUDE_PROJECT_DIR` bound to the temporary checkout:

```text
before status: ' M tracked.txt\n'
child command: git restore tracked.txt
guard exit: 0
guard stderr: ''
after status: ''
after content: 'original'
```

Expected: exit 1 with `tracked.txt` named. Repair must compare content for paths present in either changed-path snapshot, including a before-only path that becomes clean. Add a process-boundary regression for this required transition and show it red before the fix and green afterward. Temporary reproduction checkout was deleted by `TemporaryDirectory` cleanup.

## Verification

- Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — exit 0, no changes.
- Focused boundary tests: `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` — exit 0, 45 pass, 0 fail, 132 assertions. These confirm the extraction preserves the sentinel/check-scratch tests and that the currently covered checkout cases pass.
- F1 reproduction — completed with the output above. Its outer Python command exits 0 because it records the guard result rather than asserting it. The guard incorrectly exits 0.
- Reused implementation check evidence for parity, contracts, test, test_changed and cheap, with command wiring inspected against `akrogon config`; no runner skips or filters were introduced by this diff. The focused proof uses the plan's actual test paths. No merge-only check was run.
- Full selftest evidence: `implementation/selftest-final.log` reaches its terminal summary, 3646 pass / 2 fail. Both remaining failures are the capture-stage-4-pitch accept cases named in `implementation/compare-selftest.yaml`. The retry and base logs both reach terminal summaries of 18 pass / 2 fail with the same missing pitch fixture cause. The diff does not touch those inputs or their readers. `akrogon status checkout-sensor` already records both units as known-red. Reused that comparison without repeating the suite or retrying it again. The earlier hermeticity failure has a leaf cause and is fixed by the cited fixture-path correction.
- The report's Markdown comparison summary describes earlier runs, while the YAML comparison identifies the retained repeatable single-file comparison and log paths. The actual final, retry and base logs support the two remaining known-red units.

## Test-Change trailers

Listed from `main..HEAD`; the same three trailers occur in `7100f918c..HEAD`:

1. `18e970d780e7609021f7cbc9b5dce88ed47e02aa`: `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts sandboxGuard rewrites the new './checkout-guard-shared' specifier to the real module; no existing expectation changed` — justified by the newly extracted relative import and the real copied guard harness. Assertions remain intact.
2. `d3845bc374beea23f788150f35f67b63ec5c59dc`: `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts destructive fixture copies the new shared module beside the copied guard; no existing expectation changed` — justified by the real destructive fixture copying the wrapper into another scripts directory. The additional module copy repairs resolution without weakening expectations.
3. `93fb5c6acffc141d65bb69b72a8f5dd1d20f76ca`: `Test-Change: .claude/hooks/tests/run-with-checkout-guard.test.ts .spec write case paths through repo.root per real output: hermeticity classifier 'fixture lane has no direct control-root spec construction' red on the literal` — the recorded classifier failure is the cited source, and the diff changes only fixture path construction. The status/path assertions remain intact.

The affected existing test paths match akrogon's `src/test-files.ts` rule. The new test file needs no trailer on its creation commit. No assertion or existing regression test was removed.

## Documentation and scope

Read the unchanged behavior pages `.claude/hooks/AREA.md`, `.claude/docs/framework-overview.md` and `.claude/docs/validation.md`, plus `docs/reference-index.md`. Their existing claims about isolated hook tests and fixture sandboxing remain accurate. No existing documented behavior changed. No AREA.md is changed or deleted in this diff, so no changed-area pointer listing is required. The outer sentinel guard and its callers retain their behavior, and the ignored-entry sensor was extracted without changing its implementation.

No Nits or operator actions. F1 is the sole blocking finding.

## Phase submission

The first submission included A's existing `--compare implementation/compare-selftest.yaml`. The command rejected it because its base-run belongs to A's earlier pass, not a base-run by B after B's `prompted_at`. B did not run a red check or create a comparison in this pass. Resubmitted without `--compare`, retaining the already validated repo known-red entries as reused evidence.

## check.repair — 2026-10-11

Prior reviewed head: `93fb5c6acffc141d65bb69b72a8f5dd1d20f76ca`
Repair head: `357cdf3bbfc72665ad8c71b4bed1754c23bdcbee`

Read both initial reviews. F1 is the only Fix. A's Nits do not add done-criteria and were not repaired. No operator actions or items handed to A.

F1 repaired in two commits:

- `8fd27cefa`: reproduction test at the real process/Git boundary. A pre-modified tracked file is restored with `git restore tracked.txt`; the guard must fail and name the file. Existing assertions are unchanged. The commit carries a Test-Change trailer citing F1's real Git command and criterion 1.
- `357cdf3bb`: compare the union of before/after changed tracked paths. For a before-only path, read its final content with the existing hashing helper rather than discarding the path when Git now reports it clean. No additional Git invocation, dependency or wrapper behavior change.

Fail-before: `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts --test-name-pattern 'restoring an already modified'` on the pre-fix guard — exit 1, 0 pass / 1 fail, expected status 1 but received 0. Log: `implementation/repair-F1-red.log`.

Pass-after: `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` — exit 0, 46 pass / 0 fail, 134 assertions. Log: `implementation/repair-F1-green.log`. This runs the plan's boundary cases for all five criteria plus the sentinel/check-scratch regression suite.

Configured checks parity, contracts, test, test_changed and cheap all completed with exit 0. Logs: `implementation/repair-verified-<name>.log`. Each ran through `akrogon run-check --name <name> -- sh -c <configured body>` with the install lock, frozen install, own-modules guard and the exact configured proof body. They were repeated once because an orchestration-output error lost some initial session exit results, rather than treating uncollected exit statuses as evidence. Selftest evidence follows when complete. No merge_checks command was run.

Selftest first run on repair head: exit 1, 3647 pass / 2 fail, terminal summary at 325.25 seconds (`implementation/repair-check-selftest.log`). The only failures are the same two capture-stage-4-pitch accept units identified in the initial review. Created `implementation/repair-compare-selftest.yaml` before retrying. Identical command, arguments, cwd and whole-suite scope retried once: exit 1, 3647 pass / 2 fail, terminal summary at 407.21 seconds (`implementation/repair-selftest-retry.log`). No checkout guard violation was reported in either run. An identical-command base-run is now being recorded for this repair pass. No additional retry will be performed.

Base comparison completed: `akrogon base-run --base 7100f918cd8bcc3af89b92d063aec9e89bac4ecf -- akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run hooks:selftest'\'''` — exit 1, 3636 pass / 2 fail, terminal summary at 364.77 seconds. Log: `implementation/base-5eb77060-3a3a-482f-b983-d66c63e4d24e.log`. Both failures show the same missing `issues/chart/client-voice-writing/fixtures/pitch/business` input and ENOENT as the two repair-head runs. Neither the initial leaf diff nor the repair touches that source, fixture reader or failing suite. These units are known-red and are not leaf done-criteria. No new or unverified failures remain.

Final comparison record: `implementation/repair-compare-selftest.yaml`, with exact argv, full revisions, per-run completeness, per-unit outcomes and all log paths. Base-run recorded slot B in this repair pass and removed its isolated checkout; filesystem absence was checked after completion. All five done-criteria have passing focused boundary proof, all five other configured checks passed, and the full selftest has only the two validated base failures. Final worktree is clean. No reusable Nits held by B, no Handed to A items and no operator actions. F1 is complete.

## merge — 2026-10-11

Attempt: `82dc29d5-19e4-48d0-8915-147cb51325ef`
Batch base: `d47c84b03cd9b26d38289ce1bc4d720b2f5c7e12`
Applied top: `9a3e8312dfec4de563114474e708dbed98859c2c`
Prior repaired head: `357cdf3bbfc72665ad8c71b4bed1754c23bdcbee`
Carried members: none.

HEAD equals the prompt's applied top and the worktree is clean. No commit, fetch or rebase was performed by B. `git range-diff 7100f918c..357cdf3bb d47c84b03..9a3e8312d` reports all seven leaf commits unchanged (`=`). Refreshed AKROGON_BASE from `akrogon config` to the batch base. All six configured checks are named by merge_covers, so the required filtered set is only merge_checks.verify, running the configured `akrogon run-check --name verify` body with frozen install, own-modules guard and `bun run framework:verify`. First-run log: `implementation/merge-82dc29d5-verify-first.log`.

Merge check completed with exit 0. Fast stage: `wall_time=360.0s exit_code=0`; core stage: `wall_time=244.3s exit_code=0`. Both formerly red capture-stage-4-pitch accept units explicitly pass in the full log. No guard violation was reported. Created `implementation/merge-82dc29d5-green.yaml` binding those passing units and the full check to this attempt and top so active repo red entries can resolve on landing. No retry or base-run was needed.

The core run created the previously absent untracked `.claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/`. Listed its generated bytecode files and removed that cache after the run; no code was changed and the worktree is clean again. Read the checkout-sensor brief and merge-flow/ISSUE.md for completion context. This attempt carries no other leaves, and merge-flow still has other open leaves, so it cannot complete the whole owner issue.

`akrogon phase checkout-sensor merged --slot B --check --attempt 82dc29d5-19e4-48d0-8915-147cb51325ef --compare implementation/merge-82dc29d5-green.yaml` returned `ok` and accepted both passing units. Trailer checks passed and the command recorded the tested top. hooks:selftest completed with 3667 pass / 0 fail on this stack.

Final move: `akrogon phase checkout-sensor merged --slot B --attempt 82dc29d5-19e4-48d0-8915-147cb51325ef` returned `moved merged` with exit 0. Authenticated remote read-back (`git ls-remote --exit-code origin refs/heads/main`) confirms main at `9a3e8312dfec4de563114474e708dbed98859c2c`. Worktree remains clean. The move printed no `issue complete` or `epic complete` line, so no broadcast was due.
