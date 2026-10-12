# Competitor brand evidence

## Question
Q1. Competitor brand tokens from explicit operator or sidecar input, retained SERP title evidence, or both with provenance?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)


## Findings
- API-mode discovery keeps no title or brand field `scripts/run-ahrefs.ts:53`, `:583`, while normalizer prose expects titles `csv-normalise.md:158` (B).
- Target tokens derive from slug and first label `target-resolution.md:53` (A, low confidence).
- Benchmark impact unmeasured without the reported input data (B).
- Slots: [A](../slots/competitor-evidence-A.md), [B](../slots/competitor-evidence-B.md), [merged](../slots/competitor-evidence-merged.md), [B rebuttal](../slots/competitor-evidence-rebuttal-B.md).
- A plain letters-only rule over-matches. Spam testimonials that embed the domain count as branded (`R/raw/competitors/precisionheatingoil-com/anchors.csv:34`, 120 refdomains), and it misses "Air Experts" and "All American Heating & Air Conditioning" (B, confirmed A).
- R shows two brand-share denominators: benchmark 0.24, diff 0.337 (B).

## Taken
Operator 2026-10-12: "1 - this should be obvious to the agent. Extract the real name | 2a | 3a |" (after a plain restatement).
1. Q1: the analysis agent works out each benchmarked competitor's real brand names itself from the domain and the competitor's own anchors, with no operator question. Examples: "Comfort Monster" and "Comfort Monster Heating & Air", "Michael & Son", "Air Experts". It records them with a short source note in the site vocabulary file and imports them into the run manifest. Later runs and replays reuse the saved list and never re-guess. The operator may edit the file, and an edit wins. Matching runs after URL and domain text is stripped (`libraries/free-text-stripping.md:24-30`), uses word boundaries, and reads `&` as `and`, in the shared deterministic classifier. Text that names only the web address, like "Back when I launched precisionheatingoil.com", is not branded. No SERP title change and no paid call. Proof cases: the C and R examples (Air Experts, Comfort Monster, Michael & Son, All American, Precision Heating Oil) plus the spam testimonial, PBN ad and truncated URL anchors.
2. Q2 2a: brand share is branded refdomains divided by all refdomains, in the benchmark, the branded-share finding and the diff.
3. Q3 3a: when the prior pack was built under the old counting or vocabulary rules, the diff and the report say the counting changed, show both numbers, and never describe the jump as links gained or lost. The calculation basis is read from the existing promoted files (findings `schema_version`), with no extra read or artifact.
