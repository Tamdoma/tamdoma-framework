# Motion coverage and Astro frontmatter (#889)

## Question

1 · Should motion coverage keep reading Astro frontmatter as JavaScript?
- 1a (recommended) Drop frontmatter from the analysis: no frontmatter js record, and the markup scans (`parseHtml`, the `<style|script>` scan and the `style=` scan in `extractMarkupSourceRecords`) run only on the template after the frontmatter, offsets kept through `embeddedRecord`.
- 1b Keep parsing frontmatter, with `allowReturnOutsideFunction` scoped to the frontmatter record, plus the scan offset change.

### Carries

Signposts 1a (remove the cause, delete what it makes redundant), 8a (the reporter's local fix is a candidate, not the spec). No seed decision.

## Findings

- Blind maps: slots/map-A.md, map-B.md, map-C.md; merge slots/map-merged.md; rebuttals map-rebuttal-B.md R1, map-rebuttal-C.md (C now 1a).
- `motion-vocabulary/index.js` `extractMarkupSourceRecords` pushes frontmatter as a js record and runs the markup scans over the whole file; `parseJsRecord` has no `allowReturnOutsideFunction` (A,B,C, better-than-training: inspected code at b7b3010176).
- Frontmatter parsing came with the feature's first commit c43d15259d (2026-07-11); its only test is the `frontmatter` row of the offset table in `scripts/verify-fixtures.ts` (A, checked).
- `extractJsRecordEvidence` collects browser drivers; frontmatter runs at build time and cannot hold one (B).

## Taken

A's pick under full autopilot, not operator words: 1a. (A,B,C)

Reason: frontmatter cannot change a motion verdict, so parsing it only creates false failures (signposts 1a). Removing it fixes both reported failures and every later "frontmatter is not plain JS" case with fewer lines. Rejected 1b: keeps a parser and adds a per-record option for code that cannot affect the result. Standing dissent: none.

Binding avoidance mechanisms:
- Template line and column numbers stay exact: template records are built from the original record's offsets (`embeddedRecord`), never from a re-based slice.
- Empty frontmatter (`---` followed directly by `---`) is recognized as frontmatter and skipped (C).
- The `frontmatter` parse-error offset row in `scripts/verify-fixtures.ts` tests the removed behavior and is deleted with its reason; a frontmatter syntax error is left to `astro build` (B).
- Not charted: a `---` line inside a frontmatter template string ending the frontmatter early (pre-existing, unreported, B P2).
