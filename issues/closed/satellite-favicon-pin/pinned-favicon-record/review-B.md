# Review B: pinned-favicon-record

Date: 2026-10-21
Phase: check.review, initial blind review
Base: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
Reviewed head: `5bc7c6c6b665e7a4eaaaeb7a5c38845146b305ef`
Verdict: **fix**

## Finding

### F1 — Restore the locked fixture-runner boundary

Location: `.claude/skills/dev-render-satellite/test/render-fixture-run.ts:1089–1118`, commit `5bc7c6c6b`.

The locked design explicitly says “no new or extended machinery (`render-fixture-run.ts` is not edited)”. This commit changes that runner to synthesize a prior build record pinning each archived baseline site to 1.6.3 whenever the photo skip lane runs. The report acknowledges the change but does not resolve the design violation.

Real source: the existing `favicon-e2e.test.ts` photo-preview regression calls `runChild("fav-photo", ["--photo", "skip"])`. `runPhotoLane` archives the held-out site, then still renders it in the baseline. Its current-renderer recordless output now correctly fails the new local-icon check. The earlier full-file run records that existing test failing. The new runner branch makes it pass by changing that site's renderer to 1.6.3.

Consequence today: the shared photo baseline now runs against a newly synthesized mixed-version fixture, and the reported green regression result depends on modifying machinery that this leaf was explicitly required to leave unchanged. This is a broken locked design contract, not a request for extra coverage. The new audit behavior itself is consistent with the brief.

Required repair: remove this runner change and preserve the existing regression through fixture preparation outside the runner using its existing options. Keep the photo-preview and photo-skip outcomes covered, then rerun affected proofs and configured checks. A repair requiring a locked-design change must follow the skill's handoff rule rather than silently changing the design.

Evidence:

- `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-review-B-diff-1792602865485-3468810.log`
- `check review-B-fixture-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-review-B-fixture-source-1792602913988-3488441.log`
- `check favicon-e2e-all: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-favicon-e2e-all-1792602582872-3434567.log`: photo-preview test expected the first render to succeed and received false.
- The later `favicon-e2e-all-2` log below passes after the runner change.

## Verification assessment

Read brief, design, plan, implementation report, ponytail guidance and the complete base-to-head diff. Debate artifacts are absent as expected for direct synthesis. No peer review was read. Worktree was clean. No code was changed or committed during review.

The render change removes the version gate from verification and both commits, retains commit-before-treeHash in both branches, and leaves mark allocation unchanged. The existing recorded-site audit still runs first, preserving its missing-file code and message. Its fixture already covers a missing recorded PNG. The recordless resolver covers root-relative and nested-relative files, suffix stripping, percent decoding, malformed escapes and dist traversal. The new fixture matrix and e2e assertions cover the six brief outcomes. The recorded current-head runs are later than the last test/helper commit. No planned test was skipped, filtered out of its required proof, or disabled. Running the complete e2e file includes the plan's narrower pinned selection. No proof-command correction is needed.

Read back with `akrogon log`:

- `check favicon-e2e-all-2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-favicon-e2e-all-2-1792602722288-3442793.log`: 14 pass, 0 fail. Covers recorded 1.8.4 identity/hash/build record, recordless 1.8.4 failure/no allocation and 1.6.3 SVG compatibility.
- `check fixtures-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fixtures-full-1792602783959-3445676.log`: complete audit fixture run, including both new icon cases and recorded missing-file mismatch.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-cheap-1792602818630-3455196.log`: configured check passed through `akrogon verify` on the reviewed head, as recorded in the report.
- `check favicon-e2e-pinned-2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-favicon-e2e-pinned-2-1792601695146-3377543.log`: pre-fix recorded-pin failure and recordless-pin incorrectly completed audit.
- `check icon-link-cases-2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-icon-link-cases-2-1792601670032-3375475.log`: pre-fix deliberate missing root/nested targets did not halt. These negative scenarios become green with the new check.

No check rerun was needed because current-head evidence exists and review changed no code. The failed `review-B-test-contracts` inspection command ended on an incorrectly guessed photo test filename, not a failed product test. `review-B-fixture-source` subsequently located and inspected the actual caller.

## Documentation and scope

Opened the affected audit quickref and per-site phase page, the renderer and audit skill pages, and the reference-index entry point. New halt documentation matches the implementation. No `AREA.md` changed. No lesson removal is present.

The `failPerSite` log rewrite is outside the plan's named code edits, but repairs the declared `handoff.outputs.log_path` output after archival. The report discloses it, failure artifacts remain archived, and no concrete defect was found in that addition.

## Test-Change trailers

Checked against the installed `src/test-files.ts` rule, which matches all three changed paths through their `test` segment.

Commit `8e77f33d789e6e28f1188d0708bc8679250f9653`:

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts plan pinned-favicon-record D1-D3: new criterion tests for pinned favicon record rebuild and recordless 1.8.4 icon-link halt
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts plan pinned-favicon-record D2-D6: new ICON_LINK_TARGET_MISSING fixture cases and dist favicon.png placeholder
```

Both are supported by the brief outcomes. Existing assertions remain. The placeholder corrects fixture HTML that already links `/favicon.png` under the newly required check.

Commit `5bc7c6c6b665e7a4eaaaeb7a5c38845146b305ef`:

```text
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts real renderer change: the per-site audit now halts a recordless site whose pages link /favicon.png; the archived site-4 has no mark so its baseline render pins pre-favicon 1.6.3 whose SVG link resolves
```

The source is real and the fixture conflict is demonstrated by the earlier red run. The chosen correction nevertheless violates the locked runner boundary, covered by F1.

## Nits and operator actions

None.

## 2026-10-21 check.repair

Read both initial reviews, the current brief, locked design, plan and implementation report. Head remains `5bc7c6c6b665e7a4eaaaeb7a5c38845146b305ef`, and the worktree is clean. A has no Fixes. B's F1 is the only blocking finding.

### Handed to A

- F1: correcting the existing photo-lane fixture expectations belongs to A under the check.repair exception for test-expectation corrections. Remove the added `render-fixture-run.ts` branch and prepare valid input in its callers through existing options. The current runner already accepts `--pin-version <version>:<site-id>` and `--seed`; inspect both `favicon-e2e.test.ts`'s `fav-photo` call and `operator-photos-e2e.test.ts`'s `runPhoto` skip callers so the shared runner can return to its base contents without losing either photo regression. No locked design change or new machinery is required. Keep existing assertions and rerun the affected photo tests, planned favicon proofs and `akrogon verify` after the fixture correction.

No doable product Fix remains for B. No files in the worktree were changed, no commits were made, and no tests were rerun because no repair was applied. No operator action is open. A's cosmetic unused-export Nit is outside this repair and remains deferred.

Evidence, read back with `akrogon log`:

`check repair-B-handoff-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair-B-handoff-scope-1792602996252-3596032.log`

The trace confirms the existing CLI options, both photo test entry points, and the complete 28-line runner change that F1 requires removing. This is a fixture correction using existing tools, not absent proof machinery.

## 2026-10-21 check.review after check.fix

Prior reviewed base: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
Prior reviewed head: `5bc7c6c6b665e7a4eaaaeb7a5c38845146b305ef`
Handed-off base: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
Reviewed repair head: `e41bfe6649c5be96613c3213cc08e995926662ad`
Verdict: **ready**

F1 is resolved. `f882bf00c` removes the runner extension, and `git diff --exit-code` confirms `render-fixture-run.ts` is identical to the base. `e41bfe664` sets `--pin-version 1.6.3:site-4` at both photo-skip test callers. The existing option writes the same prior-build fixture state before rendering. Photo previews and gate behavior still exercise the current-renderer affected sites. Existing assertions are unchanged, including all affected-site preview checks and the photo-skip dist equality assertion. The optional argument forwarding in the photo test helper does not extend the locked runner.

