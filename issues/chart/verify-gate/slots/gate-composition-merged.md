# Gate composition: merged A and B

Inputs: A's research and measurement, B's blind round (gate-composition-B.md). Tags: (A), (B), (A,B).

## Measured (A), 2026-10-02
Each of the 72 segments was run separately in a clean detached worktree of ab700d4cc (`bun install --frozen-lockfile`, 0.5 s) on this machine, while B was also working. The table is in slots/step-times-ab700d4cc.tsv.
- All 72 segments passed one at a time at ab700d4cc in that worktree. The full `framework:verify` entry point, with its root-state guard, was not run as one command. That full-entry proof is still needed before any migration (B rebuttal B1).
- Sum is 899 s (about 15 min). Four segments account for 786 s: test:render-satellite 388 s, test:cf-workers-deploy 182 s, test:audit-satellite-network 122 s, hooks:verify:core 94 s. Inside hooks:verify:core, hooks:selftest is 87 s.
- Baseline candidates are fast: skills and fingerprint typecheck plus lint 1.5 s (parallel), hooks:typecheck 1.5 s, state-fixtures typecheck 0.4 s, hooks:parity 0.8 s, contracts:verify 0.2 s, both secret-env validators 0.2 s. Together that is about 5 s, or about 92 s with hooks:selftest.
- Merge rate: 4 leaves closed on 2026-09-30 and 7 on 2026-10-01 (41 on 09-29 was a bulk move).

## Research
- (A) Practitioner · Graydon Hoare, after Ben Elliston, "not rocket science rule", https://graydon2.dreamwidth.org/1597.html (403 direct, read via web.archive.org, 2026-10-02) · "automatically maintain a repository of code that always passes all the tests" · the merge candidate must pass everything before it lands.
- (B) Practitioner · bors maintainers, Shopify merge queue (2019), Uber SubmitQueue (Lin and Williams, 2023), GitHub merge queue (Smythe and Gripper, 2024) · changes that pass alone can fail together, so the integrated candidate is tested before landing · proof attaches to the rebased candidate. akrogon merge already rebases and reruns.
- (A,B) Practitioner · Tannenbaum and Bender, SWE at Google ch. 23, https://abseil.io/resources/swe-book/html/ch23.html, read 2026-10-02 · presubmit runs "only fast, reliable" tests, and broad tests run post-submit with rollback and culprit finding · this trade is made at Google's scale of thousands of commits a day. It delays detection rather than preventing breakage (B).
- (A,B) The no-clock and no-numeric-gate locks forbid a time budget that skips or demotes proof. Measured times inform placement only.

## Q1 every-pass checks (A,B agree)
`checks` keeps the shared baseline: hook enforcement (parity plus the existing selftest), contracts, four typecheck scopes (hooks, hook state-fixtures, skills, fingerprint), whole-repo Biome, and both secret-env validators, plus the leaf's changed tests (`test_changed`, whose selection belongs to area-selection). Duplicate registrations (`test` = parity && contracts, and test_changed currently re-running both) are removed after their consumers are checked (B: implement-issue brief-template.md:37 passes test_changed to workers). ahrefs:typecheck and test:migrate-deploy-workers:typecheck are outside this baseline and the 5 s estimate, and the audit places them (B3). Alternative 1b: lint and typecheck stay merge-only, so failures surface late.

## Q2 where the big suites block (A and B differ)
- (B rebuttal B2) B still recommends 2a once selection is proven. B calls 2c a defensible conservative choice now that the full set is measured and green.
- 2a (B recommends): selected area suites in merge_checks, chosen again after rebase. The full set stays for groups whose selection is unproven.
- 2c (A recommends): every retained suite at every merge, which is the live config today. Area selection then only speeds the in-leaf `test_changed` runs and can never remove merge proof. Reason (A, a judgment for the operator, not established by the counts, B2): 15 min of machine time per merge at 4-7 merges a day is affordable at this scale. It removes the "selector missed an interaction" failure class, and it is already in place and green. Cost: concurrent merges that both rebase rerun the 15 min, and a flaky slow suite (#113, cf-workers-deploy 476 s under load) blocks merges until it is repaired.
- 2b: whole area suites in `checks` as well. Repeated large runs on every repair pass.
- (A,B) A post-merge main run detects escapes but never proves the landed candidate was green.

## Q3 where membership lives (A and B differ)
- 3a (B recommends): one executable inventory of check identities and roles that the baseline, merge and full commands read, with contracts-verify updated to resolve it.
- 3b (A recommends under 2c): package.json aliases, `framework:verify:fast` for the baseline (named in `checks`) and `framework:verify` for the full set (named in merge_checks). contracts-verify already follows literal `bun run` aliases (B: contracts-verify.ts:665-696), so it needs no change as long as that traversal is preserved. The full alias composes the baseline alias plus the remaining groups, so there is one baseline list, not two (B4). Reason (A): under 2c there is no per-area role at merge, so a manifest adds a representation without a consumer. B's own challenge: "If it merely accompanies the package chain, prefer 3b."
- (A,B) The root-state guard (run-with-root-state-guard.ts:55-83) wraps the full command unchanged. config.yaml changes are an operator step on main, after the commands work.

## Held for other forks
- area-selection: what test_changed runs, and if 2a is chosen, the merge selection.
- reporting-main-run: run-all summary, and the purpose and trigger of the full main run. External changes such as runtimes and providers can turn main red without any push (B5), so this fork does not narrow it.
