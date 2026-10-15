# Review B: slow-lane-reads

Phase: check.review, initial blind review, 2026-10-14.
Base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`.
Reviewed head: `c2a0fa8f9d50c7215387a5c63a04c597820d6268`.
Verdict: fix.

Debate is off. No peer review read. Read the brief, design, plan, implementation report and readiness, and reviewed all four changed files, including the generated map. No code changes or commits in this pass.

## Fixes

### F1. Criterion 2 remains unmet for render-satellite

Source: the real `test:render-satellite` lane, named in brief criterion 2. `implementation/report.md` Lanes and Done-criteria explicitly record that render-satellite remains always because 75 expressions cannot be resolved, mostly fileURLToPath-based self-directory paths. Plan Intended-red record and D2/D3 likewise distinguish resolver limits from genuinely global reads.

Consequence: the most expensive named lane still runs on unrelated changes, and there is neither conversion proof nor an identified genuinely repo-wide read satisfying the alternative criterion. A scanner limit is not evidence that the lane reads the whole repository. The unchanged always ownership is conservative and preserves the breadth lock, but does not complete the required outcome.

Criterion/gap: brief criterion 2 requires conversion or the specific source expression/read root that is genuinely repo-wide for each of seven lanes. The report honestly acknowledges this missing result. Plan D3's permission to retain an unresolved lane does not waive that brief criterion.

Hand to A for a plan correction and completion: define and implement the missing read resolution within the breadth lock, or establish a real repo-wide read at the lane boundary. If the operator narrows the contract, record that decision explicitly. B must not silently accept six of seven, remove conservative ownership, or edit the plan/design.

### F2. The planned selector proof has unresolved red comparison evidence

Source: the plan's criterion proof command, `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`. Its saved terminal result is exit 1, 32 pass / 2 fail in `implementation/check-slow-lane-green-1791969766186-3326620.log`. Both failing units are the existing six-lane boundedness/selection tests at `run-test-changed.test.ts:461-487`, specifically e2e:emdash-kit. The added slow-lane tests pass.

The report correctly points to the likely base cause: base `38ef05f8d` already marks `test:e2e:emdash-kit` always, while these unchanged tests demand boundedness and exclusion on an unrelated change. Verified that ownership entry with `git show 38ef05f8d:.claude/workflow/scripts/test-changed-ownership.json`. This is not evidence that this leaf caused those failures, and B requests no expectation correction under this leaf.

Before the single retry, saved the first run in `implementation/compare-selector-B.json`. Retried the same whole-file command through run-check once: exit 1, 32 pass / 2 fail, the same two units. The log path is saved in that record. Then attempted `env -u TMPDIR akrogon base-run --base 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba -- bun test ./.claude/workflow/scripts/run-test-changed.test.ts` from the leaf worktree. It exited 1 before starting a checkout or test: `Cannot determine base-run slot for leaf slow-lane-reads`. The manual stopped-leaf state has both review slots pending and no current B prompt record, so the comparison command cannot infer this seat. No state or pane identity was fabricated to bypass that check.

Consequence/gap: the planned whole-file proof is still red without a completed, validated base comparison. `compare-selector-B.json` is an unfinished evidence record, not a known-red waiver and not passed as `--compare`. Complete the base comparison using a valid B lifecycle identity, record the per-unit outcomes and validate it. Do not turn these tests green by deleting or weakening their expectations. No further retry is authorized by the comparison rule.

## Verification

- Reviewed scanner quote/template/regex grouping, annotation body scanning, function-local const environments, deferred parameter domains, exact-path binding, all three ownership conversions and the regenerated reference map. The converted lanes retain their broad owned entry points and their computed imported/shared reads. No additional proven behavior defect found in those changes.
- The new real-manifest boundedness, touched/untouched selection, stale-map and scanner cases pass in the saved run and the single retry. The report's red-first run exercises the original scanner/mapping failures. Probed the three converted source closures for an actual outer read shadowed by a nested same-name declaration under the new scope rule, finding none in their 22 source files. No speculative scanner finding is added.
- `check-changed-reads-1791969768315-3333195.log` is exit 0. The real reference check accepts the generated map. No manual map edit is claimed.
- Matched the required checks to authoritative `issues/timings.jsonl` check_end records: cheap exit 0, 33.230 s (`implementation/check-cheap-1791969817671-3344300.log`), test_changed exit 0, 714.151 s (`implementation/check-test_changed-1791970498592-3344299.log`), selftest retry exit 0, 139.469 s, 3754 pass / 0 fail (`implementation/check-selftest-1791970689926-95213.log`). The first selftest exited 1 with three checkout-contamination failures, followed by the recorded green same-command retry. No base-defect claim is made for those transient failures.
- Worktree clean, `git diff --check 38ef05f8d...HEAD` passes. No configured checks were skipped or filtered. No merge_checks command was run.
- Read the workflow area entry point and the resolver's live header contract. Its changed description matches the new function-local const handling. No documented CLI invocation changed. No AREA.md changed or was deleted, and no lesson was removed.

## Test-Change trailers

- `0cd7a4b93`: `run-test-changed.test.ts` gains slow-lane boundedness, selection, map-miss and resolver-fixture cases for this leaf. The additions prove criteria 1-3 and do not change old expectations.
- `b1b77b969`: the same existing test file gains an exact-path helper-read case. It checks the changed deferred-call path resolution, without replacing or weakening an old assertion.
- `c2a0fa8f9`: config/generated map only, no test-file changes requiring a trailer.

Both test trailers name the changed existing path and match their diffs. The two old red tests are unchanged.

No B Nits or external operator grant actions. Requesting check.repair with verdict fix. F1 requires A's plan work. F2 requires completion of lifecycle-bound comparison evidence, not product edits.

Phase result: `env -u TMPDIR akrogon phase slow-lane-reads check.repair --slot B --verdict fix` returned `recorded`. B's fix verdict is recorded. The phase remains check.review pending the other initial verdict, so it has not reached merge or check.repair.

## check.repair — 2026-10-14

Head: `c2a0fa8f9d50c7215387a5c63a04c597820d6268`. Read both initial reviews. No code changes or commits. No push.

F1 is resolved by the operator's 2026-10-14 narrowing recorded under criterion 2 in brief.md: render-satellite remains always and its scanner limitations belong to a follow-up. The other six lanes retain the accepted conversion/repo-wide-read evidence. No Handed to A item remains. B did not change the contract.

F2 base comparison completed through `akrogon base-run --base 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba -- bun test ./.claude/workflow/scripts/run-test-changed.test.ts`, with B inferred from check.repair. Run `ee647120-7688-4cc2-bb52-810299abec70` ended exit 1, 27 pass / 2 fail. The base-run record confirms slot B, exact base/command, terminal status and temporary checkout removal. Log: `implementation/base-ee647120-7688-4cc2-bb52-810299abec70.log`.

Per-unit comparison, all under `test-changed shared-file selection and reference check` in `.claude/workflow/scripts/run-test-changed.test.ts`:

| Unit | First leaf run | Single retry | Base | Classification |
| --- | --- | --- | --- | --- |
| the six de-always lanes resolve bounded in the real package.json | fail, first log :39 | fail, retry log :39 | fail, base log :73 | known-red |
| de-always lanes select on their owned paths and skip unrelated changes | fail, first log :82 | fail, retry log :82 | fail, base log :116 | known-red |

The two unchanged units fail specifically on e2e:emdash-kit, which base already made always. No touched file or plausible leaf change causes those expectations to fail. The five new leaf cases pass in both with-change runs and are absent on base. These old units are not this leaf's own criteria. The exact commands, material conditions, revisions, full unit names and logs are in `implementation/compare-selector-B.json`. All three test runs completed. The single retry was already used during review and was not repeated during repair.

Initial full validation of the completed record failed because `prompted_at.B` is absent for this manual pass. The validator's failure names that missing lifecycle timestamp, not a mismatched command, base or log. Requested a lifecycle registration for the actual manual B start. No lifecycle state was edited by B and no timestamp was invented. Final validation and check results are recorded below when complete.

Chart A registered the actual manual B prompt time, `2026-10-14T09:55:16.616Z`, before the completed base run's `09:55:40.539Z` start. Re-ran the installed `validateComparisons` with the live repo/leaf/state, slot B, unchanged worktree HEAD, `implementation/compare-selector-B.json` and requested merge. Full validation passed. F2 is resolved. The comparison will also be supplied to the final phase command for lifecycle validation and recording.

### Repair checks

Ran the exact configured checks on the unchanged head, serially to avoid selftest/test_changed checkout contamination:

- cheap: exit 0, 27.008 s, `implementation/check-cheap-1791971785073-1616471.log`.
- selftest: exit 0, 191.190 s, 3754 pass / 0 fail, `implementation/check-selftest-1791972026496-1676450.log`. Wrapper capture: `implementation/B-repair-selftest-wrapper.log`.
- test_changed first run: exit 1, 1069.517 s, `implementation/check-test_changed-1791973110879-1956109.log`. Wrapper capture: `implementation/B-repair-test_changed-wrapper.log`. The sole failing unit is `test:render-satellite`, `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`, `site-nav e2e > plan, render, capture, gate and negatives` (:2647, summary :2705). Its runner produces no result.json after `blepsis press_key` reports a Chrome launch failure, exit 21 before DevTools. All other selected lanes complete without a test failure.

No touched file or plausible diff cause in that browser failure: this branch changes only the read scanner, selector tests and ownership/generated map; browser code and render-satellite's always selection are unchanged. Saved the first check and failure trace in `implementation/compare-test_changed-B.json` before the single whole-command retry. The exact configured test_changed retry is running. No shortened/filtered lane run substitutes for it, and no merge_checks command is run.

### Terminal repair result

Verdict: ready.

The exact whole-command test_changed retry completed exit 0, 825.066 s, run `46644956-f6de-4edb-9b93-dc173af42e56`. Log: `implementation/check-test_changed-1791973960548-4095288.log`; wrapper capture: `implementation/B-repair-test_changed-retry-wrapper.log`. Site-nav's same named unit passes (121040.19 ms). Every selected lane completes, with no test failure. The first browser error is classified inconsistent after this single green retry. `implementation/compare-test_changed-B.json` records the original failure, retry, unchanged head, exact command/material conditions and unit outcomes. No base run is required for that green retry, and no known-red claim is made for its transient browser failure.

Revalidated both completed comparison records with the installed lifecycle validator against the live B pass and requested merge. Both pass: the selector record carries its two proven known-red units, and the required-check record carries its complete green retry. All three configured checks are now complete and passing on the unchanged head. Criteria 1 and 3 retain their passing real-manifest selection/reference-check cases. Criterion 2 is satisfied under the operator's recorded narrowing, with render-satellite explicitly kept always for follow-up. Criterion 4 has current completed cheap/test_changed evidence. No checks were skipped or filtered and no merge_checks command was run.

No Fix, Handed to A item, operator action or B Nit remains. No code/test changes, commits or push. No temporary proof helper was created; base-run confirms its temporary checkout was removed. Worktree remains clean, HEAD remains `c2a0fa8f9d50c7215387a5c63a04c597820d6268`, and `git diff --check` passes. Requesting merge as B with both comparison records.

Phase result: `env -u TMPDIR akrogon phase slow-lane-reads merge --slot B --compare implementation/compare-selector-B.json --compare implementation/compare-test_changed-B.json` returned `moved merge`. The command opened repo red entries for the two validated pre-existing selector units. The stopped leaf is ready for Chart A to start its merge turn.


## Merge attempt — 2026-10-14

Attempt: `1cb3bbcb-1b10-4555-91b9-5b7dcc328b31`.
Tested base / rebase target: `4663085733bb3fd2b649808f2b6e3464ccd1c1c0`.
Tested stack top: `3a6970a78b1827fa6c6f3289f46e8bc3e3db8d94`.
Restored holder head: `c2a0fa8f9d50c7215387a5c63a04c597820d6268`.
No carried members. No code edits, commits, fetch, rebase or push. Clean worktree before and after the check.

Ran the configured merge check verbatim, with AKROGON_BASE refreshed from config. All three leaf checks are covered by verify under merge_covers.

```sh
export AKROGON_BASE=4663085733bb3fd2b649808f2b6e3464ccd1c1c0
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run `82b28f7c-54f2-480e-a3f6-b94941d3b9d4`: completed exit 1, 175.642 seconds. Full log: `implementation/check-verify-1791975493457-2890037.log`. Authoritative check_end confirms this attempt and merge phase.

