# Plan: render-census-and-meta

Debate off (`debate: 'no'`); synthesis is direct from brief + design + live surfaces.

## Decisions

- **D1 — Census source is extracted data, not writer markdown.** The 433 dropped paragraphs were `blocks[].content` values in `src/data/**/*.json` that page files never rendered (intake F39). The census enumerates every `blocks[].content` paragraph (plus SECONDARY `data.content`) in per-page data files and asserts presence in that page's built HTML. Writer-file comparison stays with the mockup gate (design: sentences for mockup, paragraphs for render census).
- **D2 — New shared library `_shared/libraries/render-paragraph-coverage/`** mirroring `image-slot-coverage`/`mockup-paragraph-coverage` layout: `run-coverage.ts --handoff <test-verify-handoff>`, `lib/` modules, `verify-fixtures.ts`, `kit/fixtures/`, `INDEX.md`. Report written via `report-emitter` to `<log_path>.render-coverage.json` (never to `log_path` — A99).
- **D3 — Handoff resolution reuses the image-slot-coverage pattern.** Producer handoff = `inputs.phase_handoff_path` (dev-build-astro run). `project_path` resolves from `inputs.project_path`/`output_path` candidates; `dist_path` from `inputs.dist_path`/`outputs.dist_path`/`outputs.deliverable_dir` else `<project>/dist` (no build fallback — the census verifies an existing build; missing dist is `MISSING_DIST` halt). `composition_maps_path` from test-verify or producer inputs.
- **D4 — Data-file → route pairing.** CUSTOM: `composition_maps_path/custom/<slug>.json` `page` field is the route; data file `src/data/pages/<slug>.json` (`homepage`→`home.json` alias per verify-composition-coverage.js:122-124). TEMPLATE: `templates/<type>.json` `pages[]` slugs pair `src/data/<family>/<slug>.json` to the dist route whose final path segment equals the slug; zero matches → `PAIRING_UNMATCHED_FILE`, >1 → `PAIRING_AMBIGUOUS_ROUTE`. No composition maps → last-segment match for every data file with the same halt rules. `src/data/shared/*`, `_*.ts`, and `.ts` data modules are excluded (reported as `skipped_files` with reason).
- **D5 — Paragraph extraction reuses mockup-paragraph-coverage internals.** Export `extractWriterParagraphs` (rename-neutral: extract the line-loop into an exported `extractParagraphsFromLines(lines, file)` helper the existing function wraps) plus `normalizeText`, `MIN_PROSE_CHARS`, `matchParagraph`, `paragraphReport`, `extractMockupCorpus` (rename-neutral reuse for HTML→text), `CoverageHalt` pattern. New lib adds `data-extractor.ts` (walk `src/data`, collect `blocks[].content` + top-level `content` strings, split on blank lines, strip inline markdown: `[t](u)`→`t`, `**`/`__`/`~~` markers, backticks, `![alt](u)`→alt) and `route-pairing.ts` (D4). Markdown-strip happens before `normalizeText` so rendered HTML text matches.
- **D6 — Report shape.** Per-route `{ route, data_file, status, missing_count, paragraphs: ParagraphReport[] }` plus top-level `status`, `checked_routes`, `failed_routes`, `skipped_files`, `skipped` paragraphs. FAIL exit 1 when any `missing_count > 0`; HALT exit 2 on pairing/marker/input failures. `render-coverage.md` cites `RENDER_PARAGRAPH_MISSING:<route>:<count>` per failing route.
- **D7 — `kit/section-content.ts` is a copy-into-project reader** (like `pattern-asset-base.js` → `src/scripts/asset-base.js`): copied to `src/utils/section-content.ts`, exporting `sectionParts(entry)`, `sectionBody(entry)`, `sectionProse(entry)`, `itemText(item)`, `firstLink(entry)` per A100 — the single reader of `{shape, content}` blocks so page files never hand-parse `block.items`/`block.intro`/`entry.body`. `pattern-page-template.astro` and `page-assembly.md` examples switch to it; `dev-assemble-batch` SKILL.md gains the forbid-page-local-block-parsing rule (A100 second half).
- **D8 — Meta plan summary script.** New `test-verify/scripts/meta-plan-summary.js`: args `--mapping <meta-mapping.md> [--dist <dist_path>]`. Parses the mapping tables (Quick Reference + Page-by-Page) into `{route,title,description,primary_keyword}` records, and when `--dist` is given spawns `extract-meta-slice.js <dist>` for rendered records. Emits one JSON summary: per-route plan rows, plan-side uniqueness/length violations (`META_PLAN_TITLE_OVERCAP`, `META_PLAN_TITLE_DUPLICATE`, `META_PLAN_DESCRIPTION_*`), and rendered rows when present. Planning subroutines generate their Summary table from this output; `meta-content-coverage.md` consumes the same JSON instead of re-deriving in prose.
- **D9 — Parser lives in `_shared/libraries/meta-slice/meta-mapping.js`** (CJS, beside `index.js`) exporting `parseMetaMapping(markdown)` + `normalizeRouteKey`, so the summary script and any future consumer share one parser. `meta-slice.md` contract doc gains a paragraph naming the new module.
- **D10 — `meta-content-coverage.md` rewrite keeps every existing FAIL code and threshold.** Steps 9-10 (plan-correspondence) now read the script's JSON output; discovery rules (workspace-root walk, glob, ambiguous→`META_PLAN_AMBIGUOUS`, unreadable→`META_PLAN_UNREADABLE`) stay in the subroutine, which passes the resolved path via `--mapping`. `coverage_basis` stays `scope=census`.
- **D11 — Fixture test for criterion 4.** `render-paragraph-coverage/scripts/verify-fixtures.ts` + `kit/fixtures/`: `fail-dropped-paragraph-nonfirst-route` (two routes, one `blocks[].content` paragraph absent from the second route's HTML → exit 1, report names the route + count) and `pass-restored` (same fixture with the paragraph present → exit 0). Wired into `package.json` as `validators:verify-render-coverage-fixtures` and appended to `framework:verify:core` beside the mockup entry.

## Read-first paths

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{writer-extractor,matcher,normalizer,mockup-extractor,types}.ts` — reuse surface for D5
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/{handoff,html-files}.ts` — handoff/dist resolution + route enumeration pattern for D3/D4
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/{run-coverage,verify-fixtures}.ts` + `INDEX.md` — runner/report/fixture shape
- `.claude/skills/test-verify/subroutines/verify/{render-coverage,meta-content-coverage,mockup-content-coverage}.md` — subroutine contract style
- `.claude/skills/test-verify/scripts/{extract-meta-slice.js,test-meta-content-coverage.ts}` — JSONL spawn pattern + existing meta assertions to preserve
- `.claude/skills/_shared/libraries/meta-slice/{index.js,meta-slice.md}` — where the mapping parser lands
- `.claude/skills/dev-build-astro/kit/{contracts.md,pattern-page-template.astro,pattern-asset-base.js}` — storage shapes + copy-into-project precedent
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — ad-hoc block access to replace
- `.claude/skills/dev-assemble-batch/SKILL.md` — where the no-local-parsing rule lands
- `.claude/skills/test-audit-technical-seo/subroutines/planning/{meta-tag-generation,ecommerce-meta-tag-generation,national-meta-tag-generation}.md` — prose summaries to script
- `issues/chart/skill-lane-rebuild/INTAKE.md` F39 (A100-A102) — evidence

## Interfaces

```ts
// _shared/libraries/render-paragraph-coverage/scripts/lib/types.ts
interface RenderCoverageReport {
  status: 'pass' | 'fail';
  checked_routes: string[];
  failed_routes: string[];
  skipped_files: { file: string; reason: string }[];
  skipped: ParagraphReport[];              // reused type
  reports: RouteReport[];
}
interface RouteReport {
  route: string;
  data_file: string;
  status: 'pass' | 'fail';
  missing_count: number;
  paragraphs: ParagraphReport[];           // reused type
}
// halt codes: MISSING_INPUT | MISSING_DIST | PAIRING_UNMATCHED_FILE | PAIRING_AMBIGUOUS_ROUTE | MANIFEST_SHAPE_MISMATCH
```

```ts
// dev-build-astro/kit/section-content.ts (copied to src/utils/section-content.ts)
export interface SectionBlock { heading?: string; content: string; shape?: string }
export function sectionParts(entry: unknown): SectionBlock[]        // all blocks, never truncated
export function sectionBody(entry: unknown): string                  // joined block content
export function sectionProse(entry: unknown): string[]               // paragraph strings
export function itemText(item: unknown): string                      // one item's text
export function firstLink(entry: unknown): { text: string; href: string } | null
```

```js
// _shared/libraries/meta-slice/meta-mapping.js
parseMetaMapping(markdown) -> Map<normalizedRoute, {route,title,description,primary_keyword}>
normalizeRouteKey(route) -> string   // lowercase, strip fragment, leading /, trim trailing / except /
```

```text
// test-verify/scripts/meta-plan-summary.js
node meta-plan-summary.js --mapping <meta-mapping.md> [--dist <dist_path>]
stdout: {"plan": MetaMappingRecord[], "plan_violations": string[], "rendered": MetaRecord[]|null}
exit 0 always on readable input; unreadable mapping → exit 2 META_PLAN_UNREADABLE
```

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` | Export paragraph-extraction helper for reuse (no behavior change) | 2 |
| 2 | `_shared/libraries/render-paragraph-coverage/` (new) | `INDEX.md`, `run-coverage.ts`, `lib/{types,handoff,html-files,data-extractor,route-pairing,coverage-core}.ts` | 2 |
| 3 | `_shared/libraries/render-paragraph-coverage/kit/fixtures/` + `scripts/verify-fixtures.ts` | fail/pass fixture pair (dropped paragraph on non-first route) | 4 |
| 4 | `package.json` | `validators:verify-render-coverage-fixtures` script + `framework:verify:core` entry | 4 |
| 5 | `.claude/skills/test-verify/subroutines/verify/render-coverage.md` | Rewrite: run census runner, per-route missing counts, census coverage_basis | 2 |
| 6 | `.claude/skills/dev-build-astro/kit/section-content.ts` | New reader module (D7) | 1 |
| 7 | `.claude/skills/dev-build-astro/kit/pattern-page-template.astro` | Use reader instead of ad hoc access | 1 |
| 8 | `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` | Replace inline `blocks.filter` example + ad-hoc access with reader; add copy step | 1 |
| 9 | `.claude/skills/dev-assemble-batch/SKILL.md` | Forbid page-local block parsing; require section-content helpers | 1 |
| 10 | `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` + `meta-slice.md` | New parser module + contract note | 3 |
| 11 | `.claude/skills/test-verify/scripts/meta-plan-summary.js` | New summary script (D8) | 3 |
| 12 | `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` | Consume script JSON for plan-correspondence; keep all codes | 3 |
| 13 | `.claude/skills/test-audit-technical-seo/subroutines/planning/{meta,ecommerce-meta,national-meta}-tag-generation.md` | Summary produced by script output, not prose | 3 |
| 14 | `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` | Extend to cover `meta-plan-summary.js` output shape (plan violations + rendered rows) | 3 |

## Verification

1. `bun validators:verify-render-coverage-fixtures` → fixture with dropped paragraph on route 2 exits 1 and report lists that route's `missing_count: 1`; restored fixture exits 0. (criterion 4)
2. `bun run hooks:parity && bun run contracts:verify` (configured `checks.test`) clean.
3. `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` still green after the writer-extractor export refactor.
4. `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <fixture meta-mapping.md> --dist <fixture dist>` emits plan rows + rendered rows; an over-cap planned title appears in `plan_violations`.
5. `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` green.
6. `bun run skills:typecheck` covers new TS under the existing glob if the tsconfig includes `_shared/libraries` — confirm and add the new files to the typecheck list only if the existing entry pattern requires it.

## Notes / open limitations

- **L1:** Template-route pairing by final-segment slug match can halt `PAIRING_AMBIGUOUS_ROUTE` on sites where two families legitimately share a slug (e.g. `/services/x/` + `/locations/x/`). That is a real open limitation: the composition `pages[]` carries slugs, not URLs, so no better authority exists without IA input. Accepted — halt is loud, never a silent mis-pair.
- **L2:** `.ts` data modules (`src/data/<family>/<slug>.ts`) are skipped, not censused; JSON is the Mode-A canonical shape. Recorded in `skipped_files`.
- **L3:** `meta-plan-summary.js` reuses `extract-meta-slice.js` by spawning it (same pattern as `test-meta-content-coverage.ts`), not by importing `meta-slice/index.js` — keeps one CLI surface.
- Brief vs design: no conflicts found. A103 (orchestrator one-row deliverable edit) is out of scope — not in this leaf's owned files.
