# Slot B review: withdrawn-dilutor-drop

Date: 2026-12-03
Phase: check.review
Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`
Reviewed head: `2c768438d58479dd2631e75ca59a2cbba55e7561`
Verdict: **fix**

Initial review performed blind. No peer review was read and no peer was contacted. No branch files were changed or committed.

## Fixes

### F1. Finalize does not apply the required null-choice or stored-rejection drops

Location: `.claude/skills/write-satellite-content/scripts/finalize-network.ts:287-325`.

Real source: the existing `dilutor_choice` writer may choose null when none of the offered candidates fits every source body (`subroutines/units/dilutor-choice.md`, steps 1-3). An earlier run may already have stored that choice as `rejected / NO_REPLACEMENT_CHOSEN`, including the #1003 state this leaf must repair. Both are explicitly required inputs in the design's Q2 corrections and plan U3.

`resolveCycleSite` skips every non-pending outcome before inspecting withdrawal state. For a pending entry it drops only when *every candidate URL* is withdrawn. A valid null choice with a non-withdrawn candidate reaches the unchanged rejection branch instead. Finalize therefore leaves the withdrawn URL in the planned dilutors, manifest and placed URLs, and either writes or retains the rejection instead of an applied-null drop. Verify's more complete predicate does not satisfy finalize's separate contract.

Hits: brief criteria 4 and 9, design's shared verify/finalize drop result, plan U3. Use the same required drop conditions in both resolution callers. Preserve the ordinary non-withdrawn null-choice rejection and the mixed-list no-choice halt.

Evidence: B adapted the existing finalize criterion-9 fixture to (1) `[NEW_A]` plus a valid null choice with matching body hashes, and (2) a stored `NO_REPLACEMENT_CHOSEN` outcome. Finalize exits 0 but both assertions receive `status: rejected` rather than `applied` with a null URL. Kept evidence:

`check review-B-drop-boundaries: 1 implementation/check-review-B-drop-boundaries-1796303431139-3420046.log`

Only that log's two finalize failures establish F1. Its third failure was an incomplete diagnostic fixture, superseded by F2's completed run below. The committed criterion-9 test seeds only an empty candidate list and no choice file, despite its comment describing a valid null choice, so it cannot catch these two errors. Add the real missing cases and show them red before the repair and green afterward.

### F2. A finalize-recorded drop prevents verify from opening the removal repair

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:768-771,2605-2628,2645`.

Real source: the content lane runs finalize before verify (`write-satellite-content/SKILL.md` and `subroutines/phases/{finalize,verify}.md`). Finalize now applies empty-candidate drops without editing the body, correctly leaving that body for the existing links repair. Verify then loads the already-applied null outcome into `droppedAtLoadBySite`.

`checkPage` suppresses `outbound_link_unplanned` whenever that site/URL has an applied-null record, without evidence that the body repair ran. `updateFindings` also skips the applied-null record. Thus no actionable removal repair is emitted and the still-linked body reaches `VERIFY_WITHDRAWN_DILUTOR_LINK`. The printed remedy reruns predeploy against an already-applied idea and does not restore the missing removal repair. A ledger outcome proves that planning changed, not that the body stopped linking the URL.

Hits: brief criteria 2 and 9, Q2's one verify-and-repair round, and the documented existing `outbound_link_unplanned` repair exit. Allow the planned removal repair to run for a body still linking a dropped URL, including when finalize wrote the outcome before verify. Do not equate an applied-null record with a completed body repair.

Evidence: B extended the existing verify end-to-end fixture with a recorded sitemap page and content manifest, then invoked the real finalize before the first real verify. Finalize returns 0 and the applied-null assertion passes. Verify returns 1 with `VERIFY_WITHDRAWN_DILUTOR_LINK: https://dead.example/withdrawn site-1 pages page-01`, before the expected links repair. The same sequence fails with and without a completed deploy entry:

`check review-B-finalize-verify-both-modes: 1 implementation/check-review-B-finalize-verify-both-modes-1796303529392-3422006.log`

