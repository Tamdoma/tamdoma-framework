# Review B: browser-dies-with-run

Date: 2026-10-14
Phase: check.review, initial blind review
Base: e4a0ce85414b1ff966860d174b7196e634d655ab
Reviewed head: 8720bfab46c8e31e2a4ee71e4db36c5d3b139de3
Verdict: fix

## Inputs and scope

Read registered config, unique authoritative leaf, brief, design, plan with implementation notes, ponytail and the whole 39-file diff. Debate is off, so positions/rebuttal artifacts were not expected. No peer review was read or peer contacted. implementation/report.md does not exist. Read implementation/result.md as the available implementation evidence. Its filename alone is not a finding.

Followed docs/reference-index.md, the testing guide and rendered-review-prep describing page-measure's shared launch surface. No documented behavior changed beyond the ownership contract introduced here. No AREA.md file changed. No lesson removal is in the diff. Code remains untouched and no commits were made.

## Fixes

### F1: Playwright proof selects and kills unrelated runs' processes

Location: browser-owner.test.ts:321-342, cleanup at 41-42.

Real source: concurrent real checks and review proofs on this shared host. Both test_changed and cheap execute this test. A read-only /proc snapshot during this review found different owner PIDs simultaneously: PID 3238837 (bun, owner 3238826), PID 3239590 (bun, owner 3239566), PID 3239641 (chrome, owner 3239566), plus Chrome helper/crashpad processes for owner 3239566. This is actual host output, not a handcrafted fixture.

Trace: before the new Playwright runner launches its browser, the scan reads every host process's owner tag. `key.startsWith(String(runner.pid) + '.') || owner === null` accepts the first unrelated key and adds that PID to cleanup. The loop can finish with this wrong owner. waitForGone watches the unrelated run and afterEach sends SIGKILL to the unrelated PID regardless of assertion success. It can select an unrelated reaper, disabling that run's cleanup.

Consequence today: a concurrent check can fail and have its browser or reaper killed by this proof. The proof can also pass without observing its own Playwright browser if the unrelated process exits. This violates criterion 1's concurrent-run survival, criterion 2's Playwright proof and the skill's process ownership rule.

Fix: accept only ownership proven to belong to the spawned runner/lane and clean only this proof's processes. Remove the unrestricted fallback. Do not run the full owner suite, cheap or test_changed until corrected. No unrelated process was killed by this review.

### F2: Run-owner proof bypasses production runner wiring

Location: browser-owner.test.ts:177-209 and 393-394; production call at run-test-changed.ts:426.

Named outcome and real source: the real test:changed CLI spawns a leaf lane through runCli. Criterion 1 requires killing that top-level runner while its lane survives to reap all browsers. The plan's acceptance evidence says the fake runner calls ensureRunOwner plus runCli.

Trace: the fixture imports run-test-changed as a module, so its import.meta.main guard does not execute runCli. It separately calls ensureRunOwner and node:child_process.spawn. The adoption assertion searches only for the string ensureRunOwner, already present in the import. Removing the production ownership call while leaving its import therefore leaves both proofs passing while the real CLI loses run ownership propagation.

Consequence today: this named integration outcome has no regression test catching broken production wiring. A helper simulation does not prove the planned runner scenario.

Fix: exercise the actual runner entry point and its lane spawn using a controlled browser lane. Kill that runner and assert the lane survives while its browser dies. Show removing the actual runner ownership call turns the proof red, restore it and record a current green run. Existing runner machinery is available. This is missing boundary coverage, not a request for a new framework.

### F3: Required current verification is incomplete

Source: plan acceptance table, criterion 5, configured checks and implementation/result.md Verification.

The result records bare framework:verify:cheap, six owner cases, skills:typecheck, lint and changed-reads. It records neither configured test_changed nor selftest, the planned lifecycle proof, nor revisions/dates showing the owner proof followed the latest fixture edit ab12766bb. A bare suite run does not replace the configured checks command. No verification logs accompany the result.

This review obtained green current lifecycle and five safe owner cases. Required test_changed and cheap were not started because both reach F1's unsafe process-killing test. The exact configured selftest was attempted, but its host admission gate holds it before any test runs: anon+shmem approximately 53.5-53.6 GiB >= 48 GiB. Exec session 67884 has no terminal result at recording time. This is a stuck/waiting attempt, not a red test or known-red claim. No process-pattern stop was used.