### F3. Generated reference map misses a read root after integration

Failing stage: framework:verify:cheap / test:changed-reads. Log lines 117-118:

```text
test:changed-reads: map entry .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/playback-content/: listed [] but covering leaves are [integrations:verify, test:canonical-section-coherence, test:local-business-coverage, test:playback-probe]
Exited with code 1
```

The root contains five tracked playback fixtures, introduced by `e00af5c7a`. The holder changes the read resolver, converts playback-probe from always to bounded ownership and replaces the generated map, but its integrated map contains no playback-content entry while its resolver requires the entry above. This directly hits the leaf's conversion/reference-map criteria and required cheap check. It is not eligible for a known-red waiver. A must reconcile the generated map with the actual integrated read set using the existing generator, then replay the exact rejected verification command and record old/new base, head and result in implementation/report.md. No unrelated default-branch repair or test-expectation change is requested.

The hook selftests pass: 3762 pass / 0 fail. framework:verify:fast exits 1 because of the reference-map failure; framework:verify:core explicitly did not run. No full-verification success is claimed. No retry or base comparison: this failing unit belongs to this leaf's own criteria and the mismatch is in its changed resolver/generated-map surface.

Phase result: `akrogon phase slow-lane-reads check.fix --slot B --attempt 1cb3bbcb-1b10-4555-91b9-5b7dcc328b31 --culprit slow-lane-reads` returned `ejected slow-lane-reads` and `moved check.fix`. The first artifact append failed with Python SyntaxError before writing; this entry corrects the artifact immediately after the state move.