The committed end-to-end test starts at verify, so its drop is absent from the load-time suppression set. The committed finalize test never invokes verify. Keep a test at this actual boundary through repair and clean re-verification. Earlier diagnostic runs lacked the content manifest or sitemap membership and are not product evidence.

### F3. Brief criterion 5 has no test of candidate-less choice suppression

Location: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:522-525`; `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`; `implementation/report.md` done-criteria mapping item 7.

This is a required mechanical outcome: no `dilutor_choice` unit for a pending idea whose list contains no non-withdrawn URL. The new guard implements it, but no changed test invokes preparation on such an idea. Existing preparation fixtures supply non-empty usable candidate lists, and the live republish-and-swap test at lines 3430-3523 supplies usable NEW_A/NEW_B candidates. The new empty/all-withdrawn fixtures are in verify/finalize tests and do not call prepare before resolution.

Hits: brief criterion 5 and plan U5. A green 65-test preparation suite with unchanged cases does not establish this new negative case. Add a case using the existing prep runner that keeps the idea pending while emitting no choice unit for an empty list and an all-withdrawn list. Show the case green and a deliberate break of the suppression turning it red. The required proof is absent, rather than a request for broader coverage or new machinery.

## Verification and coverage assessment

- Read the brief, design, complete plan including implementation notes, implementation report, the review references, the reference index and skills area entry, and the current behavior docs. Reviewed all 17 changed files. No `AREA.md` is changed or deleted, so the changed-area path-listing rule has no instance here. No lessons file changes are present.
- Read back implementation's kept `rebased-satellite-content` log: 1006 pass, 0 fail across 42 files. Read back `rebased-network-plan`: 310 pass, 0 fail across 14 files. These runs postdate the latest changes to their tests/helpers. The final docs edit is followed by the docs-pin run and the head's cheap verification. The recorded `akrogon verify` receipt is green at the reviewed head. These results do not cover F1-F3.
- Required full check set was not rerun without a code change. B ran only narrow local fixture diagnostics for the concrete concerns above, all through `akrogon run-check`. No live service or paid model launch occurred. No grant expansion or operator action is needed.
- The plan names `akrogon run-check --test satellite-content`, `--test satellite-network-plan`, and `--check cheap`. The installed interface takes `--name ... -- <argv>`, so those shorthand commands are not executable proof invocations. The recorded replacement suite runs correspond to `package.json`'s `test:satellite-content` (all content tests plus ranked-window, provider-ranking and network-text libraries) and `test:satellite-network-plan` (the entire plan test directory). The recorded 1006/310 runs include the new cases without skip/filter changes. Existing red-first logs and the corrected `c9-fixed-red` show the criterion tests fail when the corresponding mechanical implementation is absent. Cheap was run through the configured `akrogon verify`, so its required result is retained. The command substitution does not justify the missing cases named above.
- Setup before B's dependency-using proof followed the configured frozen install under the Git-path install lock. `check review-B-setup-lock: 0 implementation/check-review-B-setup-lock-1796303430381-3419969.log`. The earlier setup used a separate local lock, was repeated correctly, and that temporary lock file was removed.
- Diagnostic fixture edits are retained as `review-B-probes.patch`, outside the branch. Imports and fixture roots were redirected only in temporary test copies to execute the unchanged worktree modules. The patch can be applied in a separate disposable checkout and run with `bun test --isolate <finalize-network.test.ts> <verify-network.test.ts> --test-name-pattern 'review B'` through run-check. Temporary copies and fixture roots were removed after use. Preliminary fixture failures are explicitly excluded above.
- Existing non-withdrawn null-choice rejection, fitting swaps and rebalance halts retain their tests. Null-URL replan removal is exercised with spare pool URLs. The checked schema relaxation makes empty rows valid and the artifact-contract break now exceeds maxItems. No test runner configuration changed, and no existing tests were skipped or disabled.

## Test-Change trailers

The path classifier in installed akrogon's `src/test-files.ts` classifies the changed test-directory paths as tests. Full trailers in the reviewed range follow:

```text
2c768438d5 docs(withdrawn-dilutor-drop): runbook withdrawal paragraph states the empty-candidate continuation

