# Review B: small-truth-fixes

Date: 2026-12-02. Phase: check.review. Verdict: **fix**.

Base: `6c2384f51f255a9f5f203dea6378994a95b927af`.
Reviewed head: `d0c6b70cfa87ac3b83052252bb35ede0ca4c91fa`.
Independent initial review. No peer review read, no code edited or committed.

## Fixes

### F1: the new release proof requires checkout history that supported checkouts do not have

Location: `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts:111`.

The new case calls `git rev-parse HEAD~5` on a shared clone of the user's checkout. `--shared` shares available objects but does not restore missing shallow history. A normal `git clone --depth=1` therefore fails before `publishRelease` is exercised. This is not a fabricated malformed input: shallow checkouts are explicitly supported by this harness. The existing first clone proof at lines 49–53 already uses a synthetic source to avoid consumer/shallow history dependencies, and the `framework-history` fixtures check pinned availability before reading history. Fresh archive-based consumers also get their own Git repository in `.claude/workflow/scripts/lib/context-acceptance-consumer.ts:350`.

Consequence today: `bun run test:factory-update-proofs`, and therefore `framework:verify:rest-b` / the full verify, becomes red on a valid shallow checkout solely because of this added test. Gap: criterion 3's new proof introduces a verification regression outside its required detached-checkout behavior. The plan's claim that the source is never shallow is contradicted by the supported input and the actual run.

Reproduction used the real reviewed checkout, a standard depth-1 clone, its unchanged test file and the repository's installed dependencies. No product or test content was patched:

```bash
akrogon run-check --name b-shallow-harness -- bash -c 'set -eu; source_root="$PWD"; scratch=$(mktemp -d); trap '\''rm -rf "$scratch"'\'' EXIT; git clone -q --depth=1 --no-local "$source_root" "$scratch/framework"; ln -s "$source_root/node_modules" "$scratch/framework/node_modules"; cd "$scratch/framework"; git rev-parse --is-shallow-repository; bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts'
```

Kept result:

```text
check b-shallow-harness: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-shallow-harness-1796215540224-2528506.log
```

Read back with `akrogon log`. Output confirms `true` for shallow status, `git rev-parse HEAD~5 failed (status 128)`, and **10 pass, 1 fail**. All pre-existing tests pass. Cleanup ran through the EXIT trap. This red is directly caused by the added line, so the unrelated-red retry/known-red procedure does not apply.

Repair: construct the two different commits needed by the proof using local Git fixture setup, rather than depending on five ancestors in the checkout. Preserve the detached checkout, parent assertion, dropped-path assertion and all existing cases. Show the corrected proof green on a shallow checkout and red when the publisher builds `main` again. No product change is needed for F1.

## Verification assessment

Read the brief, design, complete plan and implementation report, installed review references and standing design, grounding index, affected area entry points, changed code and direct callers. Reviewed all 16 changed paths. No paid launch or covered live operation was run.

