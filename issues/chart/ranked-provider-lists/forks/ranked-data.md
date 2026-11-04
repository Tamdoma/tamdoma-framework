# Ranked data and framing

## Question

1. (#539) How does a frozen custom criterion without `label` get a readable label? 1a (rec) one reader derivation from the criterion's leading snake_case identifier, used by both validation and parsing; a stored label byte-equal to its own criterion counts as absent; 1b neutral label; 1c relabel command.
2. (#539) How are the built bodies that print the raw criterion repaired? 2a assembly transform of the legacy string; 2b (rec) the existing refusal: with the derived label, `assertMethodologyNote` refuses bodies that do not carry it, and content-verify emits their repairs; the network re-enters at `content-review`.
3. (#544) What may differ when cities share the earned head? 3a free framing only (start at rank 1); 3b (rec) free framing plus a true-numbered contiguous slice that may start at any rank, offset-aware in assembly and audit, with the list located structurally instead of by a heading suffix.
4. Split. 4a (rec) one issue, two parallel leaves: derived label (#539) and ranked-list framing (#544).

### Carries

Signposts (forks/signposts.md, Taken): 2a reading layer; 3a never fake difference, remove formulas at the producer contract, no new judge; 5a no client `.spec`. Prior lock reopened: issues/chart/archetype-templates/forks/heading-repeats.md Taken (A's pick under autopilot, 2026-10-29) kept the "ranked list" heading ending only because the locator needs it. Prior chart issues/chart/sameness-contracts/forks/ranking.md chose fixing frozen dossiers as data; 5a forbids that now.

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (B,C) `validateDossierRanking` and `parseRanking` (content-weaver-contract.ts) refuse a custom criterion with no label (`f3ad7b6d3d`, 2026-11-03); `3fabcbead7` (2026-10-21) had derived label = whole criterion, the #528 cause. B ran `parseRanking` on the reported shape: PROVIDERS_SCHEMA_INVALID. providers.schema.json leaves `label` optional; `buildProviders` requires it for new `operator_ranking`.
- (C) `prepare-briefs.ts` stores `provider_context`, so briefs prepared 2026-10-21..11-03 carry label = criterion; (B) changing label precedence is a compatibility choice, keep explicit labels otherwise.
- (C) network-build (`render-sites.ts`) renders stored pages and never reassembles; reassembly runs in content-review (`write-review-copy` satellite lane runs `assemble-page.ts`) and content-verify (`verify-network.ts` `runReviewPageChecks`, repairs to `04-content/briefs/repairs/`). So neither a transform nor a refusal repairs on a network-build re-entry; content-review is the entry.
- (B) `assertMethodologyNote` checks `prose.includes(label)` only: a body with both the readable label and the raw criterion passes. Residual accepted.
- (B,C) `rankWithOverride` (build-providers.ts) filters one network-wide evidence list by city provider names, so shared winners share the head; reordering is faking.
- (C) `page-kind-topn_list.md` requires "a contiguous run of `ranking.order` from rank 1" and a heading ending "ranked list"; `assemble-page.ts` refuses `start !== '1'`; `_shared/libraries/ranked-list.ts` `rankedListItems` finds the list by heading suffix. (B) `link-payload-core.ts` and `assemble-page.ts` index the client item by absolute rank (`items[clientRank-1]`), so a slice needs offset-aware indexing; when the client earned rank 1 the planned page still starts at 1.
- No external operation (B,C).

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. One derivation function in content-weaver-contract.ts, used by `validateDossierRanking` and `parseRanking`: when a custom criterion has no label, or its stored label is byte-equal to its own criterion string (the #528 shape baked into briefs), the label is the criterion's leading snake_case identifier with underscores as spaces (`treatment_menu_breadth: number of ...` gives "treatment menu breadth"); any other explicit label and the two Google labels are kept; a criterion with no identifier head still halts. `buildProviders` keeps requiring `label` on `operator_ranking`. Decided by signpost 2a: frozen dossiers repair with no client edit. Rejected 1b (hides the metric), 1c (a command where a reader fix exists). B accepts derivation but would not reinterpret a label equal to its criterion without an inspected example; taken because that equality is exactly the #528 artifact.
- 2b. No transform. The leaf states that a network holding pages that print the raw criterion re-enters at `content-review`, where content-verify refuses them and emits their repairs. Decided by 4a and removing over adding: the existing check decides. Accepted residual (B): a body carrying both the readable label and the raw criterion passes. Rejected 2a (a permanent legacy branch editing public copy outside the writer lane; URL and quote risk). B's standing preference for 2a if the refusal route is not proven: carried as a done-criterion.
- 3b. `page-kind-topn_list.md` and its repair contract drop "from rank 1" and the heading suffix: a ranked list is a contiguous run of `ranking.order` starting at any rank, numbered with its true ranks (`<ol start>` = first item's rank), and its introduction says which ranks it shows; on the planned top-N page the run still includes the client's item with its link. `rankedListItems` locates the list as the one `<ol>` whose items name providers of `ranking.order` (zero or more than one match halts `ranked_list_section_missing`); `assemble-page.ts` and `link-payload-core.ts` index items by rank minus the list's start. The archetype-templates repair line keeping the "ranked list" ending goes with it. Decided by 3a (remove the prescribed formula, never reorder) and the report's expected behavior. Rejected 3a-only (every list of four or more still opens identically, C). Stated limit: when the client earned rank 1 the planned page still opens at rank 1. Standing dissent (B): prefers rank-1 lists with free framing; accepts excerpts only with offset-aware indexing, carried as criteria.
- 4a. Two independent outcomes, no dependency. Both leaves carry both identities (one completion owner, the issue).

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, no new mechanism:
- 3b: the introduction states the displayed rank range in words ("third through fifth"), so rank scope needs no provider-fact citation from `assertNumberCoverage` (B S1). `page-kind-comparison.md` tables the same kind of run (any start, true ranks stated), with no check added for it (C S1). The locator is `rankedListItems(root, order)`; callers `assemble-page.ts` (brief `provider_context.ranking.order`), `link-payload-core.ts` (`rankRow.providers`) and `arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (dossier order), each selecting the client item by absolute rank minus the list start (B L1, C S2). Renderer bundles already emit `<ol start>` (markdown-it in 1.9.2; only `ol` CSS is breadcrumbs), so no renderer version (C S3).
- 2b: proven through the real content-verify entry, not a unit refusal (B L2, the carried dissent).
