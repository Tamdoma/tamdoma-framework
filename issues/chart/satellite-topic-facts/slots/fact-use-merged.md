# Merged notes: fact-use

## Q1 crediting the source

- Name the publisher in the prose, no new link (A,B). Link plan, dilutor exact-once and `OUTBOUND_LINK_UNPLANNED` stay untouched; a dilutor swap never strands or re-credits a fact (A,B). Cost: readers cannot open the exact source from the credit (B); publishers of the page's supplied facts join the proper-noun allowlist at every construction site (prep `briefJson`, assembly, `verify-network.ts` `checkPage`, which rebuilds it) (A,B).
- Link each used fact's source: rejected, expands the outbound-link contract and collides with dilutor duplicate detection when a fact source equals a dilutor (A,B).
- Facts limited to allocated dilutors: rejected, targeted-search sources are never allocated links (B).
- Pitfall: a publisher named with no backing statement, or credit far from the statement (A,B). Removed by the Q2 binding and the reviewer's judgment of attribution; no required phrase (B).

## Q2 checking

- Page-scoped topic bindings in a new evidence collection separate from provider `claim_bindings`, each naming the fact id and the supported sentence or passage; one shared check in assembly and verify resolves ids only against that page's supplied excerpts and confirms the bound passage is in the body; the existing `write-review-copy` satellite lane maps excerpts and bindings into review and judges every factual assertion, bound or not, against its excerpt (A,B). Quickref's Writing brief is the one rule writer and reviewer read (A). Cost: schema field, shared check, lane mapping, brief-rule edit; no new model stage (A,B).
- Printed numbers: A proposed extending the printed-number rule to numbers in supplied excerpts (A); B notes the check must cover numberless statements too and that number scanning cannot prove topic coverage, so semantic coverage stays with review (B). Both keep a cheap number guard optional to the plan, not a coverage claim.
- Mechanical only: rejected, a valid id on an unsupported paraphrase still resolves (A,B).
- Review only: rejected, no guard on ids outside the page's set and no locator for the reviewer (A,B).
- Pitfalls: wrong-page or stale ids, removed by page-scoped resolution plus the source fork's input binding (A,B); review edits leave bindings pointing at old wording, removed by updating bindings in the lane and the passage-presence check (B); repair briefs or resumed batches drop facts, removed by building repair briefs through the same brief path and reloading page evidence, never an empty fact set for a topic page (A,B).
- Added (B): repairs in content-verify after content-review re-judge changed factual passages against their excerpts under the same rule and update bindings; unchanged passages keep their review (B). A agrees.

## Q3 page with no excerpt

- Halt the facts step naming each uncovered site, page and title together after targeted search, following `INSUFFICIENT_AUTHORITIES` (A,B). Remedy is the existing halt repair route; no automatic title change, page deletion or check-or-ask fallback (B). Applies only to the six topic page kinds (B).
- Write check-or-ask and count: rejected, ships the reported defect (A,B).
- Pitfalls: nonempty array mistaken for an answer, removed by the producer's title judgment plus review (B); endless search loop, removed by the source fork's bounded targeted search then halt (B).

## Open questions

None remaining; B's Q4 is folded into Q2.

## Differences

Only emphasis on numbers (Q2): A's excerpt-number guard vs B's caution that it is no coverage proof. Both leave semantic coverage to review.
