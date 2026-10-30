# Brief: part-label-headings

## What

`write-satellite-content/scripts/assemble-page.ts` refuses a body heading equal to one of its page kind's part labels whether or not the heading carries the label's leading article or a trailing plural `s` ("Short answer", "Next step", "The Verdict"). `content-weaver-contract.ts` `assertMethodologyNote` stops requiring the literal word "methodology" and requires `ranking.label` in the body's prose (not only in a heading); the refusal keeps its name `methodology_note_missing`.

## Why

#477: `PART_LABELS` stores "the short answer" and `normalizeLabel` keeps "the", so the `part_label_heading` check only matches article-led headings while writers drop the article; 388 part-label headings shipped on 173 of 219 pages and repeat across every site. Renaming them then failed `methodology_note_missing`, because the word check rewarded the label heading "Methodology note".

## Done-criteria

1. Assembling a body whose headings include `## Short answer`, `## Diagnostic context`, `## Next step` or `## The Verdict` on a page kind whose parts carry those labels refuses `part_label_heading` naming each such heading; on the base commit the article-less and singular forms assemble.
2. Specific reader headings such as `## Phoenix clinics ranked list` and `## How we ranked testosterone test clinics` assemble on a topn_list page, and the audit's ranked-list detection still finds the ranked list under the first.
3. A topn_list or comparison body naming `ranking.label` in prose with no word "methodology" assembles; on the base commit it refuses `methodology_note_missing`. A body naming the label only in a heading, or not at all, refuses `methodology_note_missing`.
4. The part lists in every `page-kind-*.md` still agree with `PART_LABELS`.