## Re-check after merge repair — 2026-10-14

Verdict: ready. Reviewed head `85ee8dc8ed0f844530c8c674f9793844cba5cb29`, base `4663085733bb3fd2b649808f2b6e3464ccd1c1c0`. No code changes, commits or push by B.

Computed replay evidence independently:

```sh
git range-diff 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba..c2a0fa8f9d50c7215387a5c63a04c597820d6268 4663085733bb3fd2b649808f2b6e3464ccd1c1c0..85ee8dc8ed0f844530c8c674f9793844cba5cb29
```

All three previously reviewed commits compare equal after rebase. Only `85ee8dc8e` is added. The repair diff from rejected stack top `3a6970a78b1827fa6c6f3289f46e8bc3e3db8d94` adds one generated map key, playback-content/, with exactly the four lanes the rejected checker required. No resolver, ownership, tests, assertions or fixtures changed. The entry is additive and restores read coverage. No documented behavior, AREA.md or lesson changed. The repair changes no test file requiring a Test-Change trailer; the two original test trailers remain intact on their replayed commits.

F3 resolved. The implementation report records the rejected command and its arguments by reference to the merge record, both rejected and repaired base/head pairs, the reproduction runs and the identical final replay result. Its repaired base is `4663085733bb3fd2b649808f2b6e3464ccd1c1c0`; repaired head is this reviewed HEAD. F1 remains resolved by the recorded operator narrowing. F2 retains the validated, registered known-red selector evidence. No existing test expectation was changed to repair any failure.

