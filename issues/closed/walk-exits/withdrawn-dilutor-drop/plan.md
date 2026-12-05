# Implementation Plan: withdrawn-dilutor-drop

## Inputs Read
- Leaf: `brief.md`, `design.md`, `issues/chart/walk-exits/forks/exits.md` (signposts 1a-7a)
- Skill: `/.claude/skills/plan-issue/SKILL.md`
- akrogon (framework): `dist/akrogon/skills/plan-issue/lifecycle-rules.md` `/lesson-rule.md` (release dbd2bc02)
- akrogon (atlas): `/home/ivan/.akrogon/releases/.../skills/chart-issues/assets/standing-design.md`
- Grounding: `docs/reference-index.md`, `learnings/LESSONS.md` (cited below)
- Prior plans read for house style: none needed beyond templates above

## Read First
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (1190-1320, 2704-2920, 2585-2600, 1570-1610)
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (115-310)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (518-600)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (339-418)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (243-260, 1410-1475)
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (44-60)
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (choice validation, `choiceSourceState`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`UpdateIdea`, `IdeaOutcome`, `drainPendingIdeaUrls`)
- `.claude/skills/write-network-link-plan/dilutors.schema.json`
- Tests: `write-satellite-content/test/{predeploy-dilutor-swap,verify-network,finalize-network}.test.ts`, `arch-plan-satellite-network/test/network-plan.test.ts`

## Objective
When a dilutor URL is withdrawn network-wide and no fitting replacement exists, the walk must exit: predeploy opens a refresh idea with an empty candidate list instead of halting `PREDEPLOY_NO_CANDIDATES`; verify's and finalize's resolution passes apply the drop - strip the URL from every `dilutors.json` row carrying it (the row survives empty), from manifest `links` and `placed_dilutor_urls` - record the idea `{status:'applied', slugs, dilutor_url: null}`, and the still-linked pages enter a `links` repair carrying `outbound_link_unplanned: <url>`. Replans read the null record and keep the slot empty. Swaps with fitting candidates and null choices on non-withdrawn URLs stay byte-identical in behavior.

## Contracts And Types
- `IdeaOutcome.applied.dilutor_url` is already `string | null` in `update-cycle.ts:72`; `IdeaOutcomeSlugs` tolerates `null`. No type change needed there.
- `DilutorSwap.dilutor_url` (link-allocator.ts:339) is `string` today and `applyDilutorSwaps` halts `DILUTOR_SWAP_SOURCE_MISSING` when neither URL is present. The design's verbatim block says a null `dilutor_url` strips `replace_url` wherever it appears, and absent `replace_url` with absent `dilutor_url` is a no-op. `collectSwaps` must emit null-URL records, so this type widens to `string | null` and the apply pass gains a null arm.
- `dilutors.schema.json` per-page `dilutors` is `minItems: 1` today; a dropped page keeps its row with zero entries, so `minItems` drops to 0. `write-network-link-plan/SKILL.md` line 37 and the test-helper comments at `finalize-network.test.ts:264`/`verify-network.test.ts` `writeDilutors` restate the old rule and move with it.
- Ledger write pattern: verify's apply pass writes one `updateNetworkLedger` call for resolutions plus one for findings; finalize resolves through one `updateNetworkLedger` per site plus the shared outcomes write. Drops ride the same calls - no new write shapes (lesson: validate ledger writes against real corrupted shapes).
- The `PREDEPLOY_NO_CANDIDATES` halt code disappears entirely (per-URL exhaustion stops being a halt anywhere in the swap opener). `REBALANCE_NO_CANDIDATES` and `REBALANCE_SAME_CANDIDATES` stay for their non-withdrawn overlap lanes.

## Structure

