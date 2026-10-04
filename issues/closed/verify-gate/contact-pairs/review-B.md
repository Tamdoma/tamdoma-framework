# Review B: contact-pairs

Date: 2026-10-03
Phase: check.review (initial, blind)
Base: 23fe386316be7f45e4d79e3eb171c936653a109c
Reviewed head: c9aee2f54883bd5e050c24e5d58aad39049c0042
Verdict: fix

## Fixes

### F1: Required 15-site plan with a 14-pair pool is unverified

Source and criterion: brief done-criterion 1 explicitly requires the same 15-site plan with a pool one smaller than its site count to halt CONTACT_PAIRS_EXHAUSTED. The standing design also requires the real target-size plan with an undersized pool.

Trace: contact-page-e2e.test.ts:358-377 seeds 17 sites and uses the unchanged 16-pair pool; lines 379-389 separately plan 15 sites with the real 16-pair pool. package-pool-size.test.ts slices the pool to 14 only for its local sizeFits boolean, never for runPlan. No added test executes the required 15/14 planner case.

Consequence today: the required negative planner outcome has no proof. The 17/16 test changes the config and upstream provisioning, using buildPreHaltInputs instead of the successful 15-site network inputs, so it does not verify the same target-size plan under the required reduced-pool condition. Plan D3 substituted a different scenario without changing the binding brief.

Repair: keep the successful 15-site case and exercise that target-size plan with contactPairs reduced to 14 at an isolated test boundary, asserting CONTACT_PAIRS_EXHAUSTED and no persona writes. Restore the pool after the test and avoid adding a production configuration option. Keep the existing 17/16 regression if useful.

## Verification

- Reran the three focused files because F1 required checking the executed scenarios: `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts ./.claude/skills/dev-render-satellite/test/render-page.test.ts`: exit 0, 42 pass, 0 fail, 645 assertions, 11.30s.
- Shipped vocabulary contains eight profiles with eight distinct field sets and two unchanged layouts. Five new profile definitions match D1. Both layouts render every new profile's declared controls and required flags.
- The 15-site test uses real init/plan, pool producers and identity data, and produces 15 distinct pairs. The 17-site case halts with 17/16 before persona output. This passes the implemented cases but leaves F1.
- Reviewed all 25 changed files. The 1.6.3 frozen render.js differs from 1.6.2 only by the five profile definitions. Renderer assets, closure hashes, modules, runtime pin and new expectation fixture follow the existing freeze mechanism. Source rendering alone would miss the frozen vocabulary snapshot, so this version bump is necessary.
- The nav fixture has ten sites, package.size=10, exact type caps, nine affected sites and one peer. Changed mix assertions match documented N=10 chrome quotas. Header variants still cover all three variants. Package schema, layouts and no-replacement allocator are unchanged.
- Accepted implementation/report.md evidence for the unchanged reviewed code: full render suite 143 pass / 0 fail (including ten-site browser runner, 409 checks), vocabulary enums PASS, contracts:verify OK and hooks:parity 17/17. No specific concern requires repeating that slow browser suite. Report head predates only the empty trailer commit c9aee2f.
- No AREA.md changed. Read the planner SKILL.md, renderer SKILL.md, quickref and phases/run contract. No documented behavior changed.
- Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review read. No operator actions, secrets or external mutations required.

- Ran the configured check missing from the implementation report: `bun run hooks:selftest`: exit 0, 2059 pass, 0 fail, 13152 assertions across 131 files, 103.28s.

## Test-Change trailers

Read the changed-file rule in /home/ivan/Work/infra/akrogon/src/test-files.ts. The following trailers are present in base..HEAD:

```text
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts criterion 1: peerCities→12 + package.size stamping + pre-halt inputs support 15/17-site plan tests
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts criterion 1: new 15-site distinct-pairs test; 9-site exhaustion updated to 17>16
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/extra-sites.json criterion 4: 4 new sites widen fixture network to 10
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts criterion 3: new contact field profiles describe
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts criterion 4: 10-site network, N=10 mix/quota/seed updates
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts criterion 4: docstring + id lists to 10 sites
Test-Change: .claude/skills/dev-render-satellite/test/package-pool-size.test.ts criterion 2: new size-fits test file (new file, no prior source)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json renderer 1.6.3 re-freeze expectation fixture
```