Matched current passing checks to authoritative check_end records and inspected their saved terminal logs:

- cheap: run `a9cc851f-d8ef-4a82-8acf-a187765c620e`, exit 0, 27.161 s, `implementation/check-cheap-1791976766709-220550.log`. The unnecessary later repeat and its single green retry are accounted for in compare-cheap-A.json; latest cheap run `9e7b42aa-47bd-4c42-ab33-c83adac5c801` also exits 0.
- selftest: run `36251391-3020-457f-8617-93a6946b962c`, exit 0, 187.718 s, 3762 pass / 0 fail, `implementation/check-selftest-1791977054545-339378.log`.
- test_changed: run `9d525808-df13-4fc6-bffe-ae4c701abd34`, exit 0, 707.502 s, `implementation/check-test_changed-1791977883906-821325.log`.
- exact rejected merge-check replay: run `b8edbc92-2eef-4bc3-8ffc-e38c3710cab9`, exit 0, 564.009 s, `implementation/check-verify-1791978619031-1539420.log`. Both fast and core stages complete, unlike the rejected merge run. The reference check accepts the repaired map.

No runner or scope was filtered. Earlier transient size-fit and browser-owner failures are followed by current complete passing commands. No comparison record is needed to waive a required check in this re-check, and the earlier pre-repair verify comparison is not used as a whole-command green result. The repair creates no new proven defect or Nit. Existing coverage/selection and map-miss cases remain unchanged; current required checks and the full replay establish the map repair on HEAD. No fresh check run is justified after those completed runs on unchanged code.