### U1 - dilutor-opener.ts: empty candidates are a selection result, not a refusal
1. `selectSwapCandidates` (`dilutor-opener.ts:96-191`): stop reporting per-URL exhaustion as a halt input. Keep the `exhausted` collection as today (the rebalance caller still consumes it), but where a group's URL is withdrawn the empty bucket is a valid outcome: the group is planned with `candidates: []`.
2. `repeatsRejectedCandidates` (`dilutor-opener.ts:583-597`): accept an optional `withdrawn: ReadonlySet<string>` param; return false when `idea.replace_url` is withdrawn. Design B Y4: the identical-candidates refusal must not refuse ideas for a withdrawn URL.
3. Mutable re-share rewrite (`dilutor-opener.ts` `recordSwapIdeas`): when the re-selection is empty, rewrite the idea's `candidate_urls` to `[]` in place like any other mutable rewrite, and mark the pair replanned regardless (`replannedPairs` moved ahead of the no-change check so an in-place no-op drain is not misreported as unreplanned).
4. Non-mutable (`fixed`/`cadence`) pending ideas are already drained empty by `drainPendingIdeaUrls` inside `recordSwapIdeas` when withdrawal happens before their re-share turn; that behavior stands - a drained-empty pending idea persists with `candidate_urls: []` instead of halting the run.
5. `singleBlockers` (`:819-848`) and the cross-site `REBALANCE_IDEA_CONFLICT` logic are untouched.

### U2 - verify-network.ts `applyDilutorResolutions`: the drop arm
1. After the existing per-cycle-site walk, before computing `pages`/`placed` in the `outputs` flatMap: for each open-cycle-site `dilutor_refresh` whose `replace_url` is in `withdrawn`, decide drop vs swap. Drop when there is no valid non-null choice for a non-withdrawn URL - covering the three input shapes: pending with no valid choice yet (empty candidate list, empty `judged_sources`, or no choice file), pending whose choice file is invalid, and `rejected` with reason `NO_REPLACEMENT_CHOSEN`. Swap exactly as today when a valid non-null choice exists for a non-withdrawn URL (criterion 7). Tainted lists (a non-withdrawn candidate remains) fall through unchanged - the normal swap/stale machinery still owns them.
2. The drop arm: remove `replace_url` from every `dilutors.json` page row carrying it (row survives with `dilutors: []`), remove matching manifest `links` entries and `placed_dilutor_urls` rows, record `outcome {status:'applied', slugs, dilutor_url: null}` where `slugs` is the union of `idea.slugs ?? []` and the slugs whose rows actually carried the URL. Pending-carryover rows in `applied` keep `(key, null)`; `null` is never written there.
3. Non-dropped resolutions are unchanged: swaps, `SOURCE_MISSING`, `NO_REPLACEMENT_CHOSEN` for non-withdrawn, `dilutor_choice_stale` finding emission.
4. After the drop, the still-linked bodies trip `assertPageLinks` through the existing `runReviewPageChecks`/`assertClaimBindings` path (`checkPage` already collects `linksBroken`), producing `outbound_link_unplanned: <url>` in the page's `links` repair - no new finding kind (decision 1a/3a: the existing repair lane owns it). The `WITHDRAWN_DILUTOR_LINK` halt is untouched: it still fires for uncovered withdrawn links, still exempts pages a fresh repair covers. Legacy single-source ideas (`slugs` absent): fallback scan stays, and drop rows scope to the pages the scan finds.

### U3 - finalize-network.ts `resolveCycleSite`: same drop before manifest construction
1. Move the dilutor resolution ahead of manifest/`placed` construction for the site: drops (same trigger as verify: `replace_url` withdrawn + no valid non-null choice for a non-withdrawn URL, pending-no-valid-choice or `rejected NO_REPLACEMENT_CHOSEN`) mutate the in-memory dilutors doc first; then `manifestEntry` and `placed_dilutor_urls` are built from the post-drop doc; then `applyDilutorSwaps` runs for the file write.
2. Drops and swaps are both expressed as `DilutorSwap` entries in the outcome's `swaps` list - drops with `dilutor_url: null` - so `dilutors.json` receives one `applyDilutorSwaps` pass and the write list carries the `applied`-null outcome through `resolveCycleSite`'s existing outcome recording.
3. Non-withdrawn behavior byte-identical: valid choice swaps, null choice rejects `NO_REPLACEMENT_CHOSEN`, invalid choice stays pending, `judged_sources` scoping of swaps unchanged (drops alone scope to every row carrying the URL, since the withdrawal is network-wide and permanent - this is what keeps the rebalanced-overlap cap measure honest).
4. AC6.3/AC6.4/AC6.5 tests pin the non-withdrawn paths; they must not change except where the schema/helper comment moves.