Consequence: criterion 5 and mandatory checks lack complete current evidence, so ready is unsupported. After F1/F2 are corrected, run all configured checks and complete current criterion proofs with terminal results. Record commands, revisions and results in implementation/report.md. Apply the skill's retry/base-comparison procedure to any red check. No red unit or validated comparison exists from this review.

## Verification evidence

Setup: the printed flock/bun install --frozen-lockfile --backend=copyfile setup exited 0, no dependency changes.

- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts --test-name-pattern 'SIGKILL of the direct|SIGKILL of the run|closes normally|SIGTERM and|adoption:'`: exit 0, 5 pass, 1 filtered, 19 assertions, 5.42 s. The filtered case is F1. This diagnostic does not replace required checks.
- `bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`: exit 0, 2 pass, 5 assertions, 4.48 s. Success and failure both report processes=0 and runtime directory absent.
- Additional real page-measure tree probe: recorded own owner PID 3307200, browser root 3307255 and actual descendant PIDs before killing only that owner. After 10 s no live recorded descendant remained and the runtime directory was absent. Zygote 3307294, GPU 3307321, utility 3307325 and renderer 3307443 were actual descendants without readable ownership tags. Thus the test's env-only zero-match assertion alone does not prove all descendants exited. This probe found no product leak and makes no product-defect claim. All recorded probe PIDs were checked/cleaned and its runtime directory removed. No persistent probe helper was created.
- Selftest used exactly the configured `akrogon run-check --name selftest` command, including flock setup, own-modules guard and bun run hooks:selftest. It remains at the host resource admission gate as recorded in F3. merge_checks was not run.
- git status --short was empty after verification. HEAD remains the reviewed head.

## Test-Change trailers and judgment

Read installed akrogon's src/test-files.ts path rule. All trailers in base..HEAD are listed below, including citation-only follow-ups. D4/D5 citations match planned config/launch adoption and preserve existing behavior assertions. New files require no old-expectation source. Wrong workflow URL, Playwright resolution/browser.process API and normal-close drain corrections cite the reported real boundary failures. Load/retry and CJS-mirroring changes do not delete old behavior assertions. Their proof quality is limited by F1/F2/F3, not trailer wording. No finding is based on trailer formatting.

- `e93af6bda` Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts plan D4 covers four more playwright-test lanes (emdash-kit, declared-surfaces, dev-build-emdash/test, workflow e2e) so the adoption scan must name them; no existing expectation changed
- `6c1518af2` Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts worker return: the path resolved to .claude/skills/workflow/... which does not exist, so the runner died on import; real file path cited by worker transcript
- `adebbdad5` Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts browser.process() is not on the playwright 1.63 client (real output: b.process is not a function), so lanes report the owner tag and the test discovers tagged pids and user-data dirs via /proc
- `dcf21b862` Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts bare '@playwright/test' inside /tmp lanes resolves a global copy with no matching browser (real output: download new browsers error); normal-close assert raced browser drain
- `84f75d3ff` Test-Change: spawnUntilReady retries a lane once (test resilience only),
- `ab12766bb` Test-Change: the lane config spawns its own owner reaper on the runner
- `6ff572748` Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts (plan D4; tags browser spawns via launchOptionsEnv)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/action-activation/playwright.config.ts (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js (plan D4; TAMDOMA_BROWSER_HELPER env)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/run.js (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/run.js (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js (plan D4)
- `6ff572748` Test-Change: .claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts (plan D5; launchTestBrowser wrap)
- `6ff572748` Test-Change: .claude/skills/dev-build-emdash/test/client-acceptance.test.ts (plan D5; launchTestBrowser wrap)
- `6ff572748` Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts (plan D5)
- `6ff572748` Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts (plan D5)
- `6ff572748` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts (plan D4)
- `6ff572748` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js (plan D4)
- `6ff572748` Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs (plan D5)
- `8720bfab4` Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts (plan red-first; proofs for criteria 1-5 + adoption)
- `8720bfab4` Test-Change: .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts (plan D4; new minimal config)
- `8720bfab4` Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts (plan D4; new minimal config)
- `8720bfab4` Test-Change: .claude/skills/dev-build-emdash/test/playwright.config.ts (plan D4; new minimal config)
- `8720bfab4` Test-Change: .claude/workflow/scripts/e2e/playwright.config.ts (plan D4; new minimal config)

## Operator actions

None. Local repair/proof tooling exists. Resource admission is an incomplete check attempt, not a missing operator permission.


## 2026-10-14 check.repair

Repair start: 8720bfab46c8e31e2a4ee71e4db36c5d3b139de3
Repair head: 53ffb6ec875759a7c63378802a9caca304dce652
Read both initial review files for the reviewed head. Finding references below use A/B prefixes because the seats independently numbered their findings. No plan/design edit, test expectation edit or added test was made in this pass.

### Repaired A-F1: recorder command loads the ownership config

Commit: 53ffb6ec875759a7c63378802a9caca304dce652, `fix: load browser ownership config for mockup bundle proof`.

Before: record-mockup-bundle.ts launched `['npx', 'playwright', 'test', specPath, '--trace=on', '--output=' + evidenceRoot + '/e2e']` from ROOT. It had no --config and ROOT has no default playwright.config.ts.

After: the same argv adds `--config`, `path.join(ROOT, '.claude/workflow/scripts/e2e/playwright.config.ts')`. That existing config's testMatch covers mockup-bundle.spec.mjs and its launchOptions.env tags the browser through the existing owner reaper. This is a command Fix, so before/after command evidence is recorded rather than introducing a new test.

Verification: `node node_modules/playwright/cli.js test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts --list` with a temporary, valid two-folder provenance/walk fixture exited 0 and listed exactly the two expected chromium delivery tests. This checks real config/spec loading, not the delivery assertions or browser death outcome. The first list attempt without the spec's required env paths exited 1 with the expected MOCKUP_BUNDLE_PROOF_DIR/MOCKUP_BUNDLE_WALK_JSON boundary error. After supplying the local fixture, config loading passed. This is an exploratory command, not a failed configured check or a base-comparison claim. The temporary fixture was deleted on completion. `git diff --check` passed. Final git status --short is empty.

### Handed to A

- B-F1: correction of an existing test's ownership expectation and cleanup. The current proof accepts any host owner and kills its PID. The skill reserves correction of test expectations for A. Restrict observation/cleanup to the proof's actual runner and assert unrelated concurrent browser/reaper survival before any full owner/check run.
- B-F2: missing planned production-runner proof. The plan acceptance row requires runCli, while the fixture calls ensureRunOwner and spawn itself. The skill reserves missing planned units for A. Exercise the actual runner boundary and show a deliberate break of its ownership call makes that proof red.
- A-F2: missing planned D6 adoption coverage. Dynamic discovery of configs and coverage for configless Playwright command spawns were planned but never implemented. The skill reserves missing planned units for A. Include the recorder command fixed here in that guard's coverage.
- B-F3: required current evidence depends on those proof repairs. A must complete the configured test_changed, selftest and cheap commands and all criterion proofs on the final repaired head, recording commands, revisions, terminal results and any validated red comparisons in implementation/report.md. This pass cannot claim completion of that evidence while B-F1 makes the full owner test unsafe.

### Check disposition

No full owner proof, test_changed or cheap was started: all would execute B-F1's unsafe cleanup against the shared host. Running them before the required test correction conflicts with the skill's process ownership rule. The prior review's safe five-case owner diagnostic and two lifecycle cases passed on the prior head; they are not claimed as full current verification. The recorder argv change was verified by the real Playwright list operation above.

The previously started exact configured selftest attempt (exec session 67884) was polled once this pass and remains stuck waiting at host memory admission, reporting approximately 53.6-54.4 GiB >= 48 GiB. No test or terminal result was produced. It is not counted as passed, red or known-red. No new duplicate attempt was started and no process-pattern kill was used. merge_checks was not run. No operator-only action is open. No reusable B Nit requires a lesson entry before this check.fix handoff.


## 2026-10-14 check.review after check.fix

Prior reviewed base: e4a0ce85414b1ff966860d174b7196e634d655ab
Prior reviewed head: 8720bfab46c8e31e2a4ee71e4db36c5d3b139de3
B repair handoff head: 53ffb6ec875759a7c63378802a9caca304dce652
Current reviewed head: 43b02eb35c9517602156a08806f601b706f2c60e
Verdict: fix

Scope: the repair commits since the prior reviewed head, including the already reviewed recorder command correction in B's repair and the five-file 43b02eb35 repair. implementation/report.md records no branch refresh and no rejected merge-check pass, so range-diff and rejected-merge replay requirements do not apply. No code edit or commit was made by this review. git status --short is empty and HEAD stayed fixed throughout verification.

### Earlier findings

- A-F1 resolved: the recorder selects the existing ownership config. This was committed/verified in B's repair. Its spec's executable doc invocation now matches that argv.
- A-F2 resolved: configs are discovered recursively, including fixtures, instead of through the closed ten-directory list. The adoption scan also covers Playwright command invocations, including the recorder path that motivated the finding. Current adoption proof passes. No new concrete miss was found in the repair diff.
- B-F1 resolved: the proof no longer accepts an arbitrary foreign owner key. It records a browser only after tracing its PID ancestry to its own spawned runner. Cleanup receives only the attributed process. The current full owner suite passes on the shared host.
- B-F2 resolved: the proof executes the actual run-test-changed CLI against a controlled git/package fixture and lets runCli launch the browser lane. The report records deliberately removing the production ensureRunOwner call made the proof red and restoring it returned green. The current test passed in this review.
- B-F3 remains open: the report still records only a bare framework:verify:cheap run, typecheck/lint and focused owner tests. It supplies no completed configured test_changed or selftest result, no completed configured cheap result, and no validated comparisons for failing checks. Focused/current browser proof now exists, but these mandatory results are still missing. Criterion 5 requires test_changed and cheap to pass, and the configured selftest is mandatory. Output outside those exact configured checks is insufficient under the skill. No completed check failure is being asserted.

Required action for B-F3: obtain and record terminal results for all three configured checks on the repaired head, including their exact commands and revision. Use the prescribed red comparison procedure for any unrelated failing units. The previous selftest attempt remains stuck at admission, not passed or known-red. This is the same unresolved verification finding, not an added initial-diff finding.

### Current evidence

Setup: printed flock/bun install --frozen-lockfile --backend=copyfile setup exited 0, no dependency changes.

1. `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`: exit 0, 6 pass, 28 assertions, 15.97 s. Log: implementation/recheck-B-owner-suite.log. Includes the actual runner fixture, foreign-process attribution, owner death cases and adoption.
2. `bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`: exit 0, 2 pass, 5 assertions, 4.53 s. Log: implementation/recheck-B-lifecycle.log. Both success/failure runtime paths absent and zero browser processes reported.
3. `git diff --check 53ffb6ec875759a7c63378802a9caca304dce652..HEAD`: exit 0.
4. The existing exact configured selftest attempt, exec session 67884, remains stuck at host resource admission. Its latest output is anon+shmem about 60.37 GiB >= 48 GiB. It produced no test or terminal result. No duplicate selftest attempt or process-pattern stop was started. No merge_checks command was run.

The reaper now records profile-dir tokens during live-owner scans and kills matching browser processes after death. Report inspection and the current real browser tests support the observed outcomes. The report explicitly states disabling killByDirs did not turn the current test red, so no fail-before/pass-after claim for that specific helper is accepted. This does not by itself create a new product-defect finding. All newly examined claims remain within the repair scope.

### N3: Inherited run ID can make the controlled runner fixture fail

Concern/reproduction: a live parent using the real ensureRunOwner helper, then spawning the run-owner test with its inherited environment, produces `processes still carry TAMDOMA_BROWSER_RUN=3165447.58a2d784-1c0f-4c46-b12d-b99005aa1200 after 10000ms`, exit 1, 11.97 s. Log: implementation/recheck-B-inherited-run.log. The fixture runner inherits the parent's run ID, so ensureRunOwner preserves that live parent's ownership instead of owning its own controlled run.

Deferred because the source is an explicitly constructed wrapper, not a demonstrated current test invocation. Initial investigation suggested test_changed would reach this test with the run ID, but live script/selector inspection disproved that: test:browser-owner belongs to framework:verify:cheap -> framework:verify:fast, and leafScriptNames excludes all scripts reachable through fast. The standalone suite passes. This is a Nit, not a new blocking Fix, and no new test or issue is requested. Promote only with an actual current runner/integration invoking this suite with an inherited run ID. The initial missing ./ path diagnostic was corrected before this reproduction and is not a configured-check result.

### Repair Test-Change trailers

43b02eb35 trailers:

- `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`: env-wipe-proof kill assertions, real runCli lane, ancestry attribution and dynamic config discovery. Cites the live Chromium wipe behavior and review findings. These corrections are within A's test-correction role and current proof runs after the edit.
- `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs`: doc invocation gains --config to match the recorder fix.
- `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs`: doc invocation gains the same required existing config.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts`: direct-invocation comment selects its existing local config.

