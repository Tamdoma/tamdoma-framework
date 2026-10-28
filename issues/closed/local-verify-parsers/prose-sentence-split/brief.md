# Brief: prose-sentence-split

## What

`verify-network.ts` `rawPageSentences` takes prose from markdown-it tokens (paragraph and list-item text without list markers, link labels kept, link and URL targets, footer, code and headings dropped, inline emphasis text kept) and splits each block with installed sentence-splitter. The split after every period and the strip regexes it replaces are deleted. The cross-site copy floor stops reporting list markers, decimal pieces and domain pieces as repeated sentences.

## Why

Since release 8e87f3ad the floor compares every page kind and splits after every `.`, so `1.`, `4.` (from `4.9`), `skinspirit.` and `com).` became cross-site repeats; one network got about 56 unfixable repairs and would halt `COPY_REPAIR_LIMIT` (#428).

## Done-criteria

1. Over two or more sites whose bodies hold numbered list items, a decimal rating such as `4.9 rating across 71 reviews` and bare domains (`www.example.com`, `(www.example.com).`, `Source: www.example.com, 2026-10-19`), content-verify's cross-site findings hold no `cross_site_sentence_repeat` quoting a list marker or a piece of a decimal or domain; the sentences holding them are compared whole.
2. A real short sentence repeated on two sites, such as `Write the answers down.`, is still a `cross_site_sentence_repeat`.
3. Two sentences after inline emphasis (`**Bring the list.** Write the answers down.`) are two sentences; identical prose whose links point to different targets matches; headings, code fences and footer text are never sentences.
