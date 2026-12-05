# Review A: withdrawn-dilutor-drop

- Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b` (origin/main at review time; the lane was rebased onto it during implement).
- Reviewed head: `2c768438d58479dd2631e75ca59a2cbba55e7561`.
- Verification evidence: implement's `akrogon verify` green on this exact head (`verify leaf 2c768438d58479dd2631e75ca59a2cbba55e7561: green`, implementation/check-cheap-1796303253916-3391332.log); satellite-content 1006/1006 and network-plan 310/310 green on the rebased head (`check-rebased-satellite-content`, `check-rebased-network-plan`). No rerun needed from review: the receipts cover the reviewed head byte-for-byte.
- AREA.md: none in the diff, nothing to list.
- Docs: runbook 47/51, dilutor-choice.md, write-network-link-plan SKILL.md, predeploy header all describe the new behavior; their content is correct against the design's intent — the defects below are in the product deviating from that intent, not in the doc text.

## Fixes

### F1 — The union strip empties rows a sibling idea still needs to swap, dead-ending the mixed-fate multi-group case in `DILUTOR_SWAP_SOURCE_MISSING` and misdirecting the exit repair

Realistic source: a real network where one withdrawn dilutor URL is cited by two page groups of one site (the grouped-ideas feature exists exactly for this; the leaf's own criterion-4 fixture is built this way). Predeploy opens idea-A `slugs: [page-a]` with `candidate_urls: []` (no fit) and idea-B `slugs: [page-b]` with a mixed list `[X, W]` (X fits, W is the withdrawn original). The operator runs content-verify (`verify-network.ts`) — a real user action.

What happens today:

1. Idea-A drops. Its drop's `page_slugs` is the union of idea slugs, all dilutors rows carrying W and all manifest rows linking W (`verify-network.ts` ~1246-1260), so it strips W from **page-b's** row even though page-b belongs to idea-B, not idea-A. Same in finalize (`finalize-network.ts` resolveCycleSite drop arm).
2. Page-b's `outbound_link_unplanned: W` repair now tells the batch to **remove** the W link. That is the wrong exit for page-b: its correct exit is the swap to X (brief criterion 7/8: mixed lists stay on the swap path). If the batch executes it before the choice unit completes, idea-B's judged_sources hash invalidates, the choice unit goes stale, and the swap never happens — X is never placed although it fits.
3. Even when the operator does everything in the right order (choice unit first, batch swaps W→X in the body), the next verify run resolves idea-B's swap as applied and calls `applyDilutorSwaps` on a row the drop already emptied. Neither W nor X is present, so `applyDilutorSwaps` halts `DILUTOR_SWAP_SOURCE_MISSING` naming page-b (`link-allocator.ts` non-null arm, unchanged by this leaf). Nothing self-heals it: every later verify run hits the same halt before page checks, so the walk is dead again — this time with no remedy at all.

Consequence today: in exactly the mixed-fate scenario the brief's criterion 8 and design correction 2 (tainted lists stay on the normal swap path) promise to keep working, the network either loses the fitting replacement X or halts permanently. Criterion 8 (the mixed list "still halts WITHDRAWN_DILUTOR_LINK, and one predeploy rerun leaves it with only usable candidates and a choice unit" — i.e. its swap path must complete) and design Q2's "every page reaches a swap, when a non-withdrawn candidate fits" are what this hits. The criterion-4 test as written (`verify-network.test.ts`) even asserts the harmful strip (`page-02 loses W` for all three slugs), so the suite is green on the defective behavior.

The repair direction (for the repair seat, not a prescription): strip scope should be the dropping idea's own pages (its `slugs`, or the legacy scan fallback), not every row carrying the URL network-wide; the plan's U2.2/U3.3 union-scope line is the plan decision this contradicts, so this likely goes to A as a plan correction under the check.fix rule.

### F2 — `droppedAtLoad` suppression makes a recorded drop unrepaired-and-unrepaired: criterion 9's deployed-site path halts with a remedy that cannot fix the page

Realistic source: the deployed-site finalize path of brief criterion 9, a real user action sequence: finalize runs on a deployed site with an open cycle and records the drop (`{applied, dilutor_url: null}`). Finalize never rewrites the page body, so the page still links W. The next content-verify run loads the ledger with the drop already recorded.

What happens today: `droppedAtLoadBySite` (`verify-network.ts` ~2605-2620) contains W for that site, so `checkPage`'s `addCheck` suppresses `outbound_link_unplanned: W` — **no repair is ever emitted for this page**. The page is also not exempt in the withdrawn scan (`withdrawnRows`/`covered` know only emitted repairs). Once other findings settle, verify halts `VERIFY_WITHDRAWN_DILUTOR_LINK` naming the page, whose remedy is `predeploy-dilutor-swap.ts` — and that rerun only records another empty-candidate idea or nothing at all; it never removes the link from the body. The operator is back in a no-exit halt on the primary path this leaf exists to close.

Consequence today: brief criterion 9 verbatim — "content-verify raises no `WITHDRAWN_DILUTOR_LINK` halt for that page once the drop is recorded" — fails on the finalize-recorded drop path (the verify-recorded drop path escapes only because its first run emitted the repair before the record existed). It also contradicts design correction 1: "Verify never halts on a withdrawn link with a remedy that cannot complete." The correct behavior is the one the runbook already documents: the still-linking page enters the links repair lane carrying `outbound_link_unplanned` regardless of when the drop was recorded; the halt lane never owns a dropped page, because its exit (remove the link) is always actionable.

The same suppression is also keyed per-site, so one group's recorded drop blanks the exit repair for every other page of the site linking the same URL — compounding F1's misdirection in the multi-group case.

Note on origin: the suppression was added by the U2 worker to satisfy the criterion-4 test matrix (its run 2 expects `page-02`/`page-04` in the halt output). Those expectations themselves encode the defective behavior — `page-04`'s correct outcome is a perpetual actionable repair, never a halt — so the test corrections belong to this Fix's repair as well.

### F3 — Brief criterion 5 has no committed test

Brief criterion 5: "No `dilutor_choice` unit is emitted for an idea whose candidate list holds no non-withdrawn URL." `prepare-briefs.test.ts` has no case exercising a withdrawn-only/empty candidate list; the only `dilutor_choice` unit tests use live candidates (e.g. the live-republish suite at :3431). The implement report admits the proof was a worker-constructed harness "since deleted" — no committed test would catch the emission skip regressing (the skip is one line in `resolveSiteIdeas`). Per the review rule, a done-criterion with no test that would catch its failure blocks. The existing runner and helpers (writeLedger + writeEligibility-style fixtures in `prepare-briefs.test.ts`) can express it directly: a pending idea with `candidate_urls: []` or all-withdrawn entries on a withdrawn `replace_url` must emit zero `dilutor_choice` units while a control idea with a live candidate emits one.

## Nits

### N1 — `applied` dilutor records in repair briefs project drops as ideas to apply

`repairBrief` (`verify-network.ts` ~2455) includes applied-null drop entries in a page repair's `update.ideas`. Assembly's `swapContexts` skips non-string `dilutor_url`, so no behavior breaks today; the brief content is noise a repair writer could misread. No reproduction of harm; would promote if a consumer ever acts on null-outcome entries.

### N2 — `dropByIdeaId` keyed by positional zip

`dropSwaps.map((drop, index) => [dropping[index]...])` relies on array order correspondence instead of carrying the idea id in the record. Works today; fragile under reordering refactors. No consequence today.

## Verdict

**fix** — F1, F2, F3.