### U4 - replan consumers: link-allocator.ts `applyDilutorSwaps` + network-plan.ts `collectSwaps`
1. `link-allocator.ts`: widen `DilutorSwap.dilutor_url` to `string | null`; in `applyDilutorSwaps`, a null `dilutor_url` strips `replace_url` wherever it appears (drop-in-place, row survives); `replace_url` absent on the page + `dilutor_url` null or absent is a no-op - `DILUTOR_SWAP_SOURCE_MISSING` keeps firing only when a non-null replacement is named and neither URL is present.
2. `network-plan.ts` `collectSwaps` (`:243-260`): stop skipping `dilutor_url === null`; emit the null-URL record so `applyDilutorSwaps` strips the withdrawn URL from both preserved update-path dilutors and fresh-path cycle-free re-derivation, and so `checkDrift`'s unrecorded-url normalization (`:1440-1473`) treats the removal as recorded - no `PLAN_DRIFT`. Design B Y2 proof: since update-path drawn pages never reallocate (preserved verbatim) and fresh-path eligibility already filters withdrawn URLs (`:1539-1545`), the emptied slot cannot refill; the fixture test proves it with other eligible URLs still in the pool.
3. Appended cycle pages (`allocateDilutors` per appended page) are unaffected: they draw only non-withdrawn eligible URLs.

### U5 - prepare-briefs.ts: empty means no unit
In the dilutor-choice emission block (`:518-600`): a `dilutor_refresh` idea whose `candidate_urls` holds no non-withdrawn URL after `drainPendingIdeaUrls` emits no `dilutor_choice` unit and no refusal - the resolution lanes (verify/finalize) own the drop. The existing length-mismatch and `dilutor_url`-not-in-candidates refusals stay for non-empty ideas. `choiceSourceState`/`staleChoice`/`invalidChoice` are untouched - they only matter once a non-empty list exists.

### U6 - predeploy-dilutor-swap.ts: record-and-exit instead of halt
1. In `run`: for each group, compute `candidates = byIndex.get(group.failedUrl) ?? []` exactly as today. When `candidates.length === 0`: record one idea per group with `candidate_urls: []` (or rewrite/reuse per U1), `continue` - no `exhaustedEntries` accumulation. The `REBALANCE_NO_CANDIDATES`/`PREDEPLOY_NO_CANDIDATES` halt block is deleted along with the `exhausted` accumulation; the `exhausted` variable and pass1/pass2 selection stay for capacity metadata the rebalance caller needs.
2. Pass `withdrawn` into `recordSwapIdeas` so `repeatsRejectedCandidates` exempts withdrawn URLs.
3. `REBALANCE_SAME_CANDIDATES` keeps firing for non-withdrawn repeats.

### U7 - rebalance-dilutors.ts: stays a halt for overlap exhaustion
`collectRejecting` keeps halting `REBALANCE_NO_CANDIDATES` for its overlap lane - the design scopes the inversion to withdrawal. One integration adjustment only if the shared `selectSwapCandidates` signature changes; otherwise this file is untouched. (Signpost 4a/boundary: rebalance exhaustion is not a withdrawal-with-no-replacement case.)

### U8 - dilutors.schema.json + doc moves
- `dilutors.schema.json`: per-page `dilutors` `minItems: 1` -> `0`; adjust the header comment.
- `write-network-link-plan/SKILL.md` line 37: restate - a listed page may carry zero entries after a withdrawal drop.
- `write-satellite-content/runbook.md` dilutor-update paragraph and `predeploy-dilutor-swap.ts` header comment: the no-fitting-candidate outcome is an empty-candidate idea plus the drop lane, not a halt. Keep every pinned phrase the docs test at `predeploy-dilutor-swap.test.ts:2189` asserts.
- `subroutines/units/dilutor-choice.md`: one line - a null choice on a withdrawn `replace_url` records the drop (link removed), not `NO_REPLACEMENT_CHOSEN`.