All eight citations are appropriate to their cited brief outcomes or the frozen-renderer integration. The old 9-site exhaustion expectation contradicts the new 16-pair pool. Ten-site count, quota and per-site assertion updates follow criterion 4. Profile render additions follow criterion 3. New files require no prior-expectation citation. No unrelated regression assertion was removed.

## Nits

None.

## 2026-10-03 check.repair

Reviewed both initial reviews at c9aee2f54883bd5e050c24e5d58aad39049c0042. A recorded ready with no Fixes. B F1 is the only repair.

### F1 repaired

- Test commit: 0755c338c. Added the missing 15/14 halt assertion and checked absence of persona.json for all fifteen sites. Focused run deliberately left the real 16-pair pool in place: exit 1, 0 pass / 1 fail, “Expected promise that rejects / Received promise that resolved.” This demonstrates that a successful plan cannot satisfy the new negative assertion.
- Fix commit: 58a2109f7. A dependency spy returns the first fourteen real contact pairs only while the real runPlan executes. finally restores the vocabulary function on success or failure. The same initialized config and real upstream inputs then plan with the restored real pool and produce fifteen distinct pairs. Neither runPlan nor the allocator is mocked, and no production code or configuration changed.
- Focused command: `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts --test-name-pattern 'a 15-site network'`: exit 0, 1 pass / 0 fail, 48 assertions, 935ms. Full-suite execution subsequently passed this case as well.
- Both commits carry Test-Change trailers citing brief criterion 1 and B F1. Existing positive distinctness assertions and the 17/16 regression are retained.

Red log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-F1-red.log

Green log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-F1-green.log

### Configured checks

All exited 0:

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: contracts: ok.
- `bun run hooks:parity && bun run contracts:verify` (test).
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (test_changed), with the configured base 23fe386316be7f45e4d79e3eb171c936653a109c.
- `bun run hooks:selftest`: 2059 pass, 0 fail, 13152 assertions, 131 files, 110.44s.
- `bun run test:satellite-vocabulary-enums`: ENUM_CHECK PASS files=20 enums=76.

- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-parity.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-contracts.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-test.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-test-changed.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-selftest.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-enums.log

No Handed to A items or operator actions remain. No merge_checks run in this phase.

### Final done-criterion proof

`bun run test:render-satellite`: exit 0, 143 pass, 0 fail, 1921 assertions across 14 files, 412.46s. The ten-site browser runner exited 0 in 364.55s. Its result reports 409 checks, all passing. Full log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-repair-render.log.

1. The same real 15-site plan halts CONTACT_PAIRS_EXHAUSTED with 14 real pairs, with no personas for any site, then plans fifteen distinct pairs with the restored real pool.
2. Real schema/pool capacity check and both undersized negatives pass in the full suite.
3. Every new profile renders its fields and required flags in both layouts in the full suite.
4. Full render suite passes with the ten-site nav network. Vocabulary enum check passes.
5. Contract verification and hook parity pass. All configured checks also pass as recorded above.

Repair head: 58a2109f77bea9303949f3699977dd2649eccd86. Working tree clean. F1 closed. Repair verdict: ready for merge.

## 2026-10-03 merge

Prior reviewed/repaired head: 58a2109f77bea9303949f3699977dd2649eccd86.
Rebase target and refreshed AKROGON_BASE: 481402d9d8f78c77d4d9325d404949e2984e8290 (origin/main).
Rebased head: 8767318bcc84db468c8995ab59f7cfbb60075239.
Rebase completed without conflicts. Range-diff reports all eight commits unchanged:

```text
1:  dd1af26f7 = 1:  04f3ce3cf contact-pairs U1: 8 contact field profiles x 2 layouts = 16 pairs covering the 15-site package
2:  001166333 = 2:  feac10bb6 contact-pairs U2: test package.size fits contact pair and identity pools
3:  20940aeee = 3:  b4a6ab282 contact-pairs U4: render-page tests for the 5 new contact field profiles
4:  7d40c45ce = 4:  45dcd7f54 contact-pairs U3: 15-site distinct-pair plan test + 17-site CONTACT_PAIRS_EXHAUSTED via pre-halt inputs
5:  be0ec2bf4 = 5:  82e0bfc3d site-nav e2e: ten-site fixture network + renderer 1.6.3 re-freeze
6:  c9aee2f54 = 6:  ff00cbec5 test-change citations for contact-pairs
7:  0755c338c = 7:  3d7e055f6 test: require target-size contact pair exhaustion
8:  58a2109f7 = 8:  8767318bc test: isolate undersized contact pool for fifteen-site plan
```

No scoped outstanding changes or reusable Nits. No live fixture grants required.

### Post-rebase checks

Ran every configured check in order with refreshed AKROGON_BASE=481402d9d8f78c77d4d9325d404949e2984e8290, then the merge check. Every command exited 0.

- `bun run hooks:parity`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-parity.log
- `bun run contracts:verify`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-contracts.log
- `bun run hooks:parity && bun run contracts:verify`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-test.log
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-test-changed.log
- `bun run hooks:selftest`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-selftest.log
- `bun run framework:verify`: exit 0. Log: /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge-verify.log

Hook selftest: 2052 pass, 0 fail, 13118 assertions across 133 files, 103.50s. The changed baseline test count comes from integration with origin/main. The full framework gate completed successfully, including ten-site browser rendering (358.66s), the repaired 15/14 contact plan and all remaining audit/shutdown checks. Its core completed in 894.60s. Lighthouse warnings did not fail the audit command.

### Competing push and second rebase

First trailer preflight returned ok. Push of 8767318bcc84db468c8995ab59f7cfbb60075239 was rejected non-fast-forward. Fetched ten commits from the satellite test-cleanup leaf. Integration changed test fixtures, runners and gate registration, so earlier checks cannot be reused. Rebased without conflicts onto f4a41391407873c6aceb12dd8ac25b1a71c9cc93. Refreshed AKROGON_BASE to that target. New head: a1f60c83a35f9eac07b0fbe25700e73c0e46931a.

```text
1:  04f3ce3cf = 1:  d732646e8 contact-pairs U1: 8 contact field profiles x 2 layouts = 16 pairs covering the 15-site package
2:  feac10bb6 = 2:  f33d2af16 contact-pairs U2: test package.size fits contact pair and identity pools
3:  b4a6ab282 = 3:  5a6ea7d48 contact-pairs U4: render-page tests for the 5 new contact field profiles
4:  45dcd7f54 = 4:  e4307a8d7 contact-pairs U3: 15-site distinct-pair plan test + 17-site CONTACT_PAIRS_EXHAUSTED via pre-halt inputs
5:  82e0bfc3d = 5:  748c79351 site-nav e2e: ten-site fixture network + renderer 1.6.3 re-freeze
6:  ff00cbec5 = 6:  731820939 test-change citations for contact-pairs
7:  3d7e055f6 = 7:  6d7dd2a75 test: require target-size contact pair exhaustion
8:  8767318bc = 8:  a1f60c83a test: isolate undersized contact pool for fifteen-site plan
```

### Second post-rebase checks

All five configured checks and `bun run framework:verify` exited 0 with AKROGON_BASE=f4a41391407873c6aceb12dd8ac25b1a71c9cc93. Selftest: 2052 pass / 0 fail, 13117 assertions, 100.09s. Full core gate: 948.78s, including the added satellite suites. Current source reproduces frozen renderer 1.6.3 and all 1.6.1/1.6.2/1.6.3 expectations pass. No advisory failures.

- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-parity.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-contracts.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-test.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-test-changed.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-selftest.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge2-verify.log

Verified head: a1f60c83a35f9eac07b0fbe25700e73c0e46931a.

### Second competing push and third rebase

Second trailer preflight returned ok. Push of a1f60c83a35f9eac07b0fbe25700e73c0e46931a was rejected non-fast-forward. Main gained four EmDash join-prep refusal commits affecting deployment code and tests. Rebased without conflicts onto a591cccb6ad01482ac9d0336bb8e24077576d568. Refreshed AKROGON_BASE to that target. New head: 71b2f180cb0965a8285c4a0eb166912a2469f5a1. Previous checks cannot be reused across these code changes.