These match the installed src/test-files.ts rule. No old behavior assertion was deleted without a cited source. No AREA.md changed, and the three executable documentation corrections match their live config locations. No operator-only action is open. N3 needs no lesson entry while the verdict remains fix.


## 2026-10-14 check.repair, repeated verification finding

Latest reviewed/current head: 43b02eb35c9517602156a08806f601b706f2c60e.
Read B's latest re-check entry and implementation/report.md. Only B-F3 remains a Fix. Earlier A-F1/A-F2/B-F1/B-F2 remain resolved. N3 remains a Nit and is not repair scope. git status --short is empty. No code edits or commits were made.

### Handed to A

- B-F3: repeated incomplete required verification after the prior check.fix handoff. Per check-issue's repeated-problem rule, this is handed to A as a plan correction: enforce the plan's existing acceptance/verification step before another review handoff. Obtain terminal results for the exact configured test_changed, selftest and cheap commands on the current head, and record commands, revision, outcomes and evidence in implementation/report.md. Bare framework:verify:cheap does not replace configured cheap. Any unrelated red unit needs the prescribed single retry and validated base comparison. Do not weaken the criterion or replace it with focused proof.

The rule applied is: “A Fix that repeats an earlier round's problem, contradicts a plan decision, or needs a step the plan lacks is handed to A as a plan correction whose Handed to A line names the repeated problem, the contradicted decision or the missing step.” The repeated problem here is absence of completed configured checks, already identified in initial B-F3 and explicitly handed to A in the preceding repair pass.

