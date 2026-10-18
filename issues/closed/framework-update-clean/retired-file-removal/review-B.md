# Review B: retired-file-removal

Date: 2026-10-17
Base: `e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e`
Reviewed head: `73109e7181dbe44186a16ca4840dbf1102a91ce3`
Verdict: **fix**

## Fixes

### F1: Preview classifies never-shipped consumer files as retired

Location: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:419-427`.

Realistic source: a consumer tracks its own application files or `.npmrc`, absent from every framework release, then runs `bun run framework:update --check`. Such consumer-authored files are explicitly part of brief criteria 1 and 5 and the existing `ownership-files.fixtures.ts` and `root-check.fixtures.ts` scenarios. The new planner takes every unowned, unprotected HEAD path and unconditionally adds each tuple mismatch to `unresolvedRetired`, even when no shipped tuple exists at that path.

Consequence today: the preview reports ordinary consumer files as unresolved retired framework files. This can list the consumer's whole application alongside genuine edited leftovers. It contradicts both the brief's candidate definition (the same path must occur in a published release tree) and design decision 1.1, plus the updated SKILL.md claim that these lines name files the releases once shipped. Retention is correct, but the public preview classification is wrong. Plan D2/D4 omitted the published-path membership condition and therefore do not justify this deviation from the binding brief/design.

Trace: `check review-B-preview-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-preview-proof-1792261921881-1880593.log`, read back with `akrogon log`. The real updater ran on a published two-release fixture consumer with a consumer-only note and printed:

```text
remove: shared/retired.md
unresolved-retired: consumer-only/note.md
```

The proof uses the existing fixture harness, real release publisher and real CLI. It asserts the observed defect, so exit 0 confirms reproduction rather than correctness. The temporary script and fixture repositories were cleaned up.

Required correction: use published **path** membership to qualify retired candidates before deciding exact tuple match versus unresolved. Preserve removal for exact matches and unresolved reporting for edited shipped paths. Never-shipped consumer paths must remain untouched and must not receive `unresolved-retired:` lines. Correct the expectations in `retired-unresolved.fixtures.ts`, `ownership-files.fixtures.ts` and `root-check.fixtures.ts` that currently require this misclassification. Those expectation changes need A under the repair split. The product correction itself does not require changing a locked decision.

## Scope and contract review

Read brief, design, complete plan, implementation report, ponytail reference, repository reference index and the affected updater SKILL.md. Debate is off and no positions-B/rebuttal-B files exist. No AREA.md or lesson file is changed.

The implementation uses one first-parent release-history walk, exact path/mode/blob tuples, the existing protected/shared exclusions and existing dirty-path refusal. Installed-owned retirement remains in its original branch. Planned removals reach the existing no-op guard and checkout. No main-history provenance was introduced. Same-release cleanup and idempotence have recorded passing CLI proofs. Apart from F1, no additional blocking defect was found.

The doc change describes the preview interface. Its claim about previously shipped paths is correct for the brief but violated by F1. No dead doc pointer was introduced in this diff.

## Verification evidence

All cited logs were read using `akrogon log`.

- `check factory-update-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-factory-update-final-1792261823919-1850287.log`: planned `bun run test:factory-update`, all 49 fixture files passed, including protected paths, installed retirement/local edits, preview, release provenance and the two added fixtures.
- `verify cheap: 0`, retained log `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-cheap-1792261787194-1819211.log`: the report records `akrogon verify` green on `9a0a161be20eb257a58024391282c8c48b8a93d0`. The subsequent commit is empty, confirmed by `git diff 9a0a161be..HEAD`, so no source, test, helper, fixture or runner configuration changed after these proofs.
- `check retired-leftover-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-retired-leftover-final-1792261799728-1846435.log`: same-release cleanup and second-run no-op.
- `check retired-unresolved-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-retired-unresolved-final-1792261800104-1846649.log`: edited candidates retained, dirty matching candidate refused, overwrite retains unmatched candidate. This fixture also pins F1's wrong preview classification.
- `check pre-adoption-flip-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-pre-adoption-flip-final-1792261800378-1847324.log`: markerless removal with consumer sibling retained.
- Red-first logs read: `check retired-leftover-red: 1` at `implementation/check-retired-leftover-red-1792261226854-1602087.log` (leftover survives), `check retired-unresolved-red: 1` at `implementation/check-retired-unresolved-red-1792261230117-1607248.log` (missing removal preview), and `check pre-adoption-flip-red: 1` at `implementation/check-pre-adoption-flip-red-1792261230158-1607251.log` (adoption leaves retired file). These logs are under this leaf and were produced by the tests-only commit, before the product fix.

No planned test was skipped, filtered or disabled. Existing verification evidence was reused. No full-suite rerun was needed for unchanged content. The additional preview probe addressed the specific F1 concern after the configured locked install.

Inspection traces:

- `check review-B-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-inspect-1792261880000-1877012.log`
- `check review-B-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-context-1792261884511-1877669.log`
- `check review-B-details: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-details-1792261896787-1878786.log`
- `check review-B-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-trace-1792261908723-1879465.log`
- `check review-B-final-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-review-B-final-inspect-1792261931769-1881330.log`

## Test-Change assessment

Applied `src/test-files.ts` from the installed akrogon source: every changed existing fixture lies under a `test` path segment.

The markerless pre-adoption flip is supported by #255 and brief criterion 1. The consumer-path expectation change is supported by the design's accepted cost for verbatim shipped entries. The transition-five exception names exactly the genuinely shipped-and-retired run-delta-scan.ts path and retains the remaining outside-owned assertion. Runner migrations preserve expectations and use fixture release genesis as required by the newly reachable walk.

The ownership-files and root-check preview expectation changes lack support from the binding brief/design where they assert unresolved status for never-shipped consumer files. Their trailers cite the plan's preview interface, but that does not establish published-path membership. These changes are included in F1. The new retired-unresolved fixture makes the same mistake. Other changed test expectations have a cited outcome that contradicts the old expectation. The final empty commit supplies per-file citations for the earlier bundled runner-migration trailer.

### Trailers in base..HEAD

Commit `e8170170485e11486df672297f52b3cc77b911ac`:

- Test-Change: .claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts flips its pinned defect per design for #255: the markerless adoption now removes shared/legacy.md (shipped in R0, dropped in R1) while consumer-authored shared/mine.md and issues/consumer-note.md stay, and the R2 update keeps both outcomes; the new retired-leftover.fixtures.ts and retired-unresolved.fixtures.ts add same-release leftover removal, unresolved-retired preview lines, dirty refusal and --overwrite keeps.

Commit `9a0a161be20eb257a58024391282c8c48b8a93d0`:

- Test-Change: .claude/skills/admin-factory-update/test/consumer-path.fixtures.ts case B now expects removal of the verbatim shipped custom/p.md by the release that drops it, per design accepted cost #255; the R1 consumer-path refusal cases are unchanged.
- Test-Change: .claude/skills/admin-factory-update/test/ownership-files.fixtures.ts --check assertions now require unresolved-retired lines for consumer files and only ban them from write/remove/local-edit/shared lines, matching the new preview interface.
- Test-Change: .claude/skills/admin-factory-update/test/root-check.fixtures.ts case C --check output gains the unresolved-retired: .npmrc line produced by the retired-candidate preview.
- Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts names the retired removal of run-delta-scan.ts (shipped at the old base, absent from live) as the allowed outside-owned change in the adoption assertion.
- Test-Change: .claude/skills/admin-factory-update/test/retirement.fixtures.ts, clashes.fixtures.ts, install.fixtures.ts, literal-paths.fixtures.ts, markerless-adopted-then-retired.fixtures.ts, root-lock.fixtures.ts, root-package-fields.fixtures.ts, root-package-keep.fixtures.ts switch runner calls to runRunnerWithGenesis because the retired-candidate walk now needs a reachable genesis on stamped runs whose consumers track extra files; no expectations changed.

Commit `73109e7181dbe44186a16ca4840dbf1102a91ce3`:

- Test-Change: .claude/skills/admin-factory-update/test/retirement.fixtures.ts runner calls switched to runRunnerWithGenesis because the retired-candidate walk needs a reachable genesis on stamped runs with extra tracked files; no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/ownership-files.fixtures.ts --check assertions now require unresolved-retired lines for consumer files; the retired-rule preview per design D5 names them.
- Test-Change: .claude/skills/admin-factory-update/test/literal-paths.fixtures.ts runner call switched to runRunnerWithGenesis; candidates force the walk, no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/install.fixtures.ts three runner calls switched to runRunnerWithGenesis for .npmrc candidates; no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts seven runner calls switched to runRunnerWithGenesis for .npmrc and vendor candidates; no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/root-package-keep.fixtures.ts three runner calls switched to runRunnerWithGenesis for .npmrc candidates; no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/root-package-fields.fixtures.ts one runner call switched to runRunnerWithGenesis for the .npmrc candidate; no expectation changed.
- Test-Change: .claude/skills/admin-factory-update/test/consumer-path.fixtures.ts case B now expects the R2 update to retire verbatim shipped custom/p.md (design accepted cost, #255); R1 refusal cases unchanged.
- Test-Change: .claude/skills/admin-factory-update/test/markerless-adopted-then-retired.fixtures.ts r2 runner call switched to runRunnerWithGenesis for the shared/mine.md candidate; expectations unchanged.
- Test-Change: .claude/skills/admin-factory-update/test/clashes.fixtures.ts expectClash switched to runRunnerWithGenesis; tracked clash files are candidates forcing the walk, refusal expectations unchanged.
- Test-Change: .claude/skills/admin-factory-update/test/root-check.fixtures.ts case C switched to runRunnerWithGenesis and its exact --check want gains the unresolved-retired: .npmrc line per the new preview interface.
- Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts names the retired removal of run-delta-scan.ts (shipped at old base, absent from live) as the allowed outside-owned change.

## Operator actions

None. No missing environment values or external permissions. No code was edited and no commit was created during review.

## 2026-10-17 check.repair B

Repair input: both initial reviews on `73109e7181dbe44186a16ca4840dbf1102a91ce3`. A has no Fixes. B has F1. This is the first repair round.

F1 product behavior repaired in `119e9dc44553725716e01a773b7fdae2873c59f9`: derive published path membership from the existing shipped tuples and exclude never-shipped HEAD paths before classifying retirement. Existing exact tuple matching, installed-owned handling and provenance walk remain unchanged. Added the missing requirement as one dated implementation note in plan.md, citing brief What and design 1.1. Design was not edited.

Regression test committed first in `82c2a7e2594e6b2c7b82cd18a21b2d603ab068b8`: `retired-consumer-preview.fixtures.ts` runs the real updater on published release fixtures, requires unresolved reporting for an edited shipped path, rejects classification of a consumer-only path, and asserts preview leaves the tree unchanged. This is the only test B wrote. The test commit has a Test-Change trailer citing F1 and the binding candidate rule.

Evidence, read back with `akrogon log`:

- `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-repair-B-F1-red-1792262007799-1902011.log`: the new regression test failed on the reviewed product with `never-shipped consumer path classified as retired`.
- `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-repair-B-F1-green-1792262019481-1912935.log`: the same test passed after the product fix.
- `check repair-B-criterion-proofs: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-repair-B-criterion-proofs-1792262053539-1917138.log`: reran the planned `bun run test:factory-update` on committed repair head `119e9dc44`, after the configured locked install. 47 of 50 fixture files passed. The planned proofs B did not write for markerless removal (`markerless-pre-adoption-untouched`), same-release removal/idempotence (`retired-leftover`), protected paths, installed-owned retirement, local edits and overwrite (`retirement`, `lifecycle-edits`), and preview (`check-output`) passed. Exactly three files fail on the already identified wrong consumer-only preview expectations listed below. These failures are caused by the correction and therefore are not unrelated-red retry candidates. The failing early preview assertion in retired-unresolved prevents its later dirty/overwrite case from executing in this run. A must rerun it after the expectation correction.

No changed done-criterion input was treated as unchanged. The entire fixture suite was replayed. No external live mutation or operator action was needed. No reusable Nit is held by B in this pass. No unrelated worktree changes or temporary helpers remain.

### Handed to A

- F1 expectation correction exception: `retired-unresolved.fixtures.ts:62` must retain the EDITED unresolved assertion and reject an unresolved line for ONLY. Reuse its existing real updater runner and complete the later dirty/overwrite case, which the obsolete early assertion currently prevents from running.
- F1 expectation correction exception: `ownership-files.fixtures.ts:92` must reject unresolved classification for consumer-only MINE paths while preserving its existing protection assertions.
- F1 expectation correction exception: `root-check.fixtures.ts:152` must remove the consumer-only `.npmrc` unresolved line from its exact preview expectation, preserving the shared-root outcome assertions.

These three files were left unchanged by B because check.repair explicitly reserves any correction of an existing test expectation to A. All remaining failures belong to F1. A must rerun the planned fixture suite and akrogon verify after those changes before the leaf can merge.

Verification on committed repair head: `akrogon verify` exited 0, `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-cheap-1792262062646-1930218.log`, `verify leaf 119e9dc44553725716e01a773b7fdae2873c59f9: green`. The cheap log was read back with `akrogon log`. This green gate does not replace the separate fixture suite, whose three obsolete expectations remain red and are handed to A above.

## 2026-10-17 check.review B after check.fix

Prior reviewed base: `e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e`
Prior reviewed head: `73109e7181dbe44186a16ca4840dbf1102a91ce3`
Handed-off base: `84e675a6421667c32ae90a73c806ca05d4597c1d`
Reviewed head: `035ab33d6389197b7f777c1360c3bb7c832f5440`
Verdict: **ready**

Re-read the skill and ponytail reference, brief, design, complete plan including implementation note, implementation report and earlier B review/repair entry. Debate remains off. This re-check reviews only repair changes, including the refresh, not main's newly landed work.

Computed `git range-diff e5c0d452d..73109e718 84e675a64..035ab33d6` independently. All three initially reviewed commits are patch-identical after rebase (`0120b33e8`, `644b40680`, `dd89f47e2`). Only the reproduction test (`4810fa0b4`), product correction (`9cccc683e`) and three test expectation corrections (`035ab33d6`) are added. A second range-diff confirms B's two repair commits replayed unchanged from `82c2a7e25`/`119e9dc44`. No conflict-resolution delta was introduced.

F1 is resolved, including all Handed-to-A items. The planner limits classification to paths actually present in shipped tuples before checking exact mode/blob membership. The regression fixture preserves unresolved reporting for an edited shipped path and excludes consumer-only files. A's three corrections reject the wrong consumer-only labels while preserving the edited shipped-path, ownership, shared-root and read-only preview assertions. The formerly blocked dirty/overwrite case now executes and passes. No runner, helper, fixture configuration or planned test was skipped or disabled.

No new Fix, Nit or operator action. No reusable Nit is held by B. Re-opened the updater SKILL.md: the corrected preview now matches its existing description, so no further documented behavior changed. No AREA.md or lesson change appears in the repair diff. Worktree is clean. No code edit or commit during this re-check.

Evidence (logs read back with `akrogon log`):

- `check recheck-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-recheck-B-repair-diff-1792262235775-2106294.log`: independent required range-diff, product and expectation repair inspection, trailers and current preview documentation.
- `check recheck-B-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-recheck-B-scope-1792262243365-2109329.log`: five-file repair scope, complete reproduction test, unchanged replay of B's repair commits and clean status.
- `check factory-update-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-factory-update-fix-1792262173047-2064231.log`: planned `bun run test:factory-update`, all 50 fixture files pass on the repaired head. Includes `retired-consumer-preview-ok`, `ownership-check-ok`, `unresolved-kept-ok`, `dirty-refusal-and-overwrite-ok` and `check-exit2-lock-rebuilt-ok`, plus markerless retirement, same-release idempotence, protected paths and installed-owned behavior.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-cheap-1792262204582-2086690.log`: report records `akrogon verify` green on `035ab33d6`; its retained log was read back. The fixture run began after the final expectation commit, and no content changed afterward. Current passing evidence is reused without another test run.

