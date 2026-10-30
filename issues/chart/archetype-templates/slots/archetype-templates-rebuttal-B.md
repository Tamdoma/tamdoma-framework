# Slot B rebuttal: archetype templates

Disagreements only, 2026-10-29. For this exchange I read only the merged notes. Repository evidence below comes from my preceding inspection, not a new read of another slot's work.

## R1. Q1: I still contest retaining strictly-first admission

The merge correctly attributes my position, but I contest the A/C pick. Existing sorting is evidence-based, so the defect is not a fabricated order. The extra admission condition nevertheless guarantees the same client-first outcome. Prefer accepting a sourced client value and placing the client/link at its earned position, while retaining the declared criterion, sorting and complete provider list. This removes the positional dependency across consumers. It does not promise different orders for sites sharing the same geography and evidence.

Evidence: **better-than-training**, inspected 2026-10-29, `arch-discover-providers/scripts/build-providers.ts` (`rankGeography`, `rankWithOverride`, `validateProviders`), `write-satellite-content/scripts/content-weaver-contract.ts` (`validateGeography`, `assertPageLinks`), and `test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`). These establish the admission and item-1 constraints. Choosing to remove them is **model inference**, with the coordinated-change cost already recorded in the merge.

## R2. Q2: a rule-only repair leaves an outline constraint intact

I contest a final scope limited to the heading exemption. `write-review-copy/subroutines/lanes/satellite.md` tells the reviewer to restore every missing required section **as its own section**. Page-kind instructions also prescribe “heading plus prose” for individual coverage duties. A writer following editorial direction can combine coverage, then have review split it back into the fixed parts. Remove that conflict alongside the exemption correction. No new outline pool or detector is needed.

Evidence: **better-than-training**, inspected 2026-10-29, the satellite review lane's Input section, the review page-kind templates, and `issues/closed/satellite-copy-variety/editorial-direction/brief.md`, which already intended required coverage without prescribed part order. The predicted writer/reviewer conflict is **model inference** from those instructions.

## R3. Q3: revise my parser-deletion pick

The merged “remove the branch and scope to fresh writes” is not a workable implementation boundary on its own. The same validator reads recorded and fresh bodies. Removing recognition globally would make existing source-line bodies lose citation credit on their next verification. I withdraw branch deletion for this chart. Remove the page-level forms from new-writing instructions and retain existing recognition for recorded bodies. That preserves an existing capability rather than adding a fallback, mode flag or migration mechanism. Deleting the parser can wait for an explicitly scoped migration.

Evidence: **better-than-training**, inspected 2026-10-29, `content-weaver-contract.ts:assertClaimBindings` and `runReviewPageChecks`; callers in `assemble-page.ts` and `verify-network.ts`. My initial notes identified recorded-body migration as unresolved. This revised pick is **model inference** from the shared consumer boundary and supersedes D3's parser-deletion portion.

## R4. Q3: moving a citation inline does not always fail review checks

The merge says “converting a recorded line into inline links in a review edit fails (B).” That overstates my finding. `check-review-edit.ts` preserves the sorted link-target list. Moving one existing link into a sentence while preserving its target and count can pass that check. Removing it, changing its target or expanding it into multiple inline links changes the recorded list and can fail. Whether the resulting inline citations cover every claim is a separate assembly check.

Evidence: **better-than-training**, inspected 2026-10-29, `write-review-copy/scripts/check-review-edit.ts` (`satelliteBody`, `satellite-body` comparison) and `content-weaver-contract.ts:assertClaimBindings`.

## R5. Q5: consumers read titles, but do not require this literal title

Replace “No consumer reads the title text (B,C)” with “No inspected consumer requires the literal title `Thank You`.” Rendering reads title data, and generic snapshot/review checks preserve recorded titles. The route check depends on kind/path. This distinction matters if title-only variation is later chosen: it is feasible before recording, but cannot bypass normal title preservation afterward.

Evidence: **better-than-training**, inspected 2026-10-29, `dev-render-satellite/scripts/site-dist.ts` (thank-you route gate and `collectSources`), `site-package-render.ts:packageHead`, `write-review-copy/scripts/check-review-edit.ts` (`satellite-page` comparison), and `dev-render-satellite/test/site-dist-frontmatter.test.ts`, whose fixture uses `title: Thanks` on the conventional thank-you route. That fixture was inspected, not successfully executed in my preceding turn.
