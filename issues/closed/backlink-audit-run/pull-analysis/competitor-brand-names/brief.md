# Brief: competitor-brand-names

## What
The analysis agent works out each benchmarked competitor's real brand names and saves them with a source note in a `competitor_brands` section of the site vocabulary file that `subroutines/prep/target-resolution.md` loads; target resolution imports them into the manifest and replays reuse them. Branded matching runs in the shared classifier after URL/domain stripping, with word boundaries and `&` read as `and`. The benchmark, the branded-share finding and the diff read brand share from `analysis/shares.json`. Findings `schema_version` goes to 2; the diff accepts version 1 priors and discloses the counting change. Consumes: the classifier and `analysis/shares.json` from pull-rebuild-scripts, the diff script from prior-pack-diff, the spine test and capture script from backlink-audit-spine.

## Why
#228 item 6: brand detection uses only the domain label, so "Loving Air" (lovingairinc.com) is not counted. Robert's run shows two denominators (benchmark 0.24, diff 0.337). A letters-only rule counts spam testimonials embedding the domain as branded.

## Done-criteria
1. Extracted brand names are saved in the vocabulary file with a source note and imported into the manifest. A replay reuses them without re-extraction, and an operator edit to the file wins.
2. Air Experts, Comfort Monster, Michael & Son, All American and Precision Heating Oil anchors count as branded. The spam testimonial, PBN ad and truncated URL anchors do not.
3. Brand share equals branded referring domains over all referring domains, with the same value in the benchmark, the branded-share finding and the diff.
4. Findings carry `schema_version: 2`. Against a version 1 prior pack, the diff and report say counting changed, show both numbers and never call the change links gained or lost.
5. In the replayed audit spine, branded matching, with the extraction replayed from a new recording, runs for real on its upstream stage's output and its output feeds the next stage; domain-label-only brand detection is deleted.
