# Toxicity Rules Index

## Citation string format

`Toxicity Rules, <tier label>, backlink audit tiering contract`

- Keep the citation string byte-for-byte identical across frontmatter, the entry's `## Citation string` section, and this index.
- Resolve patent support through the `patent_citation_keys` column. Runtime consumers do not copy patent strings into `raw/toxic-links.csv`.

## Tiers

| citation_key | tier_id | citation_string | file | patent_citation_keys |
|---|---|---|---|---|
| toxicity-tier-0 | Tier 0 | Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract | tier-0.md |  |
| toxicity-tier-1 | Tier 1 | Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract | tier-1.md | us-8577893, us-8407231 |
| toxicity-tier-2 | Tier 2 | Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract | tier-2.md | us-8577893 |
| toxicity-tier-3 | Tier 3 | Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract | tier-3.md | us-7603345, us-10235423 |

## Runtime lookup contract

Consumers translate a `raw/toxic-links.csv` `Tier` value to `toxicity-tier-{0,1,2,3}`, resolve the row in this index, and then resolve `patent_citation_keys` against `kit/patent-reference/INDEX.md`.

