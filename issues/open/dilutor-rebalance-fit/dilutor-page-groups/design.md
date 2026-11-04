# Design: dilutor-page-groups

## Binding decisions, verbatim

From issues/chart/dilutor-rebalance-fit/forks/page-groups.md, Taken:

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Group ideas. `dilutor_refresh` ideas gain `slugs: string[]`; one helper in `dilutor-opener.ts` builds groups for both openers; `candidate_urls` is the group's intersection; `prepare-briefs.ts` filters sources to `idea.slugs`; `assemble-page.ts` `swapContexts` filters applied ideas to those naming the page; pending-skip and `REBALANCE_SAME_CANDIDATES` key on the idea's group; `idea_id` hashes the URL plus the group's first slug; the selector's output map keys carry the group. A null choice rejects only its group. Decided by removing over adding (C's count of untouched readers) and price (a compatible site stays one choice unit). Rejected 1b (five reader changes, whole-site rejection on one null), 1c (one choice unit per page; refuses two pages one shared candidate).
- 2a. First-fit over capacity-filtered eligibility (fixes B F1; removes B F2 where visible at open). Stated limit: competition between sites in one run can still exhaust a group that a per-page split could satisfy; the halt then names the group (5a). Standing dissent (B): prefers per-page rows until an allocation proof covers both counterexamples.
- 3a. Absent `slugs` reads as every source page the idea names today. A choice file is valid only when its `judged_sources` equal its idea's `slugs`; a changed membership makes the choice stale and the unit is judged again (B F3). No migration command.
- 4a. No change to `check-review-edit.ts` (B,C). Reason: 4a and never widening what passes; the route swaps outside the review bracket.
- 5a. `REBALANCE_NO_CANDIDATES` names site, URL, group slugs and the counts after fit, linked exclusion and capacity; the runbook remedy recommends a fit refresh only for a page-level shortage (B,C).
- Off route: self-eligible-false planned URLs (network-plan allocation, C); reopening ayang's 13 pairs (its bodies already carry hand swaps and its review record correctly refused them, B F4).

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, binding over the entries above where they differ:
- 2a grouping input (B F1, C S2, C S5): each page's eligibility after removing `replace_url`, URLs already linked on that page, and URLs `maySiteTakeUrl(tally, siteId, url)` rejects (a URL this site already carries stays takeable at the cap); raw sets kept for the halt counts; an idea's `linked` is the union over its group's pages.
- 1a pending-skip (C S1): a pending idea without `slugs` covers every citing page and skips every group of its URL on that site.
- 1a verify brief producer (B F3): `verify-network.ts` `repairBrief` scopes stale-choice sources and unresolved page-repair membership to the declared group; legacy ideas keep site-wide behavior; the applied branch keeps `outcome.slugs`. `predeploy-dilutor-swap.ts` `ideasFor` returns one idea per group (C L5).
- 1a ledger contract (B F4): `ledger.schema.json` `$defs.update_idea` `dilutor_refresh` allows an optional `slugs` array of unique non-empty strings (at least one); new grouped ideas always carry it; `UpdateIdea` matches.
- 3a choice validity (B F2, over C S3): for ideas with `slugs`, `judged_sources` membership equals the declared group (order-free) and every bound body passes the existing unchanged-or-swapped source states; prepare and repair briefs cover the whole group, including already-swapped members, and an existing choice is validated before a group is refused because no member still links `replace_url`. Legacy ideas keep today's validation. Open for the plan (C S3): a group page whose body never linked `replace_url` (already a `dilutor_link_missing` finding).
- 5a counts (C S4): fit, linked exclusion, capacity and same-run reservation (`after_reserved`).
- Rerun (B F5): a rerun while the same group is pending adds no idea and no `REBALANCE_SAME_CANDIDATES`; a previously rejected idea for the same group and identical candidates halts before any ledger write.
- Carrier accounting (B F6 vs C L4): verify's overlap rows and `finalize-network.ts` are consumers expected unchanged; the leaf proves through the real finalize-then-verify path that the site stays an over-cap carrier while any group of the URL is unresolved, and owns the fix there only if that proof fails.
- Same-run reservations (C L7): grouping does not see them; the selector's reservation pass and `after_reserved` cover them, which is 2a's stated limit.

Signposts carried (issues/chart/dilutor-rebalance-fit/forks/signposts.md, Taken): 3a removing over adding; 4a structured records decide; 5a framework code, instructions and framework fixtures only, never client `.spec`; never widen what passes (the three-site overlap cap stays).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: bug fix, so criterion 1 fails on the base and passes after; proofs run the real opener, selector, update-units, assembly and verify functions on framework fixtures in the existing write-satellite-content tests; the choice unit's model judgment is not under test (choice files are hand-written fixtures); no outside call, no machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`: the grouping helper (per-page linked exclusion and `maySiteTakeUrl` before grouping), `selectSwapCandidates` output keys carrying the group, `recordSwapIdeas`, `uniqueIdeaId` (URL plus first slug);
- `rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` `main` and `ideasFor`: call the helper, one idea per group; pending-skip keyed on the group with legacy `slugs`-less pending ideas covering every group; `REBALANCE_SAME_CANDIDATES` keyed on the group; halt detail with the four counts;
- `update-cycle.ts` `UpdateIdea` (`slugs`); `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `dilutor_refresh` branch (`slugs`);
- `update-units.ts` `isValidChoiceFile` (group membership plus existing source states), `resolveDilutorEntry`;
- `prepare-briefs.ts` dilutor choice unit and `resolveSiteIdeas` (whole group, already-swapped members included; existing choice validated before a SOURCE_MISSING refusal);
- `verify-network.ts` `repairBrief` and `swapSources` (group-scoped sources and unresolved page-repair membership);
- `assemble-page.ts` `swapContexts` (applied ideas naming the page);
- instructions `subroutines/units/dilutor-choice.md`, `subroutines/targeted/repair-links.md`, `.claude/workspaces/seo/satellite-network/runbook.md` entries;
- the existing tests and fixtures where the proof cases land (rebalance, predeploy, opener-select, update-units, assembly and verify tests), chosen by the plan; the existing `after_reserved` and carrier-reuse assertions stay.

Consumers expected unchanged and proven by criterion 4: `finalize-network.ts` `resolveCycleSite` and `main` (write swaps per `page_slugs` to `dilutors.json`), `verify-network.ts` overlap rows and `updateFindings`; if the finalize-then-verify proof fails, the fix there is owned by this leaf. Also unchanged: `link-allocator.ts` `applyDilutorSwaps`; `page-brief.schema.json` (open idea object); `cast-satellite-status-report` and `audit-core.ts` (read `placed_dilutor_urls`).

Exclusions: `check-review-edit.ts` unchanged; no change to the overlap cap or `dilutor-fit.ts`; no repair of client networks; network-plan allocation of self-ineligible URLs; no second reservation pass in grouping.

Open for the plan: a group page whose body never linked the URL (already a `dilutor_link_missing` finding) and how its choice source state reads.
