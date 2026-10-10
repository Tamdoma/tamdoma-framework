# Selector-lock blind notes, Slot B

Date: 2026-10-10. Framework HEAD `ee556c1c28f8e5c4fb7d5de5642b957675d50d41`. No source/config changes or retained scratch helpers.

## 1. Pick, reason and cost

**D1. The no-selector lock applies at merge, not at seats.** Round 3 explicitly says “at merge.” Gate-composition also explicitly permits area selection for in-leaf runs. Keep full merge coverage and the taken fast/core boundary. Seat selection neither changes those decisions nor supplies an alternative merge proof.

**D2. Add whole suites for directly touched skill folders to seat-time `test_changed`, after retaining the unconditional cheap group.** Reuse the existing selector's reachable package aliases and ownership resolution. Select the aliases whose declared/derived owner folder contains a changed path, plus its existing always-run scripts. Run the registered commands, not arbitrary test files with an assumed runner. Keep existing errors for invalid/missing base, invalid ownership and unowned registered scripts. Collect every selected command failure and return nonzero.

Make the scope explicit: this is screening of directly touched areas, not a complete affected-test graph. Change the existing “any unmatched path selects every script” rule for this seat supplement. Unmatched paths must be printed as outside automatic selection, while cheap checks remain unconditional and merge retains the full set. A lifecycle report must not accidentally turn every worker's command into all 141 core scripts. Do not infer cross-skill consumers, add a dependency graph, or introduce another ownership registry.

Cost: existing folder ownership still needs to stay accurate, touched heavy suites may take minutes, and root/shared changes can affect consumers outside selected folders. Workers, A and B get more work before merge. The benefit is catching local suite-registration and sibling-test failures outside hooks without spending the serial merge turn. The operator must accept that bounded screening scope. If complete consumer coverage is required at seats, choose the existing all-on-unmatched behavior and acknowledge its broad runtime, rather than calling the narrower option complete.

`merge_covers: [test_changed, selftest]` remains valid only because every automatically selected alias is drawn from the full merge entry. A new check outside that entry must not be declared covered.

## 2. Rejected options

- **O1. Keep exactly cheap plus selftest.** This does not exercise skill-local core suites. The two concrete cases below passed hooks checks and failed outside them. It preserves known preventable discovery at merge.
- **O2. Run only changed test files through Bun.** The repository uses Bun tests, Playwright, plain fixture programs and compound aliases. Akrogon's `testFile()` identifies test-related paths for commit trailers, not their executable runner. It also misses an unchanged test broken by a changed sibling production file.
- **O3. Wire `test:changed` unchanged.** Its all-on-unmatched rule selects 141 scripts for a changed worker test accompanied by one issue report. That is broad verification at every seat, not a small incremental check. It also runs them sequentially. This choice is defensible only as an explicit larger seat-time cost.
- **O4. Build a cross-skill dependency map now or use import-only changed-test selection as complete coverage.** Runtime-read Markdown, schemas and external commands are not equivalent to imports. This adds a maintenance surface without being necessary for the directly touched-area screen. Full merge proof stays authoritative.

## 3. Evidence, measured selection and historical count

All evidence was checked on 2026-10-10.

**F1. Lock scope is explicit.** `issues/chart/verify-speed/forks/verify-shape.md:98` says no selector/dependency map **at merge**, with every merge running full verify. `issues/chart/verify-gate/forks/gate-composition.md:42` says area selection speeds in-leaf `test_changed` runs. `issues/chart/merge-gate/forks/cheap-checks.md:24` expressly leaves adding selected tests to this fork. Tier: operator, recorded Taken. This permits a seat-time choice, but does not choose it automatically.

**F2. The worker command is the right place for earlier skill tests.** `/home/ivan/Work/infra/akrogon/skills/implement-issue/SKILL.md:55` gives workers only the resolved changed-tests command. Criterion proofs and the full checks remain A's work. `/home/ivan/Work/infra/akrogon/skills/check-issue/SKILL.md:87` requires checks after repairs and reserves merge checks for merge and the exact rejected-command replay. `/home/ivan/Work/infra/akrogon/src/next.ts:407` supplies `AKROGON_BASE`; `src/config.ts:252-254` derives it from merge-base. Tier: better-than-training, source and skill contracts.

