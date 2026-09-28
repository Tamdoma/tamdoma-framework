# page-record-shape · merged (A, B, C)

## Correction to client-link-footprint QJ (B Q5, verified by A)
Every site has a `home` page at `/` (`generate-sitemap.ts:431`, one home required at `:539`). Review sites list `home` (`:172`) and their top-N pages sit under `/` (`parent-child-rules.json:15`). A review site can have several top-N pages. C's leaf review D9 said a review site's `/` is a top-N list. That was wrong, and QJ was asked on it. The handed-off `one-client-link` and `readable-outbound-links` name a "root top-N page" that does not exist. Operator question QK.

## QL (fork Q1): page records. A, B, C all recommend A.
- Research freezes page records `{subject, title, slug, group}` for article, topic_hub, topn_list and comparison, the way question records already bind `{question, slug, group}` (`pool-paths.ts:30-34`, `build-pools.ts:388`). The sitemap takes parent and title from the record. Modulo parenting (`generate-sitemap.ts:283-289`) and `titleize` (`:479`) go. (A,B,C)
- The record reaches the writer brief (`prepare-briefs.ts:230` copies only slug, kind, URL and title today). (B)
- Titles get the same pool-smell checks as slugs. A dangling group halts at pool build. (C)
- Each record is used once per network, so sibling sites never share a title or slug. (C raised, A recommends)
- Research instructions say titles and slugs are wording derived from a sourced subject, not quotes. (B)
- Outside: Google URL structure guidance recommends readable words over ID numbers (B,C).

## QM (fork Q2): rank entries after the client. Split.
- B recommends A: only the client item links, the rest plain text. Follows QJ as recorded. Leaves #78's "every row links somewhere" unmet, so the chart destination changes.
- C recommends B: cut the list to reviewed providers, each non-client item links its review page on the same site. Google's ItemList guidance wants same-domain item URLs. Needs amending readable-outbound-links criteria 4, 5 and 8 and a review-route field in the top-N brief.
- A: B if QJ meant only external links. C (profile links for unreviewed entries) is rejected by B and C: mixed destinations and null profiles.

## QN (B Q3, C MQ2): later-cycle article additions
`network-plan.ts:307-312` picks an appended article's parent by modulo too. B recommends covering both producers: an appended article binds a subject, title, slug and an existing matching section, or is reported as unplaceable. Published routes never move.

## QO (B Q4): no coherent page set
Counts are drawn before records (`generate-sitemap.ts:270`). B recommends keeping the drawn counts, selecting sections and leaves jointly, and halting with the missing group capacities when no coherent set exists.

## Carried, no question
- ItemList JSON-LD item URLs are the provider review routes on the site under QM-B. (C MQ1)
