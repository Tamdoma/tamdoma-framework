# Design: earned-rank

## Binding decisions, verbatim

From issues/chart/sameness-contracts/forks/ranking.md, Taken. A's pick under autopilot 2026-11-02 (not operator words).

- Q2 · 2a: drop client-first. The client sits at its evidence-earned rank; delete the order[0]/strictly-best refusals in `build-providers.ts` (all three functions), `generate-sitemap.ts` `loadProviderOrder` and `content-weaver-contract.ts` `validateDossierGeography`, keeping permutation, evidence and monotonic-order checks and the refusal for a client with no value for the criterion. The planned client link sits in the client's own ranked item (rank k = position of the dossier client in `ranking.order`), replacing the item-1 rule in `assertPageLinks`, `assemble-page.ts`, `ranked-list.ts` and `evaluateClientLinkPlan`. provider_review subjects stay the evidence prefix with no client guarantee. Prose updated: topn_list, provider_review ("reason for first place"), repair-links, check-link-payload. This supersedes archetype-templates Taken Q1. Reason: the reporter's expected behavior; removes three refusals and the client-first footprint. Rejected: 2b keep the lock (C), rank rotation or criterion shopping (A,B,C,D).
- Q3 · 3a: topn_list ranked lists and comparison tables print a contiguous run of `ranking.order` from rank 1, numbered truly, length the writer's choice; on the planned top-N page the run reaches the client's rank. Assembly verifies the printed items are that prefix and the client's item holds the link, replacing the item-1 check. Heading keeps the "ranked list" ending (lock). Rejected: plan-drawn K (C; new plan and brief field for cosmetic variety; the prefix check gives verifiability), seeded subsets (A,B,C).
- Standing dissent: C on Q2 (keep the lock, operator business call) and Q3 (plan-drawn K).

Lock carried (issues/chart/archetype-templates/forks/heading-repeats.md Taken): the "ranked list" heading ending stays; `_shared/libraries/ranked-list.ts` locates the list by it.

Exclusions: ranking labels (ranking-label); removing part lists and host lines from the same templates (writer-part-lists; edits are textually adjacent, rebase resolves). Existing frozen dossiers, sitemaps and bodies are not reranked; a client-first dossier is a valid earned order and keeps working.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a contract change with red-first proofs. Criteria 1 to 4 each fail on main (refusal of a 3rd-place client, item-1 link rule) and pass after, in the existing tests of `build-providers`, `generate-sitemap`, `content-weaver-contract`, `assemble-page`, `link-payload-core` and `check-site-design` with their existing fixture builders (test setup, not machinery). The "existing dossier gives the same sitemap" half of criterion 2 runs the current client-first fixture through the changed code. Criterion 5 is instruction text read in review. No model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` `validateProviders`, `rankGeography`, `rankWithOverride`: remove the order[0]-is-client and strictly-best conditions; keep the client-has-a-value refusal (`CLIENT_NOT_RANKABLE`), permutation, evidence-set and sorted-order checks. Ties: the remaining sort and monotonic check decide; Open for the plan: the existing tie order for equal values (stable by name or input order) and whether `rankGeography`'s rating-tie halt exists only to protect first place (remove it if so).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `loadProviderOrder`: same removal; provider_review `order.slice(0, count)` unchanged.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `validateDossierGeography` (same removal) and `assertPageLinks` (`rank_item_link_forbidden` / `client_link_misplaced` move from item 1 to the client's item k); these run at assembly and again in content-verify through `runReviewPageChecks`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` ranked-list check (`ranked_list_section_missing`, `ranked_list_first_item_not_client`): becomes the prefix check of criterion 3 on every topn_list page, plus the item-k link check on the planned top-N page, with findings naming the cause. An item belongs to the provider whose `ranking.order` name its text contains. Finding codes stay assembly findings like today's (not `ContentWeaverFindingCode`), so `verify-network.ts` `FINDING_GATE` is unchanged; Open for the plan: the new code names. (A,B,D)
- `.claude/skills/_shared/libraries/ranked-list.ts`: return the list's items (not only the first) so assembly and the audit share one locator.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` `evaluateClientLinkPlan` rank branch: the anchor must sit in item k, else `position_mismatch`.
- Writer, repair and skill prose (criterion 5): `write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, `page-kind-comparison.md` ("still table every ranked provider" becomes the prefix rule), `page-kind-provider_review.md`, `repair-links.md`, `repair-paragraphs.md`, `repair-review.md` (all three define `rank_item_link_forbidden` and `client_link_misplaced` by item 1); `test-audit-satellite-network/subroutines/validation/check-link-payload.md`; `arch-discover-providers/SKILL.md` (description and body) and `kit/quickref.md` (`CLIENT_NOT_RANKABLE` row, client row); `arch-differentiate-satellite-anatomy/SKILL.md`, `process.md` and `kit/quickref.md` ("client.name first"). (A,B,D)

Client identity, decided (A,B,C,D): the authority is the dossier's top-level `client.name`, matched by exact name (`build-providers.ts` requires exactly one provider named `client.name` per geography). Rank k is its 1-based position in `ranking.order`. It reaches each consumer as follows:
- Assembly: `prepare-briefs.ts` `briefJson` writes `client_name` (the dossier `client.name`, already loaded there) beside `provider_context`, present exactly when `provider_context` is; `data/page-brief.schema.json` gains the field (it sets `additionalProperties: false`). Prep rewrites briefs on each run, so no brief migration. `assemble-page.ts` passes it into the review context.
- Content-verify: `verify-network.ts` builds the `runReviewPageChecks` context (around line 681) and passes the client name from the dossier it already loads; `ReviewPageContext` gains the field.
- Audit: `evaluateClientLinkPlan` keeps its inputs. On a rank site the planned anchor text is the client name: rank sites take branded anchors (`network-plan.ts` allocation) and `link-allocator.ts` `anchorText` returns `clientName` for branded. The top-N sitemap page's `providers` holds `ranking.order`, so k is the position of the planned anchor text in that list; a name missing from the list is `position_mismatch`.
Rejected: matching the client by website host (D; no such guarantee exists, `build-providers.ts` matches by name).

Comparison tables: the prefix rule is a writer instruction only, as the full-order rule is today; no table locator exists and adding one is new machinery for a cosmetic property. B holds that tables need a validation owner (leaf-review-B F3).

Consumers of changed state:
- `arch-plan-satellite-network` `link-allocator.ts` / `network-plan.ts`: choose the top-N page only; `link-allocator.ts` already says to place the link on the client item. Unchanged.
- `page-kind-provider_review.md`: the client page states its evidence and rank, not "first place".

Excluded: per-site printed length draws, rank rotation, criterion choice, guaranteeing a client provider_review page, reranking frozen networks, a comparison-table check.