Computed `git range-diff ff9c9a8ea9430bdcd39b21171804b97150d99f74..5bc7c6c6b665e7a4eaaaeb7a5c38845146b305ef ff9c9a8ea9430bdcd39b21171804b97150d99f74..e41bfe6649c5be96613c3213cc08e995926662ad` because the report records a no-op branch refresh. The original five commits are unchanged, and only the revert and caller repair are added. Reviewed those two commits and their complete repair diff. No product change or new blocking defect was introduced. Opened the photo-gate phase documentation and traced the pin option to its existing build-record setup. No documented behavior changed in this repair. No AREA or lesson file changed.

### Repair Test-Change trailers

`e41bfe664` contains:

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts F1 repair: the archived site-4 has no mark and its baseline render on the current renderer now fails the new recordless icon-link audit; the existing --pin-version option pins it to 1.6.3 whose SVG link resolves, restoring the fixture without touching the locked runner
Test-Change: .claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts F1 repair: same skip-lane pin through runPhoto's new extraArgs so the shared runner keeps base contents
```

Both changed files match the test path rule. The trailers cite F1 and its demonstrated real fixture conflict. The revert commit has no Test-Change trailer, but its body names the reverted commit and its change restores the explicitly locked base runner. No regression assertion is removed or weakened.

### Current evidence

Read back all logs below using `akrogon log`. The final repair commit predates the green proof runs. The complete favicon file includes the planned pinned selection, and the complete audit fixture run includes the resolver and recorded-site checks. No proof-command correction, disabled test or stale proof was found.

- `check favicon-e2e-all-3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-favicon-e2e-all-3-1792603191766-3649397.log`: 14 pass, 0 fail, including the photo-preview regression and criteria 1–4.
- `check op-photos-all: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-op-photos-all-1792603199284-3651927.log`: 4 pass, 0 fail, including skip dist equality and the unaffected photo modes.
- `check fixtures-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fixtures-fix-1792603260069-3653240.log`: complete audit suite passes, including criteria 4–6.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-cheap-1792603289224-3661550.log`: configured check passed through `akrogon verify`; report records the green receipt for `e41bfe6649c5be96613c3213cc08e995926662ad`.
- `check recheck-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-recheck-B-diff-1792603330269-3670927.log`: repair diff, computed range-diff, unchanged runner proof and commit trailers.

Worktree is clean. No code was edited, committed or rerun during this re-check because current evidence covers the repair. No Fixes, reusable Nits or operator actions remain in B's review.

## 2026-10-21 merge: red verification handed to A