### Evidence disposition

No eligible B code Fix remains. No new repair was made, so no unchanged focused proof was repeated. Current-head evidence already saved by B: implementation/recheck-B-owner-suite.log (6 pass, exit 0) and implementation/recheck-B-lifecycle.log (2 pass, exit 0). Neither replaces the missing configured check results. The report still lacks those results. The earlier selftest attempt was last observed stuck at admission, not completed, and remains unclaimed as evidence. No duplicate check attempt, process-pattern stop, merge_checks command or new test was started in this pass. No operator action is open. No Nit lesson entry is required before a check.fix handoff.


## 2026-10-14 check.review after check.fix round 2

Base: e4a0ce85414b1ff966860d174b7196e634d655ab
Prior reviewed head: 43b02eb35c9517602156a08806f601b706f2c60e
Reviewed head: 572d9031afed87bac33d051b2bb3c22ce5a9235c
Verdict: ready

Reviewed only the eight-file repair diff and the updated implementation report/evidence. No refresh/rebase or rejected merge pass is recorded, so no range-diff or merge replay is applicable. No code change or commit was made in this review.

### Findings confirmed

B-F3 is resolved. Checked the complete logs and authoritative issues/timings.jsonl check_end records, rather than relying on report wording or the one-line later test_changed log:

- test_changed: check-test_changed-1791959481740-3880299.log, run 4d7465db-3b6a-41b8-a2bf-7c9e21447811, exit 0, 1,230,595 ms, ended 2026-10-14T06:31:21.741Z. It ran 118 selected leaves. Its start and finish follow the current head's commit. No failing unit marker is present. The report's /tmp/fix-checks/test_changed6.log agrees with this full retained log.
- cheap: check-cheap-1791956902386-301026.log, run e17a2387-efd6-4b5c-bbb9-98c953bd5244, exit 0, 29,161 ms, ended 2026-10-14T05:48:22.386Z, after the latest repair. Owner suite inside it: 6 pass, 0 fail, 16.00 s, including actual runner death, concurrent survival, wrapper/Playwright lane death and adoption.
- selftest: check-selftest-1791950677045-1549901.log, run 618a0997-1c62-4761-ba75-7cf296785768, exit 0, 110,741 ms, ended 2026-10-14T04:04:37.046Z. 3,744 pass, 0 fail, 24,351 assertions. It follows the hooks policy and alias-fixture edits. Later repair commits affect only skill browser machinery and the mpa fixture helper routing. The hook files/config/fixtures it verifies were not changed after this green proof. The playback-lane guard keeps real browser-launch tests out of hooks:selftest. This is a completed configured result, independent of the previously observed admission-waiting attempt.

