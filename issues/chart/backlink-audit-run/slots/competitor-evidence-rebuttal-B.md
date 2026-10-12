# Competitor evidence rebuttal, Slot B

Read 2026-10-12. Disagreements only. No outside calls or client-file writes. A's proposed predicate was evaluated read-only on all nine C/R competitor `anchors.csv` files, totaling 3,832 rows. This evaluates the proposal, not a production classifier.

`S = .claude/skills/test-audit-backlink-portfolio` in the framework repository.

- `C = /home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z`
- `R = /home/ivan/Work/mutual/United Comfort Group/Robert B Payne/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z`

## F1. The merged attribution overstates my source and rejection

`competitor-evidence-merged.md:8`, tagged B, says “no endpoint has a brand field.” My evidence covered the four inspected runner endpoints: SERP Overview, anchors, backlinks and refdomains. It does not establish that claim for every Ahrefs endpoint. Replace it with “none of the inspected runner endpoints documents a canonical brand-name field.”

At `:15`, “B rejects domain-label matching” is too broad. My original notes reject an unverified domain-label fallback as the brand authority. They explicitly permit a resolved domain-label alias. Normalizing an accepted brand phrase is different from deciding that a host label is necessarily the brand.

## F2. The rule matches embedded domains, not just spaced brand names

I evaluated A's `competitor-evidence-A.md:7` rule: lowercase, replace `&` with `and`, keep ASCII letters/digits, normalize the actual manifest domain label, and remove one trailing suffix from A's list. None of the nine labels has such a suffix, so the suffix-removal detail does not affect these measurements. Standalone URLs/bare domains resolving to the competitor host or its subdomains were excluded first, respecting the existing naked-URL precedence. The following counts are predicate matches, not corrected bucket distributions.

“Additional” means the normalized rule matches but the original literal domain label does not. Weights are sums of each matching row's `refdomains`, not unique hosts deduplicated across anchors.

| Case | Competitor | Rows examined | Non-standalone predicate hits: rows / weight | Additional hits: rows / weight |
|---|---|---:|---:|---:|
| M1 | C/yourairexperts-com | 500 | 36 / 40 | 0 / 0 |
| M2 | C/coolchangenc-com | 500 | 35 / 62 | 8 / 26 |
| M3 | C/allamerican-nc-com | 500 | 29 / 255 | 0 / 0 |
| M4 | C/comfortmonster-com | 417 | 138 / 353 | 49 / 125 |
| M5 | C/raleighheatingandair-com | 500 | 110 / 134 | 40 / 57 |
| M6 | C/michaelandson-com | 500 | 109 / 213 | 65 / 147 |
| M7 | R/rhinehartoil-com | 347 | 117 / 267 | 31 / 55 |
| M8 | R/ordermyoil-com | 500 | 1 / 1 | 0 / 0 |
| M9 | R/precisionheatingoil-com | 68 | 44 / 167 | 4 / 7 |

Several large matches contain only the domain as identity evidence:

- **P1.** `R/raw/competitors/precisionheatingoil-com/anchors.csv:34` is the SEOExpress testimonial beginning “Back when I launched precisionheatingoil.com”. It has 120 refdomains and no spelled-out company name. The letters-only predicate makes it branded through the embedded domain. It remains eligible for that predicate after standalone naked URLs are excluded. `is_spam=false` does not remove this error.
- **P2.** `C/raw/competitors/comfortmonster-com/anchors.csv:385` has the equivalent SEOExpress testimonial, 118 refdomains. `R/raw/competitors/rhinehartoil-com/anchors.csv:146` has another, 125 refdomains. Both match through the domain inside the text.
- **P3.** `R/raw/competitors/ordermyoil-com/anchors.csv:376` is “SERP edge ordermyoil.com — PBN links, DR80+, monthly SEO ...”. It is the sole non-standalone match, weight 1. A's predicate manufactures a branded match without a brand-name anchor.
- **P4.** `C/raw/competitors/raleighheatingandair-com/anchors.csv:81,402,425,465` are truncated URL anchors beginning `https://www.raleighheatinganda....ir.com/`. Deleting punctuation reconstructs the label and calls these branded. They are URL text, not evidence of a spelled-out brand.

