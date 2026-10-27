# Slot B disagreement-only rebuttal

Candidate codes below use the merged map's numbering. Evidence was checked on 2026-10-26 against HEAD `8d9d17959`.

**F1 — I1 removes copy work, not a measured 1.8 GB of disk traffic.** My inventory measured `.claude` at 283,482,623 bytes, not 298 MB, plus 2,479,294 bytes of integrations. The 148,587,215-byte hook-test subtree is 51.96% of that denominator. `stat -f -c '%T' /tmp .` returns tmpfs and btrfs respectively. Source reads can also hit cache. The proposed I1/I2 connection is a resource-contention hypothesis, not evidence that disk is the limiting resource. I1's 20–40% test-file speedup remains an estimate.
Evidence tier: better-than-training. Sources: my read-only tree inventory, `run-effort-guard-live.ts::buildScratch`, and the filesystem command above.

**F2 — I2's proposed stage runner changes failure behavior.** `run-verify-stages.ts::runStages` returns after the first failed stage and labels the rest `not_run`. Current `framework:verify:core` uses `bun run --parallel --no-exit-on-error`, which runs every member. Reusing that stage runner inside core would skip checks after a failure. A staging experiment must preserve the current all-members behavior, for example with Bun's existing sequential `--no-exit-on-error` runner around parallel groups, rather than adding a new runner mode.
Evidence tier: better-than-training. Sources: `package.json` core alias, `.claude/hooks/scripts/run-verify-stages.ts`, and `.claude/hooks/tests/verify-aliases.test.ts` failure-aggregation checks.

**F3 — I2's 20–40% core gain has no measured causal baseline.** Approximately 1,900 seconds of summed member wall time in 215 seconds is not 1,900 seconds of CPU work. Those durations include subprocess, browser, filesystem, and wait time. Historical pressure/error correlations also span the fixture fixes. They do not show that reducing concurrency will improve today's core wall or error rate. Keep I2 as a benchmark hypothesis, not a ranked speedup supported by the historical red pool. Measure full core with the same coverage and failure behavior.
Evidence tier: better-than-training for the recorded durations, model inference for the proposed gain. Sources: merged map I2 evidence and current core command structure in `package.json`.

**F4 — I3's line share and test-name gate do not establish a 40–60% speedup or equivalent coverage.** `deploy-core.test.ts` has module-level environment/fetch/spawn mutation, per-test fixture cleanup, and one `sharedCaptureBrowser` launched in `beforeAll` and closed in `afterAll`. Splitting files can multiply browser setup or change fixture ownership and isolation. Identical names would not detect lost assertions or changed setup. Four more workers can also increase the contention I2 proposes to reduce. Require timed groups plus preserved assertions, setup, cleanup, and isolated state before sizing a gain. Do not add I2 and I3 estimates together.
Evidence tier: better-than-training. Source: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, including its hooks and `sharedCaptureBrowser` lifecycle. The current owning alias has no `--isolate` flag.

**F5 — I4 needs a new post-fix cause, and “13% same-tree flake rate” is too strong.** The historical ×7/×5 entries name files already changed by fixture-flakes: phase-capture's archive/install setup was removed, and capture-failure's cleanup witnesses no longer spawn drivers. Its report records roughly 82 → 1.4 seconds and 84 → 33.98 seconds respectively. These historical counts cannot size another repair. Current JSONL confirms 2 failed merge verify runs out of 15 after the split, two trees with both outcomes, and 13 merged attempts. That is a small observed failure fraction, not an established ongoing flake rate or a diagnosis of the two missing logs.
Evidence tier: better-than-training. Sources: `issues/closed/verify-revisit/fixture-flakes/implementation/report.md`, sections “Changed files and reasons” and “Proof results”; `issues/verify-runs.jsonl`; `issues/merge-attempts.jsonl`.

**F6 — I5 and I6 need the probe qualifiers retained.** I5's 81 → 56 ms is a matched source-loader experiment, not native before/after execution of an edited tree. Its native lookup-process baseline was 77 ms. I6's 5–7 ms is a matched import-probe delta, from which I estimated the native hook saving. Native minimal hook baselines were about 16 ms. Neither is an end-to-end Skill launch or leaf benchmark. I5 additionally changes supported discovery unless nested skills are explicitly out of scope.
Evidence tier: better-than-training for the read-only measurements, estimates for native production gains. Sources: `skill-registry.ts::findSkillFiles`, the lease/tracking import graph, and my in-memory source-loader probes recorded in the opening map.

**A's split does not change my ranking.** My opening map already used the same cutoff and 13 merged attempts to reject the historical flake pool. It prevents promoting I4 or using that old error pool to justify I2; it adds no new saving to my candidates.

Top 3 after reading the merge:
1. **I1:** exclude hook tests from effort-guard copies, then prove the affected test-file wall-time gain.
2. **I5, conditional on Q1:** prune below installed skills. Reject it if nested skills remain supported.
3. **I6:** relocate the existing predicate and measure native hooks. This is a small recurring latency saving, not a 20% leaf improvement.
