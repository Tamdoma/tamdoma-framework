# Plan: export-ingest

Debate is off (`debate: "no"`); this synthesis integrates the brief and locked design directly. The G2b recording is the sole real 24.3 evidence; all column and zero-match shapes below come from it (`issues/chart/seo-crawl-exports/recordings/modernmedicalfl-2026-10-18-candidates/`, run `2026-10-18T11-03-29Z-d91f1b47`, untracked in the registered checkout — copied into a committed skill fixture by this leaf).

## Decisions

- D1 — Export tier: append the nine 24.3-verified selectors to `EXPORT_TIER_FLAGS.full.exportTabs` in `integrations/seo-spider/shared.ts`: `Content:All`, `Images:All`, `JavaScript:All`, `Pagination:All`, `Security:Missing HSTS Header`, `Security:Missing X-Content-Type-Options Header`, `Security:Missing X-Frame-Options Header`, `Security:Missing Content-Security-Policy Header`, `Security:Missing Secure Referrer-Policy Header`. `EXPORT_TIER_FLAGS` stays the single authority; core and extended unchanged.
- D2 — Selector declarations: add an `Export Selector` column to the Tab Exports, Bulk Exports and Saved Reports registry tables in `spider-findings-ingest.md`. Cell format per selector: `` `selector`@`tier` `` (comma-separated list for multi-selector rows; `—` for rows without a crawl selector — `page-inventory`, `schema-values-input`, `pagespeed`, `schema-values`). The drift check reads these declarations; no runtime prose parsing. Mapping: `internal-all` `Internal:All`@`core`; `response-codes-4xx` `Response Codes:Client Error (4xx)`@`core`; `response-codes-5xx`, `page-titles`, `meta-description`, `h1`, `canonicals`, `directives`, `images-missing-alt`, `links-inlinks` @`extended`; `h2`, `structured-data`, `sitemaps`, `security`, `url`, `content`, `pagination`, `hreflang`, `javascript`, `images-all`, `links-outlinks`, `redirects-3xx-inlinks`, `crawl-overview`, `redirect-all`, `redirect-chains`, `structured-data-detail`, `security-missing-header` @`full`. `crawl-overview` `Crawl Overview` is declared @`core` (it is in `saveReport` at every tier).
- D3 — Column declarations from the G2b recording (BOM stripped): `images-all` required `Address`, `Dimensions`; optional `Content Type`, `Size (Bytes)`, `IMG Inlinks`, `Indexability`, `Indexability Status`; no `image-alt` conclusions (missing-alt stays with `images-missing-alt`); output categories keep `image-asset` only. `content` required `Address`; optional 24.3 columns incl. `No. Near Duplicates`, `Closest Near Duplicate Match`, `Flesch Reading Ease Score`, `Readability`, `Spelling Errors`, `Grammar Errors`; empty post-analysis cells are *unavailable measurements*, never zero defects — ingest writes an unavailable note, not a defect count. `pagination` required `Address`; optional `rel="next" 1`, `HTTP rel="next" 1`, `rel="prev" 1`, `HTTP rel="prev" 1`, `Canonical Link Element 1`, `HTTP Canonical`, `Meta Robots 1`, `X-Robots-Tag 1`, `Indexability`, `Indexability Status`. `javascript` required `Address`; optional the HTML/Rendered pairs (`HTML Title`/`Rendered HTML Title`, `HTML H1`/`Rendered HTML H1`, `HTML Meta Description`/`Rendered HTML Meta Description`, `HTML Canonical`/`Rendered HTML Canonical`, `HTML Meta Robots 1`/`Rendered HTML Meta Robots 1`), link counts, `JS Error`/`JS Warning`/`JS Info`/`JS Debug`/`JS Issue`. `images-missing-alt` required stays `Address` (G2b header has no `Alt Text` column — optional list corrected to the real columns).
- D4 — `security-missing-header` handler: one row covering pattern family `security_missing_*_header` with all five selectors @`full`; required `Address`; extraction maps each row's `Address` plus the filter identity (selector name verbatim in evidence) to one `security-header` finding naming `source_file`. Header-only files emit zero findings and no gap. `security` (`security_all`) keeps its inventory behavior; `security-header` findings from `Security:All` still require explicit header-evidence columns. `security_missing_*` files must not match the `security` handler's `security_all` pattern (normalization is literal; add an order/anchor note in the row).
- D5 — Ingest preflight: new deterministic script `scripts/check-ingest-input-completeness.ts --manifest-path <path>`, run as Process step 1 by the ingest agent and by triage's preconditions only through ingest. It reads `manifest.export_tier`, collects the registry's declared selectors at tiers ≤ the manifest tier (shared parser `scripts/lib/ingest-registry.ts`, also used by the drift test — one source of truth for registry rows), resolves each handler's pattern family against `raw/` basenames after the documented normalization, and fails (exit 1, stdout JSON `{incomplete:[{handler, missing_files, missing_columns}]}`) when a promised file or required column is absent. Exit 0 prints `{complete:true}`; usage/IO errors exit 2. On exit 1 the agent reports the named files/columns, publishes no findings pack and does not run triage — the same stop semantics as the manifest-incomplete halt already in Process. Core/extended bundles check only their promised handlers, so a core bundle missing `images_all.csv` keeps today's `data_not_available` gap finding. Run Artifacts (`pagespeed-ranked.json`, `schema-values.json`) are outside the check — their rows declare `—` and keep conditional rules.
- D6 — G2b input fixture: copy `manifest.json` + all 32 `raw/` CSVs byte-identical into `kit/fixtures/modernmedicalfl-g2b-full/` with an `INDEX.md` (provenance: run `2026-10-18T11-03-29Z-d91f1b47`, site `https://modernmedicalfl.com/`, 24.3, tier full; `crawl.seospider` absent by design; `vps_host_alias` already redacted upstream). No scrubbing — this is the real bundle the criteria name.
- D7 — Capture driver parameterization: `capture-page-inventory-ingest.ts` gains `--manifest <abs path>` (default current `MANIFEST_REL`) and `--dest <abs case dir>` (default current `CASE_DIR`). The driver copies the manifest's containing bundle (`manifest.json` + `raw/`) into the consumer under the temp rel, derives `site_slug` and `case` name from the manifest, keeps `EVIDENCE_DIR`-per-dest evidence and writes `meta.json.case`/`meta.json.capture_command` reflecting the invocation. `CAPTURE_COMMAND` string updates to the parameterized form; existing recording keeps replaying (its `meta.json` is not re-generated).
- D8 — New recording: `kit/fixtures/recordings/modernmedicalfl-g2b-full/` produced by one real `claude -p` run of the analysis stage against the G2b bundle through the parameterized driver, committed beside `technical-page-inventory`. Replay assertions extend `test/ingest-recording.test.ts`: new recording `meta.json`/session presence and dispatch, plus findings shape — ≥1 `image-asset` finding with `Dimensions` evidence from `images_all.csv`, no `image-alt` finding sourced from `images_all.csv`, ≥1 `pagination` finding carrying `rel="next" 1`/`rel="prev" 1` evidence, an unavailable-measurement note for near-duplicate cells (no zero-defect near-duplicate count), 152 `security-header` findings from `security_missing_contentsecuritypolicy_header.csv` (one per row) each naming the CSP filter, zero `security-header` findings sourced from the four header-only files, and no `data_not_available` finding naming `images-all`, `content`, `pagination`, `javascript` or `security-missing-header`. No positive defect count is required.
- D9 — Run shape: serial-solo. Every unit touches `spider-findings-ingest.md` (shared file) and U3/U4 depend on U1/U2 landing first; no wave can hold >1 unit, so A implements the plan itself with no workers.
- D10 — Limit preserved: near-duplicate and semantic-similarity columns are empty without post-crawl analysis the builder does not run; recorded as a proof limit, not a defect.

