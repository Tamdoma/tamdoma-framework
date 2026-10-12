# Competitor evidence, merged notes

Merged 2026-10-12 from competitor-evidence-A.md and competitor-evidence-B.md. S = `.claude/skills/test-audit-backlink-portfolio/`. C = Comfort First run, R = Robert run (read-only).

## Agreed
- The gap is real. Competitor brand anchors with spaces or `&` miss the literal domain label: "Comfort Monster Heating & Air", "Michael & Son", "Cool Change NC", "Raleigh Heating & Air" (A), "Air Experts", "Precision Heating Oil" (B). Saved C median competitor branded share is 1.99% vs target 31.75% (`C/analysis/competitor-benchmark.json:162`) (B).
- The target already uses operator-authored `brand_tokens` and halts when they're empty (`S/subroutines/prep/target-resolution.md:53-58`). The gap is competitor-side (A,B).
- The SERP title branch promised in `S/subroutines/data/csv-normalise.md:158` doesn't exist. The request selects `position,url,type` (`S/scripts/libraries/ahrefs-pull.ts:142`), the extractor drops title (`:30-46`), and the competitor types hold no title (`S/scripts/run-ahrefs.ts:53-79`) (A,B). Ahrefs SERP Overview documents a nullable `title`, and none of the four runner endpoints inspected documents a brand-name field (docs.ahrefs.com, 2026-10-12) (B).
- Operator aliases per competitor are authoritative when given. The domain identity is not the brand identity (A,B).
- Hardwick (ahrefs.com/blog/anchor-text, updated 2020-04-03): brand anchors are distinct from naked URLs, and don't chase competitor ratios. The benchmark stays descriptive (B).
- A recognized brand is not proof of a good link (`R/raw/competitors/rhinehartoil-com/anchors.csv:289`, `is_spam=true`) (B).

## Disagreement
- (A) A deterministic rule gives the automatic baseline: an anchor is branded when its letters-only form (with `&` as `and`) contains the domain label minus company suffixes (`inc`, `llc`, ...). Plus optional operator aliases in the site vocabulary file, and the token source recorded. It catches Comfort Monster, Michael & Son, Precision Heating Oil and Loving Air (`lovingairinc` becomes `lovingair`). It misses "Air Experts" for `yourairexperts`, which needs an alias. No SERP change and no paid proof.
- (B) Keep SERP titles. The analyst picks brand phrases from them (`AC Repair Raleigh | Air Experts` gives `Air Experts`), operator aliases win, and an unclear brand stops for the operator before benchmarking. The result is stored in the manifest with provenance for replay. B rejects the domain label as the brand authority, but allows a domain-derived alias once it is resolved. This needs a runner change and one real paid SERP call before handoff.

## New questions (B)
- Q2: brand share denominator. R's benchmark uses all rows (`120/500 = 0.24`), while R's diff uses non-spam buckets (`120/356 = 0.337`), per `S/subroutines/analysis/patent-branded-share.md:58-65`. B recommends one denominator, all buckets, used everywhere.
- Q3: the first corrected audit compared to an old pack built with old counting or vocabulary. B recommends an explicit baseline marker, and never calling reclassification new links.
- Q4: who resolves an unclear competitor alias, and when the audit stops.

## Rebuttal (B) and convergence
- A's rule over-matches. Spam testimonials that embed the domain become branded: "Back when I launched precisionheatingoil.com" with 120 refdomains (`R/raw/competitors/precisionheatingoil-com/anchors.csv:34`), the same for comfortmonster `:385` and rhinehartoil `:146`, a PBN ad naming ordermyoil.com, and truncated URL anchors for raleighheatingandair (`:81,402,425,465`). The fix is to match brands only after URL and domain text is stripped (`S/libraries/free-text-stripping.md:24-30`), with word boundaries kept (B).
- Optional aliases still miss "Air Experts" (24) and "All American Heating & Air Conditioning" (15, `C/raw/competitors/allamerican-nc-com/anchors.csv:78`). B wants a resolved vocabulary per benchmarked competitor, where domain-derived candidates can be replaced or disabled (B).
- B narrows its own pick: SERP titles are optional evidence, not a requirement. No runner change and no paid proof are needed for this fix (B).
- Provenance lives in the manifest. The benchmark CSV is aggregate, `metric,target,competitor_median` (`S/subroutines/analysis/competitor-benchmark.md:121`) (B).
- A accepts all four. Converged pick: one resolved brand list per competitor. The analyst proposes it from the domain and the competitor's own anchors, and the operator confirms it once for each new competitor. It's saved in the site vocabulary file, imported into the run manifest, and matched after URL and domain stripping with word boundaries and `&` read as `and` (A,B).