### Repair Test-Change trailers and judgment

Previously listed initial trailers remain unchanged through rebase. New trailers in handed-off base..HEAD:

- `4810fa0b4`: Test-Change: .claude/skills/admin-factory-update/test/retired-consumer-preview.fixtures.ts review-B F1: consumer-authored files absent from published release trees must not be classified as retired by --check, per brief What and design 1.1.
- `035ab33d6`: Test-Change: .claude/skills/admin-factory-update/test/retired-unresolved.fixtures.ts drops the unresolved-retired assertion for consumer-only note.md and adds a rejection for any line naming it, per B's check.review F1 and the brief's published-path candidate rule; the EDITED unresolved assertion stays.
- `035ab33d6`: Test-Change: .claude/skills/admin-factory-update/test/ownership-files.fixtures.ts requires no unresolved-retired line for consumer-only MINE paths while keeping the write/remove/local-edit/shared ban, per check.review F1.
- `035ab33d6`: Test-Change: .claude/skills/admin-factory-update/test/root-check.fixtures.ts removes the unresolved-retired: .npmrc line from case C's exact --check want, per check.review F1; shared-root assertions unchanged.

All repair trailers cite the actual F1 source and binding published-path rule. Each changed existing test has its exact path trailer. The removed expectations contradicted that rule, and the replacements retain the real protections. No unsupported expectation change remains.

