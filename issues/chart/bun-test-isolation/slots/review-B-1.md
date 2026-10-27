# Direct review B, round 1

- Base: `aac40283dedd0dc1d965e7de6b30d4ea018ca723`
- Reviewed head: `d2664bafe140faa9b4f6c2797b4c7319532f1404`
- Worktree: `/home/ivan/.akrogon/worktrees/framework/bun-test-isolation`
- Verdict: **fix**. No code defect found. Required runtime verification is incomplete.

## Fix

**F1: Complete the planned suite evidence before landing.** `direct/report.md:19` and `:20` still mark the isolated emdash-conversion run and `akrogon verify` as pending. `CHART.md`, `Forks taken`, decision 3 requires changed suites to run after the fix, with red files investigated alone. `direct/plan.md`, `Proof`, also requires those runs and timing of emdash-conversion.

The actual source is the changed package-script execution of the emdash suite and other multi-file suites. Isolation repeats imports and preload setup for every file. The guard proves flag coverage, but cannot establish that these suites complete under that lifecycle or measure the requested runtime cost. This is a material verification gap against the agreed proof, not evidence that the implementation itself is wrong.

Finish and record the planned runs on this head. Include durations, retained logs, and investigation of remaining failures under the review retry/known-red rules. Map any changed multi-file script outside framework:verify to its own completed run. Do not rerun the contaminated full emdash baseline. No proof-command correction is recorded or judged here.

## Evidence

- **E1: Diff and scope.** `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/direct/check-review-B-diff-1793113043870-2834820.log`. The diff changes only package scripts and the existing alias-test helper plus two new tests.
- **E2: Manifest preservation.** `check review-B-integrity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/direct/check-review-B-integrity-1793113075376-2877412.log`. Independently compared every script to the supplied base: all 58 changed bodies differ only by insertion of ` --isolate` after `bun test`. Script names and other manifest data are unchanged.
- **E3: Current tests on PATH Bun.** `check review-B-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/direct/check-review-B-guard-1793113054236-2847744.log`. Exact planned command `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`: 28 pass, 0 fail, Bun 1.4.4.
- **E4: Current tests on project Bun.** `check review-B-project-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/direct/check-review-B-project-guard-1793113093816-2897626.log`. `node_modules/.bin/bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`: 28 pass, 0 fail, Bun 1.4.3-canary.1.
- **E5: Recorded red and deliberate break.** Read back the report's retained logs with `akrogon log`: `check-guard-red-1793112968215-2796018.log` shows the live guard failing on 58 unsafe scripts while the classifier passes. `check-guard-green-1793112998308-2799023.log` shows all 28 passing after the fix. `check-guard-break-1793112998432-2799228.log` shows the opt-out case failing when isolation is forced true. These establish fail-before/pass-after and a meaningful classifier assertion. The current independent green runs confirm the restored implementation.

All logs above are under the chart's `direct/` holder. Full-suite evidence is not replaced by these focused checks.

## Test change and documentation

The sole `Test-Change:` trailer in base..head is on `23e9377a6fee8ac75dde7efc46dc6006a6382c3b`:

> Test-Change: .claude/hooks/tests/verify-aliases.test.ts added isolated to BunTestInvocation and two cases (per-invocation classifier, live manifest); no existing expectation changed. Source: Tamdoma/tamdoma-framework#446

Accepted. It names the changed existing test file, the source defect, and the added behavior. No existing assertions, fixtures, test selections, or runner settings were removed or weakened. The latest test content passes E3 and E4.

Reviewed `.claude/hooks/AREA.md`, `Commands` and `Non-obvious patterns`, and `.claude/hooks/README.md`, `Running Tests`. Their existing instructions remain accurate. No affected documentation claim requires a change. No AREA file changed.

No Nits or operator actions. No implementation files, lifecycle state, or commits were changed during review.

Last operation: reviewed the supplied head and recorded fix for missing planned verification.
Next: chart owner completes F1 and returns current evidence for review.
