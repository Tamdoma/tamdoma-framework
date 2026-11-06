# Category-total rule

## Question

Q1. Which existing record says what the category total is? 1a every figure printed in the ranking criterion text and the stored label (operator fixed text, no new field, works on old dossiers); 1b a new optional `ranking.total` dossier field; 1c the highest ranking evidence value.

Q2. Which printed occurrences of that total need no binding? 2a an occurrence in a sentence where neither the sentence nor its enclosing heading names a provider that has a binding candidate for that number; 2b occurrences in the phrase "of N" / "of the N" plus the verbatim label span; 2c only the verbatim label span.

Q3. What happens to a wrong total (for example "4 of the 14" when the label says 15)? 3a no new check: the figure keeps today's number rules (fails only when it is a dossier number without credit); 3b a new mismatch refusal for a recognized denominator that differs from the label total.

Q4. How is the rule shared and proven? 4a writer guidance states the same rule in the existing writing brief; proof is a committed fixture from MDConsultingNY/apollo-house@dcd1aaac (real dossier geography plus real review/comparison/profile pages with Source lines removed), bindings copied from the dossier entries they reference, with negatives, run through the shared check and both callers (assemble-page `assemble`, verify-network `checkPage`); 4b wait for the operator to supply the original per-page evidence files (not pushed to GitHub) before handoff.

### Carries

- Signposts: forks/signposts.md ## Taken (1-5), A's picks.
- #554 locks: issues/chart/claim-gate-scope/forks/gate-scope.md ## Taken; issues/closed/claim-gate-scope/inline-claim-credit/design.md.
- Operator corrections: none.

## Findings

- Notes: A slots/total-rule-A.md, B slots/total-rule-B.md, merged slots/total-rule-merged.md, B rebuttal slots/total-rule-rebuttal-B.md, final shape slots/total-rule-final-shape.md, B check slots/total-rule-final-check-B.md.
- Mechanism (A,B): `assertNumberCoverage` matches a printed figure to any binding with the same value; Apollo's ranking evidence value equals the category total 15, so total sentences borrow the client's website binding and `sentenceCredit`/`namesHost` demand apollohousenyc.com in that sentence. The per-sentence host rule landed in 1732b28 (B, git history), not fb7bf3f.
- Observation 1 (A, better-than-training, 2026-11-06): `gh api repos/MDConsultingNY/apollo-house/contents/<path>?ref=dcd1aaac3156c0f7cee59f942e2a82b885a561d4 -H 'Accept: application/vnd.github.raw'`, identity gh user ivanjuras, gh 2.103.3: returned 00-network/providers.json, copy-evidence.json and 199 page files. Per-page evidence (claim_bindings) and the 2026-11-06 re-entry log are not in the repo. Cleanup: none (read-only; scratch copies deleted). Limits: proves read access at that ref only, not the original bindings.
- Observation 2 (A, 2026-11-06): real `assertClaimBindings` on site-5 testosterone-clinics-new-york-reviewed with the real Greenwich Village geography and dossier-rebuilt bindings: 0 failures as committed, 45 with Source lines removed, the first five on "15" in total sentences. 18 of 29 review/comparison/profile pages evaluable: "15" failures, Source lines removed 62 today / 17 under 2b unguarded / 14 under 2a; untouched 31 / 12 / 5. Limits: rebuilt bindings, harness-approximate counts, 11 pages halted on unrelated link checks in the harness.
- Dissent kept (B): F8 total only from an explicit count definition; F9 provider guard blocks Apollo's "fixed set of 15"; F10 "One of the 15 patients returned." passes; F11 3a needs an explicit signpost revision (done).

## Taken

A's pick (full autopilot, round 1, 2026-11-06): 1a, 2b with guard, 3a, 4a amended, with B's final-check corrections F12 and F13 adopted as restatements. Decided by signpost 5 (strictness first), then signpost 2, then 3.

1. Category total: every N printed as "of N" (per `printedNumbers`) inside the ranking criterion text or the label `parseRanking` returns. No new dossier field. Rejected: every standalone label figure (a date or threshold becomes a total), new `ranking.total` (signpost 2), highest evidence value (a provider claim).
2. Exempt occurrence: a total N printed in page prose needs no binding when (i) it lies inside a verbatim occurrence of the criterion text or label, whatever the sentence names; or (ii) it is printed "of N" / "of the N" and neither its sentence nor the heading of its heading section names a provider whose dossier figures (google_rating, google_review_count, fact-claim digits, ranking evidence value) include N. Every other occurrence keeps today's rules. Only that occurrence is masked, offset-preserving, before `assertNumberCoverage`; every supplied binding is still resolved. Rejected: unguarded 2a ("It offers 15 services." passes uncredited), unguarded 2b (real provider counts use "Total of 15", "count of 5"), 2c (#554 stays blocked), B's category-noun grammar (a noun list on free writer prose).
3. Wrong total: no new refusal; a figure that is not a total per item 1 gets no exemption and keeps today's rules. Signpost 4 revised accordingly (forks/signposts.md correction 2026-11-06). Rejected 3b: telling "14 categories" from "14 reviews" is new validation outside #566.
4. Writer rule: one bullet in write-satellite-content kit/quickref.md "## Writing brief": first, the category total may always appear inside the quoted label or criterion; otherwise write it only as "of N" / "of the N", and in a sentence or under a heading that names a provider whose own figure equals N, that number needs the provider's source named in the sentence like any provider figure.
5. Proof: committed fixture from MDConsultingNY/apollo-house@dcd1aaac3156c0f7cee59f942e2a82b885a561d4 (Greenwich Village and Upper West Side geographies; unedited site-5 testosterone-clinics-new-york-reviewed, site-5 apollo-house, site-7 prp-or-microneedling-renewal; declared Source-line-removed copies), bindings rebuilt from the dossier entries they cite and labelled rebuilt. Excerpts holding only item-2-admitted total occurrences pass clean; each full page carries an enumerated expected list of findings that clear and findings that remain (Google figures losing footer credit, provider claims without host, total mentions caught by the guard). Negatives: unsupported provider numerator, unrelated equal-valued figure in a provider-named sentence, invalid binding, missing binding for an owned N, "of N" in a sentence naming the owner without host. Run through `runReviewPageChecks`, assemble-page `assemble` and verify-network `checkPage`.

Standing consultant dissent: B F8, F9, F10 (slots/total-rule-rebuttal-B.md).

Correction 2026-11-06 (A, after leaf review slots/leaf-review-B.md, restating item 2 and item 5 with no new mechanism): item 2's guard heading is every heading whose section range contains the occurrence, nested sections included (B F15). Item 5's full-page proof is a per-sentence excerpt matrix with independent expected outcomes; committed pages are checked only for an unchanged claim result unless that result was a category-total finding (B F14).
