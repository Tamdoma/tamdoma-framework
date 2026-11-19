# Review B: pages-wrangler-home

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `a7062d76dbecbdbe44855729464efbd46a31a6fb`.
Reviewed head: `c410deed46ce3502e7dc03870cd0f3f0a411dbf2`.
Verdict: **fix**.

## F1 — C6 fails with the tool folder absent

Location: `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:1793–1795` and the report's C6 proof claim.

Brief done-criterion 6 requires `bun run test:cf-pages-deploy` and `bun run test:factory-update` to exit 0 with the tool folder absent. Plan C6 explicitly defines that condition as `.claude/tools/` absent. The new real-install test unconditionally reads `.claude/tools/pages-wrangler/package.json` and `bun.lock` from the test checkout. Therefore the Pages suite cannot meet this condition.

I exercised the named Pages command in an archived copy of the reviewed head with `.claude/tools` excluded. Root dependencies were installed under the configured install lock, then copied into the scratch copy with `cp -a --reflink=auto`. The scratch copy was initialized as a git repository. `test ! -e .claude/tools` passed before the suite ran. No production code or tests were changed.

Evidence: `check review-b-c6-tools-absent: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pages-wrangler-home/pages-wrangler-home/implementation/check-review-b-c6-tools-absent-1795040073136-1880270.log`, read back with `akrogon log`.

The suite finished normally: **230 pass, 1 fail**. Its only failure was `the named install command installs the real 4.54.0 pin from another directory`, with `ENOENT` opening the absent `.claude/tools/pages-wrangler/package.json` at line 1795. The scratch copy was removed by the shell's EXIT trap, and the review's finished hc terminal was removed.

Source and consequence: this is the exact suite and absent-folder scenario named by C6, rather than a hypothetical input. The implementation report's green run with the tracked tool manifests present does not prove this condition. C6 remains red. The failure originates in the added test, so no unrelated-red retry or known-red disposition applies.

Required outcome: reconcile C6 with the mandatory shipped-manifest install proof, then record current evidence for the agreed condition. Do not skip the new real-install test or silently interpret an absent tool folder as only absent tool `node_modules`. If the criterion is wrong, its correction belongs to A under the plan.synthesis proof-command rule. If the literal criterion stands, the named suites must satisfy it. No factory-suite rerun under this condition was needed to establish the failing conjunct.

## Verification and scope

- Read the brief, design, complete plan, implementation report, reference index, affected docs, resolver, deploy runner, replay materialization/environment/live helpers, consumer constructor/exclusions, all changed tests and helpers, tool manifest/locks, and changed lesson history. Did not read the peer's current review or use `learnings/LESSONS.md` as review input.
- C1/C4: read back `check-wrangler-home-final-1795039385250-1384016.log`. It records consumer update, named real-pin recovery, unchanged site binary, second check, and scratch scans completing successfully.
- C2: read back `check-wrangler-removed-final-1795039399181-1470970.log`, with the fixture's successful removal-preview result. Read the fixture assertions against the actual shared package line.
- C3: read back the complete `check-pages-deploy-c3-1795038870231-1197100.log`: 105 pass, 0 fail. Tests exercise the unset-env resolver, root/PATH decoys, missing/mismatch commands, real install, and retained override behavior. The kept env-branch deliberate-break log is red. The test paths and arguments implement the planned C3 commands without filtering.
- C5: read back the complete `check-update-replay-c5-1795038873632-1223645.log`: 36 pass, 0 fail, including materialize/seam/live probe, kill shim, decoy/sentinel, and environment stripping. `scriptSpawnEnv` and `liveSpawnEnv` inherit the cleaned process environment, so the saved consumer override does not redirect their deploy subprocesses.
- C6 ordinary checkout: Pages 231 pass and factory update 60 pass, 0 skipped, 0 failed in the report's current logs. Read the complete factory-update log and Pages summary. Scratch scan/lint assertions are part of the successful C1/C4 fixture. These do not replace the absent-folder condition in F1.
- C7: workers-tree diff is empty. The shared `wranglerBin`/`resolveWrangler` behavior remains unchanged. Read the workers proof summary: 624 pass, 0 fail, including its spawn-scan boundary.
- Configured checks: read the current `check-cheap-1795039881971-1792943.log` summary. Report records a green `akrogon verify` receipt for the reviewed head. No check configuration, runner filtering, or disabled planned test was added. No need to rerun the configured suite on an unchanged head.
- All final criterion proof runs occurred after `cc52791e7`, the last change to a test/helper. The fixture correction is supported by the kept U3 log's ENOENT at `pack/bin/wrangler.js`; the latest replay run includes and passes that corrected case. No proof-command replacement was recorded or needed apart from the C6 condition defect above.
- Paid/live review launches: 0. This review launched only the isolated local C6 suite. The plan authorizes no Cloudflare or paid-model proof. The earlier interrupted local fixture has an existing nonblank `cleared-bc16c344-2d3b-40a9-ad01-812b7b4d1137.md` beside its empty capture pair, describing discovery and local absence. No covered proof launch or paid count was added here.
- The report's pre-existing kill-shim source exclusion is confirmed in `consumer-exclusions.ts`; this leaf changes its destination only. It is outside this diff's repair scope and is not a new finding.
- The changed lesson history's release-builder claim is supported by the release fixture flow and its kept failed planning logs. This diff adds a lesson and removes no lesson line.