## Read-first

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — handler registry, discovery rules, Process, Conditional Handler Rules.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `data_not_available` severity/fixability rows; gap wording.
- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` (:137-178), `buildScreamingFrogCommand` (:577), `ExportTier` type, `siteSlugFromUrl`.
- `integrations/tests/seo-spider-shared.test.ts` — existing tier tests; `extends the full tier…` test at ~:321 asserts the new selectors absent and must change.
- `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` — driver; constants at :37-44, :271-272; deletes dest at :253.
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — replay-test shape to extend.
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` — CSV parser for the new lib/tests.
- `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` + `INDEX.md` — fixture manifest shape (export_tier `extended`).
- `issues/chart/seo-crawl-exports/recordings/modernmedicalfl-2026-10-18-candidates/` (registered checkout) — G2b bundle source; headers verified: `images_all` has `Dimensions` and no `Alt Text`; `security_missing_*` share `security_all`'s 10 columns; pagination quoted `rel` columns; content has `No. Near Duplicates`.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — consumer contract the driver uses.
- `package.json` — `test:technical-page-inventory` (:42) is the criterion runner; `skills:typecheck` (:186) lists skill scripts — add the new script path.

## Interfaces

- `scripts/lib/ingest-registry.ts` exports `parseIngestRegistry(mdPath): HandlerRow[]` where `HandlerRow = { handler, patterns: string[], requiredColumns: string[], selectors: {name: ExportTier-scoped string, tier: ExportTier}[] }`. Parser reads the registry tables only (no prose); `—` selector cells yield `selectors: []`. CSV header comparison strips UTF-8 BOM and uses `parseCsv` on row 1.
- `check-ingest-input-completeness.ts --manifest-path <p>` → exit 0 `{complete:true}` / exit 1 `{incomplete:[…]}` naming files+columns / exit 2 usage. Filename→file resolution: raw-basename normalization per ingest rules.
- Command-side flag split for drift tests: parse the built command's three quoted groups after `--export-tabs`, `--bulk-export`, `--save-report`.
- Capture driver CLI: `--manifest <abs>` and `--dest <abs case dir>`; derives `site_slug` from `manifest.site_slug` (fallback `siteSlugFromUrl(manifest.site)`) and `meta.json.case` from manifest `site_slug`.