Attempt: `4442d1bb-ce33-4ae4-9310-8c57908d55fd`
Rejected verify run: `d98a9068-19c0-445f-8696-ede12cf8961f`
Rebase target / tested base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`
Prior reviewed head: `e41bfe6649c5be96613c3213cc08e995926662ad`
Rejected tested head / applied top: `64acbf724b5187651540f6a2ff1d54f062cf0356`

The command already applied the rebase. Computed range-diff from the prior reviewed range to the applied range: all seven commits are unchanged apart from their SHAs. No fetch, rebase, repair or push was performed by B. The worktree is clean.

Failed command, as configured and invoked by `akrogon verify --attempt 4442d1bb-ce33-4ae4-9310-8c57908d55fd`:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 1. Read the kept log using `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-verify-1792603586296-3673570.log`

The cheap stage passed. The core stage failed in `test:render-satellite`: 239 pass, 2 fail, 241 tests across 24 files. The failing units are:

1. F2 — `site-nav e2e > plan, render, capture, gate and negatives`: the child exits before producing result.json because site-4's page links `/favicon.png` and the file is missing. The log explicitly reports `RenderNetworkHalt: site site-4 audit` and the missing dist target. `site-nav-e2e-run.ts` archives old-renderer sites to avoid held-site favicon comparison, but still renders them through the per-site audit. Archival does not exempt this leaf's new icon-link check. Correct the fixture while preserving the navigation scenarios and existing assertions.
2. F3 — `dev-render-satellite e2e > renderer_upgrade migrates the assignment: removed module halts, upgrade renders`: `run-render-sites.test.ts:360` expects `result.first.ok` true but receives false. The `runTwoVersionUpgrade` helper injects a copy of the current renderer labelled 0.9.0, then accepts only a refusal whose message contains `favicon-assignment.json`. That copied renderer links `/favicon.png`; the new per-site check can now reject the missing PNG before network comparison. The helper returns early at `pin-old` instead of reaching its migration assertions. Correct the fixture/expected refusal without removing migration coverage or weakening the new audit.

Both failures have a direct plausible cause in this leaf's audit change. This is not an unrelated-red retry or known-red case. No mechanical repair is appropriate: these require correcting test fixture expectations, which merge assigns to A. The locked `render-fixture-run.ts` boundary still applies to F3. A must preserve that boundary or follow the locked-design/proof-command rules if the current proof cannot meet it.

### Handed to A

- F2: repair the site-nav fixture's recordless old-renderer icon state and retain the navigation proof.
- F3: repair the upgrade fixture/expectation conflict with the new per-site halt while retaining all upgrade and assignment-migration checks.

After repair, record the exact reproducing commands and rejected-head red results, then rerun the affected proofs and the configured merge command through the required lifecycle verify path on the repaired head. The implementation report must retain this rejected run's command, base, head and output and the rerun's command, arguments, base, head and green result.

Trace:

`check merge-B-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-merge-B-red-cause-1792603630719-3849853.log`

`check merge-B-fixture-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-merge-B-fixture-trace-1792603637434-3850193.log`

No operator action is required. Merge remains incomplete.

## 2026-10-21 check.review after merge repair

Reviewed repair range: `64acbf724b5187651540f6a2ff1d54f062cf0356..de47ddc0ee7534b4345cd4b000f83398ce7ab943`
Base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`
Verdict: **fix** (F4, evidence record only).

F2 and F3 are resolved by `4e2d3aa182e6156432f767e8bb9bb186aab948ea` and `de47ddc0ee7534b4345cd4b000f83398ce7ab943`. The navigation fixture seeds valid recorded favicons for its pinned sites and leaves its navigation assertions intact. The upgrade test clones its seed and supplies a valid recorded favicon, so the injected old bundle's first render succeeds and reaches all existing removed-module, mismatch and upgrade assertions. The changed `pinOld.ok` expectation is supported by the seeded record and this leaf's recorded-pin behavior. `render-fixture-run.ts` remains byte-identical to the base. No product-code defect was found in the repair, and F1 remains resolved.

Computed `git range-diff fe67110eca45caaba9eda40035c46c2fa7b7d4bd..64acbf724b5187651540f6a2ff1d54f062cf0356 fe67110eca45caaba9eda40035c46c2fa7b7d4bd..de47ddc0ee7534b4345cd4b000f83398ce7ab943`: seven earlier commits unchanged, two repair commits added. No main commits or unrelated files were reviewed as repair. No documented behavior changed. No AREA or lesson file changed.

### F4 — Record the exact merge-repair reproduction commands

Location: `implementation/report.md`, second check.fix entry.

The report identifies the rejected run, base, head, failing units and kept logs, and records green reruns and a green cheap receipt. It does not record the actual targeted reproduction/rerun commands and arguments. Entries such as `check fix-green-upgrade2: 0 (upgrade-migrate)` identify a run and scenario, not its invocation. The rejected configured invocation is also abbreviated with ellipses instead of preserving the command already recorded in the preceding merge entry above.

Consequence today: the required red-merge handoff record cannot show precisely which command/arguments were reproduced and rerun. This matters because the upgrade red run filters out 14 tests and the rerun uses a narrowed command instead of the full rejected merge check. The logs prove those named tests' results but do not contain the test-runner invocation. The check.review rule explicitly requires the report to carry the rejected command and the rerun command and arguments with base/head/result, and treats missing evidence as a Fix.

