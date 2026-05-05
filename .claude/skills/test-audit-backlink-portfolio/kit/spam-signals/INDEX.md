# Spam Signals Index

## Citation string format

`Spam Signals, <entry label>, backlink audit tiering contract`

- Keep citation strings byte-for-byte identical across frontmatter, the entry's `## Citation string` section, and this index.
- Each entry must include provenance for every signal family it introduces.

## Entries

| citation_key | citation_string | file | signal_family |
|---|---|---|---|
| spam-signal-vendor-tokens | Spam Signals, vendor-token denylist, backlink audit tiering contract | spam-vendor-tokens.md | vendor-token |
| spam-signal-telegram-patterns | Spam Signals, Telegram outreach patterns, backlink audit tiering contract | telegram-patterns.md | telegram-pattern |
| spam-signal-generic-anchors | Spam Signals, generic spam-anchor patterns, backlink audit tiering contract | generic-anchors.md | generic-anchor |

## Runtime lookup contract

`analysis/toxicity-tiering` reads this kit as site-agnostic signal vocabulary. Target-owned vocabulary stays in `manifest.target_site_tokens`.

