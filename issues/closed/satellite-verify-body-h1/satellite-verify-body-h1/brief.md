# Brief: satellite-verify-body-h1

## What

`write-satellite-content`'s content-verify (`verify-network.ts` `checkPage`) flags every h1 in an assembled page body with the shared detector `findBodyH1s` (`.claude/shared/satellite-markdown/body-h1.ts`), as item `body_h1` in the detail format assembly already uses (`body_h1: body line <n> <text>`, see `assemble-page.ts`), and `ITEM_KIND` maps `body_h1` to the existing `paragraphs` repair. The paragraph repair already says how to resolve it (`subroutines/targeted/repair-paragraphs.md`: delete the named heading line).

## Why

Tamdoma/tamdoma-framework#368: networks written before the #343 fix carry `# Title` lines in 123 bodies. Network-build halts `BODY_H1_PRESENT` and names write-satellite-content as the repair route, but content-verify has no h1 check, passes those pages with 0 repairs and can never produce a repair unit for them.

## Done-criteria

1. Content-verify over a finalized page whose body holds an h1 (ATX `# Title` at the top, and an h1 nested later in the body) emits a `paragraphs` repair for that page carrying one `body_h1` item per h1, with the line and text `findBodyH1s` reports.
2. A page body without an h1, including one with h2 and deeper headings and a `#` inside a code fence, gets no `body_h1` item.
3. Once the h1 line is deleted and the page reassembled, content-verify emits no `body_h1` item for it.