Worktree is clean. `git diff --check 4663085733bb3fd2b649808f2b6e3464ccd1c1c0 HEAD` passes. No unresolved Fix, Handed to A item or operator action remains. Requesting merge with verdict ready.

Phase result: `akrogon phase slow-lane-reads merge --slot B --verdict ready` returned `moved merge`.


## Merge attempt b114c075 — 2026-10-14

Attempt: `b114c075-33e0-428d-9f98-4a0885228709`. Tested base / rebase target: `287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`. Tested top: `5f259ab1c9efd21f1eb19413cf30b9ead3286a9d`. Saved holder head: `85ee8dc8ed0f844530c8c674f9793844cba5cb29`. No carried members. No B code edit, commit, fetch, rebase or push. Worktree clean.

AKROGON_BASE refreshed from config. Only verify is required because merge_covers names all three leaf checks. Exact command, identical in both leaf runs and the base comparison:

```sh
export AKROGON_BASE=287d22b1d3b2fa90e58bf1df55b80e99171fbf7d
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

First run `aa76a2fe-cd8c-4a33-a213-e416804e3148`: exit 1, `implementation/check-verify-1791979202420-3801041.log`. The read-map check passes. Hook selftest `fixture is flagged when its allowlist entry is force-disabled for the selftest` fails with ENOENT on `.claude/browser-packs/fixture-round-trip-pack/pack.md` (lines 6085-6098). This transient checkout fixture is created/deleted by pack-registry.test.ts while the policy test scans it. Neither those tests nor the policy scanner changed in this leaf. Core explicitly not run.

Wrote `implementation/compare-merge-verify-B-b114c075.json` before the only retry. Retry `93cc771e-673b-4dfe-80a3-1ca6a5fc7e4e`: exit 1, `implementation/check-verify-1791979839823-4191664.log`. Fast passes (184.1 s), core fails (430.2 s). Sole failing core unit: test:audit-design-impeccable / `.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`, `review-variants self-test starts one shared browser plus one spawned-CLI case browser`, lines 13857-13882. Expected `{inProcessLaunches: 2, spawnedLaunches: 1}`, received `{inProcessLaunches: 2, spawnedLaunches: 20}`. Browser implementation/test unchanged. No cause attributed to the leaf's scanner, ownership, map or selector tests. Policy unit now passes.

Base comparison, exact same command with `akrogon base-run --base "$AKROGON_BASE" --attempt b114c075-33e0-428d-9f98-4a0885228709 -- <command above>`: run `7cc30552-3424-4b49-910e-c82d2df7f34d`, exit 1. Log `implementation/base-7cc30552-3424-4b49-910e-c82d2df7f34d.log`. Lifecycle base-runs record proves this attempt, B, exact base/args, terminal completion and checkout removal. Fast fails on `.claude/hooks/tests/scratch-writer-isolation.test.ts`, `integrations lens-closure-proof repo temp root routes scratch through os.tmpdir()`, lines 8489-8509: checkout `.temp` gained `integrations`. This unit passes in both leaf runs. Policy unit passes on base. Core explicitly not run, so browser-count failure is unverified on base. This is a completed failing base run, not an interrupted/incomplete process.

Per-unit outcomes and full logs are saved in the comparison record. Policy failure is transient at unit level, but the whole retry is red. The browser-count failure cannot be waived: neither first leaf run nor base reached it. Base-only scratch failure proves no cause for the leaf's core failure. No known-red unit, no validated waiver, no default-branch-defect claim, and no third leaf run or second base run. No advisory failure or Nit added.

The full merge check remains red with no culprit attributed by current evidence. Routing the unattributed red run to A through check.fix under Shared endings. The repair should investigate the actual browser-count failure and replay the exact rejected command against refreshed base/head, recording both revisions and terminal results, without weakening assertions or widening this leaf into unrelated fixes.

Phase result: `akrogon phase slow-lane-reads check.fix --slot B --attempt b114c075-33e0-428d-9f98-4a0885228709` returned `moved check.fix`. Nothing pushed.


## Re-check after unattributed merge red — 2026-10-14

Verdict: ready with registered known-red evidence. Reviewed HEAD `5f259ab1c9efd21f1eb19413cf30b9ead3286a9d`, base `287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`. The pass adds evidence only. No product/test changes or new commits, no B edits to code, no push.

Computed `git range-diff 4663085733bb3fd2b649808f2b6e3464ccd1c1c0..85ee8dc8ed0f844530c8c674f9793844cba5cb29 287d22b1d3b2fa90e58bf1df55b80e99171fbf7d..HEAD`: all four reviewed leaf commits compare equal after replay, no added/changed repair commit or conflict resolution. Diff from the last rejected merge top is empty. Original Test-Change trailers remain on replayed test commits; no new test-file change needs a trailer. No documented behavior, AREA.md or lesson changed.

The prior unattributed browser-count red is resolved as verification evidence, not claimed fixed. Confirmed the real root cause: variant-review-shared-browser.test.ts:25 reads `.temp/homepage-variant-process/rendered-variant-review/self-test.log`; review-variants.mjs:58-61 creates `rendered-variant-review-*` under tmpdir(), writes the log there and removes it on success. Commit `aa3697f03` made that runner change before this leaf. Old scratch explains the original 20-launch count; after scratch removal, the unchanged test fails its log-existence assertion on both leaf and base. None of these source files is touched by the leaf.

Read `implementation/compare-shared-browser-A.json` and all three terminal logs. Both same-command single-file leaf runs and the exact same single-file base run complete with 1 pass / 1 fail, on the identical named unit. Base-runs confirms run `9ec6a65f-562e-405c-8e5e-b774d3b1c5f7`, base `287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`, slot A, exact command, completed exit 1 and removed checkout. The lifecycle accepted this comparison and opened repo-red entry `8266cb8c-6ecb-4aec-9ee9-1ee92d51c0b2` at 13:24:12.317Z. This unit tests shared-browser behavior, not this leaf's selection/read-mapping criteria. Its unchanged root cause and base reproduction establish known-red.

Matched whole required-command results to authoritative timings and inspected their logs:

- cheap: `a78eb45d-0a41-4a56-b6e1-ff2e89109523`, exit 0, 27.512 s, `implementation/check-cheap-1791981767340-3577425.log`.
- selftest: `26017cb7-4998-40ce-8310-2d665de7c020`, exit 0, 144.852 s, `implementation/check-selftest-1791981924028-3618121.log`.
- test_changed first and sole retry: `c5efcfa6-22ee-4cc4-8959-fe1c9da8d62b` and `d3bba35e-f012-4386-a6d0-1c70cac145cc`, completed exit 1, logs `implementation/check-test_changed-1791982971458-3986242.log` and `implementation/check-test_changed-1791983921877-1037645.log`. Both have only the registered browser unit failure. No other failing unit or filtered scope.
- exact rejected verify replay: `5b578928-716f-49d0-ab47-588f656d81f9`, completed exit 1, 608.466 s, `implementation/check-verify-1791980889225-1744350.log`. Fast passes, core completes with only the same registered browser unit failure. The report records rejected/replay base and head, identical command/args by reference to the merge entry, and terminal results.

The single-file comparison proves the sole failing unit; it does not replace the whole required-command runs listed above or turn them green. All required commands ran to completion. Their only failure is now known-red in a lifecycle-validated comparison record. The full verify result remains red with that exception. No extra retry is justified on unchanged code, and no B merge-check run is made during re-check.

F1 remains resolved by the operator narrowing, F2 by the earlier validated selector comparison, and F3 by the accepted additive map repair. No introduced defect, missing replay evidence, unresolved Fix, operator action or Nit remains. Clean worktree; `git diff --check 287d22b1d3b2fa90e58bf1df55b80e99171fbf7d HEAD` passes. Requesting merge with verdict ready on the accepted known-red evidence.

Phase result: `akrogon phase slow-lane-reads merge --slot B --verdict ready` returned `moved merge`.


## Merge attempt c07a285b — 2026-10-14

Attempt `c07a285b-6794-48c4-83e4-419c8c6c59ed`. Tested base / rebase target `f56003b979e17e931e359efd522539c5f2b0696d`. Tested top `e9a171434f17380f735ba1a28644ac0cee947c29`. Saved holder head to restore `5f259ab1c9efd21f1eb19413cf30b9ead3286a9d`. No carried members. Clean worktree; no B code edit, commit, fetch, rebase or push.

Refreshed AKROGON_BASE from config. Ran verify, which covers all three leaf checks under merge_covers:

```sh
export AKROGON_BASE=f56003b979e17e931e359efd522539c5f2b0696d
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run `6140167a-2197-4713-8e10-487380c20f48`: completed exit 1, 167.949 s. Log `implementation/check-verify-1791984586799-2031798.log`; timings confirms this attempt and merge phase.