## 2026-10-17 merge B

Attempt: `ed207666-f8a1-4788-9c84-272c866cd643`
Applied top: `6b9f410faaa70b0b3a6b724cc861598933cb3f8b`
Built on: `b800b57920d74f10898f0f475bb6433efe9086f9`
Members: none.

Confirmed clean worktree at the commanded top. The command already applied the rebase; B did not fetch, rebase, edit code or commit. Independent `git range-diff 84e675a64..035ab33d6 b800b5792..6b9f410fa` shows all six reviewed commits unchanged through this rebase. Evidence read back: `check merge-B-rebase-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-merge-B-rebase-trace-1792262714675-2247396.log`.

Gathered both completion-owner briefs: retired-file-removal and release-workflow-strip under framework-update-clean. The sibling is already merged. The combined outcome removes unedited published leftovers on every consumer update and stops distributing the framework-only release workflow via one shared release builder.

Started `akrogon verify --attempt ed207666-f8a1-4788-9c84-272c866cd643` on the applied top. Final result follows below.

### Merge verification red and check.fix handoff

`akrogon verify --attempt ed207666-f8a1-4788-9c84-272c866cd643` exited 1 on `6b9f410faaa70b0b3a6b724cc861598933cb3f8b`, built on `b800b57920d74f10898f0f475bb6433efe9086f9`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-verify-1792263441400-2246844.log`. Read back with `akrogon log`, including both failing transition traces and the separate remote-image failure.

Blocking integration failure in `bun run test:factory-update` (runner: `bun .claude/skills/admin-factory-update/test/run-fixtures.ts`): `transition-five.fixtures.ts:137` and `transition-single.fixtures.ts:143` both fail through `assertOutsideOwnedUnchanged`:

```text
error: state outside owned set changed (1): removed:.github/workflows/release-branch.yml
2 fixture file(s) failed: transition-five.fixtures.ts, transition-single.fixtures.ts
```

Cause: the merged release-workflow-strip builder drops the framework-only workflow from incoming releases. This leaf's provenance-based retirement correctly removes its previously published verbatim copy on markerless adoption. The historical transition fixtures still assert that every outside-owned file, other than the previously permitted retired scanner in transition-five, survives. This expected-output mismatch is directly caused by the combined intended behaviors, not an unrelated-red candidate. Criteria 1 and 5 plus the sibling's release exclusion require preserving genuine consumer files while allowing this published retired workflow removal. A must correct these two expectations using that source and keep their other outside-owned protection assertions. B cannot correct test expectations at merge.

A separate failure in `bun run test:remote-image` reports:

```text
[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443
remote-image: 1 assertion(s) failed
```

Exact underlying remote-image command: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. No remote-image code is touched by this leaf. It remains unresolved evidence for A's required rerun of the rejected merge command. The configured merge command as a whole has a demonstrated leaf/integration cause above, so this pass does not take the unrelated-red rerun/known-red route.

No push or merged --check was attempted. No source or test correction was made. `akrogon phase retired-file-removal check.fix --slot B --attempt ed207666-f8a1-4788-9c84-272c866cd643` returned `moved check.fix`. A's report must retain the rejected base/head and reproducing commands, rerun evidence on its repaired head, then hand off for re-check. The first artifact append hit a Python quoting error; this corrected append records the evidence and actual phase result.

## 2026-10-17 check.review B after red-merge check.fix

Prior merge base and current base: `b800b57920d74f10898f0f475bb6433efe9086f9`
Prior reviewed/rejected merge head: `6b9f410faaa70b0b3a6b724cc861598933cb3f8b`
Reviewed repaired head: `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e`
Verdict: **ready**

Re-read the skill, ponytail reference, brief, design, full plan and implementation report, plus the prior merge handoff. Reviewed only `6b9f410fa..77fe461d0`: two existing transition fixtures, one commit, no product or runner changes. Independently computed `git range-diff b800b5792..6b9f410fa b800b5792..77fe461d0`: all six prior commits are unchanged and only the transition repair is added. No additional branch refresh or conflict-resolution delta occurred.

Both merge-blocking transition expectations are resolved. Each fixture now explicitly asserts absence of the previously published framework-only workflow after adoption and adds exactly that path to its outside-owned exception list. All remaining outside-owned protection assertions, installed ownership assertions, marker assertions and commit-count checks remain. The exception follows the real published-release builder change from the merged sibling and this leaf's locked retirement rule. F1's published-path qualification is unchanged.

The implementation report records the rejected base/head, the failing configured merge command (abbreviated there, with the exact invocation retained in the previous merge entry above), the reproducing updater command and failures on the rejected head, then the rerun base/head and green updater result. This is the required reproducing-unit rerun evidence, not a claim that full merge verification has already passed on this head. Merge must obtain its new full receipt.

Evidence read using `akrogon log`:

- `check transition-five-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-transition-five-repro-1792263510588-3377441.log` and `check transition-single-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-transition-single-repro-1792263517702-3378192.log`: both old expectations fail on removal of `.github/workflows/release-branch.yml`.
- `check factory-update-merge-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-factory-update-merge-repro-1792263571943-3383361.log`: planned `bun run test:factory-update` passes all 51 fixture files after the final repair commit, including both formerly failing transitions, release-strip integration, F1 regression, dirty refusal and overwrite retention.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-cheap-1792263616952-3405880.log`: implementation report records `verify leaf 77fe461d0: green`. No code, helper or test changed after these proofs.
- `check remote-image-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-remote-image-repro-1792263575536-3402225.log`: the unrelated command exited 0 but still prints `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. This is not evidence that the individual assertion passed. No remote-image file changed in the repair, so the anomaly is outside this re-check's repair scope and no newly introduced defect is established. It remains visible for the next full merge verification.
- `check recheck-B-merge-repair: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-recheck-B-merge-repair-1792263640612-3465138.log`: complete repair diff, commit trailers, unchanged updater documentation and clean worktree.
- `check recheck-B-merge-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-recheck-B-merge-range-1792263661530-3548776.log`: range-diff and final commit timestamp, preceding the current proof runs.

No planned test was skipped, filtered or disabled. Current proof runs are reused, with no additional rerun needed. Re-opened updater SKILL.md: no documented behavior changed in this test-only repair. No AREA.md, lesson or other source file changed. No new Fix or reusable Nit held by B. No operator action. No edit or commit to repository code during re-check.

### New Test-Change trailers

Commit `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e`:

- Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts names the retired removal of .github/workflows/release-branch.yml alongside run-delta-scan.ts as allowed outside-owned changes, required by merged release-workflow-strip dropping it from releases; other outside-owned assertions unchanged.
- Test-Change: .claude/skills/admin-factory-update/test/transition-single.fixtures.ts adds the same release-branch.yml retired-removal exception and asserts its absence post-adoption; other outside-owned assertions unchanged.

Both existing test paths match the test-file rule and carry exact-path trailers. Their cited source is the real integration outcome demonstrated by the rejected merge and the two red reproductions. The repair corrects false expectations while preserving every unrelated protection. Earlier trailers retain the previous assessments.

## 2026-10-17 merge B attempt cf792843

Attempt: `cf792843-0b71-4f6e-9b84-547511a0b61b`
Top: `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e`
Built on: `b800b57920d74f10898f0f475bb6433efe9086f9`
Members: none. Worktree clean at the expected reviewed head; no fetch, rebase, source edit or commit performed. Re-read completion-owner briefs for both framework-update-clean leaves.

Correction to the earlier remote-image concern: inspected the actual `proxy-control.js` and `run.js`. The control injects a build-time request, captures the child's output, and explicitly asserts the child's exit is 1, then prints `remote-image proxy control: attempted fetch rejected`. The ordinary run then requires zero proxy requests and exits 1 on a real failure. Thus the captured `[FAIL] no network attempts` line is expected negative-control output, not a success-shaped error or an outstanding failing assertion. Earlier characterization as a separate failure/anomaly was incorrect. Evidence read back: `check merge-B-remote-output-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-merge-B-remote-output-trace-1792263720861-3787131.log`.

Started `akrogon verify --attempt cf792843-0b71-4f6e-9b84-547511a0b61b` on this top. Result follows below.

Full merge verification passed: `akrogon verify --attempt cf792843-0b71-4f6e-9b84-547511a0b61b` exited 0. `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-verify-1792264428633-3769301.log`; `verify merge 77fe461d005a3f5bbb3f670ca55c779a1e88eb9e: green`. Read back the retained log, confirming all 51 updater fixtures passed, remote-image control passed, and the ordinary remote-image run passed. No advisory commands are configured. No code changed during verification.
