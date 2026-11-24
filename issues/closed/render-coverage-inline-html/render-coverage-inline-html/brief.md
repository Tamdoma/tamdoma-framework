# Brief: render-coverage-inline-html

## What

Render coverage turns each data string into text through the same parser path the rendered side uses, so a paragraph whose data carries inline HTML (`<a class="tel">`, `<span class="num">`) or entities is not reported missing when its text renders. Change `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` to call one function exported from `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`.

## Why

Render coverage on Buffalo's `/` reported 6 missing paragraphs that were in `dist/index.html` (#815). `stripHtmlComments` and `stripInlineMarkdown` keep inline tags and entities while the rendered side parses with `node-html-parser` and `decodeHtml`, so the two never compare equal, and the word-stream fallback also fails because attribute text enters the data stream. The development principles allow inline HTML in content data (`_principles/principles-dev.md`), so every such page fails a blocking check falsely.

## Done-criteria

1. A render coverage fixture whose page data holds `Call <a class="tel" href="tel:+17165550100">(716) 555-0100</a> today`, `Over <span class="num">1,500</span> reviews` and `Tom &amp; Jerry`, with the same text rendered in its `dist`, reports none of the three missing under `bun run validators:verify-render-coverage-fixtures`; the same fixture run against the code before the change reports them missing.
2. In the same fixture a data string `Arrives in < 5 minutes` matches its rendered text.
3. Data and rendered text go through one exported text function, applied by `data-extractor.ts` to each line or paragraph after its existing splitting; every existing fixture of `validators:verify-render-coverage-fixtures` and `validators:verify-mockup-coverage-fixtures` passes unchanged.
