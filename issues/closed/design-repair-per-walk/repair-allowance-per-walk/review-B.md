# Slot B review

- Verdict **fix**.
- Reviewed base `18b8df3f7c49952ba2dadf35af40d4cafb001d47`, head `398e8c0df50910c4bccfff863ab06320d09abf3f`, and tracked target `origin/main` at `3221bf37affe669b2af758315a76a9d81c9b6dfc`.

## Fixes

### F1. Rendered review can send the repair to a peer that design prep skips

A single-site `/satellite-republish` opens a cycle containing only the named site (`republish.ts:159–167`). Verify reads every configured site's review and includes every packaged site in `mergeSites` (`verify-rendered-review.ts:907–917,1038–1041,1149–1168`). Variety review keeps the producer's pair order (`satellite-review-records.ts:1326,1396–1402`). The checked-in homepage-chain negative verdict puts `site-2` ahead of `site-1` in its same-design pair, and the checked-in packages supply both the unused and already-spent package shapes.

With only `site-1` open and eligible again through the walk, and `site-2` outside the cycle with `repairs_used: 0`, `pair.sites.find(holdsAllowance)` picks `site-2` (`verify-rendered-review.ts:789–802`). The fixture-backed diagnostic returned `affected: [site-1]`, `requests: [site-2]`, and `blocked: []`. The published request and envelope entry hold the review gate, while ordinary review-request routing is after design prep's affected-site check (`design-prep.ts:145–150,747–775`). The reopened site receives no repair request. This breaks the criterion 4 route and D5's reason for per-site walk scoping. The locked tests put the open holder first and give the outside peer a spent count. Cover the reachable outside-peer-first case and preserve the cycle-free routing contract. Update the active `rendered-review-verify.md:55` routing text with the repair. Its unconditional spent-member rule also contradicts the passing O4.1 case where a reopened member can take the request beside a same-cycle spender. [Routing diagnostic](implementation/check-review-b-routing-1796126663064-2135043.log)

### F2. Design prep rewrites an old blocked row while handing out the new-walk repair

The #951 report left a blocked row for the live site's current design revision. `writeBlockedRows` reads the existing file and rewrites the merged rows even when the new walk contributes no additions (`design-prep.ts:218–224,1062`). The CLI diagnostic ran prep to produce the original blocked row at revision 2, opened a single-site cycle with `openUpdateCycle`, and reran prep. The rerun emitted `site-1.json` stamped `republish-review` and reported `blocked: []` in the prep summary. The persisted blocked file still contained the original `site-1` row, including its original timestamp. No external operation was used.

