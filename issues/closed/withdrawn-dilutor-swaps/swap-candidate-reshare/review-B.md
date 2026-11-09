# Review B — swap-candidate-reshare

Date: 2026-11-08. Phase: initial `check.review`. Verdict: **fix**.

Base: `da9092d74c68b304232f199ec2a0f317a70ab1f8`.
Reviewed head: `07588e4bf86155cfe2fb5b97f291345b9df6cf13`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/swap-candidate-reshare`.

Reviewed the whole eight-file diff against brief, design, plan, implementation report, shared choice/tally/ledger contracts, and the live runbook. No peer review was read or peer contacted. Product files were not changed or committed.

## Fixes

### F1 — Pass 2 stops being round-robin and drops usable offers

Location: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:520–553`.

Source: two sequential calls to the real predeploy opener on one never-deployed site, with separate citing pages for the two withdrawn URLs. The existing fixture helpers build the config, current fit, pages and ledger. No selector result is mocked.

With both groups eligible for the same six replacement URLs, the first withdrawal offers all six. The second withdrawal successfully assigns both groups, but persists lists of lengths **5 and 1**, instead of the existing round-robin pass's **3 and 3**. `do ... while (mutable)` consumes all remaining contested URLs during the older idea's first turn.

The additional `contested.has(url)` restriction also excludes URLs usable only by a mutable group. With first-page eligibility `{n1,n2,n3}` and second-page eligibility `{n2,n3,n4,n5}`, the second withdrawal saves `[[n1,n3],[n2,n4,n5]]`. An identical rerun saves `[[n1,n3],[n2]]`, dropping n4 and n5 even though they remain eligible, unlinked and available. The second idea now has `pending` metadata, so its formerly available unique offers fail the new restriction.

Consequence today: later groups receive fewer judge alternatives, unused capacity is discarded, and an unchanged rerun changes the ledger. This contradicts the brief's existing two-pass allocation, the design's binding round-robin decision, plan D3's unchanged selector behavior, and the planned deterministic no-op outcome.

Repair: retain one extension per idea per round and extend from its full takeable pool. Review the exact-list assertions that currently require dropping NEW_C, including `predeploy-dilutor-swap.test.ts:1147` and the final assertions of its unchanged-rerun case. Their fixture contains `{A,B,C}`, whereas criterion 2 names `{A,B}`. Either make that fixture express the criterion or preserve the available C offer. Test-expectation correction belongs to A under the repair split. Restore the binding allocation behavior rather than preserving these contradictory expectations.

Evidence: first two failures in `check b-review-behavior-real: 1` below. The source and actual persisted arrays are retained in that log.

### F2 — A drained, successfully reshared idea suppresses the new same-site repair group

Location: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:899–902`, interacting with the new in-place rewrites at lines 859–879.

Source: sequential predeploy withdrawals, the scenario explicitly named by brief criterion 1. On page-a, withdraw OLD and obtain a pending OLD idea offering only A. Page-b links A. Refresh current fit so page-a can use C and page-b can use B, then withdraw A on the same site. The selector has the valid disjoint assignment OLD→C and A→B.

Observed: exit 0, OLD is rewritten to `[C]`, but the saved cycle contains only the OLD idea. The receipt says `ideas: []` and `unreplanned: []`. The new A repair is lost. `drainedEmpty` still contains OLD after its successful rewrite, and the old append filter accepts only ideas whose `replace_url` equals OLD. It silently removes the independently planned A idea.

Consequence today: page-b's withdrawn citation has no repair group despite a successful opener and an available joint assignment. A later rerun can add it, but the required second run did not. This violates brief criterion 1's sequential-withdrawal outcome and design/plan D6's atomic rewrite-plus-append behavior.

Repair the drain/append interaction so successfully reshared old ideas do not suppress the run's new groups. Retain the pre-write exhaustion behavior. Add the reproduction at the real opener boundary.

Evidence: third failure in `check b-review-behavior-real: 1`; the log contains both the success receipt and persisted idea.

### F3 — An equal mutable rerun still writes the ledger

Locations: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:172`, the analogous rebalance gate, and `dilutor-opener.ts:827` calling the unconditional writer.

Source: run the real opener once, then repeat the same withdrawal with one unchosen pending idea, unchanged fit and pages, no taint, no missing site entries and exactly the same resulting list.

Observed: the rerun reports `written: false`, empty `ideas`, empty `drained`, and empty `reshared`, but ledger inode changes from `3546335655` to `3546335657`. Both caller gates bypass only an empty selector batch. An unchanged mutable batch still calls `recordSwapIdeas`; returning the same ledger object does not suppress writing because `satellite-ledger.ts:260` unconditionally calls `writeJsonAtomic`.