**F3. Existing ownership resolution is usable, but its broadening rule is consequential.** `.claude/workflow/scripts/run-test-changed.ts:44-47` selects registered leaves outside fast, `:50-83` derives skill owners from command paths and existing ownership entries, `:112-117` selects all leaves for any unmatched path, `:121-128` includes dirty/untracked paths, and `:178-181` runs selected commands sequentially with all failures collected. The existing ownership file supplies exceptions and always-run checks. `package.json:11` exposes the selector but `issues/config.yaml:12` does not wire it. Tier: better-than-training, repository source.

Read-only probe command: `node_modules/.bin/bun -e '<import selectScripts/loadOwnership; read package.json and test-changed-ownership.json; call selectScripts on each path list; print counts>'`. No suites were executed. Runtime revision `620b50f6abea3413a30235c5885bfe8cbffd592d`, host load `1.49 0.96 0.78`, exit 0, 141 reachable leaves, zero unowned aliases:

| Changed paths supplied | Current selected aliases | Relevant selected command |
| --- | ---: | --- |
| Workers deploy test alone | 14 | test:cf-workers-deploy |
| Same test plus issues/open/example/implementation/report.md | 141 | Every core leaf |
| Hooks skill-completion production file | 141 | Every core leaf |
| Satellite phase-close test | 13 | test:satellite-content |
| Impeccable motion-probe Playwright spec | 15 | test:audit-design-impeccable |
| Satellite prepare-briefs production file | 13 | test:satellite-content |
| .gitignore | 141 | test:factory-update among all leaves |

These are selection results at today's HEAD, not runtime measurements or retrospective test executions. Tier: better-than-training, measured pure selector results.

**F4. Count: two recorded causes are covered by directly touched owning suites beyond the taken cheap/selftest checks. A third is covered only by the existing broad root-path rule.** This is a conservative cause count from reopened primary records, not the intake's unverified DEFECT totals and not a prediction of all avoided merge runs.

| Cause | Selection and evidence | Count for D2 |
| --- | --- | ---: |
| New Playwright spec discovered by Bun in motion-coverage-probes | `issues/closed/mockup-delivery/mockup-build/motion-coverage-probes/review-B.md:520-526` records the actual runner error and calls it leaf-introduced. The leaf changed the owning impeccable folder. Its registered Bun audit suite would expose the same invalid discovery boundary. | 1 |
| Stale satellite phase-close test under new completion rules in unit-outcome-evaluator | `issues/closed/phase-outcomes/unit-outcome-evaluator/review-B.md:300-302` records the omitted merge failure and fail-before/pass-after repair. The leaf changed write-satellite-content production/tests, while the failing phase-close test was unchanged. Whole-folder `test:satellite-content` includes that test. | 1 |
| Factory-update gitignore end-marker failure in the same unit-outcome-evaluator merge | The same review `:300,303` records the failing marker contract and unchanged patterns moved inside the managed block. `.gitignore` changed, but admin-factory-update did not. Current selector covers it only because an unmatched root path selects all. | 0 |
| Total directly touched-area causes | Two causes in two leaf merge episodes | 2 |

Changed-file evidence commands: `git diff --name-only 9d839dc0bb0b022437788e26c9576845851eb1f7..ba1620a94990a59bf8de23ab1f381e5cac73db67 -- .claude/skills/test-audit-design-impeccable` and `git diff --name-only 4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57..651535705d6a37b7fa685649fd98ec33fdfe3218 -- .gitignore .claude/skills/write-satellite-content .claude/skills/admin-factory-update`. Both exit 0. The latter lists prepare-briefs production/test changes and .gitignore, not phase-close.test.ts or admin-factory-update changes. `package.json:122,127` identifies the two relevant suite commands. Tier: better-than-training, historical recorded failures and diffs.

Limit: those records prove failures on the tested/rebased integrations and show which selected suite contains each failure. They do not prove that each failure existed on the earlier pre-rebase seat head. **Zero pre-rebase prevention cases were independently replayed here.** Selection cannot detect changes that main has not yet introduced. The motion discovery defect is expressly attributed to the leaf, making it the strongest pre-merge candidate. Do not count rebase drift as removed by selection alone.

**F5. The taken forks already cover other reported classes.** Cheap-checks covers lint/type/schema, selftest already covers hook cases, and load-flakes owns EPIPE, audit/timeout investigation and browser state. A selected isolated suite does not prove a parallel race or load flake repaired. The later motion/audit filesystem race, for example, requires concurrency: `issues/closed/mockup-delivery/mockup-build/motion-coverage-probes/review-B.md:658` records that separate failure. `issues/closed/log-contract/log-facts-reader/review-B.md:305` records a stopped runner, not proof that changed-test selection would catch a persistent core defect. Tier: operator for Taken, better-than-training for merge records. No extra prevention count assigned.