346c1e5055 test(withdrawn-dilutor-drop): repoint the dilutors break vector at the surviving bound
Test-Change: .claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts — the loadDilutors INVALID case broke schema validity with an empty per-page dilutors row, which this leaf's minItems 1-to-0 relaxation makes a legal document (a withdrawal drop leaves rows empty); the empty row no longer contradicts any real constraint so the break moves to the surviving per-page bound maxItems 10 with an 11-entry row

5c1353d2a5 feat(withdrawn-dilutor-drop): verify drop arm for withdrawn dilutors with no replacement

638746d0ed test(withdrawn-dilutor-drop): delete the obsolete assembly-of-withdrawn-link leg
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — the suppressed-withdrawn-swaps test's per-slug assembly loop asserted a body still linking the withdrawn URL assembles clean; after the drop strips the URL from dilutors.json and the repair brief's dilutors that body is outbound_link_unplanned and assembly correctly refuses it — the tested legality no longer exists, cited output ASSEMBLY_FINDING links outbound_link_unplanned: https://dead.example/withdrawn from check-u2-verify-full; replaced with the post-drop carrier-row assertion the behavior now guarantees

95da575057 test(withdrawn-dilutor-drop): hoist carrierRows and ledgerOutcome to file scope
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — the wave-2 drop proofs assert carrier rows and ledger outcomes in the withdrawn-link-halt describe, where the helpers were out of scope (ReferenceError ledgerOutcome is not defined, check-u2-verify-full); moved both verbatim from the dilutor-page-groups describe to file scope; no expectation changed

8e21187e22 feat(withdrawn-dilutor-drop): predeploy opener records empty candidates on withdrawn URLs

1c266b2246 test(withdrawn-dilutor-drop): correct the cadence-drain test's halt dependency
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — 'a cadence idea drained to empty preserves a new repair group on the same live site' transitively required the halt this leaf removes: run 1 withdrew W4 and expected PREDEPLOY_NO_CANDIDATES for the empty site-3 group. Brief line 'predeploy opens the refresh idea with an empty candidate list instead of halting' contradicts that expectation for a withdrawn URL; corrected by seeding W4's withdrawal before run 1 so the empty group records exit 0, keeping every run-2 assertion (drainedOut/appending interaction, empty cadence drain, unreplanned receipt) unchanged

e920cafadf feat(withdrawn-dilutor-drop): finalize drop resolution, prepare-briefs skip, doc moves

9f11de1ff9 test(withdrawn-dilutor-drop): correct criterion-9 fixture ledger write
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts — criterion-9 test patched the ledger through an unimported networkLedgerPath against the real control root and seeded the withdrawn entry with iso_timestamp; corrected to patch the fixture ledger file directly with the WithdrawnDilutor shape {url, withdrawn_at, cycle_id} per .claude/workspaces/seo/satellite-network/lib/update-cycle.ts:35; cited defect: ReferenceError networkLedgerPath is not defined in check-u3-finalize-c9

9848bc6029 feat(withdrawn-dilutor-drop): null-swap removal semantics in replan

1ecc280e63 feat(withdrawn-dilutor-drop): dilutor-opener empty-candidate selection and withdrawn exemption

3fad8f5151 test(withdrawn-dilutor-drop): wave-2 criterion proofs red-first
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — drop criterion proofs: criterion 3 rewritten to expect the applied-null drop plus same-run outbound repair; criterion 4 rewritten so empty and all-withdrawn lists drop while a tainted mixed list stays uncovered; the end-to-end criterion-2/3/10 test added; the suppressed-swaps test gains row assertions and drops its obsolete assembly-of-withdrawn-link block
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts — criterion 9 finalize drop proof added; writeDilutors helper stops filtering empty rows so post-drop state can be seeded; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — the eight withdrawal tests rewritten to expect empty-candidate ideas and exit 0: empty-set opening, capacity exhaustion, stale re-share rewrite, rejected-group reopening, withdrawal dedup, valid-choice pending, live drained pending, drained live group retry

