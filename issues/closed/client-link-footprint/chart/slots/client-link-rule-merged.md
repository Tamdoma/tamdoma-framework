# Client link rule: merged

Read 2026-09-28. Raw rounds: client-link-rule-A.md, -B.md, -C.md.

## Findings

- F1 Every v2 page gets one client link today. `link-allocator.ts:217-250` puts `round(0.4 * pages)` eligible pages in body by seeded hash and all others in footer. local_qa uses `qa_client_cta_density`. `network-plan.ts:656-661` sets the planned network link total to the page count. plan-script `brief.md:33` criterion 6 locks it. (A,B,C)
- F2 The renderer adds a site-wide footer client link. `site-dist.ts:173-189` takes the first footer-position entry and `render-page.ts:168-184` prints its hostname in the footer of every page, body-linked pages included. `render-page.ts:170` also re-emits an authored footer link. (A,B,C)
- F3 A page cannot be linkless today. `prepare-briefs.ts:241-245` invents a footer link for any slug the plan lacks, and `page-brief.schema.json:49-77` requires the object. (B,C)
- F4 Placement and anchor inputs are weak. Every body link gets the same hint "Place in the next-steps section only" (`link-allocator.ts:304`). `prepare-briefs.ts:241-252` drops `body_link_planning`. Partial and exact anchors both equal the page title (`link-allocator.ts:204-208`). (B,C)
- F5 Checks do not cap client links. `verify-network.ts:415-419` and `audit-core.ts:783-831` confirm planned links exist, not that extras are absent. (B,C)
- F6 Nothing keeps the client domain out of the citation pool (`arch-discover-providers` search). The client is a provider record on review pages, so review pages cite it. (C) Citation validation strips Markdown links before checking sourced numbers (`content-weaver-contract.ts:631-643`). (B)
- F7 Google Search spam policies, updated 2026-08-28, name "widely distributed links in the footers or templates of various sites" and optimized anchors in articles as link spam. No source gives a safe client-link percentage. (B,C)

## Agreed (A,B,C)

- Remove every client link from shared chrome (footer and templates), on every site. Needs a new frozen renderer version, not an edit of `renderers/1.0.0` (update-loop Q43). (B,C)
- A rendered link to the client domain, including a factual citation, counts as the page's client link. Maximum one per page. No site links the client from every page.
- #76 (dilutor anchors) and #77 (citation form) are sharp and leave this fork for a new fork. #77's "client citation counts against the budget" stays here.

## Open questions

- Q1 Who decides which pages link the client?
  - (B) The writer. The plan names eligible pages and the allowed destination. The writer adds zero or one link where it helps the sentence. Verify enforces the maximum and "not every page". No rate, no quota.
  - (C) The planner. Config gives a per-site rate range (for example 0.15 to 0.35) and a floor of 1 per site. The planner draws a rate per site and picks the most on-topic eligible pages. The writer places the link and may refuse a bad fit.
  - (A) Planner with a per-site range that allows zero on some sites, with a network floor.
  - Pitfalls: C's relevance ranking has only `page_kind` and `display_title` to work with. (C) B's rule gives no floor, so a site could end with zero links. (C) Varied percentages do not make links useful. (B)
- Q2 How is the anchor chosen?
  - (B) The writer picks a descriptive anchor. No anchor-type quotas.
  - (C) Keep the network anchor-type mix over the fewer links, drop exact_match, and let the writer phrase partial anchors, judged by `anchor-text-probe.md`.
- Q3 Zero-link sites allowed?
  - (C) No. Floor of 1. The operator asked for links "in subtle places across internal pages on most" sites (#80).
  - (A,B) Allowed.

## Delivery

- (C) Two leaves: plan, content and audit together, and renderer footer removal as a new renderer version. (B) One leaf for the client rule end to end, rollout included. (A) One leaf.
- Existing v2 sites upgrade only by explicit renderer upgrade (B, from update-loop Q43).