## 4. Pitfalls and what removes each

- **R1. A green selected run is mistaken for complete affected-test proof.** Print the selected commands and unmatched changed paths. Describe the command as directly touched-area screening. Retain every merge suite and the fixed parallel lanes.
- **R2. A changed fixture is sent to the wrong runner.** Execute package aliases derived from full verify, with the alias's existing flags and compound steps. Do not treat `/test/`, `.spec.ts` or akrogon's trailer classification as a Bun runner contract.
- **R3. Issue artifacts trigger a full suite at every worker.** D2 removes unmatched-path broadening for this supplement. A test plants an owned source change plus an issue report and proves the same owning suite is selected, while the report is listed as outside automatic selection. No generic Markdown exclusion.
- **R4. Same-area siblings are omitted.** Select the whole owning alias, including fixture runners and unchanged tests. A test plants a failure in an unchanged sibling test and proves a production change in its folder selects it.
- **R5. Selection excludes a command that merge does not actually cover.** Derive candidates from the full merge alias; keep errors for registered scripts lacking owner resolution. Verify fast checks remain unconditional and merge coverage is unchanged.
- **R6. Earlier verification is credited for later base drift.** Record seat head/base and selected command results. Compare those with the failed merge integration before claiming a saved bounce. Queue/base freshness remains off route.

## 5. Missing questions and Fog disposition

**Q1. Is directly touched-area screening sufficient, or must shared/root changes automatically run every core script at seats?** These have different runtime costs. The measured all-on-unmatched behavior should be an explicit choice, not a side effect of wiring the existing command.

**Q2. Which existing ownership exceptions are intended to be binding seat coverage?** Keep one source and require invalid ownership to fail. Do not infer that a folder map models all runtime reads or consumers.

**G1. SIGTERM/143 Fog: material to classify, but not yet evidence for another framework repair.** `CHART.md:18` needs the six exact log paths, tested revisions, command launch/termination records and sender attribution. The question becomes: **Which killed runs were deliberate seat cleanup of the already-closed Bun stall, which were outside cancellation, and which show a remaining framework hang on the pinned runtime?** Route outside cancellation to its owner; keep a reproducible remaining framework hang here. Do not reopen the closed stall from the exit code alone.

Evidence: `issues/closed/composition-contract/declared-surfaces-contrast/review-B.md:183,191` names the hung nested Bun child, the seat's SIGTERM after 7m05s and completed core. `issues/closed/log-contract/log-facts-reader/review-B.md:267,305` likewise names seat termination of its stalled child and later incomplete core. These establish that SIGTERM can be a recorded response to a hang rather than its cause. They have not been matched to C's exact six-log sample, so I do not claim to have cleared all six. Tier: better-than-training, primary merge records. Date: 2026-10-10.

**G2. node_modules/bun.lock Fog: not a separate material fork on the evidence supplied.** The line itself says the 16 missing installs predate configured setup. The existing mechanism is frozen installation before each configured check, and before dependency-using proofs outside those commands. Load-flakes Taken adds an exact Bun-build assertion at verify entry. A second dependency-tree checker would duplicate these mechanisms without a recorded surviving case.

The closure question is: **Do any of the named failures persist after a successful configured frozen install, or come from an authorized entry that skips required setup?** If yes, that specific entry/invariant becomes material. If no, record the existing coverage and remove the historical Fog. This is a records audit, not permission to silently ignore a failed install or to claim the Bun-build assertion checks every dependency.

Evidence: `CHART.md:19`; `issues/config.yaml:4`; `/home/ivan/Work/infra/akrogon/src/config.ts:256-268` wraps every checks/merge_checks command with locked setup and `&&`; `/home/ivan/Work/infra/akrogon/skills/check-issue/SKILL.md:33` and `skills/implement-issue/SKILL.md:27` require setup for other dependency-using proofs; `issues/chart/merge-gate/forks/load-flakes.md` Taken 4 specifies the narrower Bun-build check. Tier: better-than-training for source/contracts, operator for Taken. Date: 2026-10-10. The exact 16-run list was not supplied, so its classification remains attributed to Fog rather than independently verified.