The report identifies these as exact configured run-check commands including installation, own-modules guard and the configured script. The retained logs show the install/runner outputs, and the command-owned timing records establish each terminal exit. No known-red exemption or narrow isolated retry is needed to accept the later complete green commands. Earlier failing attempts and their narrow probes are not used as substitutes for these final passes.

All earlier code/proof findings remain resolved. N3 is resolved by withoutOwnerEnv on spawned proof lanes and the controlled fixture runner. No reusable B Nit is still held, so no lesson entry is required.

### Repair review

Checked runtime-directory registration at browserEnvTags, registry lookup after owner death, deletion of the registry, profile/runtime cleanup roots, and the increased directory-removal window. Browser-death assertions retain their 10-second limit. The directory wait increase follows the report's real loaded-host removal failures and changes no browser-death acceptance threshold. The /tmp allowance matches makeRuntimeDir's pre-existing Unix-socket-length fallback (the report calls this NAME_MAX, but the live function checks the socket-path byte budget). No consequence today warrants a separate wording finding.

Checked copied mpa fixture routing: run-meta provides the source helper path and run.js preserves that override for Playwright. The hooks browser-policy allowlist adds the actual e2e config, and the alias expectation adds the already-planned cheap-suite member. No test runner is skipped, filtered or disabled by the repair. No AREA.md or separate behavior documentation changed. No missing live pointer was introduced.

