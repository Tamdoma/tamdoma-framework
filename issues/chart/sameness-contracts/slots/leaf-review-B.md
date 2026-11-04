# Seat B leaf-contract disagreements

Evidence inspected 2026-11-02. Draft paths below refer to the supplied scratchpad contracts.

## F1: Earned-rank leaves the identity contract undecided

`earned-rank/design.md` leaves how client identity reaches assembly, the content contract and audit “Open for the plan.” This determines producer fields, schema, legacy-brief compatibility and consumer signatures. Settle it before handoff and explicitly own every changed producer/schema/caller.

Evidence: `write-satellite-content/scripts/prepare-briefs.ts`, `siteInputs`/`briefJson`, has the dossier client available but emits no client-name field; `data/page-brief.schema.json` disallows additional properties. `link-payload-core.ts`, `ClientLinkSitemapPage`, exposes no provider order today. The proposed audit route is supportable: `network-plan.ts` assigns rank sites branded anchors and `link-allocator.ts`, `anchorText`, returns `clientName`. Record that guarantee and its typed data route instead of leaving the implementer to choose.

## F2: Two repair consumers still require item 1

Add `repair-paragraphs.md` and `repair-review.md` to earned-rank ownership and its instruction criterion. Updating only `repair-links.md` leaves repairs able to undo the new placement.

Evidence: `write-satellite-content/subroutines/targeted/repair-paragraphs.md` and `repair-review.md`, citation/link finding instructions, both define `rank_item_link_forbidden` as allowing the client only in item 1 and `client_link_misplaced` as a client link in another item. These directly contradict ranking Taken Q2 after client-first is removed.

## F3: The prefix rule lacks complete validation ownership

Ranking Taken Q3 covers top-N lists and comparison tables, but earned-rank criterion 3 covers only the planned linked top-N page. Its design replaces that page's existing assembly check without defining comparison-table validation or prefix enforcement on unlinked top-N pages. Give those cases a validation owner and observable done criteria, including their content-verification consumer.

Evidence: `assemble-page.ts` around 529 gates the existing check on `effectiveLink`, `topn_list` and `planned_topn_slug`. `_shared/libraries/ranked-list.ts`, `firstRankedListItem`, locates an ordered list, not a comparison table. `verify-network.ts`, `checkPage`, reruns `runReviewPageChecks`/`assertClaimBindings`, not assembly's local check. Replacing only that local check cannot enforce the whole Taken rule.

## F4: Footer placement does not reach the proposed validator

Resolve footer-link-block's placement question now. Own the caller/signature changes needed to pass placement into the source validator, or explicitly choose another existing entry point that has both source and plan. The draft currently promises footer-only enforcement without that connection.

Evidence: `_shared/scripts/check-site-design.ts` calls `validateSitePackage(packageDir, kinds, contactProfile)` and `checkPackageRender(packageDir, pkg)`. Neither signature receives placement. `design-prep.ts` writes `client_link_placement` into a handoff, which this checker does not read. `site-package-render.ts`, `checkPackagePagesRender`, does have the loaded link plan, but is not presently an owned implementation surface in this leaf.

## F5: Writer criterion 4 requires editing a nonexistent file

Remove `write-satellite-content/subroutines/phases/per-site.md` from criterion 4 and ownership. Update the live batch instruction and its stale reference instead of recreating a removed phase.

Evidence: the current phases directory contains prep, verify and finalize only. `write-satellite-batch/SKILL.md`, page-unit instruction around 74, contains both the live “host spot” mandate and the dangling `per-site.md step 3` reference. That is the actual consumer to change.