### U9 - verify-network.ts + finalize-network.ts done-criteria rewrites (tests)
The withdrawn-halt describe (verify) and the predeploy/finalize suites carry the pre-change behavior as done-criteria of the old leaf; each failing assertion is rewritten against the new contract in the same test files, per standing design (tests prove the criteria, no vanity coverage):
- `verify-network.test.ts` criterion 1 (`:7116`): uncovered withdrawn link still halts - unchanged.
- criterion 2 (`:7211`): pending-idea exemption - unchanged except the repair-arm shapes gain the outbound repair.
- criterion 3 (`:7253`): `rejected NO_REPLACEMENT_CHOSEN` on a withdrawn URL in an open cycle now resolves as the drop: rewrite to expect the applied-null outcome, rows emptied, and `outbound_link_unplanned` repairs.
- criterion 4 (`:7281`): the `idea-empty` arm now expects the drop + repair, no halt; the `idea-tainted` arm still falls through to the halt; the `idea-selw` arm (valid choice for a withdrawn replacement) still halts - the choice is invalid by construction, no drop trigger.
- criterion 5 (`:7440`): unchanged - one group's coverage never spills to siblings.
- AC3.2-style repair assertions gain the multi-item shape (noun items plus `outbound_link_unplanned` in one `links` unit).

### U10 - predeploy suite rewrites
- `:401` criterion 2 becomes: empty candidate set on a withdrawn URL writes the withdrawal plus one idea with `candidate_urls: []` and exits 0; rerun idempotence (the covering idea suppresses duplicates).
- `:818` criterion 4 becomes: withdrawn-only exhaustion records empty-candidate ideas for each group and exits 0.
- `:913` stale-pending-exhausted: the re-share that empties out rewrites the mutable idea to `[]` and exits 0.
- `:1777` rejected-then-withdrawn: no `REBALANCE_SAME_CANDIDATES` halt; a fresh idea opens.
- `:1925` cadence drained-empty-unreplanned: unchanged - cadence ideas are never rewritten in place; the drain already persists `[]` and the unreplanned report stands.
- Cycle-free/dry-run/attestation dedup cases: unchanged behavior, verify they still pass.