01d034c7fc test(withdrawn-dilutor-drop): wave-1 criterion proofs red-first
Test-Change: .claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts — new 'repeatsRejectedCandidates withdrawal exemption' describe proving the identical-candidates refusal never fires for a withdrawn replace_url (brief criterion 4); shown red against the current three-argument signature; no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — new 'withdrawn-drop replan' test proving a null-URL applied drop record strips replace_url from the preserved dilutors file, leaves the row one entry shorter and never refills the slot though other pool URLs remain eligible (brief criterion 6); shown red against collectSwaps skipping null records; no existing expectation changed

```

Trailer judgments:

- `01d034c7fc`: new selector exemption and replan tests match brief criteria 4 and 6. No old expectation changed.
- `3fad8f5151`: replacing empty/withdrawn exhaustion and rejected-URL expectations is supported by brief criteria 1, 2 and 4 and the design's named false expectations. The new behavior still has the F1-F3 proof gaps above. The all-withdrawn selected-choice fixture is now a different branch from the old mixed selected-withdrawn fixture, so its green result is not proof of every old mixed-list scenario.
- `9f11de1ff9`: direct fixture-ledger write and WithdrawnDilutor field correction address the cited ReferenceError/schema mismatch. The kept `c9-fixed-red` reaches an actual outcome assertion and fails on pending rather than failing during fixture construction.
- `1c266b2246`: adapting the cadence drain to the same withdrawal run retains the drained/appended ledger interaction after brief criterion 1 removes the intermediate halt. The final diff uses OLD_URL rather than W4 for the drained candidate; the same lost-URL, no-choice and append assertions remain.
- `95da575057`: helper move is verbatim and resolves the cited scope error.
- `638746d0ed`: removing the assembly-success expectation for a body still citing a dropped URL is supported by the real `ASSEMBLY_FINDING links outbound_link_unplanned` refusal and the required removal outcome.
- `346c1e5055`: the old INVALID empty-row vector is now valid by the schema contract. An 11-entry row violates the unchanged maxItems 10 bound, preserving the artifact-loader invalid-input proof.
- Other commits carry no Test-Change trailers and change no classified test paths.

## Documentation and operator actions

The current dilutor-choice unit and runbook promise null-choice drops at verify/finalize and delivery through the links repair. F1 and F2 contradict those claims in the ordinary documented caller sequence. No separate documentation edit is requested: repair the promised behavior. There are no changed area indexes, dead-pointer findings, operator-only actions, deferred Nits or reusable Nit lessons from this pass.

## Phase submission

`akrogon phase withdrawn-dilutor-drop check.repair --slot B --verdict fix` returned `recorded`. Slot B's fix verdict is recorded and waits for the other initial verdict. No movement to check.repair is claimed.

## check.repair 2026-12-03 — routing before edits

Incoming reviewed head: `2c768438d58479dd2631e75ca59a2cbba55e7561`. Both initial reviews have been read. No operator actions are open. Review codes below are qualified by seat because each review starts its own F1-F3 sequence.

B owns B/F3 = A/F3: brief criterion 5 lacks only a case on the existing `prepare-briefs.test.ts` runner and fixture helpers. B will add empty and all-withdrawn candidate inputs with a live-candidate control, prove the case red with the emission suppression deliberately removed and green with the original code restored. No product implementation will remain changed by B.

### Handed to A

- A/F1: mixed-fate sibling groups lose a fitting swap after the union strip. Product repair and its accepting proof must move together because the current matrix asserts the harmful strip. This meets the code-plus-new-or-corrected-proof exception. Resolve the plan's union-scope wording against Q2's per-page swap-when-fitting result, preserve the locked result, and repair both resolution callers.
- A/F2 = B/F2: recorded-drop suppression blocks the real finalize → verify repair sequence. The committed tests do not exercise that boundary, so code and its new accepting proof meet the same exception. B's `review-B-probes.patch` and kept both-modes red log supply the reproduction starting point.
- B/F1: finalize misses valid-null and stored-rejection drops. Its committed proof covers only empty candidates without a choice, so code and the missing accepting cases meet the same exception. B's patch and two finalize red results supply the reproduction starting point.

A's N1/N2 are non-blocking and get no separate repair or test. No recorded model-choice correction, live action, new machinery or dependency on another unmerged leaf is required.

### Repair result

B/F3 = A/F3 repaired in `4c638eb1528418de855dbb0403b5248abadfed01` (`test(withdrawn-dilutor-drop): prove candidate-less choice suppression`). The only committed change is the added case and its type import in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`. Existing expectations and test configuration are unchanged.