### F4. Integrated generated map retains a stale lane on emdash-kit/site/

Required cheap/reference check fails at log lines 117-118:

```text
test:changed-reads: map entry .claude/skills/dev-build-astro/test/emdash-kit/site/: listed [integrations:verify, test:canonical-section-coherence, test:local-business-coverage, test:version-migration] but covering leaves are [integrations:verify, test:canonical-section-coherence, test:local-business-coverage]
Exited with code 1
```

The holder owns the changed resolver and generated map, but the integrated map no longer matches its computed reads at the current batch base. Main advanced from `287d22b1d` to `f56003b97` with source changes including removal of the checkout SOURCE/.wrangler deletion in emdash-kit/e2e.spec.ts. The saved generated map predates those changes. The precise checker mismatch above is sufficient evidence of the violated map contract; no unrelated source repair or expectation change is requested. A must refresh onto the rejected base/top, regenerate with the existing test:changed-paths:write command, inspect the resulting map diff, and replay the exact rejected verify command. Record old/new base, head and terminal result in implementation/report.md.

This is the leaf's own generated-reference-map/required-cheap criterion, so it cannot be waived as known-red. No retry or base comparison is used to waive this criterion failure. No merge-top commit is permitted. Routing to the holder's A under the attributed failure path.

Hook selftests pass, 3763 pass / 0 fail. Fast exits 1 because the reference check is red; core explicitly not run. The new base includes `f56003b97`, fixing the previously registered shared-browser test output path, but this run never reaches its core test and makes no claim about that unit's outcome. No full-verification green result or push claimed.