Consequence today: every such no-op replaces the ledger file while reporting that nothing was written. This violates the binding design's “a run with no changed list, new group or mandatory drain writes nothing” and plan D7's explicit comparison gate. Existing byte-equality assertions miss the physical write.

Repair within the opener scope by skipping the writer after comparing the selected rewrites, new ideas, mandatory drain and missing open entries, as D7 requires. Preserve shared ledger behavior for unrelated callers.

Evidence: fourth failure in `check b-review-behavior-real: 1`, including inode observations and the false `written` receipt.

## Verification evidence

- `check b-review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-review-setup-1794152682929-1746654.log`: configured frozen dependency install under the git-path install lock, no changes.
- `check b-review-behavior-real: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-review-behavior-real-1794152761549-1975713.log`: four completed failures proving F1–F3. Read back with `akrogon log`. Proof source is printed in the log. It reused the existing test's fixture/helper prefix, resolved imports to this worktree, and called the real opener through the existing `runMain`. Scratch runner, test and fixture roots were removed on completion. All failures trace to the leaf's changes, so no unrelated-red retry or known-red filing applies.
- `check final-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-final-tests-1794152549310-1443518.log`: read back with `akrogon log`, 57 passed across predeploy, rebalance and selector files. This run follows the latest test/helper changes and runs the three files named by the plan, without filters. Those passing tests do not catch the findings above.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-cheap-1794152572391-1446052.log`: implementation's configured check log read back with `akrogon log`; report records green `akrogon verify` on the reviewed head. No full suite was rerun during review because there was no product edit or missing current suite run.
- `check b-review-final-trace: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-review-final-trace-1794152787155-2011490.log`: kept line-number/source trace and clean worktree/head. Exit 2 is an inspection-path error for the skill's `lesson-rule.md` through its symlinked directory, not a test failure. The reference was subsequently read from the resolved installed skill release. An earlier inspection similarly used a nonexistent schema path, not a test command.

The first `b-review-behavior` invocation passed a heredoc through run-check stdin and executed no proof. Its empty exit-0 capture is not evidence. `b-review-behavior-real` corrected the invocation by passing a scratch Python filename and is the only review behavior proof cited.

No paid/model/live operation was launched. `grants` is empty. No operator action or external cleanup is outstanding.

## Test-Change trailers

Path classification checked against installed akrogon's `src/test-files.ts`. Both changed pre-existing test files match its `test` segment and `.test.*` basename rules. All commits changing them carry these trailers in their final trailer blocks:

1. `0e4f2dd662e4f74fa565ba7f240bbd67548ec5d4`:
   - `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts swap-candidate-reshare plan: C1-C5 cases plus stale-expectation rewrites for pending re-share`
   - `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts swap-candidate-reshare plan: C1/C5/C6 cases plus stale-expectation rewrites for pending re-share`
   - Judgment: brief/design support rewriting pending lists and in-place replans, including the old append/drain expectations. The over-specific new expectations requiring unused candidates to disappear conflict with the same source, as F1 explains.
2. `2ad2e392581e2145e2818d5e7674ce0861a7367e`:
   - `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts worker U1 return: choice file aged via page-body edit so the rerun exercises the mutable no-op path the criterion names`
   - Judgment: valid correction for the planned mutable no-op arm. The real choice contract hashes current parsed bodies, so editing that body makes the retained file stale without changing its bytes.
3. `32cd8d0152bd69685f658dbfff255c59a240ac49`:
   - `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts worker U3 mismatch M2: judged_sources now hashes the parsed body so the seeded choice validates as planned`
   - Judgment: supported by the parser/choice contract and the seeded page output. The leading newline is part of the parsed body. The correction makes the fixed-choice fixture express its intended state.
4. `0910bcc327d820079a66c5380df2d4aa16893881`:
   - `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts real output of the landed re-share (carrier reuse lists U) contradicts the planned expectation`
   - Judgment: source traced beyond the output: site-4's saved dilutors file carries U; the existing carrier-reuse contract permits offering U without a new cap charge. Keeping U beside NEW_C is supported.

No planned runner configuration or test was disabled, skipped or filtered. Grouping the three planned `bun test ./<file>` runs into one invocation preserves their cases and needs no proof-command correction. The recorded base reds demonstrate pending-as-exclusion breaking the new outcomes. Existing base cap/disjoint deliberate breaks are recorded. Current green tests remain insufficient for F1–F3.

## Documentation and exclusions

Opened `docs/reference-index.md`, its skills area entry, and the live opener paragraphs in `.claude/workspaces/seo/satellite-network/runbook.md:47–51`. The rebalance paragraph adds the mutable/fixed choice rule. The predeploy paragraph still describes only withdrawal draining, omitting the broader re-share rule planned for that paragraph. This omission adds no separate blocker beyond the concrete behavioral findings.

No AREA.md changed or was deleted. No lesson removal is in the diff. Saved dilutors, keeper selection and choice-file writing remain outside this diff. The collector filters deployed sites, closed entries and completed outcomes before adding mutable ideas, and resolves choice validity against withdrawal-subtracted lists. No additional defect is asserted for those paths.

## Operator actions

None.

Requested next phase: `check.repair`, verdict `fix`. B should repair doable findings first and hand the F1 test-expectation correction to A under the skill's exception.

## 2026-11-08 — check.repair

Starting head: `07588e4bf86155cfe2fb5b97f291345b9df6cf13`.
Handed-off head: `747ff85191274c582c32e95632890447e8eb29b2`.
Base remains `da9092d74c68b304232f199ec2a0f317a70ab1f8`. No refresh or rebase in this pass.

Read both initial reviews, brief, design, full plan and implementation report. A has no Fixes. B's F2 and F3 product defects are repaired. F1 and the F3 fixture correction below remain with A. Existing test expectations and fixtures were not changed. Only one reproduction test per repaired finding was added.

### F2 repaired

- Reproduction commit: `c185089bc311ea913383a07999b9af48143aa579`.
- Fix commit: `f72b557420c1364e159aeb133b82fcfda37128f0`.
- `recordSwapIdeas` now excludes successfully replanned pairs from the drained-empty append restriction. Unresolved drained entries retain the existing restriction. Both openers call this shared writer, so no caller-specific patch was needed.
- Red: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts --test-name-pattern 'F2: a drained and reshared idea'` observed the missing new group before the fix. Green: the full planned predeploy file passed after the fix, including its pre-existing criterion cases and the new reproduction.
- The test commit's final trailer cites review-B F2 and brief criterion 1's sequential-withdrawal source.