## Documentation and AREA paths

Opened the unchanged Pages SKILL.md and `kit/quickref.md`, and the changed updater SKILL.md. Neither unchanged deploy page promises a root Wrangler binary. The updater recovery sentence matches the binding history requirement. AREA.md now describes both resolver lanes correctly.

Ran one repository-root Python listing of every slash-containing literal backtick reference in `.claude/skills/AREA.md`. All explicit repository-root pointers existed: the shared resolver/libraries/scripts/subroutine index, template/principles, named skills, workflow contract/dependency map, guides, and hooks/workflow AREA files. The listing's missing entries were runtime artifact paths (`00-network/`, `03-ia/sitemap.json`, `facts/`, `pools/`), package `@playwright/test`, and paths expressed relative to their named skills (`scripts/...`, `dev-render-satellite/...`, `_shared/...`, `test/run-fixtures.ts`). These are not broken new repository-root pointers. The Pages tool path is a new interface, and its shipped manifest exists. No changed index pointer is dead.

## Nits and operator actions

No Nits held. No operator-only actions. The sole blocking item is F1.

## Test-Change trailers

Path matching was checked against the installed `src/test-files.ts`. The test commit covers every changed existing test/helper. Its new-file trailer is harmless. The follow-up test correction changes setup only and cites the actual ENOENT, with no changed assertion.

Commit `cc52791e79c028c293a21b2c783903f8efbf487f`:

```text
Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts corrects one wrong expectation in a planned test — packSyntheticWrangler wrote bin/wrangler.js without creating bin/, ENOENT at real output (worker report u3, check u3-replay: 1 reproduced outside run-check); mkdirSync on packDir/bin instead of packDir, no assertion changed.
```

Commit `e8b126b5facceee25dbf4e1d2e8e8174ab1c258b`:

```text
Test-Change: .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts rewritten in place from the root-.bin property to the tool-folder property (criterion 4 flow + criterion-1 root-site case + criterion-6 scratch scans); shown red at planning by the dep.wrangler owned-name refusal (check wrangler-home).
Test-Change: .claude/skills/admin-factory-update/test/wrangler-removed.fixtures.ts added: workaround-state consumer whose installed release and HEAD hold wrangler 4.54.0 sees removed=dep.wrangler in --check (criterion 2); red at planning shows kept=dep.wrangler instead (check wrangler-removed3).
Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts moves fixture binDir and TAMDOMA_WRANGLER_ROOT binding to <root>/.claude/tools/pages-wrangler/node_modules/.bin, adds shared pagesWranglerToolDir/pathWithoutWrangler/plantDecoy helpers; existing wrangler tests retarget through them.
Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts installs the offline stub under the bound root's tool folder and strips TAMDOMA_WRANGLER_ROOT from spawned deploy env; red at planning makes every spawned deploy halt WRANGLER_NOT_INSTALLED (check pages-deploy-wrangler2).
Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts adds the env-unset tool-resolution case, the real-install case, the --cwd halt-message assertions, and consumes the shared helpers; shown red at planning (check pages-deploy-wrangler2) plus a discarded wranglerRoot() env-branch break (check wrangler-env-break).
Test-Change: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts extends the local-bin case with a root-.bin decoy and shared wranglerless PATH (check pages-deploy-wrangler2).
Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts retargets fakeConsumer to the tool .bin, adds the materialize seam/decoy/sentinel test and the applyConsumerEnv override-strip test (criterion 5); red at planning on the missing exports (check update-replay-wrangler).
```