## Implementation Notes
- 2026-12-03: Add the brief criterion-5 proof missing from the test plan: existing prepare-briefs runner and fixtures must show empty/all-withdrawn candidates emit no dilutor_choice unit and keep the idea pending, beside a live-candidate control, with a deliberate suppression break turning the added case red.
- The drop trigger is deliberately a property of the ledger state (withdrawn + no valid non-null choice for a non-withdrawn URL), not of the candidate list length: tainted mixed lists keep the normal swap machinery alive, and a valid null choice on a withdrawn URL drops by the same arm as a missing choice (Q2 resolution: the brief's criteria name the empty-judged_sources and invalid-choice inputs explicitly and never distinguish "declined" once the URL is withdrawn).
- Recorded drops are idempotent by construction: a second verify/finalize run sees `applied` + null and skips resolution; `applyDilutorSwaps` no-ops when `replace_url` is absent and the replacement is null. The never-deployed fresh replan drops pre-first-deploy cycles but keeps `withdrawn_dilutors`, and eligibility filtering keeps the URL out of the redraw - matching the lifecycle note that a drop record on a never-deployed network need not survive the fresh route.
- `updateFindings`'s `applied`-with-null guard (`verify-network.ts:1583`) already skips the URL line; no change needed there beyond confirming.
- Do not relax the `VERIFY_WITHDRAWN_DILUTOR_LINK` halt: a page whose dropped link is never repaired still halts once the repair settles - that is the walk's enforcement that the body stops citing the withdrawn URL. Criterion 2 of the brief requires exactly this sequence: drop + repair emission in one run, clean pass after the repair executes.
- Fixture-test helper `writeDilutors` in both content test files filters empty rows (`finalize-network.test.ts:266-268`); after the schema change the filter must keep empty rows so tests can seed post-drop state.
- In `finalize-network.ts`, `resolveCycleSite` currently sits after `manifestEntry` construction inside the `outputs` flatMap; reordering outcome resolution ahead of manifest construction is local to that flatMap - swap write ordering (`dilutors.json` written in the same flush) is unchanged.

## Test Plan
- `verify-network.test.ts`: brief criteria 2, 3, 4 - one content-verify run on a never-deployed site applies the drop (rows emptied but present, manifest/placed stripped, ledger `{applied, slugs, null}`), emits the `links` repair carrying `outbound_link_unplanned`, never halts; the post-repair pass verifies clean with one dilutor fewer; a stored rejected/`NO_REPLACEMENT_CHOSEN` converts on the withdrawn lane.
- `finalize-network.test.ts`: brief criterion 3 - finalize applies the drop before building manifest and `placed_dilutor_urls`; an empty row never regains the URL; non-withdrawn AC6.3/6.4/6.5 unchanged.
- `predeploy-dilutor-swap.test.ts`: brief criterion 1 across the exhaustion stages (already-linked, cap, reserved-elsewhere, blocked-by-another-idea) using the existing fixture builders at `:113`/`:439`/`:534`/`:560`; drained-to-none pending idea case.
- `network-plan.test.ts`: brief criterion 6 fixture - seed a swap + drop cycle via finalize (`seedEarlyRecords`-style), publish snapshot, withdraw with no replacement, run the update replan: the dropped page's slot stays empty though other eligible URLs remain in the pool, no `PLAN_DRIFT`, no `DILUTOR_SWAP_SOURCE_MISSING`.
- `dilutor-opener-select.test.ts`: selector-level proof that a withdrawn URL's empty bucket yields a planned empty-candidate group.
- Docs test at `:2189` must still pass after the runbook/header edits.
- Commands: `cd /home/ivan/.akrogon/worktrees/framework/withdrawn-dilutor-drop && akrogon run-check --test satellite-content` and `akrogon run-check --test satellite-network-plan` per unit; cheap merge gate `akrogon run-check --check cheap`.

## Wave Structure

### Wave 1
| Unit | Description | Owned paths | Dependencies | Test Command |
|------|-------------|-------------|--------------|--------------|
| U1 | dilutor-opener empty-candidate selection, withdrawn exemption, mutable empty rewrite | `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`, `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` | - | `akrogon run-check --test satellite-content` |
| U4 | null-swap semantics in applyDilutorSwaps + collectSwaps + PLAN_DRIFT normalization | `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | - | `akrogon run-check --test satellite-network-plan` |

### Wave 2
| Unit | Description | Owned paths | Dependencies | Test Command |
|------|-------------|-------------|--------------|--------------|
| U2 | verify drop arm + done-criteria rewrites in the verify suite | `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/test/verify-network.test.ts` | U1, U4 | `akrogon run-check --test satellite-content` |
| U3+U5+U8 | finalize drop arm, prepare-briefs no-unit emission, schema + doc moves (one lane: all in the finalize/prep emission chain) | `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `.claude/skills/write-network-link-plan/dilutors.schema.json`, `.claude/skills/write-network-link-plan/SKILL.md`, `.claude/skills/write-satellite-content/test/finalize-network.test.ts`, `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` | U4 | `akrogon run-check --test satellite-content` |

### Wave 3
| Unit | Description | Owned paths | Dependencies | Test Command |
|------|-------------|-------------|--------------|--------------|
| U6+U7+U10 | predeploy inversion, rebalance boundary confirmation, runbook/header/subroutine docs, predeploy suite rewrites | `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts`, `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`, `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | U1, U2 | `akrogon run-check --test satellite-content` |

## Risks
- The drop trigger spans several input shapes (empty list, empty judged_sources, invalid choice, rejected prior); a lane that implements only the empty-list shape fails brief criterion 4's matrix. Mitigation: the trigger is stated once as a predicate in both resolution lanes, and the criterion-4 test matrix exercises each shape.
- `rebalance-dilutors.ts` shares the selector; an accidental inversion of its overlap halt would violate the leaf boundary. U7 exists to pin the unchanged behavior with its existing suite.
- Empty `dilutors` rows interact with dilutor-count checks elsewhere (e.g., brief emission `dilutor_link_count`, rebalance overlap measurement). The empty row is the design's explicit choice; any consumer that assumed non-empty rows surfaces in the cheap suite, which is the evidence the assumption existed.
- The finalize reordering (resolution before manifest construction) shifts bytes for drop cases only; AC6.3's byte-stability assertions pin the non-drop path.

## Done-Criteria Coverage
1. Empty selection at every stage records the withdrawal and opens/keeps an empty-candidate idea, exit without `PREDEPLOY_NO_CANDIDATES` - U1, U6, U10.
2. One content-verify run on a never-deployed site performs the drop, emits the links repair, records `applied`+null, no halt - U2, U9.
3. Post-repair pass verifies with one dilutor fewer; finalize never restores the URL - U2, U3, U8.
4. Stored rejected/`NO_REPLACEMENT_CHOSEN` converts to the drop in an open cycle; in a non-open cycle the predeploy rerun opens a fresh idea because `REBALANCE_SAME_CANDIDATES` exempts withdrawn URLs - U1, U2, U6.
5. Null-choice handling for non-withdrawn URLs unchanged - pinned by unmodified AC6.4 and verify rejection tests.
6. Replan applies the recorded drop as removal, allocates no replacement, never halts `DILUTOR_SWAP_SOURCE_MISSING` or `PLAN_DRIFT` - U4 with the fixture proof.
7. Withdrawn URL with a fitting candidate still swaps - pinned by the unmodified happy-path suites.
8. A mutable pending idea whose candidates drain to none is rewritten with the empty list - U1, U10.
9. Finalize drops before manifest/`placed_dilutor_urls` construction - U3.
10. Replace-stage and post-repair verification treat the applied-null record as complete - U2 plus `updateFindings` null guard.

## Test Infrastructure Uses
- Existing: in-process runners (`run-in-process.ts` in both suites), fixture builders `linkingSite`/`peerShell`/`writeWeaveManifest`/`groupSite`/`writeWithdrawn`/`ledgerOutcome`/`carrierRows` in `verify-network.test.ts`, `seedExpect`/`writeLinkPlan`/`writeChoice`/`writeLedger`/`ledgerWithdrawn` in `predeploy-dilutor-swap.test.ts`, `cycleSite`/`pendingIdea`/`dilutorIdea` in `finalize-network.test.ts`, `setupNetwork`/`pushCycle`/`publishSnapshot` in `network-plan.test.ts`. Cheap static tier: `bun run framework:verify:cheap`.
- New: none - no new test machinery; the criterion-6 replan proof composes existing helpers (design anti-pattern: no leaf builds machinery to prove itself).
- Skipped and why: none. Behavior-critical gaps: none after the rewrite of the inverted assertions - the rewrite is the point of the leaf (the old criteria tested the halt the brief removes).

## Implementation notes (2026-12-03)

Implementation-only constraints and refinements found while reading the code at implement time; no locked decision changed.

- N1. Wave merge: plan waves 2 and 3 collapse into one wave of three workers (U2 ‖ U3+U5+U8 ‖ U6+U7+U10). U6's only code dependency is U1 (the shared opener lib); the recorded U2 dependency was test-ordering caution, not a code dependency, and all owned paths stay disjoint. Refines the plan's wave table, not any criterion.
- N2. Selector mechanics: `selectSwapCandidates`' pool is already withdrawal-free (eligibility is subtraction-filtered in `loadSwapContext`), so exhaustion of a withdrawn-`replace_url` idea is always the no-fitting-replacement case. The selector must still emit `lists`/`byIndex` for covered ideas when other ideas exhaust (today pass 2 and the lists write are skipped entirely when `exhausted` is non-empty); otherwise a withdrawn-empty group would strip the lists of healthy groups in the same run. Rebalance is unaffected: it consumes nothing when `exhausted` is non-empty.
- N3. Non-withdrawn exhaustion keeps the halt: `PREDEPLOY_NO_CANDIDATES` survives only for exhausted ideas whose `replace_url` is not withdrawn (reachable for mutable re-shares of rebalance-opened ideas) and for drained-empty `unreplanned` entries whose `replace_url` is not withdrawn. The plan's "the halt code disappears entirely" is corrected to this scope; the brief never asks for non-withdrawn exhaustion to change.
- N4. Drop trigger refined against real shapes: a `dilutor_refresh` with withdrawn `replace_url` drops when (a) a valid null choice exists, or (b) no valid choice for a non-withdrawn URL exists AND no candidate in the list is non-withdrawn (covers empty lists, all-withdrawn lists, invalid files including withdrawn-URL picks and empty `judged_sources`), or (c) the stored outcome is `rejected`/`NO_REPLACEMENT_CHOSEN`. A valid choice selecting a withdrawn URL is structurally valid, so case (b) keys on the replacement URL's withdrawal, not file validity alone. Mixed lists (any live candidate) stay on the normal swap path; valid choices for non-withdrawn URLs swap.
- N5. Rebalance-opened mutable ideas are the only non-withdrawn exhaustion source in predeploy: their drained-empty rescue moves `replannedPairs` marking ahead of the no-change check as planned; unchanged for ideas whose rewrite actually differs.
- N6. Y2 fixture path confirmed: update replans never re-allocate drawn-page dilutors (`network-plan.ts:1286` populates `eligibility` only when `!updateRun`; update sites fall to `preservedDilutors` verbatim). The refill hazard exists only on the fresh never-deployed route, where the cycle drop removes the records by design. The criterion-6 proof therefore runs on a live update replan: preserved file + null-record strip + no reallocation means the slot stays empty.
- N7. `parseDilutors` validation in the replan write path makes the schema `minItems` relaxation load-bearing, not cosmetic: a stripped empty row is written through the same parse the fresh path uses.
- N8. `assertClaimBindings`/`assertPageLinks` covers every page kind in verify (review kinds via `runReviewPageChecks`, the rest directly), so the `outbound_link_unplanned` repair lane needs no new wiring for any page kind.

## Implementation notes (2026-12-03, check.fix round 1)

Corrections from the initial reviews (review-A F1/F2, review-B F1/F2). The brief and locked design are unchanged; the plan's own wrong lines are corrected.

- N9 (corrects U2.2/U3.3 union scope): the drop's strip scope is the dropping idea's OWN pages — its `slugs` (sorted, deduped) or, for legacy slug-less ideas, the body scan of manifest pages linking `replace_url`. The outcome `slugs` is that same scope. Rows, manifest links and `placed_dilutor_urls` entries outside the scope are untouched. Reason: the union strip emptied rows and manifest entries of pages owned by sibling ideas for the same URL, which (a) emitted `outbound_link_unplanned` removal repairs on pages whose correct exit is the fitting swap, racing the choice unit, and (b) dead-ended the sibling swap in `DILUTOR_SWAP_SOURCE_MISSING` once its row was stripped — review-A F1. Q2's per-page result ("a page reaches a swap when a non-withdrawn candidate fits") governs scope. Executable check: `akrogon run-check --name fix-scope -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "mixed-fate"` — a dropping idea and a mixed sibling idea for the same URL on one site must leave the sibling's row, manifest link and stale-choice lane intact.
- N10 (corrects the verify drop wiring): no load-time suppression of `outbound_link_unplanned` — `droppedAtLoadBySite` and the `checkPage` guard are removed. A recorded drop is a planning record, never evidence the body stopped linking; a still-linking dropped page emits the removal repair on every verify run until the link is gone, which keeps the walk in the repair lane and out of the halt (the halt covers only links with no actionable exit). The `WITHDRAWN_DILUTOR_LINK` scan and its coverage semantics are otherwise unchanged. Executable check: `akrogon run-check --name fix-finalize-verify -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "finalize then verify"` — finalize records the drop first, then verify must emit the removal repair and never halt (brief criterion 9).
- N11 (corrects U3's finalize trigger): finalize's drop arm uses the same predicate as verify: withdrawn `replace_url` AND (valid null choice OR no valid choice for a non-withdrawn URL with no live candidate in the list OR stored `rejected`/`NO_REPLACEMENT_CHOSEN`). The candidate-composition gate alone was wrong twice: a valid null choice on a withdrawn URL drops regardless of live candidates (the design's second correction), and a stored rejection reprocesses into the drop (criterion 4's open-cycle arm). Executable check: `akrogon run-check --name fix-finalize-trigger -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "criterion 9"` — the parametrized null-choice and stored-reject modes must pass beside the empty-candidate mode.
- N12. Consequence for the criterion-4 verify test matrix: with N9+N10 the mixed sibling's page is covered by its actionable `dilutor_choice_stale` unit rather than halted, and a dropped-but-unrepaired page never halts (its repair is always actionable). The pre-leaf halt expectations for those pages are corrected with that cited behavior change; the halt keeps firing only for links with no exit (no-idea-yet pages, legacy applied-to-withdrawn links before their predeploy rerun, read-only peers).

## No Questions
Open-candidate handling for a non-withdrawn URL is unchanged: empty candidate lists only arise for withdrawn URLs, and tainted mixed lists keep the normal stale-choice path - both pinned by design signposts and existing tests. Nothing blocks implementation.