The added case uses the existing `makeRepo`, `writeLedger`, `writeSite`, `writePage`, `writeWeaveManifest`, `runPrep`, `readManifest` and `readLedgerIdeas` helpers. Three declared page groups share a withdrawn original URL: an empty candidate list, an all-withdrawn candidate list and a usable-candidate control. The real prep run emits only the control's `dilutor_choice` unit and retains all three pending outcomes, proving brief criterion 5 without converting the suppressed ideas into refusals.

For the deliberate break, B removed only `if (!idea.candidate_urls.some((url) => !withdrawn.has(url))) continue;` from `prepare-briefs.ts`, ran the entire preparation test file, and restored the original source bytes in `finally`. The new assertion received the two forbidden unit IDs for `idea-empty` and `idea-withdrawn` in addition to the live control. The other 66 tests passed. The same complete file command after restoration passed all 67 tests. No case was skipped or filtered and no product implementation remains changed by B.

Both commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, each through run-check. Kept output was read back with `akrogon log`:

- `check repair-B-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-repair-B-setup-1796304812489-3824907.log` — configured frozen setup under the Git-path install lock. Its initial wait for another leaf's land ended normally before setup began.
- `check repair-B-c5-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-repair-B-c5-break-1796304823640-3942359.log` — deliberate product break, 66 pass / 1 fail; the added case fails on both forbidden emitted unit IDs.
- `check repair-B-c5-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-repair-B-c5-green-1796304837163-3943805.log` — restored product code, 67 pass / 0 fail on the final test bytes, before the commit of those same bytes.

The plan's implementation notes now have one dated line naming the omitted criterion-5 proof. No other plan text or design text changed. No temporary helper or backup file was created, the temporary source break was restored, fixture cleanup ran through the existing afterEach hooks, and the branch worktree is clean after the commit.

B/F1, B/F2 = A/F2 and A/F1 remain handed to A as routed above. Their reproduction starting points and exact rejected head remain recorded in the initial reviews and `review-B-probes.patch`. A's behavior repairs must keep the new criterion-5 proof. This pass does not claim their outcomes are repaired.

No product inputs or other criterion proofs changed in B's commit, so earlier evidence for those inputs remains retained. No `akrogon verify` or merge suite ran: the destination is `check.fix`, which the check.repair rule sends without a leaf verify. No live operation, paid session or operator-only action occurred.

## check.review after check.fix round 1 — 2026-12-03