Removal: apply brand matching at the brand stage after URL/domain evidence has been removed, as ordered in `S/libraries/free-text-stripping.md:24-30`. Do not run the predicate on the complete original anchor. Preserve URL and word boundaries rather than deleting punctuation globally and then using unrestricted substring containment. Production proofs must include P1-P4. Fixing these cases does not require reversing the settled brand/spam precedence or treating `is_spam` as the brand authority.

A's `:11` percentage claim is not a measured corrected branded share. Predicate-hit weights include URL text and other cases needing classification, and the brand-share denominator remains unsettled. My additional-hit weights also differ from A's stated 117/136/29. Use explicit matching conditions and call these candidate weights until the production classification and denominator are fixed.

## F3. Exact-match domains were not disproved by these samples

I inspected the matched Raleigh and Precision anchor text after removing URL/domain spans. The examples include `Raleigh Heating and Air` (`C/.../raleighheatingandair-com/anchors.csv:451`, weight 8), `RALEIGH HEATING & AIR - HVAC Contractor in Raleigh, NC` (`:311`, weight 4), and `Precision Heating Oil – Local Discount Heating Oil Delivery` (`R/.../precisionheatingoil-com/anchors.csv:38`, weight 3). They plausibly name these businesses. I found no unambiguous service-only phrase in those samples that newly matched the full label. Do not claim a measured service-only false positive that the data does not show.

However, A's stated `acrepairdallas.com` limitation at `competitor-evidence-A.md:19` remains unresolved: the rule cannot distinguish the business name from the complete service/location phrase, and the operator cannot remove the automatic match. Recording its source explains the uncertainty but does not correct the bucket or median. Removal: treat domain-derived text as a candidate, and let the resolved vocabulary replace or disable it. An additive alias list cannot provide this control. The same authority rule must apply to target aliases. Sharing normalization does not justify adding unapproved domain-derived target brands.

## F4. Optional aliases still miss a second observed naming shape

The proposal needs more than the acknowledged Air Experts exception. `C/raw/competitors/allamerican-nc-com/anchors.csv:78` has `All American Heating & Air Conditioning`, weight 15, and `:409` has `All American Heating & Air` in visible text. Neither visible name matches `allamericannc`. The latter row only satisfies the proposed predicate because an HTML image URL contains `allamerican-nc-com`.

`Air Experts` at `C/raw/competitors/yourairexperts-com/anchors.csv:247`, weight 24, is also missed. Optional aliases leave both observed brands incomplete when omitted. Require a resolved vocabulary for each benchmarked competitor, and import the resolution into the run manifest for replay. Do not report zero as if the brand had been identified and no brand anchors existed.

## F5. SERP titles can be optional, but A's rule as written is insufficient

I narrow my original recommendation: retained SERP titles are useful evidence, not a necessary dependency for this fix. **A's current unrestricted automatic predicate plus additive optional aliases is not enough. A corrected normalization rule plus authoritative, complete resolved aliases can be enough without SERP titles.**

Use the existing site vocabulary and CSV sidecars as inputs, allow explicit replacement or disabling of domain-derived candidates, and persist the final competitor vocabulary and provenance in the run manifest. The analyst can resolve obvious names from the available evidence. Missing or ambiguous names need an operator answer before benchmarking. Titles become optional supporting evidence rather than a mandatory new discovery request and paid proof. This removes the reason to change the SERP request solely to fix this defect, while retaining the requirement to prove the production matching rules on recorded real inputs.

Finally, `competitor-evidence-A.md:9` puts provenance per competitor into the benchmark CSV, but the current CSV contract at `S/subroutines/analysis/competitor-benchmark.md:121` contains aggregate rows `metric,target,competitor_median`, with optional leading `cluster_id`. It has no per-competitor row identity. Keep provenance with the resolved manifest vocabulary unless an explicit CSV schema change and all its readers are also settled. Do not insert per-competitor metadata into an aggregate schema by implication.
