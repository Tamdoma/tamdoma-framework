# Review B: repo-root-follows-env

Date: 2026-11-08. Slot B, initial `check.review`, blind review.
Base: `b3f6026bfe3f1df3eac42aa756045818f19cd359`.
Reviewed head: `af46c5490466ff261e82e39885f7e8a341a79f61`.
Verdict: **fix**.

## F1 — Criterion 2's override-persistence scenario never changes the env

Fix, verification gap. `.claude/hooks/tests/repo-paths.test.ts:214` calls `runScenario(CHECKOUT_ROOT, { a, b: a, o })`. In `CODE_ENV_KEYED`, the env is assigned A, B, A, then B. Since A and B are the same path, every assignment keeps `CLAUDE_PROJECT_DIR` equal to `a`, including every read while the override is bound. The other override test binds once across a foreign cwd and does not change the env either.

Consequence today: the only proof mapped to brief criterion 2 and plan D6 never exercises that criterion's required env transition. The green test proves a newly bound override wins over a warm cache and reset clears it, but an implementation that loses the override only when the env changes would pass. This blocks under the done-criterion test rule, not a claim of a product defect. The implementation itself checks the override first and appears correct.

Evidence: `check review-b-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-review-b-source-1794162079531-2466155.log`, read back with `akrogon log`. The recorded base failure is at the first override read, before any distinct env transition: `check-repo-paths-file-base-1794161795789-2063958.log`, also read back. Its head counterpart passes all 10 cases but has the same inputs.

Required repair: use distinct env values while the override remains bound, assert both `repoRoot()` and `claudeDir()` still select the override after the transition, then assert reset resolves the current env. Reuse the existing child runner. Rerun the planned `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` after the last test edit and update the proof record. This is a missing criterion case runnable with existing machinery, so `check.repair` must hand it to A under that skill's repair split. No new runner or product change is required.

## Review scope and contracts

Read the brief, design, plan and implementation report from the authoritative leaf, the skill and ponytail reference, `docs/reference-index.md`, both affected area entry points, the resolver, existing tests, fixture cleanup helper and relevant lesson history files. Did not read the peer review or `learnings/LESSONS.md`.

All three changed files match the plan. Env-keyed reuse retains the existing resolution order and checkout guard. Explicit overrides precede cached roots. `claudeDir()` derives from the selected root. Reset clears the root, key and override. Pool-parity calls its existing cleanup, which restores both captured env variables, preserves absence and removes the temporary root. No edits to live-plan tests/helpers, runner configuration, package scripts, schema resolution or lesson lines. Stated chdir-only and other-module-cache limits remain.

No documented behavior changed: `.claude/skills/AREA.md` still correctly identifies the canonical resolver, and the resolver's override contract remains accurate. No `AREA.md` changed. Caller inventory is consistent with plan D5, including deliberate foreign-root reads using `setRepoRootOverride` and fixture verification expecting its env assignment to take effect.

## Test-Change trailers in base..HEAD

- `019496a72ea9297a0bd513819ed7523e85efbef7`: `Test-Change: .claude/hooks/tests/repo-paths.test.ts brief criteria 1-3: add one-process CODE_ENV_KEYED scenarios for env restore/delete/subdir after caching, bound-override precedence across env changes, and foreign-checkout guard on re-resolution; existing cases unchanged`. Path matches `src/test-files.ts`. Brief criteria authorize the additions and existing assertions are unchanged. The env-change claim has the F1 proof gap.
- `af46c5490466ff261e82e39885f7e8a341a79f61`: `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts brief criterion 4: afterAll calls project.cleanup() restoring captured CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT; no existing expectation changed`. Path matches `src/test-files.ts`. The one-line teardown change directly implements criterion 4 without changing assertions.

## Verification evidence

Read the retained base and head logs using `akrogon log`. All referenced implementation logs below are under this leaf's `implementation/` directory.