Verdict: **ready**.
Prior reviewed base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`.
Prior reviewed head: `2c768438d58479dd2631e75ca59a2cbba55e7561`.
B's proof-only repair: `4c638eb1528418de855dbb0403b5248abadfed01`.
Reviewed repair head: `0289da0d2bf8248ddcde9692dab8d54cb60d9a36`.

Reviewed only the repair since the prior review: B's already-recorded preparation proof and A's `bbc2d66c11` / `0289da0d2b` changes. The branch still contains the same `a565da8da13ad2248cb2fedc4c9f981f94279c8b` base. The check.fix report records no branch refresh, and no new main commits enter this repair range, so no rebased-series range-diff is required. Worktree is clean. No code, tests or plan files changed during this re-check.

### Earlier findings

- **B/F1 closed.** Finalize permits the required stored `NO_REPLACEMENT_CHOSEN` outcome to reprocess and applies the same withdrawal/null-choice/no-live-candidate predicate as verify. A non-withdrawn null choice still follows the existing rejection path. The three criterion-9 modes cover empty candidates, a valid null choice beside a live candidate, and a stored rejection. Kept red output shows both newly required modes rejected before the fix, and kept green output shows all three applied-null modes passing afterward.
- **A/F1 closed.** Both callers scope a grouped drop to its own declared slugs and record those same slugs. The legacy fallback retains the old scan-based reach. The corrected matrix keeps page-02's row and manifest link, and the mixed-fate reproduction verifies that a sibling's valid choice emits its swap repair and later resolves to the fitting URL without `DILUTOR_SWAP_SOURCE_MISSING`. Q2's per-page swap-when-fitting result governs the plan correction. No sibling row is emptied by a grouped drop now.
- **A/F2 = B/F2 closed.** The load-time dropped-URL map and checkPage suppression are gone. The real finalize-first deployed sequence records the drop before verify, which still emits `outbound_link_unplanned`; after the body repair, verify completes cleanly. The original verify-first mode remains covered. The withdrawn-link scan itself was not weakened.
- **A/F3 = B/F3 remains closed.** B's added preparation case is unchanged. The full satellite run includes its empty/all-withdrawn candidate suppression and live-candidate control. Its deliberate-break evidence remains in the check.repair entry above.

No new blocking defect introduced by the repair was found. No Nits are held by B for this re-check and no Nit lesson write is required. A's initial non-blocking N1/N2 did not require a separate repair. No operator action is open.

### Evidence read back

All paths below are under the leaf's `implementation/` folder and were read using `akrogon log`.

- `check fix-c9-red: 1 check-fix-c9-red-1796306008694-277728.log`: empty mode passes; valid-null and stored-reject modes fail on rejected versus applied-null outcomes before the product repair.
- `check fix-e2e-red: 1 check-fix-e2e-red-1796306008110-277402.log`: verify-first mode passes; finalize-first mode fails with `VERIFY_WITHDRAWN_DILUTOR_LINK` before the repair.
- `check fix-c4-red: 1 check-fix-c4-red-1796306007397-179859.log`: corrected sibling-row expectation fails on the original union strip. This is the red reproduction of the scope defect; the later mixed-fate case also covers completion of its swap lane.
- `check fix-scope: 0 check-fix-scope-1796307146055-817720.log`: the mixed-fate swap/drop case passes.
- `check fix-finalize-verify: 0 check-fix-finalize-verify-1796307146648-817897.log`: both verify-first and finalize-first modes actually execute and pass.
- `check fix-finalize-trigger: 0 check-fix-finalize-trigger-1796307147150-818050.log`: all three criterion-9 modes execute and pass.
- `check fix-satellite-full: 0 check-fix-satellite-full-1796306310593-316007.log`: 1011 pass / 0 fail across 42 files, including all repaired cases and B's preparation proof. It starts after the last changes to both resolution scripts and the content test files (latest verify test write 14:57:54, run begins 14:58:00 local). No covered content inputs changed afterward.
- `check fix-network-plan: 1 check-fix-network-plan-1796306375513-320840.log`: the earlier fixture expected finalize to reject a null choice on an already-withdrawn URL. The repaired behavior correctly returned applied-null. This demonstrates the outdated fixture ordering addressed by the trailer below; it is not an unrelated base red.
- `check fix-network-plan-full: 0 check-fix-network-plan-full-1796307123886-472864.log`: 310 pass / 0 fail across 14 files after the latest fixture change (15:01:05), including both previously failing early-record scenarios and the null-record replan test.
- `check fix-typecheck: 0 check-fix-typecheck-1796306383515-327124.log`: hooks typecheck passes. The later exact-head cheap verification also covers the configured compiler checks.
- Required `akrogon verify` receipt is green at `0289da0d2bf8248ddcde9692dab8d54cb60d9a36`; `check-cheap-1796307174540-818643.log` contains its successful cheap run. No merge_checks command was run by this review.

The report's final repair section gives the rejected and repaired heads, records the plan corrections and the kept red/green evidence. Final green runs cover the final test bytes, including the later network-plan fixture correction. No planned suite, case or runner configuration was skipped or disabled. Earlier suite command equivalence remains as recorded in the initial review: the content package paths and complete planning test directory are the same proof scope. The targeted checks actually run the named cases, as their summaries above show.

Read the abandoned `capture-fix-verify-final-38858ba0-080c-4beb-a69b-be8405dcca70-{out,err}.log` pair and its non-blank `cleared-38858ba0-080c-4beb-a69b-be8405dcca70.md`. The capture is an incomplete extra local verify-test run, not a passing receipt. The completed full satellite log already covers those unchanged inputs. No live or paid operation occurred, so this abandoned local diagnostic creates no grant-owned external fixture cleanup requirement.

No fresh test run is needed from this review: the kept current-input proofs answer the original findings, no product changes were made here, and no remaining specific correctness concern requires a rerun.

### Repair Test-Change trailers

The four changed test-directory paths are classified by the installed test-files rule. All trailers added since the prior reviewed head:

```text
0289da0d2b fix(withdrawn-dilutor-drop): check.fix round 1 — per-idea drop scope, no recorded-drop suppression, full finalize trigger
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — criterion 4's run-2 manifest rewrite keeps page-02's link to W and the suppressed-swaps test scopes its strip assertion to page-01: both fixtures encoded the union strip corrected under review-A F1 (cited defect reproduced red in check-fix-c4-red); no criterion weakened
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — seedEarlyRecords lifts the withdrawal around the finalize run and re-records it after: a stored rejection on a withdrawn URL exists in the real walk only when the rejection predates the withdrawal, since a null choice on an already-withdrawn URL drops under the leaf contract (cited defect: finalize rejects the null choice, got applied-null in check-fix-network-plan); the seeded record class and every downstream expectation unchanged

