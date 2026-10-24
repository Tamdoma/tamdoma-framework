# Blind notes A: fact-use

## Q1 crediting the source

Pick: name the publisher in the sentence ("The NHS says ..."), no new link. Reason: the link plan (dilutor count range, exact-once dilutor check, `OUTBOUND_LINK_UNPLANNED` allowlist in `assertPageLinks`) stays untouched, so a fact never changes a page's link footprint, and a later dilutor swap (`predeploy-dilutor-swap.ts`) never strands a fact. When the fact's source is also the page's allocated dilutor, the existing dilutor link may sit on that sentence; that is a placement, not a new rule. Cost: publisher names must be allowed proper nouns: `buildPageProperNounAllowlist` gains the publishers of the page's supplied facts.

Rejected: link every used fact's source. Adds outbound links outside the configured dilutor range, changes the allowlist rule, and couples pages to sources the network never link-judged.

Evidence: better-than-training · `content-weaver-contract.ts` `assertPageLinks`, `buildPageProperNounAllowlist`; `predeploy-dilutor-swap.ts` header · read 2026-10-23.

Pitfall: a publisher name appearing without a bound fact reads as attribution with no evidence. Removed by Q2's binding check (a sentence naming a supplied publisher needs a binding from that publisher on the page).

## Q2 checking

Pick: bindings plus the existing content review. The writer lists each used fact id in a new evidence field (`topic_bindings: [{fact_id, sentence}]` or similar, shape open for the plan). Assembly and `verify-network.ts` reject an id not supplied to that page, and extend the printed-number rule: a number that appears in a supplied excerpt and is printed on the page needs a binding to that fact. `write-review-copy` lane `satellite` maps topic bindings and their excerpts into review, and the reviewer narrows or removes a sentence its excerpt does not support. Quickref's Writing brief becomes the one rule both writer and reviewer read: supplied excerpts back topic facts; nothing else does. Reason: mechanical checks catch wrong ids and invented numbers cheaply; meaning needs a thinking agent, and one already runs per page. Cost: one evidence field, one check extension, one lane mapping, one brief-rule edit.

Rejected: mechanical only (cannot judge meaning or qualifiers); review only (no cheap guard against an id or number the page was never given, and nothing tells the reviewer which excerpt a sentence leans on).

Pitfall: repair briefs and resumed batches drop the facts. Removed by building them through the same `briefJson` path, proven by a repair-brief case.

## Q3 page with no excerpt

Pick: the facts step halts naming each uncovered page, following `INSUFFICIENT_AUTHORITIES`. Reason: a topic page whose title nobody sourced is the thin page the report is about; a halt keeps that visible before any paid writing. Remedy is the existing halt repair rule (more search, or a pool fix that changes the draw). Cost: one uncovered page stops the network's research step.

Rejected: write it in check-or-ask form and count it. Ships the reported defect quietly at scale; a count in a log is easy to miss.

## Question the fork does not ask

None.
