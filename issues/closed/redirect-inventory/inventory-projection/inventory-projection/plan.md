# Plan: inventory-projection

Debate: off (`debate: no`). Synthesized from brief.md and design.md against the live checkout.

## Decisions

- D1: `build-redirect-inventory.ts` drops its private `parseCsv` and imports `parseCsv` from `./lib/parse-csv` (BOM strip inside). The fixtures harness imports the same lib module for its parser test and CSV row building.
- D2: Required columns are `Address`, `Status Code`, `Content Type`. `Canonical Link Element 1` stays optional (blank resolves to the crawled URL). A missing required column fails naming the internal path and the file's headings.
- D3: Row classification order is `status` → `media-type` → `hashbang`. Non-200 rows count under `status` grouped by the raw status value (blank included). 200 rows whose media type (text before `;`, trimmed, lowercased) is not exactly `text/html` or `application/pdf` count under `media-type` grouped by the normalized value (blank included). 200 eligible rows whose parsed hash starts `#!` count under `hashbang` and their raw address is appended to `hashbang_urls`. The pre-existing `not HTTP(S)`, credentials and outside-origin throws stay in place for kept rows.
- D4: Kept rows are grouped by `url.pathname`. `original_url` is `new URL(address).href` with the fragment kept (query kept); `source`/`normalized_path` are the pathname. Canonical is the trimmed export value, or the fragment-free serialized page URL when blank; the fragment is stripped from any canonical before serializing with `.href`.
- D5: Within a path group, more than one distinct fragment-free page URL means distinct query variants: fail with the path and every raw original URL. One page URL with more than one distinct canonical: fail with the path and every raw original URL. Otherwise rows coalesce into one entry whose `original_url` comes from the fragment-free row when one exists, else the first row; `coalesced_rows` counts merged rows (group size minus one).
- D6: Diagnostics keep raw CSV strings: collision/disagreement failures and `hashbang_urls` list the raw `Address` field, not serialized URLs.
- D7: `projectInventory` returns `{ entries, summary }`. New export `buildInventoryReport(siteRoot, schemaPath): { inventory, summary }`; `buildInventory` keeps its `Inventory` signature as a wrapper. `createRedirectInventory` returns `{ inventory, summary }`, writes `report.inventory` (never the summary) to the output file, and gains an optional `crawlRoot` option that skips `runCrawl` and reads that directory directly. The CLI accepts `--crawl-root <dir>` and its single JSON line is `{"outputPath": ..., "summary": {...}}`.
- D8 (answers "Open for the plan: the summary's key names"): `summary` = `{ raw_rows, excluded: { status: {<status>: count}, "media-type": {<normalized type>: count}, hashbang: <count> }, coalesced_rows, emitted_entries, hashbang_urls: [raw URLs] }`. `raw_rows` counts data rows after the header; `raw_rows === excludedTotal + coalesced_rows + emitted_entries`.
- D9: Coverage wording narrows to "eligible crawled HTML and PDF server paths" at `verify-redirect-continuity.ts:361`, `verify/redirect-continuity.md:47,49`, and `extension.md:5,21`. The prep subroutine text is rewritten to describe the narrowed scope and to direct the runner to record the command's JSON summary in the execution log (`handoff.outputs.log_path` per SKILL.md:341), naming `#!` routes as client routes outside server-path coverage.
- D10: Test data: `issues/` is sparse-excluded in leaf worktrees, so the recorded crawl is read from the byte-identical committed copy at `integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv` (sha256 matches `SHA256SUMS` `ed034a99…`; it keeps the recording's CRLF endings and BOM, while the `issues/` checkout is LF-normalized). Site root, `latest.json` and `manifest.json` are local test context; `manifest.site` is `http://localhost:18765` to match the recording's origin. Synthetic variations extend a copy of the recording where a column exists; the missing-`Content Type` case is a standalone synthetic CSV.
- D11: `createRedirectInventory` callers in the fixtures file move from `inventory.origin` to `report.inventory.origin`; the new criterion tests call it with stub `runCrawl`/`resolveSiteRoot` so no crawl runs.

## Read-first

- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — the projection being replaced.
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` — shared parser, BOM strip at :56.
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json` — unchanged contract; `format: uri` forces serialized URLs.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — harness and existing CSV fixtures.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:361` — `coverage_basis.surface`.
- `integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv` — recorded 2026-10-13 crawl (BOM, CRLF, 6 HTML rows).
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/extensions/redirect-continuity/extension.md` — doc surfaces.
- `issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/` — recording provenance (main checkout only; sparse-excluded here).

## Interfaces

- `buildInventoryReport(siteRoot: string, schemaPath: string): { inventory: Inventory; summary: InventorySummary }`
- `InventorySummary = { raw_rows: number; excluded: { status: Record<string, number>; "media-type": Record<string, number>; hashbang: number }; coalesced_rows: number; emitted_entries: number; hashbang_urls: string[] }`
- `createRedirectInventory(options, deps): Promise<InventoryReport>`; `RedirectInventoryOptions` gains `crawlRoot?: string`.
- Exclusion reasons: `status`, `media-type`, `hashbang`. Failure messages list raw original URLs and the path.
- Inventory file, schema, and `InventoryEntry` shape unchanged.

## Checklist (waves)

### Wave 1

- U1 `build-redirect-inventory.ts` projection rewrite (D1–D8): owns `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`. No shared test resource; lands first within its own file.
- U2 Coverage wording + prep doc (D9): owns `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (line 361 string only), `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/extensions/redirect-continuity/extension.md`, `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`. Disjoint paths from U1, no dependency → shares wave 1.

Doc note: the affected human docs are the three markdown files in U2; no agent doc is affected beyond them.

## Tests written at synthesis

All in `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (one commit before product code, `Test-Change` trailer citing #267 and this brief):

- `recorded real crawl projects six HTML entries with balanced summary` — criterion 1.
- `eligible projection excludes asset media types and keeps PDF rows` — criterion 2 (assets, PDF, summary grouping, no collision).
- `missing Content Type column fails naming file and headings` — criterion 2.
- `anchor rows coalesce to the fragment-free path and blank canonical falls back fragment-free` — criterion 2 (coalesce, anchor-alone, blank canonical).
- `anchor rows with disagreeing canonicals fail listing every original URL` — criterion 2.
- `hashbang rows are excluded and listed while the bare path stays` — criterion 2.
- `distinct HTML and PDF query variants on one path fail naming path and URLs` — criterion 2.
- `coverage basis names eligible crawled HTML and PDF server paths` — criterion 3 wording.
- `CLI prints the classification summary` — criterion 1/2 summary on the real CLI via `--crawl-root`.

Updated existing cases (old expectations changed by the brief): the three hand-typed crawl CSVs gain a `Content Type` column (they would now fail the required-column check); `parseCsv` imports the lib module; the query-variant `expectThrow` text moves to the new message; `createRedirectInventory` call sites read `.inventory`.

## Verification

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun` fixture run: replay test FAILs now (old code red on BOM / missing summary), PASSes after; six entries, `%C3%A9` serialization, balanced summary, `buildProposedMap` accepts the written file | `akrogon run-check --name redirect-continuity-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | seconds | Any change to projection, parser, recording fixture, or schema |
| 2 | Same run: eight synthetic cases red now, green after; exclusion groups, coalescing, hashbang list, both collision failures | same as above | seconds | Same |
| 3 | `bun run test:redirect-continuity` (tsc + fixtures) green end-to-end incl. surface wording test | `akrogon run-check --name redirect-continuity -- bun run test:redirect-continuity` | under a minute | Same plus type changes |
| 4 | Sensitivity: with implementation landed, restore the private parser → replay test red on BOM; drop the media-type filter → asset test red; throw on fragments again → anchor tests red. Revert each break after observing. | `akrogon run-check --name redirect-continuity-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | minutes | Once at implementation, and on any later projection change |

## Intended-red record

`check redirect-continuity-fixtures: 1 …/check-redirect-continuity-fixtures-1792287340483-653383.log`: 24 passed, 11 failed. Intended reds:

- `recorded real crawl projects six HTML entries` — `Crawl export lacks Address or Status Code columns` with BOM'd `\uFEFFAddress` heading (private parser, no BOM strip).
- `eligible projection excludes asset media types` — same BOM failure (proves the recording exercises the parser break).
- `missing Content Type column fails` — old code does not require the column; run succeeded, message empty.
- `anchor rows coalesce …` / `anchor rows with disagreeing canonicals` — `Crawl address contains credentials or a fragment`.
- `hashbang rows are excluded` — same fragment throw.
- `distinct HTML and PDF query variants` — old `duplicate normalized 200 sources` without path or URLs.
- `coverage basis names eligible crawled HTML and PDF server paths` — old `every crawled-200 URL …` surface string.
- `CLI prints the classification summary` — old CLI ran the real crawl (no `--crawl-root`); failed on missing `SEO_SPIDER_SSH_KEY_PATH`.
- Changed-expectation reds: `query-bearing crawl URLs` (new message text), `redirect inventory invokes the old-origin crawl` (return now `{ inventory, summary }`).
- Deliberate-break mapping (criterion 4): BOM break → the two replay-driven tests red; media-type filter drop → the asset test red on entry count 8 vs 7; fragment throw restore → both anchor tests and the hashbang test red.