bbc2d66c11 test(withdrawn-dilutor-drop): check.fix round 1 reproductions red-first
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — criterion 4 corrected to the per-idea drop scope (plan note N9): page-02 keeps W in its row, its manifest link and takes no outbound repair; the cited defect is review-A F1, reproduced red in check-fix-c4-red where the union strip empties the sibling row and misdirects its exit. New mixed-fate test reproduces the dead end end to end.
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — the end-to-end drop test parametrizes on finalize first (plan note N10): finalize records the drop, then verify must still emit the removal repair; cited defect review-A/review-B F2, reproduced red in check-fix-e2e-red (finalize-first mode loses the repair).
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts — criterion 9 parametrized over empty, null-choice and stored-reject modes (plan note N11); cited defect review-B F1, reproduced red in check-fix-c9-red where both new modes resolve rejected instead of the applied drop

4c638eb152 test(withdrawn-dilutor-drop): prove candidate-less choice suppression
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts add the missing brief criterion-5 case for empty and all-withdrawn candidate lists, with a usable-candidate control and pending outcomes. No existing expectation changed. Removing the suppression emits both forbidden choice units and turns the new case red.

```

Judgments:

- `4c638eb152`: the new preparation case is the proof-only repair of brief criterion 5. No old expectation changed. The deliberate-break and restored-green evidence was reviewed in B's repair entry and the case passes in A's full suite.
- `bbc2d66c11`: the criterion-4 correction is supported by A/F1's demonstrated sibling-row loss and Q2's per-page fitting-swap contract. The new mixed-fate case uses the existing real-script runner and fixtures. Finalize-first and finalize-trigger additions are reproductions of B/F2 and B/F1, with actual before-fix failures in the logs above. They retain the original verify-first and empty modes.
- `0289da0d2b`, verify test: preserving page-02's run-2 manifest link and narrowing the suppressed-swaps strip assertion follow the corrected per-idea scope. They preserve the still-applicable halt and non-withdrawn behavior, rather than accepting a failed swap or dropping a case.
- `0289da0d2b`, network-plan test: the existing early-record fixture needs both a prior rejection and a later withdrawal. Temporarily excluding OLD_URL from withdrawal while the real finalize seeds the rejection, then recording the withdrawal afterward, restores that real ordering. The applied/rejected record classes and downstream assertions remain unchanged. The old fixture's red output demonstrates its contradiction with the required null-choice drop behavior, and the current full planning run proves the final fixture. No product behavior is widened by this fixture correction.

The current runbook and dilutor-choice unit describe the removal repair and null-choice drop outcomes restored here. No new user-facing workflow or documented command is introduced by this repair. No AREA.md is changed or deleted and no lessons file is in the repair diff.
