# Design: model-run-harness

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Conservation proof 5a (skill-model-rewrite forks/conservation-proof.md)
- 5a: before/after runs on the named high-risk set only, pinned model, 3 before and 3 after, judged by existing gates. Operator addition: runs must be small, cheap and effective.
- 5a final shape (B,C): Judges must run on fresh output, not fixture suites. Scripted judges with an exit code: `run-test-content-quality.ts <handoff>` (write-content, write-batch), `verify-network.ts` (write-satellite-content, write-satellite-batch), dev-build-astro `verify-*.js`. `meta-plan-summary.js` returns violations without a failing exit, so the runner must read them (B G5). Prep runs once and its output is frozen as the fixed input. Then 3+3 runs of one unit (C D7). Runner is new code: the shared launcher passes `--dangerously-skip-permissions` and has no time cap or cost record (`session-trace.ts:22,112-114`). Needs a permission-safe launch, numeric time and cost caps that also stop child work, and a source-revision argument so before and after are two commits (existing runners exit 2 on a dirty tree) (B F5, C D5, D6, D8). Cache key for reused before-runs: full consumed source set (including parent and shared files), fixture, judge, model, effort, host (B F4). 3+3 is a regression screen, not proof of no change (C S1, B F3).
- Round 2, 2a: before-runs must pass 3/3. If not, fix the input once. If it still fails, record a gap. After-runs pass 3/3 with no new failure type.

### Operator constraint (verbatim, 2026-10-05)
Acceptance and permission runs launch without `--dangerously-skip-permissions`. Do not edit `~/.claude.json`.

### Run harness proof (issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md)
Recorded 2026-10-05. P1 prompt-first launch with `--allowedTools Skill` and `--max-budget-usd` works and reports `total_cost_usd`. P2 the prompt must come before `--allowedTools`. P3 the budget cap can be passed by one turn. P4 `timeout -k` kills the child tree and a killed run reports no cost. Limit: `--allowedTools Skill` gives no tool isolation under the operator's settings, so the harness must not claim it.

Excluded: the per-skill run list (judge command, frozen input, owning leaf) and judge adapters such as one that turns `meta-plan-summary.js` violations into a failing exit are skill-model-rewrite work. The IA output checker is skill-model-rewrite work. The harness judges by the judge command's exit code only.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- New behavior: each capped or refused path shows one deliberate break turning its test red. No mutation score.
- Never mock auth: tests for criteria 1-6 use a stand-in `claude` executable on PATH only for argv, kill, cost parsing, lock and refusal logic, which need no login. The real launch and login are proven once by the live run in criterion 7, because no smaller test proves that a real skill runs under these flags and writes through the hooks (C).
- Live-run repair rule (B, from standing design): this leaf fixes another leaf's bug in-branch only when no locked decision changes, no feature is added and no acceptance rule changes, each with a fail-first test in the owning code's tests. After any fix it reruns every changed stage and its consumers. The live run counts only if it is valid at the final commit.
- Cited lines in context-acceptance files are from branch commit f184f6b12 and that leaf is still in repair (C). Consume its exports by name, not by line.
- Chain rule: the harness output (run records) is consumed by skill-model-rewrite acceptance. The live run is recorded with source revision, date and capture command.
- Tests go under `.claude/hooks/tests/` so `hooks:selftest` runs them.
- No secrets are read. The login stays in `/home/ivan/.claude`. `~/.claude.json` is only read by the existing trust check, never written.

## Leaf architecture

Owned (new): `.claude/workflow/scripts/run-skill-model.ts`, its tests under `.claude/hooks/tests/`.
Owned (edit after context-acceptance merges): `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` gains a revision option (archive `<rev>` instead of HEAD) and an option to skip the probe-skill scratch assets. `.claude/workflow/scripts/lib/session-trace.ts` `buildArgv` gains an optional budget argument placed after the prompt. Existing callers keep today's argv.

Owned (edit): `.claude/workflow/scripts/run-context-acceptance.ts`, only to take the shared lock. (B,C)

Consumer: reuse `CONSUMER_ROOT` (`.temp/proof-34b/consumer`), trusted by the operator for context-acceptance (proof 35a). A new consumer path would need a new trust dialog, which is a human step, so it is not used.

Lock (B,C): one absolute lock file beside the consumer, outside the folder that rebuilds delete (`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer.lock`), shared by every worktree. It holds the pid and start time. Both this command and `run-context-acceptance.ts` take it for the whole run. A second caller is refused with a named error, not queued. A dead pid frees it. All runs on this machine are therefore serial.

Time cap: spawn the session in its own process group and kill the group (SIGTERM, then SIGKILL after 5 s), matching proof P4.

Budget: per-run cap is the CLI flag. The proof showed it can be passed by one turn, so the total cap is enforced by the harness from recorded costs, and a killed run counts as `--max-usd-run` toward the total.

Input: `--input <dir>` is copied into the consumer after the build. `--prompt <file>` holds the skill invocation text.

Not claimed: tool isolation. `--allowedTools Skill` does not restrict tools under the operator's settings (proof limit).

Not owned: which skills run in the rewrite (except the one live run in criterion 7), their inputs and judges, any other part of the context-acceptance run driver.
