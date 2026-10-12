# Competitor evidence notes, Slot A

Read 2026-10-12 at main c4d58d025. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`. CF = Comfort First run `/home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/` (read-only).

## Pick: a letters-only match on the domain name, plus optional operator-declared tokens, with the matching rule recorded
Competitor brand tokens are built by one shared function from two sources. Each token records which source it came from.
1. The domain label with letters and digits only, `&` read as `and`, and a short fixed list of company suffixes removed from the end (`inc`, `llc`, `co`, `corp`, `company`, `ltd`, `group`). An anchor counts as branded when its letters-only form contains that label. `lovingairinc.com` becomes `lovingair`, and "Loving Air" matches. `michaelandson.com` matches "Michael & Son".
2. Optional operator tokens per competitor host, in the site's existing vocabulary file next to the target's (`S/subroutines/prep/target-resolution.md:55-56`), for brands that don't match the domain at all. They persist across runs.
The benchmark CSV records the token source per competitor.

Reason: CF shows the gap is real and mostly this shape. Anchors with spaces that the literal label misses are, by referring domains per competitor: comfortmonster 117 of 1565 ("Comfort Monster Heating & Air"), michaelandson 136 of 1246 ("Michael & Son ..."), coolchangenc 26 of 1038 ("... – Cool Change NC"), raleighheatingandair 29 of 1453 ("Raleigh Heating & Air"), yourairexperts 0. That is a 0–11% undercount of branded share. Cost: one shared tokenizer used by target and competitor classification, a vocabulary field, and fixture cases.

## Rejected
- SERP title "first salient noun phrase" (`S/subroutines/data/csv-normalise.md:158`): fuzzy, needs the runner to keep titles it drops today (`scripts/run-ahrefs.ts:53-59,583`), and turns a page title into brand evidence.
- Operator must declare every competitor's tokens: competitors are discovered during pull, so a required human step per new competitor stalls runs for little gain over rule 1.
- Matching any anchor that is a substring of the label: in CF it catches "Raleigh" and "heating" alone (generic words).

## Pitfalls
- Exact-match domain names (for example `acrepairdallas.com`): "ac repair dallas" anchors become branded for that competitor. Requiring the whole label keeps single generic words out. The token source is shown so the reviewer can see it. An operator token list can't remove a domain-derived match, so this stays a stated limit.
- Target and competitor drifting apart: the same function for both. The target still uses its required operator `brand_tokens` too.
- CSV-mode sidecar `brand_tokens` (`csv-normalise.md:158`) stays an input to rule 2, not a third path.

## Questions not in the fork
- Should exact-match domains be detected and flagged, so their derived brand share is marked uncertain?