### F3 product repair completed

- Reproduction commit: `95a6c8e39f46d7d0b32edff740cac69cc2b98741`.
- Fix commit: `747ff85191274c582c32e95632890447e8eb29b2`.
- Both callers now decide whether to write after selection. Shared `needsSwapWrite` checks new ideas, exact selected-versus-stored lists, mandatory withdrawal drains and missing open entries, implementing plan D7. Unchanged mutable batches return before the ledger writer. The general ledger writer was not modified.
- The one reproduction runs predeploy and rebalance on an unchanged mutable list. Before the fix, both replace the ledger inode even though bytes match. After the fix, both preserve the inode and bytes.
- Pre-existing planned proofs pass after the repair: the full predeploy file, including its unchanged-rerun case, and rebalance's `criterion 4: a second run while the ideas are pending opens no new idea and writes nothing new`. These planned cases were authored before B's repair. The full planned three-file run was also executed and is **58 pass / 1 fail**, with the existing fixture contradiction below remaining blocking.
- The test commit's final trailer cites review-B F3 and the binding design's no-write requirement.

### Evidence

All cited logs were read back with `akrogon log`. Paths are beneath the leaf's `implementation/` directory:

- `check b-repair-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f2-red-1794153040736-2231275.log` — expected `[OLD, A]`, received only `[OLD]` before the F2 fix.
- `check b-repair-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f2-green-1794153048811-2236254.log` — full predeploy file, 25 pass / 0 fail, after F2.
- `check b-repair-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f3-red-1794153073667-2251630.log` — both opener inode-preservation observations were false before F3.
- `check b-repair-f3-green: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f3-green-1794153118255-2278328.log` — despite its label, this is a red full three-file run: 58 pass / 1 fail. The sole failure is rebalance's existing full-pending-coverage byte-equality fixture, because D7 now adds its three missing open entries. This has a direct cause in the repair and is handed to A, not treated as an unrelated or known-base red.
- `check b-repair-f3-planned-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f3-planned-green-1794153163481-2305507.log` — full planned predeploy file on the final product tree, 26 pass / 0 fail, including both reproductions and the original planned C1–C5/C6 cases.
- `check b-repair-f3-rebalance-planned-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-repair-f3-rebalance-planned-green-1794153163834-2305863.log` — existing planned rebalance no-op outcome passes. This focused follow-up establishes that specific outcome and does not replace the red full-file result.

The configured setup ran under the git-path install lock before dependency-using proofs. The final worktree is clean and `git diff --check` passes. No live/model/paid operations, operator actions, new machinery, temporary helpers or external fixtures remain. No configured full `checks` set or `merge_checks` was run in this pass because the destination is `check.fix`.

