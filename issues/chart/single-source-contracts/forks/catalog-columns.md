# Catalog columns (#667)

## Question

1. What happens to the `key inputs` and `key outputs` catalog columns?
   - 1a (recommended) Delete both columns from every SKILL.md catalog and from every producer (templates, updater, optional-column lines).
   - 1b Delete `key inputs` only (B). Cost: `key outputs` has no reader either and keeps its producers.
   - 1c Sync or generate the columns. Cost: a new copy plus a generator.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4. Lesson `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md`.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · about 45 tables, about 520 rows; most rows disagree with subroutine `inputs:` (C,D) · #667.
- better-than-training · `scan-skill-shape.ts` `parseCatalogTable` reads only `id` (B,C,D,E) · no reader.
- measured · O4 in slots/final-shape.md.

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P9. Rejected 1b (B dissent stands), 1c. The leaf retires the lesson line.

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- no code reads the columns; producers are prose and YAML only (leaf catalog-columns): command `grep -rli "key inputs\|key_inputs" .claude --include=*.md --include=*.yaml --include=*.ts --include=*.js --include=*.json` and `bun run skills:scan`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28 (scan at d96cde15e4); date 2026-11-18; result 46 SKILL.md files plus 8 producer files, none `.ts`, `.js` or `.json`; scan exit 0 `compliant=98` with four skills already lacking a `key inputs` column; cleanup none; limits head only.