Phase result: attributed check.fix call for attempt c07a285b returned `ejected slow-lane-reads` and `moved check.fix`. Nothing pushed.


## Re-check after F4 repair — 2026-10-14

Verdict: ready. Reviewed head `40df78bd82b31d4139ea514c559483941128c9b9`, base `f56003b979e17e931e359efd522539c5f2b0696d`. No B code changes, commits, push or new check runs.

Computed `git range-diff 287d22b1d3b2fa90e58bf1df55b80e99171fbf7d..5f259ab1c9efd21f1eb19413cf30b9ead3286a9d f56003b979e17e931e359efd522539c5f2b0696d..HEAD`: the four previously reviewed commits compare equal after replay; only `40df78bd8` is added. Repair diff from rejected top `e9a171434f17380f735ba1a28644ac0cee947c29` is six deleted lines in the generated path map, removing the stale emdash-kit/site/ key. No resolver, ownership, test, assertion, fixture, documentation, AREA.md or lesson changed. No new Test-Change trailer is required, and original trailers remain on the replayed commits.

F4 resolved. The generator no longer emits the obsolete directory key, and the full reference check accepts the result. Removing a stale generated key preserves the current computed read mapping, rather than weakening an assertion. The report records rejected base/top, repaired base/head, exact replay command by reference to the merge entry, and terminal result.

Verified required checks against authoritative check_end records:

