# Outbound link text and citation form

## Question
Q1 · #76: where does the visible text of a dilutor (outbound authority) link come from? Today it is the fetched page title (`content-weaver-contract.ts:205-210`, `link-allocator.ts:286-289`), including challenge-page titles such as "Attention Required! | Cloudflare".
Q2 · #77: how does a sourced provider fact show its source on review, top-N and comparison pages? Today the instructions ask for the URL in the sentence or a footnote line (`page-kind-provider_review.md:20`, `page-kind-topn_list.md:19`, `page-kind-comparison.md:20`) and pages print raw URLs in code spans.

### Carries
- client-link-rule Taken 2026-09-28: each site links the client exactly once, in the footer or on the homepage. Review pages never link the client's website (QF-O1). Q3-O1: at most one client-domain link per page, citations counted.
- update-loop Q43: new frozen renderer versions, no edit of `renderers/1.0.0`.

## Findings
- Slot rounds on client-link-rule (slots/client-link-rule-B.md Q5-Q6, -C.md section 4): B recommends writer-authored contextual anchors against frozen authority URLs, and linked phrases with a shared readable source note for repeated sources. C recommends one fork for both. (B,C)
- Citation validation strips complete Markdown links before checking sourced numbers (`content-weaver-contract.ts:631-643`) and accepts raw URLs (`:672-679`). Linked citations need the validator changed too. (B)
- Research accepted challenge pages as sources (`network-plan.ts:156-172` checks only a valid URI and nonempty title). (A,B,C)
- Nothing keeps the client domain out of the citation pool. (C)

## Taken
Blind round 2026-09-28: slots/outbound-anchors-A.md, -C.md, B's view in slots/client-link-rule-B.md Q5-Q6, rebuttal slots/outbound-anchors-rebuttal-B.md. All three recommended O1 for both questions.
Operator 2026-09-28 (verbatim): "1a | 2a - link to google business profile"

Taken 2026-09-28:
- Q1-O1: the writer words each outbound (dilutor) link's text inside its sentence. The fetched title stays as source metadata only. Unusable sources (bot-check, error and access-denied pages) are rejected at research, before planning. Foreclosed: one stored display name per source (O2), script-cleaned titles (O3).
- Q2-O1: a sourced provider fact links the words it supports. Several facts on one source may share one readable source line with a linked source name and date. Raw URLs never appear in reader text. The link target for provider facts is the provider's Google Business Profile. A client fact whose only source is the client's own website names that source in plain text with no link, and its exact source URL stays in evidence so the fact is still checked (client-link-rule QF-O1). Foreclosed: source lines only (O2).
Operator 2026-09-28, QG (verbatim): "1a". QG-O1: every provider link in review content goes to that provider's Google Business Profile. A fact found only on a provider's website stays, names the website in plain text with no link, and keeps its exact source URL in evidence. No review content links any provider website, client or competitor. Foreclosed: linking provider websites for website facts (O2).