```text
1:  d732646e8 = 1:  53f0420dc contact-pairs U1: 8 contact field profiles x 2 layouts = 16 pairs covering the 15-site package
2:  f33d2af16 = 2:  e4ffe9c88 contact-pairs U2: test package.size fits contact pair and identity pools
3:  5a6ea7d48 = 3:  326cbe5c2 contact-pairs U4: render-page tests for the 5 new contact field profiles
4:  e4307a8d7 = 4:  0a5747ae5 contact-pairs U3: 15-site distinct-pair plan test + 17-site CONTACT_PAIRS_EXHAUSTED via pre-halt inputs
5:  748c79351 = 5:  84940d1e2 site-nav e2e: ten-site fixture network + renderer 1.6.3 re-freeze
6:  731820939 = 6:  b6d08fb00 test-change citations for contact-pairs
7:  6d7dd2a75 = 7:  aa83141dc test: require target-size contact pair exhaustion
8:  a1f60c83a = 8:  71b2f180c test: isolate undersized contact pool for fifteen-site plan
```

### Third post-rebase checks

All five configured checks and `bun run framework:verify` exited 0 with AKROGON_BASE=a591cccb6ad01482ac9d0336bb8e24077576d568. Selftest: 2052 pass / 0 fail, 13117 assertions, 99.24s. Full core gate: 1044.02s, including EmDash refusal changes and all satellite suites. No advisory failures.

- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-parity.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-contracts.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-test.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-test-changed.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-selftest.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge3-verify.log

Verified head: 71b2f180cb0965a8285c4a0eb166912a2469f5a1.

### Third competing push and fourth rebase

Third trailer preflight returned ok. Push of 71b2f180cb0965a8285c4a0eb166912a2469f5a1 was rejected non-fast-forward. Main gained the workflow area-selector implementation and tests. Rebased without conflicts onto 6984cc6a5b8fd4be3a8236be5cb7e732e094af1a. Refreshed AKROGON_BASE to that target. New head: ae2648643de46a2ccf2c9db287ee54469bb92b7d.

```text
1:  53f0420dc = 1:  a0de76e80 contact-pairs U1: 8 contact field profiles x 2 layouts = 16 pairs covering the 15-site package
2:  e4ffe9c88 = 2:  e9f1362ec contact-pairs U2: test package.size fits contact pair and identity pools
3:  326cbe5c2 = 3:  056ee0261 contact-pairs U4: render-page tests for the 5 new contact field profiles
4:  0a5747ae5 = 4:  26e52b94f contact-pairs U3: 15-site distinct-pair plan test + 17-site CONTACT_PAIRS_EXHAUSTED via pre-halt inputs
5:  84940d1e2 = 5:  0da5c0330 site-nav e2e: ten-site fixture network + renderer 1.6.3 re-freeze
6:  b6d08fb00 = 6:  9162be123 test-change citations for contact-pairs
7:  aa83141dc = 7:  4796038a8 test: require target-size contact pair exhaustion
8:  71b2f180c = 8:  ae2648643 test: isolate undersized contact pool for fifteen-site plan
```

### Fourth post-rebase checks

All five configured checks and `bun run framework:verify` exited 0 with AKROGON_BASE=6984cc6a5b8fd4be3a8236be5cb7e732e094af1a. Selftest: 2052 pass / 0 fail, 13117 assertions, 96.00s. Full core gate: 1027.97s. No advisory failures.

- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-parity.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-contracts.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-test.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-test-changed.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-selftest.log
- /tmp/akrogon-1000/contact-pairs-3211ce5455c2/contact-pairs-merge4-verify.log

Verified head: ae2648643de46a2ccf2c9db287ee54469bb92b7d.

### Push confirmed

Fourth trailer preflight returned ok. `git push origin HEAD:main` exited 0 and confirmed fast-forward 6984cc6a5..ae2648643 to main. All applicable checks passed on this pushed head. Completion-owner briefs for verify-gate were gathered before invoking merged.
