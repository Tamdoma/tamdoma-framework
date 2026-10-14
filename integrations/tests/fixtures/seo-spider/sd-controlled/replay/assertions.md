# sd-controlled replay — ingest and triage assertions

Replay of the recorded Screaming Frog 24.3 controlled run (profile `technical-audit-v1`,
six URLs, 34 validation rows) through `validation/spider-findings-ingest` →
`validation/spider-findings-triage`. Evidence for criteria 4, 6, 7, 9.

## Run

- Replay crawl root: `replay/` (`manifest.json`, `provenance.json`, `raw/` with the three recorded CSVs).
- Manifest declares `structured_data_extraction: enabled` and `config_sha256` (uppercase, as `Get-FileHash` emits) equal to the approved digest `1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511`.
- `deliverable/findings.json` — ingest output after the `build-page-inventory.ts` merge (75 findings, 6 pages).
- `deliverable/findings-triaged.json` — triage classification applied to the same findings.
- `deliverable/remediation-plan.md` — triage document: Errors / Warnings / Info / Data Gaps / Unrecognized Exports.

## Ingest assertions (all held)

- `structured-data` summary produced 6 `structured-data-summary` findings, one per `structured_data_all.csv` row, including `Total Types`/`Unique Types` and the `Type-N`/`Feature-N` lists.
- `structured-data-detail` produced 34 findings, one per `structured_data_error_report.csv` data row; each carries `issue_severity`, `name`, `format`, `validation_type`, `issue_message` taken verbatim from the required/optional columns (`Address`, `Issue Severity`, `Issue Message` required; `Name`, `Format`, `Validation Type` optional).
- Every detail `Issue Severity` value is exactly `Error` (8) or `Warning` (26); no parse failures.
- The two schema-free pages (`/café`, long-path URL) produced summary findings with `Total Types` 0 — zero-populated rows are real summary output, not a data gap.
- `build-page-inventory.ts --manifest-path replay/manifest.json --findings-path deliverable/findings.json` exited 0 and merged 6 pages from `internal_all.csv`.
- `provenance.json` and `manifest.json` at the crawl root were treated as run metadata, not handler candidates. Absent conditional handlers emitted 5 `data_not_available` findings (content, pagination, hreflang, javascript, pagespeed).

## Triage assertions (all held)

- `Issue Severity` `Error` → `severity: error` for all 8 rows; `Warning` → `severity: info` for all 26 rows. Case-insensitive matching held (`error`/`warning`/`Error`/`Warning` map the same way).
- `remediation-plan.md` lists all 8 errors under `## Errors` and all 26 warnings under `## Info`; the two `structured-data-summary` findings with `Errors` > 0 are under `## Warnings`; the 5 `data_not_available` findings under `## Data Gaps`; `## Unrecognized Exports` is none.
- Detail findings stayed URL-scoped (`address`) with the original validation message preserved.

## schema-value-flags extension (replayed after the contains export landed)

- `raw/contains_structured_data_detailed_report.csv` copied from the recorded export and listed in `manifest.files` (`type: bulk-export`); ingest matched it to the `schema-values-input` row, so no `unrecognized-export` finding.
- `extract-schema-values.ts replay/` wrote `schema-values.json`: 4 pages, flags `self-rating` (LocalBusiness on `/` and `/about?x=1&y=two`, rating 5/40), `hours-conflict` (id `https://test.local/#biz`, Mo-Fr 09:00-17:00 vs Mo-Fr 08:00-18:00), `incomplete-entity` (LocalBusiness missing geo, openingHoursSpecification, priceRange, telephone, url); `unplaced` empty.
- Ingest regenerated `deliverable/findings.json` (78 findings): three site-scoped `schema-review` findings carry rule, pages and evidence from `schema-values.json`.
- Triage regenerated `findings-triaged.json`: all three `schema-review` findings are `warning` severity with `review-needed` fixability; `remediation-plan.md` lists them under `## Warnings` with review-needed wording and no violation claims.
