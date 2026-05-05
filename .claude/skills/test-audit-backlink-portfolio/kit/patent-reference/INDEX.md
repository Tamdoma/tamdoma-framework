# Patent Reference Index

## Citation string format

`US <comma-formatted number> [kind code if USPTO publishes one] — <USPTO-published title>`

- Use an em dash separator between number and title.
- Preserve the USPTO kind code verbatim when published.
- Preserve the USPTO title verbatim, including capitalization.
- Keep the string byte-for-byte identical across frontmatter, the entry's `## Citation string` section, and this index.

## Hook ID convention

`hook_id=<patent-citation-key>-<hook-mnemonic-kebab>`

The mnemonic describes the algorithmic operation, not the patent number. Hook IDs are unique across the kit.

## Patents

| citation_key | patent_number | title | citation_string | file | binds_to_subroutines |
|---|---|---|---|---|---|
| us-6285999 | US 6,285,999 B1 | Method for node ranking in a linked database | US 6,285,999 B1 — Method for node ranking in a linked database | us-6285999.md | analysis/patent-branded-share |
| us-7603345 | US 7,603,345 B2 | Detecting spam documents in a phrase based information retrieval system | US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system | us-7603345.md | analysis/patent-source-topicality, analysis/toxicity-tiering |
| us-8407231 | US 8,407,231 B2 | Document scoring based on link-based criteria | US 8,407,231 B2 — Document scoring based on link-based criteria | us-8407231.md | analysis/patent-surge-detection, analysis/toxicity-tiering |
| us-8577893 | US 8,577,893 B1 | Ranking based on reference contexts | US 8,577,893 B1 — Ranking based on reference contexts | us-8577893.md | analysis/patent-surge-detection, analysis/patent-context-fingerprint, analysis/toxicity-tiering |
| us-10235423 | US 10,235,423 B2 | Ranking search results based on entity metrics | US 10,235,423 B2 — Ranking search results based on entity metrics | us-10235423.md | analysis/patent-source-topicality, analysis/toxicity-tiering |

## Runtime lookup contract

Validators and renderers resolve patent citation keys against this index. A missing key is a hard fail: the validator must refuse the report.