Each trailer is accepted against brief C1–C6 or, for `cc52791e7`, the kept fixture-setup error. F1 concerns satisfying C6, not authorization to move the binary path or change these expectations.

## check.repair — 2026-11-18

Read both initial reviews, the current brief/design/plan and implementation report. A reports no Fixes. B's F1 is the only Fix. HEAD remains `c410deed46ce3502e7dc03870cd0f3f0a411dbf2`, and the code worktree is clean.

### Handed to A

- **F1 — C6 absent-tool-folder proof:** exception: a needed proof-command correction or correction to the locked brief criterion. Plan C3 requires the real-install case to read the shipped tool manifest/lock, while C6 requires the full Pages suite with those files absent. A must resolve that conflict under the plan.synthesis proof-command rule and record the applicable equivalence evidence without skipping the install case or silently weakening the absence condition. Existing tools are `bun run test:cf-pages-deploy`, `bun run test:factory-update`, the shipped-manifest install case, and the updater fixture. Missing evidence is a green run under the resolved C6 condition, with the report's C6 completion claim corrected accordingly.

Repaired Fixes: none. No other Fix is assigned to B. No product/test/plan/design edits or commits were made. Re-read the existing kept C6 reproduction: 230 pass, 1 fail, ordinary runner completion. Existing evidence remains current, so no tests or verify were rerun during this handoff. No paid/live launch or operator-only action is involved. A's two Nits are unchanged and outside the Fix handoff.

Requested destination: `check.fix`, slot A.

## Re-check after check.fix — 2026-11-18

Prior reviewed base/head: `a7062d76dbecbdbe44855729464efbd46a31a6fb` / `c410deed46ce3502e7dc03870cd0f3f0a411dbf2`.
Handed-off base/head: `1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8` / `89cc472dac986f717a265d2a61fb339ff6485ddb`.
Verdict: **fix**, F1 partially repaired and still open.

Computed and read back `git range-diff a7062d76dbecbdbe44855729464efbd46a31a6fb..c410deed46ce3502e7dc03870cd0f3f0a411dbf2 1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8..89cc472dac986f717a265d2a61fb339ff6485ddb` through run-check. All seven original commits are unchanged (`=`); only `89cc472da` is added. No conflict resolution or inherited main commit needs repair review.

Evidence: `check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pages-wrangler-home/pages-wrangler-home/implementation/check-review-b-repair-range-1795041952807-2913906.log`.

### F1 status

The Pages-suite conjunct is repaired. The real-install case now creates its exact pin manifest and lock in the fixture, then retains the frozen-install command, distinct working directory and version assertions. The shipped files remain covered by the unchanged C4 consumer fixture. Read back `check c6-absent-pages-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pages-wrangler-home/pages-wrangler-home/implementation/check-c6-absent-pages-final-1795041462780-2604187.log`: 231 pass, 0 fail across all 12 files. This is a current run after the test change and branch refresh.

The factory-suite conjunct remains red. Read back the entire kept `check c6-absent-factory-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pages-wrangler-home/pages-wrangler-home/implementation/check-c6-absent-factory-final-1795041794783-2639383.log`: 59 passed, 0 skipped, 1 failed. `project-wrangler.fixtures.ts:135` throws because its published consumer lacks `.claude/tools/pages-wrangler`. The runner finishes normally and exits 1. This is the exact absent-folder suite outcome named by C6, so it still blocks under F1 without needing a separate realistic source. No unrelated-red retry applies.

The new plan/report interpretation changes the required observable result from both suites exiting 0 to one suite being allowed to exit 1. That fails the plan.synthesis equivalence guard: the locked brief still requires both commands to exit 0. Calling this failure expected does not establish that result. This is a contradiction of the named criterion and its recorded exit status, not merely a different reading of A's judgment.

Concrete next proof correction: preserve the leaf's committed release tree while removing `.claude/tools` only from the caller's working copy. `project-wrangler.fixtures.ts` calls `cloneSharedFramework(frameworkDir, "HEAD")`; `fixture-harness.ts:431–434` clones the source repository and checks out that Git revision. `publishFixtureRelease` builds from that clone's `main` ref. Consequently an absent caller working-directory folder does not require deleting the tool files from the release revision. The report's claim that a release cannot contain what the checkout lacks overlooks that distinction. Establish the named suite results with the original leaf revision intact and the working-directory folder absent, without filtering/skipping the release fixture or declaring its failure acceptable. This remains a proof-command/input correction for A, not a product repair for B.