Reviewed all Test-Change trailers in 43b02eb35..572d9031 against the installed src/test-files.ts rule. The inherited-ownership correction cites N3's reproduction, alias baseline cites D8, mpa routing cites the real copied-config import failure, and directory waits/cleanup cite recorded configured cheap failures. Those sources justify the affected existing expectations. Current cheap evidence follows the final helper/test edits. No trailer-format finding is raised.

### Additional current proof

The planned normal page-measure lifecycle proof was not present in the latest full log, so it was run once on the current head after the printed flock/setup command:

`bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`: exit 0, 2 pass, 5 assertions, 6.21 s. Both success/failure cases report zero browser processes and runtime path absent. Log: implementation/recheck-B-lifecycle-572d9031.log. Recorded child PID: 4039910. This closes current lifecycle evidence after the cleanup changes and does not replace a required configured check.

`git diff --check 43b02eb35..HEAD` passed. No merge_checks command was run. No operator action is open. No new blocking defect was found in the repair. Ready for merge checks.


## Merge attempt 714ba80c-b814-435b-ba20-3020fe953928

Solo rebase target: 8e93f3da23dfc4a4ff75e731d17156049668ee03 (origin/main). Prior reviewed head: 572d9031afed87bac33d051b2bb3c22ce5a9235c. Resolved head: 59df74b623dff0c7a172ce76f993dcf8a7927a1a. Old base: e4a0ce85414b1ff966860d174b7196e634d655ab.

Resolved five config conflicts preserving upstream allocated base URLs/fixture baseURL ownership plus this leaf launchOptions.env tags. Package conflict preserves test:port-parallel in core and test:browser-owner in cheap. No test expectation was corrected. Full range-diff: implementation/merge-range-diff-714ba80c.log. Re-removal helper returned none. Refreshed AKROGON_BASE is the rebase target. All checks are named in merge_covers, so only configured merge_checks.verify runs.


### Merge verification red: 2026-10-14

Attempt: 714ba80c-b814-435b-ba20-3020fe953928
Tested base/rebase target: 8e93f3da23dfc4a4ff75e731d17156049668ee03
Tested head: 59df74b623dff0c7a172ce76f993dcf8a7927a1a
Prior saved/reviewed holder head: 572d9031afed87bac33d051b2bb3c22ce5a9235c
Terminal result: exit 1
Full retained log: implementation/check-verify-1791960375711-289915.log