## Waves (serial-solo per D9)

- U1 (wave 1) — `integrations/seo-spider/shared.ts` full tier +9 selectors; `spider-findings-ingest.md` `Export Selector` column, five updated rows, new `security-missing-header` row, preflight Process step, Conditional/Validation text; `package.json` `skills:typecheck` add `check-ingest-input-completeness.ts` (landed with U2's script but listed here if typecheck references it). Owns: shared.ts, ingest md, package.json.
- U2 (wave 2, after U1) — `scripts/lib/ingest-registry.ts` + `scripts/check-ingest-input-completeness.ts`; G2b input fixture + INDEX.md; ingest md preflight wording final. Owns: scripts/lib/ingest-registry.ts, check-ingest-input-completeness.ts, kit/fixtures/modernmedicalfl-g2b-full/, ingest md (preflight section).
- U3 (wave 3, after U2) — capture driver `--manifest`/`--dest`; real `claude -p` capture on G2b → `kit/fixtures/recordings/modernmedicalfl-g2b-full/`; existing recording untouched. Owns: capture-page-inventory-ingest.ts, kit/fixtures/recordings/modernmedicalfl-g2b-full/. Shared test resource: one `claude -p` session; serial.
- U4 (wave 4, after U1-U3) — green pass of all criterion tests; replay-test expectations already committed red-first. Owns: test files (adjustments only under the implement-issue exceptions).

No agent or human doc other than the two subroutine docs and the fixture INDEX.md is affected; SKILL.md routes/lines 289-291 already name ingest→triage and need no change (verified live: route table unchanged).

## Criterion proofs

1. **Nine tabs in the built full-tier command + drift check fails on removal.**
   - Observation: `buildScreamingFrogCommand(exportTier:'full')` output contains each of the nine selector strings; the drift test `declared registry selectors are requested by their tier's built command` reads `spider-findings-ingest.md` declarations and asserts each declared selector appears in the matching flag group of the command built at its declared tier — removing `Images:All` from `EXPORT_TIER_FLAGS` (or deleting the row's declaration) turns it red.
   - Test: `integrations/tests/seo-spider-shared.test.ts` — updated `extends the full tier…` (now asserts presence, `Test-Change` trailer citing the locked design export set) + new drift describe. Command: `akrogon run-check --name "c1 tier command + drift" -- bun test ./integrations/tests/seo-spider-shared.test.ts`.
   - Size: seconds. Rerun: any change to `EXPORT_TIER_FLAGS` or the registry tables.

2. **Recording ingest finds each file via registry with declared required columns present; obsolete declarations rejected; extraction checks.**
   - Observations: (a) deterministic `registry declarations match G2b fixture headers` — parses `spider-findings-ingest.md` required/optional columns and the fixture CSV headers; restores an obsolete optional column (e.g. `Alt Text` on `images-all`) → red; (b) replay assertions on the recorded `findings.json` listed in D8.
   - Test: new `test/seo-findings-ingest.test.ts` (registry-vs-fixture + completeness cases) and extended `test/ingest-recording.test.ts`. Command: `akrogon run-check --name "c2 ingest registry + replay" -- bun test ./.claude/skills/test-audit-technical-seo/test/`.
   - Size: seconds. Rerun: registry columns, fixture, or extraction-notes change.

3. **Missing-CSP → 152 `security-header` findings naming the filter; four header-only files → zero findings, no gap.**
   - Observation: recorded `findings.json` — count `security-header` findings with `source_file === 'security_missing_contentsecuritypolicy_header.csv'` equals CSV data-row count (152); zero findings carry the other four `source_file` values; no `data_not_available` names `security-missing-header`.
   - Same test/command as criterion 2. Size: seconds. Rerun: handler extraction or fixture change.

4. **Full-tier stop on missing promised file/column; lower tiers keep gap; run artifacts exempt.**
   - Observations: `check-ingest-input-completeness.ts` exit 1 naming `images_all.csv` on a copied bundle with that file deleted; exit 1 naming `Dimensions` on a header-edited copy; exit 0 `{complete:true}` on the complete bundle; exit 0 on a core-tier synthetic manifest without `images_all.csv` (conditional gap stays ingest-side); `pagespeed-ranked.json` absent never enters `incomplete` (no selector declared).
   - Test: `test/seo-findings-ingest.test.ts` completeness describe. Command: `akrogon run-check --name "c4 completeness preflight" -- bun test ./.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts`.
   - Size: seconds. Rerun: script, registry, or manifest-shape change.

5. **One real `claude -p` ingest-stage capture on G2b through driver manifest/dest args, committed; existing recording replays.**
   - Observations: `kit/fixtures/recordings/modernmedicalfl-g2b-full/meta.json` exists, `capture_command` names `--manifest`/`--dest`, session.json has exactly one `test-audit-technical-seo` dispatch, recorded findings.json is a successful pack (findings array present — the preflight stop would have produced none); argument-validation test (usage exit non-zero, bad manifest rejected) proves the new flags parse; existing `technical-page-inventory` replay tests stay green.
   - Test: `test/seo-findings-ingest.test.ts` driver-arg case + extended `test/ingest-recording.test.ts`. Command: `akrogon run-check --name "c5 driver + recordings" -- bun test ./.claude/skills/test-audit-technical-seo/test/`.
   - Size: minutes for the real capture at implement; seconds for replay. Rerun: driver or recording change.

Checks: `checks.cheap` (`akrogon run-check --name 'cheap' -- …bun run framework:verify:cheap`) covers the integration test file and skill typecheck; no additional merge-scope check is added — the brief names none.

## Red-test plan (committed before product code)

- Commit T1 (test-only): new `test/seo-findings-ingest.test.ts` (drift + completeness + driver-arg cases), extended `test/ingest-recording.test.ts` (new recording replay block), updated `integrations/tests/seo-spider-shared.test.ts` full-tier assertions (`Test-Change: integrations/tests/seo-spider-shared.test.ts locked design export-set — nine 24.3-verified selectors join full` trailer), G2b fixture `kit/fixtures/modernmedicalfl-g2b-full/` + INDEX.md (input the tests already name).
- Intended red at synthesis: drift describe (declarations absent), completeness describe (script absent), driver-arg case (flags absent), new-recording replay block (recording absent), updated full-tier assertions (selectors absent). Not compared at this phase; run once to record the red output below.

## Recorded red (plan.synthesis, on HEAD before product code)

- `check c1 tier command + drift: 1` — `extends the full tier with the nine 24.3-verified export tabs` fails: `full tier must request Content:All` (built command's `--export-tabs` group ends at `Hreflang:All`). Log: implementation/check-c1%20tier%20command%20%2B%20drift-1792323433768-1673858.log (run f0a4c4b9).
- `check c2 ingest registry + replay: 1` — unhandled `Cannot find module '../scripts/lib/ingest-registry'` plus 7 red replay tests (`the G2b recording is committed…` through `no data_not_available names the full-tier promised handlers`, all MISSING_PREREQ). Log: implementation/check-c2%20ingest%20registry%20%2B%20replay-1792323435560-1674104.log (run e8e8173b family).
- `check c4 completeness preflight: 1` — same missing `ingest-registry` module; all completeness + driver-arg cases unreachable until U2/U3 land. Log: implementation/check-c4%20completeness%20preflight-1792323437955-1674804.log.

Tests committed as `20d9ceedc` (test-only, before any product code).

## Operator blockers

None. `env_names` is empty; `akrogon status` shows no `Missing:` env lines. The capture run uses `claude -p` on the local subscription lane (same as the existing driver) — no new credential.

## Implementation notes

- 2026-10-18 check.repair B: restrict the new completeness stop to full tier, preserving partial core/extended ingest as required by brief What (full-tier preflight) and design Sensor. This corrects D5's conflicting lower-tier promise check.
