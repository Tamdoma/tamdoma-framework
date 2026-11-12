# Rebuttal, chart ecommerce-keywords, slot D

Read 2026-11-12: map-merged.md only. Evidence tiers: T0 = framework source at HEAD 970a4c8d42, T1 = Google, C = consumer record (Flexadur, read only).

## Verified

- R1 tag. Line "Same per-page construction in other scopes" is tagged (B,C,D). I wrote only the one-location PLB homepage vs location page. The SAB-6 and NAT-B2C-4 claims are not mine. I did see that SAB-6 gives both page types the same formula text (T0, `arch-create-ia/kit/process-local.md` "SAB-6"), so I accept it, but I did not check NAT-B2C-4.
- R2 wording. "parseIaRows reads the five columns (D)" is wrong. It keeps name, route and type and drops the keyword (T0, `write-content/scripts/map-unit-types.ts` `parseIaRows`). This matters for D1: no script reads the IA keyword cell today, so an IA check is a new parser.
- Rest: none.

## Mechanism

None.

## Options per fork

- R3 Q4 tag and content. Tagged (C,D). I wrote "homepage owns the head term". I accept "one of Home or Shop hub" as the better rule, because the ownership rule should name one owner and leave the choice to the IA agent. Change: also remove `shop [brand/category]` from `architecture-template-ecommerce.md` "Page Hierarchy", or the template rebuilds the collision (C evidence: Flexadur HR Shop keyword became "kupite gumene i plastične podove").
- R4 Q5 tag. "TYPE carries intent (C,D)" is not mine. I wrote that the keyword itself carries the intent. Same outcome (no intent column), so no change beyond the tag.
- R5 Q6 "Stable field names for locale files (B,C)". Disagree. The framework has no locale files and no localization route (merged Verified, line 15). A field-name rule for an unsupported artifact is a part with no producer. Change: move it to the multi-language intake with D2.
- R6 Q7 normalization. The agreed list omits two steps I proposed: decode HTML entities and strip punctuation. Flexadur's IA cells contain `&amp;` (C, `flexadur.md` site tree, lines 81-82). Without entity decoding, `a &amp; b` and `a & b` pass as different. Change: add both.
- Q1, Q2, Q3, Q8: none.

## Removal candidates

None. On the ECOM-1c count lines, see D4.

## Differences

- D1: IA artifact, unchanged. The meta summary reports to an agent that cannot edit the IA, two phases late, and `plan_violations` is "data, not a verdict" (T0, `test-verify/subroutines/verify/meta-content-coverage.md` "Cross-reference"), so a block there needs a new verdict path anyway. It also returned 0 rows on the HR file (merged line 16). Cost I accept: one new parser (R2). Row N4's own wording is "IA refuses".
- D2: one language per cell, unchanged. Splitting on " / " makes a format rule for a practice the framework does not support, and it only fixes the check, not the producer.
- D3: I change to keep (no folding), joining B and C. One agent writes all keywords in one pass, so mixed spelling of one word is unlikely, while folding can merge two real words and the refusal has no override. Google recommends the correct accented form (T1 via seroundtable.com/google-seo-accented-characters-31666.html, 2021-06-28, read 2026-11-12).
- D4: replace with the distinct-query rule, unchanged. A count is a fixed threshold (against 4a) and an 11-product catalog cannot meet it under any use-based structure. Flexadur's own repair kept the categories and gave them broader keywords (C, INTAKE "Fix" section).
- D5: 3 leaves, weakly held. Meta inheritance sits in another skill and depends on neither other leaf. If D1 lands on the IA, 2 leaves would mix two skills in one outcome. If A wants fewer handoffs, merging it into the producer leaf is acceptable.

## Main point

D3 is my only changed position. The two changes that affect outcomes are R6 (entity decoding, or the check misses real duplicates) and R5 (no rules for locale files the framework does not produce).