- Criteria 1–3: `check crit123-repo-paths-head: 0 .../check-crit123-repo-paths-head-1794161976801-2346180.log`, 10 pass, 0 fail. Base `check-repo-paths-file-base-1794161795789-2063958.log` has 7 pass and the 3 new cases fail. Criteria 1 and 3 have representative boundary assertions. Criterion 2 is subject to F1.
- Criterion 4: `check crit4-pool-parity-head: 0 .../check-crit4-pool-parity-head-1794161993471-2350351.log`, all 7 planned files executed, 44 pass, 0 fail, no unhandled errors. Base `check-crit4-pool-parity-base-1794161785734-2051362.log` records the deleted pool-parity root in 3 schema ENOENT blocks and blueprint failures.
- Criterion 5: `check crit5-live-plan-head: 0 .../check-crit5-live-plan-head-1794161999497-2373000.log`, both planned files executed, 13 pass, 0 fail. Base `check-crit5-live-plan-base-1794161790266-2059152.log` records schema ENOENT under the deleted live-plan root.
- Supporting fixtures: `check verify-fixtures-head: 0 .../check-verify-fixtures-head-1794161976384-2346182.log`, `repo-path fixtures passed`.
- Required configured check: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-cheap-1794162033869-2381341.log`. Report records `akrogon verify` green for the reviewed head. The cheap log and matching timings entry confirm completion with exit 0.

The latest implementation commit is 18:19:28 UTC. Timings record fixture proof at 18:19:36, criteria 1–3 at 18:19:36, criterion 4 at 18:19:53, criterion 5 at 18:19:59 and cheap at 18:20:33. No code changes follow these runs and the worktree is clean. No skipped, filtered or disabled planned tests, proof-command corrections or stale proof runs were found. No check rerun was needed to establish F1's input trace.

Proof-order evidence: `check review-b-proof-order: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-review-b-proof-order-1794162120612-2509025.log`.

No grants, paid launches or outside operations apply. No operator actions or Nits. No code edits or commits made during this review.

## check.repair — 2026-11-08

Read both initial reviews and refreshed the brief, design, plan, implementation report and skill references. Head remains `af46c5490466ff261e82e39885f7e8a341a79f61`, with a clean worktree and no diff from the reviewed head.

A reports no Fixes. B's F1 is the only Fix and remains open. No product repair is required, and the existing child runner and helper can run the missing case. The check-issue skill's check.repair rule assigns a criterion proof missing only such a case to A. No code edits, commits, proof reruns or verification runs were made. Earlier green evidence remains applicable to unchanged inputs, subject to F1.

A's deleted-but-unchanged env concern is outside this leaf's done-criteria and unchanged from base. B does not hold it as a reusable Nit. No operator actions or missing proof machinery.

Evidence, read back with `akrogon log`: `check repair-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-repair-b-scope-1794162197220-2585891.log`.

### Handed to A

- F1, brief criterion 2: missing-case exception. Use existing `CODE_ENV_KEYED`/`runScenario` in `.claude/hooks/tests/repo-paths.test.ts` to change `CLAUDE_PROJECT_DIR` to a distinct value while the override stays bound, verify `repoRoot()` and `claudeDir()` retain the override, and verify reset selects the current env. Rerun the planned whole-file command `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` after the final test/helper edit and update `implementation/report.md` with the current proof. No design change or new machinery is needed.

Requested next phase: `check.fix`, slot A.

## Re-check after check.fix — 2026-11-08

Base remains `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Prior reviewed head: `af46c5490466ff261e82e39885f7e8a341a79f61`. Repaired head: `64464c54e3ef000bc17bb35f04b30a69534ec30e`. Verdict: **ready**.

Reviewed only repair commit `64464c54e`, which changes `.claude/hooks/tests/repo-paths.test.ts`. No branch refresh occurred during check.fix, so no range-diff is needed. Worktree is clean.

F1 is resolved. The case now creates distinct `a` and `b` roots. The child warms under `a`, resolves `b`, binds `o`, changes env back to `a`, then to `b`, asserting both `repoRoot()` and `claudeDir()` retain `o`. After reset, it asserts the current env root `b`. The added root is cleaned in `finally`. No product, config or runner changes. No documented behavior changed and no AREA.md changed.

Repair trailer: `Test-Change: .claude/hooks/tests/repo-paths.test.ts check-issue F1 / brief criterion 2: distinct a/b env values while the override stays bound, assert repoRoot and claudeDir after the transition and env resolution after reset; shown red against a deliberate override-loss break; no existing expectation changed`. The path matches `src/test-files.ts`, and F1 / criterion 2 authorize the change. The concrete post-reset expectation changes from `a` to `b` because the current env input now changes to `b`, preserving the original assertion that reset selects the current env. No regression assertion is weakened.

Verification, all logs read back with `akrogon log`:

- `check crit2-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-crit2-deliberate-break-1794162247367-2632080.log`: the corrected case fails against deliberate override loss at the env transition, returning `a` instead of `o`.
- `check crit123-repo-paths-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-crit123-repo-paths-fix-1794162251570-2636573.log`: the planned whole-file proof passes all 10 cases with 34 assertions after the final test commit at 18:24:10 UTC. Green run completed at 18:24:11 UTC.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-cheap-1794162275795-2639668.log`: configured check completed at 18:24:35 UTC. Report records the green `akrogon verify` receipt for repaired head `64464c54e3ef000bc17bb35f04b30a69534ec30e`.

Criteria 4–5 retain their reviewed green proofs because none of their inputs changed. No planned command was replaced, skipped or disabled. No further rerun is needed. No new findings, remaining Fixes, held Nits or operator actions. No covered launches or code edits in this re-check.

Scope evidence: `check recheck-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-recheck-b-diff-1794162302038-2682952.log`. Proof-order evidence: `check recheck-b-evidence-order: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/implementation/check-recheck-b-evidence-order-1794162314045-2690343.log`.