- cheap: run `01ef2188-eeed-443d-b137-c40245bf2bfe`, exit 0, 26.719 s, `implementation/check-cheap-1791985017110-2467937.log`.
- selftest: run `c95156aa-f114-4a36-a921-4e7023b48c2f`, exit 0, 141.688 s, `implementation/check-selftest-1791985162674-2483404.log`.
- test_changed: run `bfe7a4af-26ff-49ad-8212-fcd1988e2c75`, exit 0, 826.996 s, `implementation/check-test_changed-1791986125823-2685796.log`.
- exact rejected verify replay, sole retry: run `85e185c7-1d08-4794-984b-9967f882eaf9`, exit 0, 545.341 s, `implementation/check-verify-1791987050671-3641944.log`. The log itself binds base f56003b9 and head 40df78bd8, shows reference-check success, fast exit 0 (166.3 s), core exit 0 (378.9 s), and the previously known-red shared-browser unit passing.

Read `implementation/compare-verify-replay-A.json` and both replay logs. First replay on the repaired head completed exit 1 solely on the unrelated browser-owner SIGTERM unit; the identical whole-command retry completed green. No base run or known-red waiver is needed. The report's opening replay bullet mistakenly describes this first post-repair log as reproducing the map violation. The actual log shows test:changed-reads ok, agrees with the comparison record and final checks table, and does not affect the verified repair result. Recorded this correction here rather than treating an immaterial chronology error as a new Fix.

All configured commands completed without filtering. The selector tests remain unchanged with their previously validated emdash-kit known-red evidence. F1, F2 and F3 retain their prior resolutions; the browser-count red is now fixed on the current base and passes in both test_changed and verify. No introduced defect, missing material replay evidence, unresolved Fix, operator action or Nit remains. Clean worktree; `git diff --check f56003b979e17e931e359efd522539c5f2b0696d HEAD` passes. No further runs justified on unchanged code. Requesting merge with verdict ready.

Phase result: `akrogon phase slow-lane-reads merge --slot B --verdict ready` returned `moved merge`.


## Merge attempt 9b6d641d — 2026-10-14

Attempt `9b6d641d-8b80-4715-9833-090d76dcc77d`. Batch base `f56003b979e17e931e359efd522539c5f2b0696d`, recorded and actual top `40df78bd82b31d4139ea514c559483941128c9b9`. No carried members. Clean worktree, diff --check passes. No B code edit, commit, fetch or rebase.

Reused the completed successful full verify run under the merge skill's unchanged-successful-run rule: neither code nor integration changed. The batch holder's saved base/head and applied base/top are exactly the same base/head as the reviewed final check.fix replay. Configured check commands and merge_covers are unchanged. Refreshing AKROGON_BASE still yields f56003b9. All three leaf checks are covered by verify; no uncovered command is omitted.

Reused command:

```sh
export AKROGON_BASE=f56003b979e17e931e359efd522539c5f2b0696d
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run `85e185c7-1d08-4794-984b-9967f882eaf9`, completed exit 0 at 14:10:50.672Z, 545.341 s. Log `implementation/check-verify-1791987050671-3641944.log`. Timings proves completion. The log itself names this exact base and HEAD, fast exit 0 (166.3 s), core exit 0 (378.9 s), read-reference check ok, and the previously known-red shared-browser unit passing. No comparison waiver is needed. No check rerun is justified after this green run on unchanged code/integration.

No completion owner closes with this batch: always-floor/deploy-test-setup remains open at implement, so always-floor and test-cost remain open. No broadcast is required absent an issue complete or epic complete line. Preparing the command-owned check gate and push.

Gate result: `akrogon phase slow-lane-reads merged --slot B --check --attempt 9b6d641d-8b80-4715-9833-090d76dcc77d` returned `ok`, recording the tested top and accepting trailers.

Completion result: `akrogon phase slow-lane-reads merged --slot B --attempt 9b6d641d-8b80-4715-9833-090d76dcc77d` completed exit 0, printed `moved merged` and `deployed 287d22b1d3b2..40df78bd82b3`. The command pushed/deployed the tested head and moved the leaf to merged. No issue complete or epic complete line, so no broadcast.