### Handed to A

- **F1:** Restore round-robin pass 2 and full leftover-pool extension, with the existing predeploy exact-list expectations corrected against the binding brief/design. Exception: correction of existing test expectations. B leaves the selector unchanged because its product repair and those contradictory expectations must be resolved together. The initial review's retained proof source and observed arrays cover both unfair allocation and candidate loss on rerun.
- **F3 fixture correction:** `rebalance-dilutors.test.ts`'s `criterion 5: full pending coverage adds nothing, and a legacy pending idea covers every citing page` seeds an open cycle containing only site-4, although all four sites are never deployed. Plan D7 requires adding missing site entries, so its byte-equality assertion is not a no-op scenario. Exception: correction of an existing test fixture/expectation. Seed the required empty open entries when proving no-op preservation, or correct the expected missing-entry write against D7. B has not modified that fixture. Rerun the full three planned files after correcting it and after F1.

Requested next phase: `check.fix`, slot A. Merge remains blocked on these handoffs and the red full-file result.

## 2026-11-08 — check.review after check.fix

Verdict: **ready**. No open Fixes or operator actions.

Base: `da9092d74c68b304232f199ec2a0f317a70ab1f8`.
Prior reviewed head: `07588e4bf86155cfe2fb5b97f291345b9df6cf13`.
B repair handoff: `747ff85191274c582c32e95632890447e8eb29b2`.
Reviewed repair head: `3158bc16035edaaf84f0bbfb0933830b5da39cae`.

Reviewed only the repair diff from the prior reviewed head, including B's repairs and A's single follow-up commit. The report records no check.fix refresh, and the base did not change, so no range-diff was needed. No product file was changed or committed during this review.

### Earlier findings confirmed resolved

- **F1:** Pass 2 once again adds at most one candidate per idea per round from the full takeable pool, retaining cap and same-site exclusion checks. Replaying the original sequential six-URL case now produces 3/3 candidates rather than 5/1. The distinct-pool rerun keeps its unique n4/n5 offers and ledger bytes. The corrected existing expectations also catch both mechanisms: the second idea receives its round-robin D offer, and the earlier idea retains its unshared C offer.
- **F2:** The original withdrawal-of-a-pending-candidate scenario now saves both the in-place OLD→C replan and the new A→B group in one run. Both the original review reproduction and the committed regression pass.
- **F3:** Both opener call sites retain the shared comparison gate. The committed two-opener inode regression passes, and replaying the original single-opener case preserves the exact inode. A corrected the no-op fixture by adding the three missing open site entries, as D7 requires, without changing its byte-equality assertion. The previously red full-file result is superseded by the current complete green run.

No repair-introduced defect was found. No reusable Nit is held by B.

### Verification

- `check checkfix-all2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-checkfix-all2-1794153401135-2468069.log` — read back with `akrogon log`: **59 pass / 0 fail** across all three planned files, without filtering. The test file mtimes precede this run, as confirmed in `b-recheck-final-state`; subsequent commit 3158bc1603 preserves that tested tree. No later test/helper edits exist. Grouping the three planned file commands preserves the same cases and is not a proof-command correction.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-cheap-1794153433492-2477229.log` — read back with `akrogon log`; its baseline output names reviewed head 3158bc1603. The lifecycle timing row confirms exit 0. The report records green `akrogon verify` on that committed head.
- `check b-recheck-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-recheck-regressions-1794153530446-2660652.log` — read back with `akrogon log`: **4 pass / 0 fail**, replaying the unchanged original review proof source against the repaired tree. The original red counterpart is `check b-review-behavior-real: 1`, already retained above. The proof prints its source and observations. Temporary runner, test and fixture roots were cleaned on completion. Setup was run under the configured git-path install lock first.
- `check b-recheck-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-recheck-final-state-1794153555618-2693721.log` — reviewed head, clean worktree, clean whitespace check, test modification times and successful current test/check timing rows.

The earlier `checkfix-all` run exposed obsolete assertions during A's iteration; it is not the final proof. Its corrections are supported by the binding allocation rule and recorded withdrawal state. The final complete green run followed those corrections. No current red command remains. No full check set was repeated during re-review because the current verify evidence is complete.

### Additional Test-Change trailers audited

The initial target-to-head trailers remain listed in the initial review above. These are the additional trailers introduced by the repair commits, with path classification rechecked against installed akrogon's `src/test-files.ts`:

- `c185089bc311ea913383a07999b9af48143aa579`: `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts review-B F2, brief criterion 1 sequential withdrawals: withdrawing a pending candidate on another page must append its repair alongside the in-place replan` — justified by the named sequential-withdrawal criterion and retained real-opener reproduction.
- `95a6c8e39f46d7d0b32edff740cac69cc2b98741`: `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts review-B F3, design no-write rule: repeated predeploy and rebalance runs with unchanged mutable lists must preserve the ledger inode as well as its bytes` — justified by the binding no-write rule and both failed inode observations before repair.
- `3158bc16035edaaf84f0bbfb0933830b5da39cae`: `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts review-B F1: expectations re-stated for the binding round-robin pass-2 allocation` — the new expectations preserve leftover eligible offers and allocate one extension per round, matching the brief/design and the original red review proof.
- `3158bc16035edaaf84f0bbfb0933830b5da39cae`: `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts review-B F3 handoff: seed open entries for sites 1-3 so D7's missing-entry write is absent from the no-op fixture` — exactly the supported fixture correction handed to A. Both grouped and legacy fixed-pending arms remain, with their original byte-preservation assertion.