| Criterion | Evidence and assessment |
| --- | --- |
| C1: fixture root | Read `check-c1-collect-all-red-1796214625128-2328926.log` and `check-c1-collect-all-1796215084184-2388008.log`: the leaf and empty cases fail before, all 3 tests pass after. Default base/head logs (`check-c1-default-run-base-1796214777178-2363190.log`, `check-c1-default-run-1796215086843-2388341.log`) each hold 28 PASS results. The collection edit preserves parent traversal. `check-c1-halt-log-1796215084351-2388129.log` passes. |
| C2: lint | `check-c2-lint-level-red-1796214630859-2333233.log` shows the old script prints warning diagnostics. The final test edit was rerun in `check-fix-lint-test-rerun-1796215300870-2454311.log`: 2 pass, 0 fail. `check-c2-repo-lint-final-1796215091238-2388604.log` shows clean repo lint succeeds. Assertions concern executable diagnostics and severity, not model wording. |
| C3: publisher | `check-c3-publish-head-red2-1796214749653-2361588.log` fails the parent assertion on the base, and `check-c3-publish-head-1796215115428-2389093.log` passes all 11 tests on the full-history worktree. `check-c3-factory-update-1796215218823-2391534.log` passes 70 fixture files, none skipped, including `wrangler-removed-ok`. Product change meets the criterion, but F1 blocks the test as shipped. |
| C4: capture paths | Direct constant/use tracing agrees with the required paths. RECORDINGS and all recording files are unchanged. `check-c4-grep-1796215223762-2434965.log` reports the required string states. `check-c4-acceptance-test-1796215224296-2435038.log` passes 10 tests after deleting the explicitly excluded OLDEV case. Both typechecks are green in the verify evidence. Capture script was not launched. |
| C5: controller | The only changed call gates `offerManual` on `err && err.name === 'NotAllowedError'`. Read the unchanged `assertVideoMarkup` regex and the referenced media integration page. `check-w5-controls-regex-1796215035436-2382894.log` confirms the script matches it, and `check-w5-no-second-copy-1796215035550-2382957.log` succeeds. No private paid entrypoint imported. |
| C6: permission guidance | Both owned docs name the existing settings permission and limit batch tools to their own steps. No batch frontmatter changed. `check-c6-final-check-1796215230253-2435724.log` succeeds and `check-w6-pin-green-1796215066197-2386357.log` passes all 5 pin/shape tests. |
| C7: retirements | The diff removes only the three required lesson entries. Matching Applied entries accompany their fixes in `0e95b0530d`, `0329c06733`, `face01d8bb`. Collection refusal, the shared HEAD publisher and the existing permission pin stop the respective mechanisms. The two explicitly retained lessons are not changed. |

Log basenames above are under `implementation/` and were read using `akrogon log`.

Configured verification: receipt `bcd86367-7bb3-46f1-aebd-6a3d002902a3` records leaf SHA `6c1f22785d0ede7d9594d78521977a8007f607a9`, `bun run framework:verify:cheap`, setup, and exit status 0. Read `check-cheap-1796215327639-2454806.log`, including both successful typechecks. The reviewed head adds only a trailer-only empty commit, so its tree matches that receipt. The earlier red typecheck was repaired and rerun. No configured red remains. No full check suite was rerun during review because the saved evidence is current; the targeted shallow run addresses the specific concern F1.

The criterion 3 command correction is accepted: the saved original command timed out under Bun's 5-second default, while the corrected `--timeout=30000 --isolate` form runs the same file and 11 cases. Its base red still catches the wrong parent. No assertion, case, or runner was disabled. The permitted C4/C5 command simplifications preserve their locked observations.

## Test-Change trailers

Compared every test-matched changed path with installed `src/test-files.ts`. All trailers in `6c2384f51f..HEAD` follow, with their cited sources assessed:

- `3f2de0b9f3`: `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts added leaf-dir and zero-fixture cases for brief criterion 1; no existing expectation changed`. Accepted: added criterion proof, existing assertions retained.
- `3f2de0b9f3`: `Test-Change: .claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts added detached-checkout publish case for brief criterion 3; no existing expectation changed`. Source accepted, implementation subject to F1.
- `0329c06733`: `Test-Change: .claude/skills/admin-factory-update/test/framework-history/wrangler-removed.fixtures.ts deleted the two update-ref lines and their comment per brief criterion 3; no expectation changed`. Accepted: explicit brief outcome and green real fixture run.
- `ce44d69486`: `Test-Change: .claude/workflow/scripts/check-context-acceptance.test.ts deleted the OLDEV constant and its gated stale-evidence test per brief criterion 4: the case never ran (its folder exists nowhere), so no expectation is lost`. Accepted: explicit binding deletion, other assertions unchanged.
- `6c1f22785d`: `Test-Change: .claude/hooks/tests/lint-error-level.test.ts fixed the type error in the test added for brief criterion 2; no expectation changed`. Accepted: stream typing correction, current green rerun read.
- `d0c6b70cfa`: `Test-Change: .claude/skills/admin-factory-update/test/release-publisher.ts changed ref main to HEAD per brief criterion 3 (publishRelease on a detached checkout builds a release whose parent is the checkout's commit); no expectation changed, the file is the harness publisher not a test case`. Accepted: the path matcher includes this test helper, and the empty commit supplies the missing citation for its explicit product change.