Exact command:
```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

M-F1: test:changed-reads fails on the integrated selector map. Output includes `test:e2e:emdash-kit: resolves repoAll; mark it "always" in test-changed-ownership.json`, and changed covering-leaf sets for emdash-kit config/fixture paths and bunfig.toml. Source: this leaf introduces an emdash-kit config and changes its CLI argv, integrated with main's selector inputs. Consequence: mandatory fast verification exits 1 and core never runs. A must correct ownership as justified by actual dependency resolution and regenerate the derived map on the integrated base. These are leaf-owned metadata/config surfaces, so this is attributed integration failure, not an unrelated base-red unit.

M-F2: owner adoption fails with offender `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts`, browser-owner.test.ts:508. Source: main adds an actual concurrent formspark Playwright test with two `['bunx', 'playwright', 'test', ...]` spawns in copied fixture dirs. The new scan accepts neither invocation because the file has no --config or TAMDOMA_BROWSER_HELPER marker. Live trace: the copied formspark config resolves _shared relatively, absent in these copies, and its optional-reaper path skips tagging. A must reconcile this actual test launch with browser ownership and adoption while preserving main's port-isolation assertions. B corrects no test expectation at merge.

Five owner lifecycle cases pass; only adoption is red (5 pass, 1 fail). Hooks:selftest reports 3,754 pass, 0 fail. framework:verify:fast exits 1, so core is not run and no full verification pass is claimed. No retries/base-run comparison were started because both failures have a concrete cause in this leaf's integrated config/selector/adoption diff; neither is known-red. No push or merged --check occurred.

Phase call: akrogon phase browser-dies-with-run check.fix --slot B --attempt 714ba80c-b814-435b-ba20-3020fe953928 --culprit browser-dies-with-run. Actual result: ejected browser-dies-with-run; moved check.fix. A must replay the exact rejected command and record rejected base/head and rerun base/head in implementation/report.md.

Actual head after ejection: 59df74b623dff0c7a172ce76f993dcf8a7927a1a


## 2026-10-14 check.review after merge repair

Prior reviewed/merge-tested head: 59df74b623dff0c7a172ce76f993dcf8a7927a1a
Reviewed head: 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba
Base: 8e93f3da23dfc4a4ff75e731d17156049668ee03
Verdict: ready

Reviewed the single three-file repair commit, updated report and complete retained verification log. No new branch refresh is recorded: the repair descends from the rejected rebased head. Computed git merge-base origin/main HEAD, which remains the recorded base. No range-diff refresh is needed for this repair pass; the preceding merge rebase range-diff is retained in implementation/merge-range-diff-714ba80c.log.

M-F1 resolved: test:e2e:emdash-kit is always-selected for its actual repoAll dependency surface and the generated map was regenerated. The covering-leaf reductions are derived entries rather than removed tests. Current full verify runs the changed-reads guard green.

M-F2 resolved: both copied formspark Playwright runs now receive the absolute repo helper override. The copied config resolves reaper.mjs through that override, tags launchOptions.env and starts its own owner watcher. Main's concurrency/port assertions are preserved. The Test-Change trailer names the exact edited test file and cites the real rejected merge/adoption failure. Current full verify runs adoption and the concurrent test green. No existing assertion was weakened or deleted.

Replay evidence: implementation/report.md identifies the rejected attempt, rejected base/head and rerun head, configured verify command and run ID. The rejected command is retained verbatim in the preceding merge entry. Its abbreviated invocation in the report identifies that same unique configured command; no semantic command change is claimed or observed. Rerun base is independently confirmed as 8e93f3da23dfc4a4ff75e731d17156049668ee03, and rerun head is 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba. For clarity the full replay command is recorded below.

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Verified command-owned check_start/check_end records in issues/timings.jsonl for run 0e1df4b1-a6c1-4e84-a52a-1197d6765740: started 2026-10-14T06:53:10.944Z, ended 2026-10-14T06:59:36.133Z, exit 0, duration 385189 ms. Full retained log: implementation/check-verify-1791961176132-1544433.log, 15,253 lines; no failing-unit or nonzero child-exit marker found, and core/rest-b completes. This is the required complete rejected-command replay, not a focused substitute.

Earlier findings remain resolved. No new blocking defect, unresolved Nit, operator action or lesson entry remains. No code edits, commits or redundant checks were made in this review. git status --short is empty. Ready for the next merge attempt.


## Merge attempt f27389f3-5c35-488c-af47-3df25af56439

Applied stack top: 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba. Refreshed base: 8e93f3da23dfc4a4ff75e731d17156049668ee03. No fetch/rebase/commit. Worktree clean. All checks are covered by merge_checks.verify.

Command: akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
Terminal result: 0
Console log: implementation/merge-console-f27389f3.log
Recorded child PID: 339749

Merge completion: configured verify exited 0 on 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba. merged --check returned ok for attempt f27389f3-5c35-488c-af47-3df25af56439. Final merged call exited 0 and printed moved merged; deployed 8e93f3da23df..38ef05f8d24f. No issue complete or epic complete line was printed, so no completion broadcast applies.