No planned test, case or runner configuration was disabled or filtered in the final proof. No AREA.md or lesson-list changes occur in the repair. The live runbook's opener paragraphs were reopened; these repairs restore the already specified behavior and add no new documented behavior.

No paid/model/live operation was launched, and no grant or operator action is outstanding. Both earlier handoffs are closed. Requested next phase: `merge`, slot B, verdict `ready`.

## 2026-11-08 — merge wake=red

Attempt: `302a7199-61af-4064-9bb3-ff9a4bb93f29`.
Prior reviewed base/head: `da9092d74c68b304232f199ec2a0f317a70ab1f8` / `3158bc16035edaaf84f0bbfb0933830b5da39cae`.
Applied rebase target: `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`.
Tested top: `b9b9fcf4227f25919b24ddbbf300a72c31426c18`.

The command already applied the rebase. B did not fetch, rebase or edit product files. `git range-diff` shows all 13 leaf commits unchanged by the applied rebase (all `=`), retained in `check b-merge-rebase-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-merge-rebase-trace-1794154206664-3370421.log`.

Initial merge verify run `efd57fc2-0dbd-44d0-b787-4635f736cc6f` failed, exit 1. Exact configured command in its receipt: `bun run framework:verify`. Its failing output was read with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794154129848-2907950.log`.

Actual failing units:

- `test:remote-image`: exact package command `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Reports `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `[FAIL] no network attempts during build: GET /; GET /`.
- `test:sb-hero-first-paint`: exact package command `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`. Reports `[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 412x823 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:1440x900:BODY > P.reveal:opacity:0 rule on BODY > P.reveal`.

The leaf touches neither these checks nor their Astro/browser/network fixtures, runner configuration or dependencies. Its actual eight-file diff is limited to dilutor openers, tally, ledger candidate mutation, their tests and runbook. The merge log's complete satellite-content suite reports 785 pass / 0 fail. No plausible causal path from this leaf to the two failing units was found. Under merge Shared endings, B will rerun `akrogon verify --attempt 302a7199-61af-4064-9bb3-ff9a4bb93f29` once on this unchanged top before deciding the disposition.

### Merge retry and final disposition

The unchanged-head rerun completed red, and known-red comparison returned **fail**. Merge is blocked and this attempt is handed to A through `check.fix`. No product repair or commit was made by B at merge.

- Rerun command: `akrogon verify --attempt 302a7199-61af-4064-9bb3-ff9a4bb93f29`.
- Rerun receipt: `e8108046-4163-44c0-b502-0fd7bb2b7fb9`, exit 1, unchanged target `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`, unchanged tested head `b9b9fcf4227f25919b24ddbbf300a72c31426c18`, tree `ad46af490f808a5e2c9a41776f293b2e74eedda3`.
- Exact failing configured command: `bun run framework:verify`.
- Kept command result: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794154620624-3397950.log`, read with `akrogon log`.
- The actual red unit is `test:satellite-network`, whose exact package command is `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. It completed with 192 pass / 1 fail. The failing case is `chain recorded audit > a one-byte chrome.json change refuses before the audited render` in `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts`.
- Failing output: `CHAIN_TEST_FAILED: a one-byte chrome.json change refuses before the audited render exit null`, followed by the child test header and the parent case failing after `12013.90ms`. `chain-test.ts` runs the child via `timeout --signal=KILL <limit> ...` and this case exceeded its 12-second bound. The log does not establish why the child took too long.

Both original red units passed on the rerun: `test:remote-image` ended `Done in 32.62s`, and `test:sb-hero-first-paint` ended `Done in 108.33s`. The remote-image `CONNECT cdn.shopify.com:443` failure line is also printed by its expected negative proxy-control case, so that line alone is not evidence of a failed unit. The original actual remote-image run additionally reported unexpected `GET /; GET /` and exited 1. The final rerun cleared that unit. The complete rerun satellite-content suite again passed 785 / 0.

Known-red command: `akrogon verify --attempt 302a7199-61af-4064-9bb3-ff9a4bb93f29 --known-red`. Exit 1, output: `verify known-red b9b9fcf4227f25919b24ddbbf300a72c31426c18: fail`.

The base already has a completed green merge receipt `f5a0e8ea-998e-4c81-ba98-b46894800978` on `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`, exact command `bun run framework:verify`, exit 0. Its log, read with `akrogon log`, is `/home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/replan-fit-selection/implementation/check-verify-1794153767178-2469836.log`. The same chrome.json-drift case passed on the base in `4882.71ms`, and that base suite completed 193 cases with no failure. Thus the failing head has a real named test, but that test does not fail on the available base evidence. The fail judgment agrees with the logs. This is not an accepted base red and no base-red issue was filed.

### Handed to A after red merge

Reproduce the recorded-audit timeout on the rejected head using the narrow test command, not the whole merge suite: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t 'a one-byte chrome.json change refuses before the audited render'`, run through `akrogon run-check` with the repository's pinned Bun semantics. The failing case's wrapper adds its exact anchored child filter and `CHAIN_TEST_WORKER` identity internally.

Investigate the bounded child execution or record a supported proof-command correction under the plan.synthesis rule if that is the cause. B cannot correct test expectations or proof commands at merge. Preserve the rejected target/head above, the exact failing command and output, and the repair rerun's arguments, base, head and result in `implementation/report.md`, as required for the next re-review.

The unrelated red checks are not a proven defect in this leaf's product changes, but a failed configured merge command still blocks landing. No third unmodified-head rerun is authorized by this ending. Completion-owner briefs for both leaves were gathered, but no `merged` call or broadcast occurred. Product worktree remains clean. Next requested action: `akrogon phase swap-candidate-reshare check.fix --slot B --attempt 302a7199-61af-4064-9bb3-ff9a4bb93f29`.

## 2026-11-08 — check.review after merge-red check.fix

Verdict: **ready for another merge attempt**, with the narrow recorded-audit failure classified **inconsistent**. No product repair was made or is asserted.

Rejected and currently reviewed head: `b9b9fcf4227f25919b24ddbbf300a72c31426c18`.
Rejected and current base: `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`.

The repair diff from the rebased head recorded at merge is empty. A records no refresh in this pass, so no new range-diff is required. The previously reviewed F1–F3 product changes remain identical to those already accepted. No new commit or Test-Change trailer exists to judge, and no test, runner configuration or proof case was changed, skipped or disabled.

The implementation report now records the rejected merge command, failing case/output, base/head, and the narrow rerun command with arguments and green results on the same head. A's two narrow runs passed on Bun 1.4.4. Because the rejected merge used the pinned Bun 1.4.3 canary, B closed that runtime evidence gap by rerunning the same case with the repository's installed pinned runtime and local bin directory on PATH. The pin validator confirmed revision `620b50f6abea3413a30235c5885bfe8cbffd592d`, matching the failed merge log.

### Evidence and scope

- Original red counterpart: merge run `e8108046-4163-44c0-b502-0fd7bb2b7fb9`, `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794154620624-3397950.log`, retained and read above. Its chrome.json-drift child hit the 12-second bound. Known-red comparison failed against the green base. Those full-suite receipts remain red.
- A's narrow runs: `check repro-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-repro-audit-1794154751596-3932239.log` and `check repro-audit2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-repro-audit2-1794154756635-3935826.log`, both read with `akrogon log`, one case passing in approximately 1.75 seconds each.
- B's matching-runtime retry: `check b-recheck-audit-pinned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-recheck-audit-pinned-1794154884972-4067670.log`, read with `akrogon log`. Exact command: `env PATH="${PWD}/node_modules/.bin:${PATH}" sh -c 'bun .claude/hooks/scripts/verify-bun-pin.ts && bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t "a one-byte chrome.json change refuses before the audited render"'`. The validator passes and the previously timed-out case passes in `3266.98ms`, with no source change. Setup ran under the configured git-path install lock first.
- Planned leaf proofs: `check checkfix2-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-checkfix2-tests-1794154759906-3939006.log`, read with `akrogon log`: all three planned files, **59 pass / 0 fail**. No later source or test change exists.
- Current configured leaf verify: receipt `4fb99581-50d1-49a6-9fdd-684970c24df3`, scope `leaf`, reviewed head/tree, `cheap` exit 0. Its log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-cheap-1794154780511-3940682.log`, read with `akrogon log`.

**Verification clarification:** the report's statement that the latest leaf verify “includes the full framework:verify suite” is incorrect. The authoritative current receipt ran only `bun run framework:verify:cheap`. B does not accept that statement as full-suite evidence. The narrow green retry supports classifying the one case as inconsistent, while fresh full merge verification remains required before landing. This clarification does not waive or replace the red merge receipt. The report's contention diagnosis is plausible, not proven by these isolated runs.

The pass is an unchanged-head retry disposition, not a product repair or a proof-command substitution. It therefore needs no fabricated red narrow run or changed test expectation. The named case and its existing 12-second child guard remained intact and passed under the actual merge runtime. No accepted base red or base-red filing is asserted.

The live opener runbook paragraphs were reopened; no documented behavior changed in this pass. No new blocking defect or reusable Nit is held. No paid/model/live action, operator action or retained scratch fixture exists. Worktree and whitespace checks are clean. Requested next phase: `merge`, slot B, verdict `ready`; the merge owner must obtain a new green full-suite receipt before pushing.

## 2026-11-08 — merge attempt c441b002, wake=red

Attempt: `c441b002-290f-405f-8ef4-ad05082d9d5f`.
Previous base/head: `737a3c5c43215e3f69b9fd4c3aa648b274a91e44` / `b9b9fcf4227f25919b24ddbbf300a72c31426c18`.
Applied rebase target: `e051323b1fcc9d18464105ec4163bd7896a441fd`.
Tested top: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.

Read the current brief, design, plan, implementation report and reviews. The command has already rebased the leaf. B's range-diff shows all 13 commits unchanged (`=`), retained in `check b-merge2-rebase-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-merge2-rebase-trace-1794155664076-737020.log`. Worktree is clean. No fetch, rebase or product edit was made by B.

Initial red receipt: `8665bf6d-e0de-4b5f-b93d-fd6e161c2367`, reviewed top, exact configured command `bun run framework:verify`, exit 1. Read its log with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794155621427-263157.log`.

The failing unit is `test:satellite-update-discard`, with two named cases in `.claude/skills/admin-satellite-discard/test/discard-update.test.ts`:

- `discard restore > the restored tree hashes to meta.tree_hash minus 09-maintenance, drops cycle bytes, keeps maintenance`: `this test timed out after 5000ms`, elapsed `5124.84ms`, followed by dangling-process cleanup.
- `discard ledger reconcile > one mutate appends the D2 entries, moves halted to live with the reason cleared, closes only that site`: `expect(result.code).toBe(0)`, received `1` at line 42.

The unit completed 48 pass / 2 fail / 1 error. The leaf changes no discard test, fixture, runner or existing discard behavior. Its update-cycle change adds the separate candidate-list mutator; there is no changed existing discard path. No plausible cause in this leaf's diff was identified. Under merge Shared endings, rerun `akrogon verify --attempt c441b002-290f-405f-8ef4-ad05082d9d5f` once on this unchanged top before disposition.

### c441b002 retry and disposition

Rerun command: `akrogon verify --attempt c441b002-290f-405f-8ef4-ad05082d9d5f`.
Rerun receipt: `6b55114c-93dd-4bde-8fbf-8da938acf8fe`, exit 1.
Rejected target/head: `e051323b1fcc9d18464105ec4163bd7896a441fd` / `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.
Tree: `4f0d81ac7675f625f195da31d2bdf6433768a7c4`.
Exact failing configured command: `bun run framework:verify`.
Kept result: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794156039207-757318.log`, read with `akrogon log`.

The initial discard failures cleared on this unchanged-head rerun: the restore case passed in `518.44ms`, ledger reconciliation passed in `852.41ms`, and the complete discard unit passed 50 / 0. The new actual failing unit is `test:variant-parity`, exact package command `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`.

Its self-test reports:

`[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal`

The underlying native observation is `native:scenario:tail/reveal — opacity end: expected 1, got 0`. Other `[FAIL]` rows belong to expected negative fixtures and do not independently establish failed units. The failed fixture contract above and the unit's exit 1 establish this red. The complete satellite-content suite passed 785 / 0 again.

Ran `akrogon verify --attempt c441b002-290f-405f-8ef4-ad05082d9d5f --known-red` on the same head. Exit 1: `verify known-red cbc1a8d3ba61ae7c2d192c956dbf83361eff210c: fail`.

The base already has a completed green full merge receipt `e2b98866-f045-42fe-966d-212accca2c89` for `e051323b1fcc9d18464105ec4163bd7896a441fd`, command `bun run framework:verify`, exit 0. Its log was read with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/recorded-pair-rederive/implementation/check-verify-1794155192121-3999860.log`; it explicitly shows `[PASS] fixture fail-fallback-never-runs (expected failure on forced-fallback:scenario:tail/reveal)` and the variant-parity unit finishing successfully. The head log names a real failing fixture, but that fixture does not fail in the available base evidence. The known-red fail judgment agrees with the logs. No accepted base red is claimed or filed.

### Handed to A — variant-parity merge failure

Reproduce the failed unit on rejected head `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c` through `akrogon run-check`, with the repository's pinned Bun revision: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. The existing `--fixtures <dir>` option permits narrowing to a temporary fixture root containing the unchanged `fail-fallback-never-runs` fixture, without adding proof machinery. Preserve the fixture's native and forced-fallback checks when diagnosing the unexpected native failure.

Fix the cause or record a justified proof-command correction under the plan.synthesis rule. A test-expectation or proof-command correction is outside B's merge repair allowance. The report must retain the actual rejected command/output, target/head above and the reproducing/rerun commands with arguments, base, head and result. A product repair requires a red reproduction on the rejected head; an inconsistent narrow rerun must be reported as such and cannot be described as a green full-suite receipt.

B made no product change, commit, push or merged call. The owner briefs for both leaves were gathered again. No broadcast was sent. No paid/model/live operation or operator-only blocker exists. Worktree is clean. This attempt ends with `akrogon phase swap-candidate-reshare check.fix --slot B --attempt c441b002-290f-405f-8ef4-ad05082d9d5f`.

## 2026-11-08 — check.review after c441b002 check.fix

Verdict: **ready for another merge attempt**. The variant-parity unit is **inconsistent** between the failed merge run and its unchanged-head isolated retries.

Rejected and reviewed base: `e051323b1fcc9d18464105ec4163bd7896a441fd`.
Rejected and reviewed head: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.

The diff from B's rebased merge head is empty. There is no refresh, new commit, Test-Change trailer, changed fixture or test expectation to review. No range-diff is required for this check.fix pass. F1–F3 remain resolved in the identical product tree.

The implementation report records the rejected full-suite command, actual failing unit and observation, rejected base/head, narrow rerun command and both green results on the same head. It now also correctly distinguishes leaf-scope cheap verification from full merge verification. This pass contains no product repair or proof-command substitution, so no manufactured narrow red result is required.

Evidence read back with `akrogon log`:

- Red counterpart: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794156039207-757318.log`, already audited above. The `fail-fallback-never-runs` self-test unexpectedly saw a native failure as well as the intended forced-fallback failure. The known-red fail judgment and its green-base evidence remain recorded; no accepted base red is asserted.
- `check repro-parity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-repro-parity-1794156233483-1233661.log` and `check repro-parity2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-repro-parity2-1794156293045-1280482.log` — A ran the complete narrow unit twice: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Both runs preserve all fixture cases and accept the formerly failing fixture with only its intended forced-fallback rejection.
- `check b-recheck-parity-pinned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-b-recheck-parity-pinned-1794156449591-1391604.log` — B verified the same complete unit with the exact merge runtime. Command: `env PATH="${PWD}/node_modules/.bin:${PATH}" sh -c 'bun .claude/hooks/scripts/verify-bun-pin.ts && bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test'`. The pin validator confirmed `620b50f6abea3413a30235c5885bfe8cbffd592d`. The unit exited 0 with the unchanged native and forced-fallback checks. Configured frozen setup ran under the git-path install lock first.
- `check checkfix3-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-checkfix3-tests-1794156296638-1319347.log` — all three planned files, **59 pass / 0 fail**, no filtering or subsequent source changes.
- Current leaf receipt `f1108831-72fb-47f8-8b84-c022ebaee7f2` covers this head/tree and `bun run framework:verify:cheap`, exit 0. Its log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-cheap-1794156316854-1320827.log`.

No test case, negative check or runner configuration was removed, disabled or relaxed. The self-test still rejects the intentional forced-fallback defect. The extra native failure did not reproduce in any of the isolated reruns. This supports an inconsistent result, not a proven diagnosis of the original cause.

The live runbook was reopened; no documented behavior changed in this empty repair diff. No new blocking finding or reusable Nit is held. No live/model/paid operation, operator action or temporary helper remains. The worktree and whitespace checks are clean.

Requested next phase: `merge`, slot B, verdict `ready`. These narrow green runs do not replace the red full merge receipt. A fresh complete green merge verification is required before landing.
