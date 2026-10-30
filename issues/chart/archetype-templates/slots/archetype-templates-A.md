# Fork notes, slot A: archetype-templates

Evidence tier: better-than-training unless marked, code inspected at HEAD bee577fdb5, 2026-10-29.

## Q1 client-first ranking

- Pick: keep strictly-first admission and record it as the product's choice. Reason: the rank is evidence-backed per geography (`build-providers.ts` `rankGeography`/`rankWithOverride` refuse a geography where the client is not strictly best rather than falsify it), the network exists to promote the client, and five consumers rely on `order[0]` (validateProviders, `content-weaver-contract.ts` order refusal, `page-kind-topn_list.md` item-1 link, `_shared/libraries/ranked-list.ts` `firstRankedListItem`, `link-payload-core.ts`). Cost: the shared first position stays a network fingerprint; the operator varies only the criterion through `operator_ranking`.
- Rejected: evidence order with the client at any position. Changes what the client buys, needs a new rank-link rule when the client is not item 1, and rewrites five consumers; a product policy change no report authorizes (B map D14/R7).
- Evidence: code above; Google Search Central reviews-system guidance asks for evidence-based rankings, not a fixed position (model-knowledge, no fresher source fetched).
- Pitfalls: a "keep" with no record lets the next report reopen it; removed by writing the decision in the leaf design and CHART.md Off route reason.
- Question: none.

## Q2 heading text and sequences

- Pick: extend `verify-network.ts` `repeatFindings` to body headings: a normalized heading carried by two or more sites is a deterministic cross-site finding routed to paragraphs repair, with section-root display titles still exempt; delete the heading line from `cross-site-copy-rule.md` `## Exempt matches` and drop `...headings` from `collectPageCopy` exemptNorms, so writer, judge and checker read one rule. Reason: `rawPageSentences` reads paragraph tokens only, so headings never reach `repeatFindings` today and repeated headings rely on a model verdict that the rule's own exemption tells it to pass. Reuses existing machinery and routing.
- Rejected: per-site drawn part order (adds a draw and a stored value; section_intents already order the plan per site and `check-editorial-direction.ts` already refuses equal intent sequences); near-label refusal at assembly (fuzzy matching, catches one phrasing); instruction-only change (no check behind it).
- Pitfalls: a common heading ("Frequently asked questions") now fails on the second site; the rule already forbids that, so it is the intended cost. Existing deployed peers are read-only: findings land only on affected sites (repeatFindings already does that). The ranked-list section must have a heading ending in "ranked list" (`page-kind-topn_list.md`, `ranked-list.ts` `isRankedListHeading`), a framework-fixed suffix on every top-N page; open question below.
- Question: should the ranked list be located by structure instead of a fixed heading suffix?

## Q3 page-level Source line

- Pick: remove the page-level `Source: [Name](url), YYYY-MM-DD` form from the three page-kind files and from `assertClaimBindings`; the inline profile link and plain host forms remain. Reason: removes the visible fixed format and one parser branch; the inline form is already allowed and verifiable.
- Rejected: per-site lead-in (adds a drawn value and widens a strict regex); vary examples only (model bet with no check).
- Pitfalls: existing bodies with Source lines would fail re-verification on affected sites; removed by refusing the form only at assembly of a newly written body, or by the plan naming which checks read old bodies. Comparison tables with many numbers need a link per cited row, raising link counts.
- Question: what does a re-verified, unchanged body that still has Source lines get?

## Q4 "Home"

- Pick: no leaf. Fresh plans already title home with the persona `business_name` (network-plan.ts, df769aaf2d, tested); recorded titles stay under the drift lock; existing networks keep "Home" (Off route with reason).
- Rejected: renderer override for recorded "Home" (special-cases a legacy value across title, og:title and a planning-filled JSON-LD name).
- Pitfalls: the reporter's network may be pre-2026-10-21; unverified, artifacts absent.

## Q5 thank-you

- Pick: keep the conventional noindex route and title. Reason: noindex utility page reached after a form submit; varying the slug moves sitemap, form redirect and the `site-dist.ts` route check together.
- Rejected: title-only variation (drift-locked sitemap value plus a pool), slug variation (three coupled surfaces).
- Question: is the thank-you page in sitemap.xml or nav anywhere?