### Repair trailer and scope

Accepted the repair trailer against F1's original ENOENT and C6:

```text
Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts the real-install case no longer reads the shipped .claude/tools/pages-wrangler manifest+lock from the checkout — that made test:cf-pages-deploy red under criterion 6's tool-folder-absent condition (review F1, check review-b-c6-tools-absent: 1). The fixture writes the pin manifest and generates bun.lock via bun install --lockfile-only, then runs the named frozen-install command from another directory; the shipped lockfile stays proven by criterion 4's consumer fixture. No assertion removed; the red state is the ENOENT reproduced at check review-b-c6-tools-absent.
```

No new product defect or Nit found in the repair. No AREA/index/doc code file changed in this repair; no documented product behavior changed. Worktree is clean. Existing current logs suffice, so no dependency-using test, configured check, paid or live proof was launched in this re-check. The only new run was the local range-diff. No operator action is required.

## check.repair — 2026-11-18, second handoff

Read the latest re-check finding and current brief/design/plan/report. HEAD remains `89cc472dac986f717a265d2a61fb339ff6485ddb`; the worktree is clean. F1 is the only outstanding Fix, and its Pages-suite portion is already accepted. No product repair is assigned to B.

### Handed to A

- **F1 — C6 factory-suite proof:** exception: needed proof-command/input correction under plan.synthesis. Using the existing `bun run test:factory-update` runner, remove `.claude/tools` only from a scratch checkout's working directory, preserve its original leaf HEAD and history, and establish exit 0 with all 60 fixtures running. The previous proof removed the files from the release input as well, so `project-wrangler` correctly rejected that different release. Record the corrected setup and green result, retain the existing Pages proof, and correct the plan/report text that treats the factory failure as satisfying C6. Do not skip the fixture, weaken its assertions or change the locked criterion.

No code, tests, brief, design or plan changed in this pass. No commits, test reruns, verify, paid/live launches or operator actions. The existing red proof remains current and the existing runner is available, so this is an A handoff rather than a missing-machinery stop.

Requested destination: `check.fix`, slot A.

## Final re-check after second check.fix — 2026-11-18

Base: `1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8`. Previous and current reviewed head: `89cc472dac986f717a265d2a61fb339ff6485ddb`. Verdict: **ready**. **F1 resolved in full.**

Re-read the current brief, design, full plan, report and applicable skill references. No commits or code changes occurred after the prior re-check. The earlier independently computed range-diff remains current, with the original seven leaf commits unchanged and only the already-reviewed install-test repair added. No additional range-diff or test run was needed.

Read back the entire `check c6-absent-factory-v2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pages-wrangler-home/pages-wrangler-home/implementation/check-c6-absent-factory-v2-1795042451670-3029647.log`. It records **60 passed, 0 skipped, 0 failed**, including `project-wrangler.fixtures.ts`, its named real-pin recovery, and scratch scans. The corresponding timings entry is run `34828130-d220-42f2-af57-48ab7445f95f`, exit 0 on 2026-11-18. The report identifies the unchanged leaf head and correct setup: remove `.claude/tools` from the caller's working copy only, preserve the committed release revision and history. This matches the fixture's existing Git-object clone/publish contract.

Accepted the proof-input correction under plan.synthesis: the runner command and all 60 fixture cases remain intact, the required absence condition and exit-0 result are preserved, and the previous red run remains evidence that the shipped-tool presence guard rejects a release missing those files. The plan/report retract the claim that a factory exit 1 satisfies C6. No test was skipped, disabled, filtered or weakened.

Together with the already-accepted current `c6-absent-pages-final` proof (231 pass, 0 fail) and C4's installed-tool scan/lint proof, C6 now passes in full. No earlier Fix remains. No new defect or Nit was introduced by this artifact-only correction. No new Test-Change trailer is needed because no further test file changed. No documented product behavior or AREA/index pointer changed.

No Nits held by B and no operator actions. No paid/live operation or dependency-using proof was launched in this re-check. The worktree is clean. Requesting `merge` with verdict `ready`; the phase command owns the actual transition and any required configured verification.
