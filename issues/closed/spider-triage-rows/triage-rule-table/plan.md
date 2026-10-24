# Plan: triage-rule-table

Direct synthesis (`debate: no`). Lock: brief done-criteria 1–4 and the design's binding decisions (1a merge to one rule table, 2b sitemap-only orphan, 3a lengths judged in triage at 160/70 `review-needed`, 4a one real recorded session on a new edge-case bundle).

## Decisions

- D1. The merged table heading is `## Rule Table`, columns `category | pattern | severity | fixability | guidance`, placed where `## Severity Table` sits today; `## Severity Table` and `## Fixability Table` are deleted. Every severity and fixability value the two old tables gave a pattern is preserved for that pattern; rows split where one pattern's fixability depends on intent (the existing `inlinks`/`internal-link`-style splits).
- D2. New `sitemap-membership` row: pattern "indexable URL found only in the sitemap" (`Internal:All` `Inlinks` = 0), severity `warning`, fixability split identical to the `inlinks` orphan rows (`auto-fixable` when the linking destination is already known, `review-needed` for linking strategy), guidance: add an internal link from a relevant page and keep the URL in the sitemap, removing it only when the page is unwanted. A `## Process` collapse step beside the AMP step plus a `## Validation` line state: a URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`.
- D3. `meta-description` merged rows rate a description over 160 or under 70 characters by `Meta Description 1 Length` as `warning` + `review-needed`, naming `libraries/on-page-elements-guide.md` Meta Descriptions as the cap source and stating the crawler's own character and pixel filter labels are not the rule; pixel width is context only. Ingest `meta-description` row emits raw `Meta Description 1 Length` and `Meta Description 1 Pixel Width` with no too-long/too-short verdict label. Guide line becomes one cap: over 160 too long, under 70 too short (the "~155-160" maximum-display line is reworded). Consequence: ingest now emits a length fact for every described URL it reports — it no longer knows which lengths are anomalous — so the merged table also gains a `meta-description` row for a present, in-range description (`info` + `external`, context only); without it in-range length facts would hit the Runtime Safety Rule. The G2b recording emitted zero `meta-description` findings, so this row only serves the new raw-fact emission.
- D4. Ingest `sitemaps` row states the orphan fact: an indexable sitemap URL whose `Internal:All` `Inlinks` is 0.
- D5. Patterns that had severity but no fixability gain one (confirmed against the file; report lists each with value and reason): `http-status` indexable 3xx → `review-needed`; `page-title` too short/too long → `review-needed`; `meta-description` too short/too long → `review-needed` (D3, imported trims rejected); `image-alt` very long → `review-needed`; `structured-data-summary` warnings-only → `review-needed`; `security-header` mixed content → `review-needed`; `redirect-chain` loop/broken target → `review-needed`; `redirect` inventory → `review-needed` (context/prioritization, matching `crawl-depth`); `h2` inventory-only note → `review-needed`; `hreflang` inventory-only note → `review-needed`; `external-link` high-count/inventory note → `review-needed`; `inlinks` low-count context → `review-needed`; `structured-data-detail` `Issue Severity` `Error` → `review-needed` and `Warning` → `review-needed`; `site-overview` is covered by `external` already; the new in-range `meta-description` row is D3. The implementation's leaf report carries the verbatim old-to-new table per pattern (lesson: write each named item verbatim).
- D6. Edge-case bundle `kit/fixtures/triage-rule-edges/`: `manifest.json` (`site: https://triage-edges.ref.test/`, `site_slug: triage-edges-ref-test`, `export_tier: "full"`, `structured_data_extraction: "enabled"`, status `complete`, `files[]` inventory) plus `raw/` and `INDEX.md`. Honest full tier = all 30 selector files the completeness preflight demands: `internal_all.csv`, `response_codes_client_error_(4xx).csv`, `response_codes_server_error_(5xx).csv`, `page_titles_all.csv`, `meta_description_all.csv`, `h1_all.csv`, `h2_all.csv`, `canonicals_all.csv`, `directives_all.csv`, `images_missing_alt_text.csv`, `images_all.csv`, `structured_data_all.csv`, `sitemaps_all.csv`, `security_all.csv`, 5 `security_missing_*_header.csv`, `url_all.csv`, `content_all.csv`, `pagination_all.csv`, `hreflang_all.csv`, `javascript_all.csv`, `all_inlinks.csv`, `all_outlinks.csv`, `redirection_(3xx)_inlinks.csv`, `contains_structured_data_detailed_report.csv`, `crawl_overview.csv`, `redirects.csv`, `redirect_chains.csv`, `structured_data_error_report.csv`. Non-edge files are header-only stubs carrying each handler's required columns (G2b shape proves a header-only security filter is a valid zero-match export; the preflight checks file presence and header columns only). `internal_all.csv` carries ~10 indexable HTML URLs with columns `Address, Content Type, Status Code, Status, Indexability, Indexability Status, Title 1, Meta Description 1, Meta Description 1 Length, Meta Description 1 Pixel Width, H1-1, Meta Robots 1, Canonical Link Element 1, Crawl Depth, Inlinks, Response Time, Redirect URL, Redirect Type, Word Count, Size (Bytes)`; `sitemaps_all.csv` lists all of them; `meta_description_all.csv` lists all of them; `crawl_overview.csv` carries the site key-values. Edge rows: `https://triage-edges.ref.test/orphan/` indexable, in sitemap, `Inlinks` 0; `/desc155/ /desc156/ /desc160/ /desc161/ /desc170/ /desc69/ /desc70/` with `Meta Description 1` values of exactly those lengths (Length and Pixel Width columns set honestly). UTF-8 BOM preserved as in real exports.
- D7. Recording case `kit/fixtures/recordings/triage-rule-edges/` written only by `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest <bundle>/manifest.json --dest <case dir>`, run once on committed final instructions under the readiness.yaml grant (at most 3 runs, one at a time; `.temp/triage-rule-edges` and the case dir are the shared resource). Never hand-patched; instruction changes re-capture.
- D8. Commit order (driver archives committed HEAD and refuses a dirty tree): C1 tests (below, committed before product code; Test-Change trailers) → C2 instruction changes + edge bundle → C3 capture → C4 recording + replay block. A repair touching instructions after the recording commits first, then re-captures.
- D9. Value preservation (criterion 1's last clause) is not a static-test property: the old tables do not align one-to-one. The report's old-to-new table plus review is the check. Static tests cover the mechanical parts (shape, coverage, values where they align).
- D10. Replay-test assertion surface: `remediation-plan.md` items are headed blocks (`### W…`, `### E…`, `### I…`); `findings.json` carries the raw facts. The block asserts the orphan URL appears in exactly one `sitemap-membership` warning item (never `unclassified-finding`, never `inlinks`), `/desc155/ /desc156/ /desc160/ /desc70/` items contain no `too long`/`too short`, `/desc161/ /desc170/` items are in the `## Warnings` span with `too long` + `review-needed`, and `/desc69/` with `too short` + `review-needed`; findings.json asserts the `sitemap-membership` orphan fact cites `sitemaps_all.csv` and the meta-description findings carry raw length numbers. The URL names are the bundle's own fixed inputs, not a hand-copied list of another file's rows.

## Read-first

- `brief.md`, `design.md`, `readiness.yaml` (leaf folder)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the two tables, Process, Validation, Runtime Safety Rule
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — handler registry rows `sitemaps`, `meta-description`; allowed category set
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` — Meta Descriptions Character Limits
- `integrations/tests/seo-spider-subroutines.test.ts` — tests slicing the old headings
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — replay block conventions
- `.claude/skills/test-audit-technical-seo/test/stop-recordings.test.ts` — explicit case list; a new normal case cannot break it (verified)
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` + `scripts/lib/ingest-registry.ts` — full-tier preflight semantics
- `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` — driver flags, clean-tree requirement
- `kit/fixtures/modernmedicalfl-g2b-full/` — real CSV shapes, BOM, manifest
- `kit/fixtures/recordings/modernmedicalfl-g2b-full/01-ingest/output/` — recorded findings.json/plan shapes

## Interfaces

- `## Rule Table` heading + 5 columns in `spider-findings-triage.md` (parsed by `parseIngestRegistry`-style line parsing in the rewritten test).
- Recording case layout: `meta.json` (`case`, `capture_command`, `source_revision`, `recorded_at`), `01-ingest/session.json`, `01-ingest/output/findings.json`, `01-ingest/output/remediation-plan.md` — unchanged driver output.
- No new code interfaces; all changes are prose, tests, and fixtures.

## Work units (serial-solo: shared resource `.temp/triage-rule-edges` + recording dir, and commit-order chain)

| Unit | Owns | Depends on |
|------|------|-----------|
| U1 tests | `integrations/tests/seo-spider-subroutines.test.ts` (rewrites + new static cases); `test/ingest-recording.test.ts` (new replay block) | — |
| U2 instructions + bundle | `subroutines/validation/spider-findings-triage.md`, `subroutines/validation/spider-findings-ingest.md`, `libraries/on-page-elements-guide.md`, `kit/fixtures/triage-rule-edges/` | U1 committed |
| U3 capture + record + report | `kit/fixtures/recordings/triage-rule-edges/`, `implementation/report.md` old-to-new table | U2 committed |

Existing recording replay check (design open question): `ingest-recording.test.ts` G2b assertions cover security-header counts, image-asset, pagination, near-duplicate notes, and promised-handler gaps — none assert a changed row (no meta-description length, sitemap orphan, or fixability assertions). `stop-recordings.test.ts` names its cases explicitly; `page-inventory.test.ts` reads no recordings. No existing recording depends on a changed row, so no re-capture beyond the granted edge case.

## Docs

- Agent doc changed: `subroutines/validation/spider-findings-triage.md`, `subroutines/validation/spider-findings-ingest.md`, `libraries/on-page-elements-guide.md` (the product). No other agent or human doc is affected; `reference-index.md` does not enumerate these rows.

## Criterion verification

### C1 — one rule table, values preserved, every category, safety rule

- Test: `seo-spider-subroutines.test.ts` — `## Rule Table` exists, `## Severity Table`/`## Fixability Table` absent; every data row has exactly 5 cells with severity ∈ {error, warning, info} and fixability ∈ {auto-fixable, review-needed, external}; every ingest allowed category has ≥1 row; `## Runtime Safety Rule` text retains `unclassified-finding`; Process/Validation lines read the merged table and carry the orphan-collapse line. Deliberate break: blank or second fixability cell turns the test red.
- Proof: `akrogon run-check --name triage-static -- bun test integrations/tests/seo-spider-subroutines.test.ts` (seconds; rerun on any triage/ingest file change).
- Intended red: `check triage-static: 1` (log `check-triage-static-1792591573695-1022855.log`) — 5 fails: merged-table missing, category-coverage rewrite, sitemap-orphan row absent, meta-description bounds absent, pagespeed slice absent.
- Report table: old-to-new per pattern, verified by review against the base revision (minutes).

### C2 — sitemap-only orphan classification

- Test: same file — merged `sitemap-membership` orphan row: `warning`, `auto-fixable`/`review-needed` split, guidance names internal link + keep in sitemap; collapse line in Process/Validation; ingest `sitemaps` row states the `Inlinks`=0 orphan fact.
- Proof: `akrogon run-check --name triage-static -- bun test integrations/tests/seo-spider-subroutines.test.ts` (seconds).
- Live leg: covered by C4's replay assertions.

### C3 — description 70–160 rule

- Test: same file — merged `meta-description` rows name over-160/under-70 `warning` + `review-needed`, cite `libraries/on-page-elements-guide.md`, disclaim crawler labels; ingest row emits raw `Meta Description 1 Length`/`Meta Description 1 Pixel Width` without verdict labels; guide section states one 160 cap, no "155-160" display line.
- Proof: `akrogon run-check --name triage-static -- bun test integrations/tests/seo-spider-subroutines.test.ts` (seconds).
- Live leg: covered by C4's replay assertions.

### C4 — real recorded session on edge bundle

- Model-facing inputs: the changed triage + ingest markdown, the new `triage-rule-edges` bundle; consumer at `.temp/triage-rule-edges/evidence/consumer`; replay consumer is `test/ingest-recording.test.ts` + every future `bun test` of it.
- Capture (paid, under readiness.yaml grant, max 3 runs, serial): `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/manifest.json --dest .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges` (~10 min).
- Replay proof: `akrogon run-check --name triage-replay -- bun test ./.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` (seconds; rerun on any instruction change — which also forces re-capture under D7). Note the `./` prefix; bare paths are treated as name filters.
- Intended red: `check triage-replay: 1` (log `check-triage-replay-1792591578431-1030713.log`) — 3 fails, all in the new triage-rule-edges block: recording absent.
- Rerun trigger for the paid leg: any post-recording change to the model-facing triage/ingest instructions → commit, re-capture, re-commit.

## Implementation notes

- 2026-10-21: D5's gained-fixability list corrected during the merge — `structured-data-detail` already had both fixabilities (mechanical `auto-fixable`, non-mechanical `review-needed`) covering both its severity rows, and `structured-data-summary` warnings-only is already covered by the "summary-only validation counts" `review-needed` row; neither gains a fixability. The length rows split into separate too-long and too-short rows so the recorded plan items can carry one descriptor each. The report's old-to-new table lists the final gained set.

## Open-for-the-plan answers

- Smallest honest bundle: full tier, 30 selector files with only edge rows populated (D6).
- Existing recordings: none of their replay assertions depend on a changed row; all stay as recorded (verified by reading the three test files).
- Design's "(A,C)" process additions are folded into D2; the `structured-data-detail` fixability gain is D5.