Required repair: update the implementation report with the exact original configured command, targeted red reproduction commands, green rerun commands and their arguments, each linked to its existing log and actual base/head. Preserve the already demonstrated results. Existing targeted commands are allowed by implement-issue's red-merge rule, which selects the narrowest recorded runner command that is red on the rejected head. A full merge-suite rerun is not demanded by this finding. No code change is requested. Recover the invocations from the execution record rather than guessing their flags. If the exact record is unavailable, run and record the corresponding proof with explicit commands.

### Evidence read back

- `check fix-red-nav: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fix-red-nav-1792604038814-3873621.log`: missing favicon reproduces the navigation failure on the rejected head.
- `check fix-red-upgrade: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fix-red-upgrade-1792604041416-3874657.log`: migration test fails at the original first-result assertion.
- `check fix-green-nav: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fix-green-nav-1792604111764-3881479.log`: navigation test passes with all 150 assertions. The later upgrade-only change does not alter its dependencies.
- `check fix-green-upgrade2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fix-green-upgrade2-1792604137816-3891015.log`: migration test passes.
- `check fix-upgrade-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-fix-upgrade-final-1792604217729-3902026.log`: final run-render-sites file, 15 pass and 0 fail, after the final repair commit.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-cheap-1792604248116-3905326.log`: configured checks pass on the final repair head, with the report's green leaf receipt.
- `check recheck2-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-recheck2-B-diff-1792604283988-3915668.log`: complete repair diff, range-diff and trailers.
- `check recheck2-B-command-record: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-recheck2-B-command-record-1792604321983-3922211.log`: exact implement-issue red-merge record rule and the report's abbreviated entries.

### Repair Test-Change trailers

```text
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts merge verify F2: the new recordless icon-link audit halts these sites' /favicon.png links; seeded records make their pinned renders rebuild the PNG while archival keeps them out of the held comparison
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts merge verify F3: the recordless 0.9.0 pin now halts ICON_LINK_TARGET_MISSING before comparison; a seeded record makes pin-old render its favicon and pass, keeping the removed-module/mismatch/upgrade assertions
```

Both trailers match changed existing test paths and cite the concrete merge failures. No assertion was removed without a supported reason. No tests were rerun during review, and no worktree file was edited or committed. No Nits or operator actions are open in B's review.

## 2026-10-21 check.repair: F4 resolved

Head: `de47ddc0ee7534b4345cd4b000f83398ce7ab943`.
Base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.

Recovered all five exact targeted invocations from A's JSONL execution session, filtering only the matching bash tool calls. Added them, the original configured merge command, rejected and repaired SHAs, kept run results and log references to `implementation/report.md`. Also corrected the attribution of the initial targeted green runs: they exercised working-tree repairs before those repairs were committed. Fresh runs below now explicitly prove both files on the final committed head. No test expectation or proof command was corrected in this pass.

Before evidence: the prior review's F4 and `check-recheck2-B-command-record-1792604321983-3922211.log` show the abbreviated report entries. After evidence: `check repair4-B-artifact-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-artifact-check-1792604485469-3955494.log` shows the saved exact command record and unchanged clean head.

Read back with `akrogon log`:

- `check repair4-B-command-recovery: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-command-recovery-1792604407947-3928800.log`: exact commands and timestamps recovered from the execution record.
- `check repair4-B-nav: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-nav-1792604438275-3933559.log`: existing navigation proof, 1 pass, 150 assertions, 9.09 seconds on the committed head.
- `check repair4-B-upgrade: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-upgrade-1792604442675-3933561.log`: existing renderer proof file, 15 pass, 213 assertions, 13.49 seconds on the committed head.

Ran `akrogon verify` after the repair. It returned `reuse receipt 9428db62-becf-43bc-9570-cd02c4db49ed tree=061e5201ec0c5c646a339126aefbea2613dfd277`. Existing done-criterion evidence remains valid because only issue artifacts changed, outside the code checkout. No branch commit was made: the repaired report and review must live in the authoritative leaf folder, and the lifecycle forbids committing issue artifacts on the code branch. No temporary helper was created. No merge check was run in check.repair.

F1–F4 are resolved. No handoff, operator action or reusable Nit remains. Move to merge.