The new lint test needs no cited source for its addition. No existing expectation or recorded output was otherwise changed.

## Documentation and disposition

Opened the changed reference/controller and authoring guidance, unchanged media integration reference, render coverage INDEX, updater skill, testing guide and area/index pointers. No AREA.md is changed or deleted. Beyond the owned documentation, no documented behavior changed. No additional blocking doc mismatch found.

No Nits or Operator actions. Verdict **fix** for F1. `akrogon phase small-truth-fixes check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair: 2026-12-02

Read both initial reviews. A has no Fix, Nit or Operator action. F1 is the only repair. Routing: B owns this correction because only the planned test's fixture setup changes, the real shallow-clone failure supplies its source, and the publisher/build code exercised by it stays unchanged by B. No locked result, live action, recorded choice or new proof machinery is involved.

Repaired in `9bc07d90221c2056b5e491617fb643a5c84883a7`. Before: resolve `HEAD~5` in the user's clone. After: save its initial `HEAD`, create one empty commit on its local `main`, and detach at the saved commit. This creates the exact distinct-main/detached-HEAD relation the brief's criterion 3 requires regardless of source history. Both parent and dropped-path assertions, all 11 cases and the runner arguments are unchanged. The commit's `Test-Change:` trailer cites criterion 3, F1's real depth-1 clone failure and the deliberate-break run. Added the required dated means-correction note to `plan.md`; no design text changed.

Correction evidence, read back with `akrogon log`:

```text
check b-shallow-harness: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-shallow-harness-1796215540224-2528506.log
check b-f1-broken-main: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-f1-broken-main-1796215743277-2552232.log
check b-f1-publish-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-f1-publish-head-1796215779113-2555774.log
check b-f1-shallow-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-f1-shallow-green-1796215787335-2555773.log
```

The first log is the original reviewed head's 10-pass/1-fail unknown-revision result. The deliberate-break run copies the corrected test into a scratch depth-1 clone and changes only that scratch publisher's `ref: "HEAD"` to `ref: "main"`. It finishes all 11 cases with 10 pass and the parent assertion failing: expected the detached SHA, received the newly created main SHA. This proves the correction does not conceal the original product bug. Its exact command was:

```bash
akrogon run-check --name b-f1-broken-main -- bash -c 'set -eu; source_root="$PWD"; scratch=$(mktemp -d); trap '\''rm -rf "$scratch"'\'' EXIT; git clone -q --depth=1 --no-local "$source_root" "$scratch/framework"; cp "$source_root/.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts" "$scratch/framework/.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts"; sed -i '\''s/ref: "HEAD"/ref: "main"/'\'' "$scratch/framework/.claude/skills/admin-factory-update/test/release-publisher.ts"; ln -s "$source_root/node_modules" "$scratch/framework/node_modules"; cd "$scratch/framework"; git rev-parse --is-shallow-repository; bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts'
```

On committed repair head `9bc07d9022`, the planned command `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` passes all 11 cases. The original shallow-clone reproduction, unchanged except its run label `b-f1-shallow-green`, also passes all 11 cases and prints shallow status `true`. Scratch clones are removed on success and failure by their EXIT traps. No temporary helper file was created. Worktree is clean and `git diff --check` passes.

Other criteria retain their reviewed proof because their code, tests, inputs and dependencies are unchanged by this test-only correction. Criterion 3's full `bun run test:factory-update` was rerun on the committed head: **70 passed, 0 skipped, 0 failed**, including `wrangler-removed-ok`. Read the kept log back with `akrogon log`.

```text
check b-f1-factory-update: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-f1-factory-update-1796215891886-2557235.log
verify setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-setup-1796215789183-2557103.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-cheap-1796215813312-2557103.log
verify leaf 9bc07d90221c2056b5e491617fb643a5c84883a7: green
```

Verification run `8a89952e-8dbb-4dd8-8c44-0bc0e1a3b2d6` finished exit 0. Read its cheap log back: lint and both typechecks succeeded. No merge_checks command was run. F1 is resolved, no other Fix or Nit remains, and no operator action is open. Worktree is clean. `akrogon phase small-truth-fixes merge --slot B` finished exit 0 with `moved merge`.

### Handed to A

None.

## check.repair after red merge: 2026-12-02

Merge exit: `red`. Run: `2e7abc9a-ff02-4fdf-9d69-0e88620d94a3`. Recorded top and current HEAD: `d26110e93704474a205e8c2e7d4213433b8c2ebc`. The run receipt names base `148ce5e882a61d51207c2076cd2f9d3a9a20d625`. `state.merge_exit` supplies no `base_verdict` or `refusal`. Read the current brief, design, plan, report and review findings again. F1 remains repaired.

The land run rebased the prior repair head `9bc07d9022` from base `6c2384f51f` onto `148ce5e882`. Independently computed `git range-diff 6c2384f51f..9bc07d9022 148ce5e882..d26110e937`: all ten commits are patch-equivalent (`=`), including F1's repair. No conflict resolution or new leaf edit is present. Kept evidence:

```text
check b-merge-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-merge-range-diff-1796216895490-3129512.log
```

Read the land run's kept full-check log with `akrogon log`: `implementation/check-verify-1796216801366-2611664.log`. Its failed units are:

| Failure | Observation in land |
| --- | --- |
| M1: `no-baseline cycle entry: first deploy runs the real path and closes the entry deployed` | `redeploy-reconcile.test.ts`; Bun's 5000 ms test timeout, 5157.62 ms elapsed. |
| M2: `republished live site with changed dist deploys through the live cycle branch` | Same file; same timeout, 5169.77 ms elapsed. |
| M3: `end offer on_site via functions > (unnamed)` | `end-offer.test.ts` beforeAll; `fill-local.ts` fails after its 240000 ms local server-start deadline. Its dev.log includes workerd's incoming-RPC size-limit failure. |

The automatic named-failure retry also failed before executing tests because it cannot resolve the `(unnamed)` title. Its kept output is `implementation/check-verify-1796216801565-2611664.log`. This supplies no passing or base evidence.

Compared the changed-file list and patch with the failing files, their fixtures and imported helpers. This leaf touches none of the CF deployment or EmDash code, test files, local server helpers, runtime pins or lockfile. Its only package script change is the lint severity flag. There is no plausible causal path from that flag, the fixture collector, publisher helper, capture constants or reference-doc edits to these deployment runs. Both narrow retries run only local fixture services; no paid or external mutation is launched.

Reran the entire CF failure file with the configured Bun semantics, retaining its default timeout and all 39 cases:

```bash
akrogon run-check --name b-merge-redeploy -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
```

```text
check b-merge-redeploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-merge-redeploy-1796216890654-3122530.log
```

Result: **39 pass, 0 fail**. M1 passes in 424.10 ms and M2 in 580.26 ms.

Reran the entire EmDash failure file with the same isolate/parallel flags as its configured runner:

```bash
akrogon run-check --name b-merge-end-offer -- bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/end-offer.test.ts
```

```text
check b-merge-end-offer: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/small-truth-fixes/small-truth-fixes/implementation/check-b-merge-end-offer-1796216978104-3122529.log
```

Result: **64 pass, 0 fail**, including the on_site setup and every on_site case. Read both retry logs back with `akrogon log`. Each command finished exit 0 with its runner's own complete summary. No case was skipped or filtered, no timeout was raised, and no fixture or product input was changed.

Disposition: M1, M2 and M3 are **inconsistent**, with no plausible cause in this leaf and no established main-code defect behind these failures. No uncovered main red remains. The prior repair is patch-equivalent after land's rebase. No branch edit, repair commit, base run or whole-suite rerun was made in this pass. HEAD remains the recorded red top `d26110e93704474a205e8c2e7d4213433b8c2ebc`, and the worktree is clean. Under the red-merge rule, return the leaf unchanged to merge without another leaf verification receipt. No new Fix, retained Nit, Operator action or handoff to A. `akrogon phase small-truth-fixes merge --slot B` finished exit 0 with `moved merge`.