This fails C1 and K1.2's blocked-file result for an existing #951 network. The current operator runbook identifies a site's presence in that file as an exhausted repair and directs the operator to redesign (`runbook.md:75`). A historical row stays out of the verify envelope as N1 describes, but the prep artifact still advertises the eligible site as blocked. Cover an existing row at the current revision when proving C1. [#951 intake](../../../seeds/951-live-satellite-site-cannot-get-an.md) · [CLI diagnostic](implementation/check-review-b-blocked-carry-1796126753302-2141011.log)

### F3. A cycle-free pair now adds a blocked row for its pooled peer

Mixed pooled and packaged builds are supported by the `package-era-gates` brief criterion 2. Verify's pair lattice covers all configured sites, while its map includes only the packages (`verify-rendered-review.ts:1038–1041,1071–1075,1149–1168`). For a same-design pair between a pooled site and a packaged site with a spent count, base `18b8df3f7c` blocks the packaged member alone by iterating the `repaired` list (`verify-rendered-review.ts:763–770` on base). Head iterates both pair members at lines 782–786 and emits a second row with revision 0 for the pooled member. The diagnostic returned `blocked: [[site-2,0],[site-1,2]]` with no open cycle and no requests.

The extra row becomes an additional `design-blocked` envelope item and operator disposition on a site with no package to repair (`verify-rendered-review.ts:1194–1203`). This contradicts the implementation note preserving base routing for every no-cycle shape. K4.2's tests cover a pooled peer beside a holder and two pooled peers, so they miss this mixed spent case. Keep the existing cycle-free behavior while satisfying C4's new packaged-peer case. [Routing diagnostic](implementation/check-review-b-routing-1796126663064-2135043.log)

## Verification

- `akrogon verify` receipt `8261ffa6-5457-4d6c-a6fa-f66e32d2e265` matches the reviewed head and base. Setup and `cheap` both exited 0. [Required check](implementation/check-cheap-1796126414171-1759129.log)
- Read the current-head proof logs for prep (90 green), routing (32), hash and parse (48), save check (55), spec gate (21), context delivery (7), the allowance truth table (8) and the look-alike fixture (6). The full-file prep, routing, hash, save and truth-table invocations include the planned filtered cases under the same Bun runner. All seven test paths remained at their planning commit. No runner configuration, lockfile, suite membership, filter or skip changed. The rule-copy grep ran with zero hits and both readers delegate to the shared function.
- Planning logs show the original C1 case red, the three new C4 routes red, both C6 cases red, both C7 refusals red and the new spec key refused by the old gate. The B1, B2, B4 and B6–B8 breaks failed the intended test behavior. B3 stayed green because the affected-site filter and last-cycle lookup agree for the scenario exercised. B5 broke per-member reads at the function boundary and failed O4.4. That result covers the planned function cases. The new F1 scenario remains absent from those cases.
- C5 and C8 also pass by inspection. The readers contain no separate count comparison. Both worker subroutines copy the top-level stamp, the unit example includes it, and the new rule text appears once in `site-design.ts` through the existing context delivery. D7 reads the destination spec and aligns the raw copied manifest. The design exclusions remain intact. No `AREA.md`, index or lesson file changed. The indexed fixture and affected skill pages resolve. The two documented behavior mismatches are in F1 and F2.
- The only review runs were free local diagnostics with throwaway fixtures. The existing verify receipt was reused. No paid sessions or grants applied.

## Test-Change trailers

All seven trailers in `origin/main..HEAD` come from `746f75b732`. The exact trailer block follows.

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts adds the 'design-prep per-walk repair allowance' describe (7 cases: re-serve in a new walk stamped with the open cycle id; same-cycle stamp still blocks; no-ledger and empty-ledger count-only; rebind carries the manifest values; create/redesign stamp null) and extends FixtureSite with repairCycleId; no existing expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts adds the 'design repair routing across walks' describe (5 cases over mergeVarietyFindings with per-member stamp and open cycle); no existing expectation changed
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts adds the 'repair_cycle_id parse and hash' describe (parse acceptance/refusal; pinned pre-leaf digest stability across stamp values and key positions, async and sync); no existing expectation changed
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts adds the nested 'spec agreement' describe (6 cases: mismatch refusals, agreement, revision and key stand-downs); no existing expectation changed
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts adds repair_cycle_id: null to VALID_SPEC so fixture specs mirror the emitted shape; no other expectation changed
Test-Change: .claude/skills/_shared/libraries/homepage-design.test.ts adds the holdsDesignRepairAllowance truth-table case; no existing expectation changed
Test-Change: .claude/workflow/scripts/test/lib-homepage-lookalike.test.ts adds 3 spec-alignment cases and the destSpec helper, and repairs the fixture licence file to fonts/licence.txt because parseFont now requires a fonts/-relative licence_path (the file was red at base for it); no unrelated expectation changed
```

- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` adds cases from #951 and brief C1–C3. Its fixture extension allows the existing absent-stamp shape. Existing assertions remain intact. F2 identifies the missing previously blocked case.
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` adds C4 and plan O4.1–O4.5 coverage. The existing cases remain intact. F1 and F3 identify missing reachable inputs.
- `.claude/skills/_shared/libraries/site-design.test.ts` adds C6's unstamped base digest and sync/async stamp invariance, plus the optional-field parse contract in D2. Existing assertions remain intact.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` adds the C7 CLI cases under the shared fixture and validates the named violation. Existing assertions remain intact.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` updates `VALID_SPEC` to the required emitted field from D4 and C8. The base log shows that only the newly emitted key makes that shape fail. The old assertions remain intact.
- `.claude/skills/_shared/libraries/homepage-design.test.ts` adds the D1 truth table and leaves the existing assertions intact.
- `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` adds D7's destination-spec cases. The existing licence fixture edit follows `parseFont`'s current `fonts/`-relative path contract (`site-design.ts:312–321`). Moving the licence file and its expected relative path together preserves the byte-copy assertion. The direct planned run includes the older cases.

## 2026-12-01 check.repair

Both initial reviews cover `398e8c0df50910c4bccfff863ab06320d09abf3f`. The branch now ends at `270edb009ee89c0509d23ef333dd28aa9a3da7d4`. No operator action is open.

### Repaired by B

Slot A F1, the incorrect routing sentence in rendered-review verify step 5, is corrected in commit `270edb009e`.

- Before — “A pair involving a site that already spent its repair blocks that repaired site instead of moving the repair to its peer.”
- After — “A packaged member with a spent allowance blocks the pair unless another member's open update cycle renewed its allowance. A renewed member can take the request for that pair.”

The new sentence matches the pinned C4 outcomes for a reopened holder beside a same-cycle spender and a count-only holder beside a same-cycle spender. Confirmed by the existing routing proof and the doc-only diff. The planned proof inputs are unchanged. [Routing proof](implementation/check-proof-vrr-1796126167153-1701009.log)

### Handed to A

- **Slot B F1** — Route a single-site walk's request to the open, eligible site when the unused outside peer is listed first. This needs a product change and a red-first regression case. The existing peer cases put the open holder first and give the outside peer a spent count. Align step 5's recipient wording with the repaired selection.
- **Slot B F2** — Stop presenting the previously blocked site as blocked once prep emits its new-walk repair. This needs a product change and a red-first CLI case with an existing row. The original C1 fixture starts with an empty blocked file.
- **Slot B F3** — Restore cycle-free routing for a pooled peer beside a spent packaged member. This needs a product change and a red-first mixed-pair case. The pooled cases cover two pooled peers or a packaged holder.

## 2026-12-01 re-check after check.fix, round 1

Verdict **fix** on base `3221bf37affe669b2af758315a76a9d81c9b6dfc` and head `27c224c9c5907f1147f66df6ccf64b33b46c1060`.

### Prior findings

- **F1 remains open.** The new first-pick preference fixes the original two-site case. The merge still folds a pair into any existing member request before applying that preference (`verify-rendered-review.ts:789–801`). In a single-site republish of site-3, an outside-only pair [site-1, site-2] can assign a request to unused site-1. The next pair [site-1, site-3] then folds into site-1 even though site-3 holds its renewed allowance. This ordering comes from the full-site lattice (`satellite-review-records.ts:1464–1481,1678–1696`). A live network with older findings without design keys can get fresh verdicts for both pairs, since review prep lists them for judgment (`prepare-rendered-review.ts:374–444,770–791`). The diagnostic used the real parser and full lattice and returned both pairs on site-1, with only site-3 open. Prep skips the resulting outside request and the gate still holds. Apply the C4/D5 recipient rule to folding as well as first selection, and keep step 5's recipient wording aligned. [Routing diagnostic](implementation/check-review-b-round1-edges-1796127838439-2688222.log)
- **F2's original case passes.** Commit `668058d58f` removes the pre-launch block when prep emits the ordinary repair in the new walk. The broader deletion adds F4 below.
- **F3 is fixed.** Commit `27c224c9c5` writes rows only for the packaged non-holders in the spent-member branch. The two-pooled case and the packaged no-member-holds case still pass.
- **Slot A F1's documentation fix survives the rebase.** The step explains the renewed allowance, and the added preference clause describes first selection. F1 above covers the still-open recipient behavior during folding.

### New fix

**F4. Emitting a hero rebind erases an unrelated unresolved design block.** Commit `668058d58f` filters blocked rows by every emitted unit whose `repair` is non-null (`design-prep.ts:224–227,1066–1069`). The rebind branch runs before normal request routing and the affected-site filter (`design-prep.ts:680–751`). Its worker instructions restrict work to the home hero, and it leaves the allowance as spent. Legacy built packages with both literal hero copy and a spent allowance are documented in the home-rebind-repair brief (#548). The existing partial-update test exercises rebinds for such peers outside the cycle. Rendered review includes those peers in the comparison and can emit a `design-blocked` entry for their variety defect without a repair request.

The CLI diagnostic fed the real merge's blocked row for such a peer into prep. With only site-1 open, verify produced a blocked row for site-2 at revision 3 and no request. Prep emitted only a hero rebind for site-2 and removed the row while the saved package remained at revision 3. The pre-repair writer kept this row when prep supplied no repair-block additions. The operator runbook reads the file to identify sites that need redesign, and prep takes redesign reasons from its rows at the current revision (`design-prep.ts:841–847`). The change erases those reasons and the operator's blocked marker before any work on the underlying defect. Keep F2's cleanup for the ordinary repair it serves and preserve unrelated blockers when prep only emits a rebind. [CLI diagnostic](implementation/check-review-b-round1-legacy-peer-1796127902817-2699953.log)

### Verification

- Computed `git range-diff 18b8df3f7c..398e8c0df5 3221bf37af..27c224c9c5`. All six previously reviewed patches map unchanged. The added patches are B's rebased documentation commit `5705c8ab3c`, A's test commit `8c032b5ef4`, and the two repair commits. Main's resolver changes are outside the repair diff.
- Read the red-first output from the test-only head `8c032b5ef4` and the current-head full-file runs. The added F1, F2 and F3 cases fail on their intended assertions before the fixes and pass afterward. Full runs include 91 prep and 34 routing cases. There are no removed assertions, filters or runner edits. The C5 grep still has zero hits, and the shared function remains the source of the count decision. [Routing red](implementation/check-cf-red-routing-1796127186143-2585077.log) · [Prep red](implementation/check-cf-red-f2-1796127186952-2585189.log) · [Routing green](implementation/check-cf-proof-vrr-1796127607999-2633542.log) · [Prep green](implementation/check-cf-proof-prep-1796127607656-2625804.log)
- The exact-head leaf receipt `1233e321-9164-4d7f-8ec5-8621d9a29e0a` shows setup and `cheap` exited 0 on the refreshed base. No AREA, index, lesson or runner files changed in the repair. No paid or outside operations were used. [Required check](implementation/check-cheap-1796127639925-2633978.log)

### Test-Change trailers added in repair

The earlier seven trailers are unchanged through the rebase. The two new trailers in `8c032b5ef4` cover both changed test paths. The cited single-site republish, mixed packaged/pooled network, and #951 prior row match the three new fixtures. The cases preserve the earlier expectations.

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts adds the 'check.fix F1' case (open walk-holder takes the request despite an unused closed peer listed first) and the 'check.fix F3' case (pooled peer beside a count-spent packaged member writes no row for the pooled member) as red-first reproductions of review-B check.review F1 and F3 — realistic sources: single-site republish cycles opening one member of a same-design pair (republish.ts) and mixed pooled/packaged builds under the package-era-gates contract; no existing expectation changed
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts adds the 'check.fix F2' case (a served repair drops the site's stale blocked row) as a red-first reproduction of review-B check.review F2 — realistic source: the #951 live network already carrying a blocked row at the design's current revision when the new walk opens; no existing expectation changed
```

## 2026-12-01 check.repair, round 2

Reviewed head remains `27c224c9c5907f1147f66df6ccf64b33b46c1060`. Both open findings need product changes and regression cases that the current suites do not cover. No operator actions or missing test machinery. No branch changes or new check runs in this pass.

### Handed to A

- **F1** — The first repair placed the active-site preference after the existing-request lookup. Traced every request path in `mergeVarietyFindings`. The per-site findings path is already scoped by verify's peer-review gate. New pair selection can still create an outside request using the count-only fallback, and pair folding then reuses that request before checking the active member. Apply the design-prep recipient scope consistently to initial selection and folding, retaining cycle-free routing. The existing F1 test covers one pair, and the verify folding fixture covers two active sites. Neither can prove routing when an outside member already has a request. Add a red-first case covering the ordered pairs in the diagnostic and align step 5 with the resulting routing. [Routing diagnostic](implementation/check-review-b-round1-edges-1796127838439-2688222.log)
- **F4** — Preserve the existing blocked row when the CLI emits only a hero rebind for the site. Keep F2's cleanup when an ordinary repair is served. Both cases need to hold together. The existing partial-update and rebind tests check handoffs and unconsumed requests without seeding a blocked row. The F2 test seeds a row but emits an ordinary repair. Add a red-first CLI case with an existing blocked row and a rebind to cover the missing behavior. [CLI diagnostic](implementation/check-review-b-round1-legacy-peer-1796127902817-2699953.log)

## 2026-12-01 re-check after check.fix, round 2

Verdict **fix** on base `3221bf37affe669b2af758315a76a9d81c9b6dfc` and head `ee3d22ec5bc0b523922efade039698f53fde5603`. Reviewed only `27c224c9c5..ee3d22ec5b`. The branch base and the report's repair base agree.

### Prior findings

- **F1 remains open.** Commit `ee3d22ec5b` routes [site-1, site-3] to the active site-3 even when site-1 already has a request. But the pair-selection fallback still uses any count-holder when both members are outside the active walk (`verify-rendered-review.ts:813–821`), and the round-2 test now requires that outside request. A single-site republish scopes design prep to the affected ledger sites. Review judges the full lattice, so a valid finding on two untouched peers can still arrive during the walk, including fresh judgments when older findings lacked design keys. See the same source trace in the first re-check.
- In the current-head diagnostic, verify's merge produced requests for sites 1 and 3. The real prep CLI emitted only `site-3.json`, with site-1's request still unconsumed. The diagnostic then supplied a clear judgment for the repaired pair while retaining [site-1, site-2]. Merge still produced the request for site-1. Verify writes this as an ordinary `design-repair` entry (`verify-rendered-review.ts:1186–1210`), which holds the gate despite prep having no path to serve it in that walk. Apply the same affected-site scope at request creation and folding. Preserve count-only routing when prep covers the full network, and keep unresolved out-of-scope findings visible without issuing an unserviceable repair. Update the new assertion that requires site-1 to get a request and align step 5's fallback wording with the repaired scope. [Routing and CLI diagnostic](implementation/check-review-b-round2-recipient-scope-1796129366050-3234367.log)
- **F4 is fixed.** Commit `3c79949227` excludes rebinds from blocked-row cleanup. The added CLI case emitted the rebind and retained the blocked row. The same suite still passes F2's ordinary-repair cleanup and the inside-walk bound.

### Verification

- The initial fold test in `f5b860413d` failed at parse time. Commit `d576dc30aa` adds site-3 to the fixture's site, capture-hash, and photo lists. Its rerun fails at the intended recipient assertion before the product change. F4 failed at the persisted-row assertion in the initial run. Both tests pass on the reviewed head. The full runs report 92 prep and 35 routing passes. [Initial red](implementation/check-cf2-red-1796128638728-3144621.log) · [Corrected fold red](implementation/check-cf2-red-fold-1796129035168-3184930.log) · [Prep green](implementation/check-cf2-proof-prep-1796129100873-3186613.log) · [Routing green](implementation/check-cf2-proof-vrr-1796129217464-3206122.log)
- Exact-head leaf receipt `357bad7f-80b6-4dcb-894f-8eee8be0c48d` records setup and `cheap` at exit 0. C5's grep reran with zero hits. The planned full-file commands include all locked cases. No runner, AREA, index or lesson changes in the repair. No paid or outside operations. [Required check](implementation/check-cheap-1796129249548-3206642.log)

### Test-Change trailers added in round 2

The earlier trailers are unchanged. The two additions cite the single-site republish/full-site review and the legacy rebind population. The fixture correction cites the real parser contract and has a subsequent red-first run on the intended assertion. The route case's new expectation about the outside request is part of the still-open F1.

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts adds the 'check.fix round-2' case (a pair never folds into a closed member's request while an open walk-holder exists) as a red-first reproduction of review-B re-check F1 — realistic source: a single-site republish walk with the full-site lattice ordering pairs through a closed count-holder first; no existing expectation changed
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts adds the 'check.fix round-2' case (a hero rebind keeps the site's unrelated blocked row) as a red-first reproduction of review-B re-check F4 — realistic source: legacy built packages with literal hero copy and a spent allowance carrying an unresolved variety block, per the home-rebind-repair population; no existing expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts corrects the 'check.fix round-2' case fixture: parseVarietyFindings rejects a pair naming a site outside the findings' sites array (the parser contract enforced at satellite-review-records.ts), so the case now lists site-3 in sites, capture_manifest_hashes and homepage_photos — the original fixture failed at parse time and proved nothing about the defect; the corrected case is red on the head against the real fold assertion; no other expectation changed
```

## 2026-12-01 check.repair, round 3

Head remains `ee3d22ec5bc0b523922efade039698f53fde5603`. F1 is the only open Fix.

Traced all three request paths in `mergeVarietyFindings`. Verify's per-site design findings already pass through the affected-site review gate. The previous repairs fixed ordering for new and existing requests when a pair has an open holder. They left the fallback for a pair without an open holder. Verify already computes `affectedSites(ledger, config)`, the same scope design prep uses for ordinary units, but the merge has no access to that scope. The diagnostic on this head shows a transaction that serves site-3 and leaves site-1 unconsumed even after the repaired pair clears. [Routing and CLI diagnostic](implementation/check-review-b-round2-recipient-scope-1796129366050-3234367.log)

### Handed to A

- **F1** — The product must use the affected-site scope for creating and folding repair requests. An outside-only finding must stay visible for operator disposition without a repair request that prep cannot serve. Preserve count-only routing when prep covers the full network. Align step 5 and correct the round-2 test's assertion at `all-kind-review.test.ts:347`, which currently requires the unserviceable site-1 request. The earlier cases prove one mixed pair or folding between active sites. The only test with an outside-only pair requires the current bug, so the repair needs both the code and its accepting proof. Use the same ordered-pair fixture to prove site-3 receives the mixed-pair repair, site-1 receives no repair request, and the outside finding is still recorded. Run the corrected test red on this head and green after repair.

No branch edits or new checks in this pass.

## 2026-12-01 re-check after check.fix, round 3

Verdict **ready** on base `3221bf37affe669b2af758315a76a9d81c9b6dfc` and head `d0b8f76378996908167b93a16d42061f17a2a09d`. Reviewed `ee3d22ec5b..d0b8f76378` on the same base.

**F1 is fixed.** Verify passes `affectedSites(ledger, config)` to the merge. Design prep uses the same helper for ordinary repair routing. For a ledger with a cycle, that set matches the open cycle members in the config. Both pair recipient paths are scoped, and folding only reuses requests already in scope. Site-specific design findings also stay in scope because verify requires peer reviews to pass before it collects failures. Outside-only pairs write blocked rows for operator disposition. With no cycle, every config site stays available for count-based routing. Rendered-review verify step 5 describes those outcomes. [Corrected regression green](implementation/check-cf3-proof-vrr-1796130542208-3418097.log)

The corrected test in `1740fbc068` keeps the ordered pairs, the active recipient, and its exact pair assertion. It changes the invalid outside-request expectation to require no outside request and blocked rows for both outside peers. The reproduced single-site republish establishes the source. It failed before the repair at the assertion that site-1 had no request, then the current-head routing suite passed all 35 cases. The new `Test-Change:` trailer names the corrected expectation and cites the republish/full-site lattice contract. Earlier trailers carry forward. [Before repair](implementation/check-cf3-red-1796130190171-3364670.log) · [After repair](implementation/check-cf3-proof-vrr-1796130542208-3418097.log)

B independently reran the planned design-prep file on the reviewed head because it imports the edited module for blocked-row merging. All 92 tests passed, including ordinary repair cleanup and rebind preservation. The routing suite retains F3's pooled-peer case. C5's grep has zero hits, and inspection confirms the shared allowance function still owns the count predicate. The exact-head verify receipt `48807cbb-fef2-403d-ad6a-ad9d1af8f340` records setup and `cheap` at exit 0. No new blocking findings. [Prep run](implementation/check-review-b-round3-prep-1796130697637-3442423.log) · [Required check](implementation/check-cheap-1796130575864-3418807.log)

### Test-Change trailer added in round 3

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts corrects the 'check.fix round-2' case per review-B re-check round 3: the prior expectation that the outside-only pair [site-1, site-2] lands a request on site-1 pinned the defect itself — design-prep serves only the walk's affected sites, so that request is unserviceable and holds the gate forever; the corrected case proves with the same ordered-pair fixture that site-3 receives the mixed-pair repair, neither outside member receives a request, and the outside finding is recorded as blocked rows for operator disposition; realistic source: a single-site republish walk judged over the full-site lattice (satellite-review-records.ts) with fresh judgments on outside pairs; the correction is red on this head because mergeVarietyFindings applies no scope at request creation
```

## 2026-12-01 check.repair, red merge exit

Merge run `2c2e2c76-eff1-452e-85f1-c5e788bd99fe` rejected top `a711a672ffad608f7da089942d32be6beaad15d1` on base `de118ad04097bd80233680d8288ba3305791d6b5`. The exit recorded no refusal text or base verdict ID. The run receipt identifies the base. The range-diff from the last reviewed branch maps all 16 leaf patches unchanged through the land rebase. [Land initial run](implementation/check-verify-1796131467539-3458338.log) · [Land rerun](implementation/check-verify-1796131599386-3458338.log)

### Repaired by B

The leaf caused three red rendered-review fixture cases. Each staged an open update cycle and set `repairs_used: 1` to represent a repair spent in that cycle. An absent `repair_cycle_id` represents an unstamped package, so the intended per-walk rule granted a repair and verify did not produce the expected blocked disposition. Brief criteria 2 and 4 and the design-prep spec writer establish the intended same-walk package shape.

Commit `62a67b1670` changes the three fixtures to stamp the ID from the cycle they stage. It also stamps the existing gate-log count case, which explicitly relies on two design-blocked rows. All existing cases and assertions remain. The narrow before runs reproduce the three land failures on the rejected head. Ignoring the manifest's stamp at verify's product boundary deliberately made those same corrected cases fail again. Restoring the product code returned all four selected cases to green. [Before, spent-site cases](implementation/check-review-b-land-fixture-red-1-1796131689409-4001746.log) · [Before, both-spent case](implementation/check-review-b-land-fixture-red-2-1796131689312-4001745.log) · [Deliberate break, spent-site cases](implementation/check-review-b-land-fixture-break-1-1796131732581-4008246.log) · [Deliberate break, both-spent case](implementation/check-review-b-land-fixture-break-2-1796131732160-4008307.log) · [After, spent-site cases](implementation/check-review-b-land-fixture-green-1-1796131756480-4015728.log) · [After, both-spent case](implementation/check-review-b-land-fixture-green-2-1796131756384-4015726.log) · [After, gate-log count](implementation/check-review-b-land-fixture-green-3-1796131756389-4015732.log)

Narrow commands used `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only` with `verify blocks`, `verify writes the blocked report`, and `gate log stamp counts design repairs` as applicable. These filters were used only in the repair proof commands. The suite itself and its normal entry point are intact.

### Other land failures

- The EmDash test `a later published offer is committed to the served-route record and listed in the sitemap` failed with `FIRST_OFFER_CHANGED` in the land rerun. B reran `bun run test:emdash-routes -t '^a later published offer is committed to the served-route record and listed in the sitemap$'` on the rejected head before any edits. It passed. The sandboxed offer test and its build, route and capture inputs are outside the leaf patch. The previous receipt on the exact land base, `2bc2950a-dd58-4c98-a71f-4c6d390c60c8`, also shows the test passed. Disposition **inconsistent**. [Land rerun](implementation/check-verify-1796131599386-3458338.log) · [Narrow rerun](implementation/check-review-b-land-emdash-offer-1796131681092-3989556.log)
- The always-slash static parity case hit its Astro startup deadline in the initial run and passed the land runner's isolated rerun. The static parity code and fixture are outside the leaf patch. Disposition **inconsistent**. [Land initial run](implementation/check-verify-1796131467539-3458338.log) · [Land rerun](implementation/check-verify-1796131599386-3458338.log)

The repaired head `62a67b1670a48179bf694700b76396d29fef9635` passed `akrogon verify` with setup and `cheap` at exit 0. The scoped test corrections are the only change after the rejected head. Return to merge. [Leaf check](implementation/check-cheap-1796131792670-4017944.log)
