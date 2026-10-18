## R1. D4 must not exempt an incomplete full audit merely because its bundle is old

`forks-merged.md:15` says legacy bundles keep partial behavior without retaining the qualification in `forks-map-B.md:53`: historical bundles may be read as partial evidence, but cannot satisfy the new full-audit contract when required inputs are missing. An older full-tier bundle lacking the four exports must not bypass the new preflight by being labelled legacy. The current producer already records `export_tier` and writes `status: complete` without validating the consumer's export set (`integrations/seo-spider/shared.ts:697`, `:702`). Neither age nor that completion status establishes input coverage.

**Exact fix:** replace the legacy exception with: “Lower tiers and capabilities outside the selected capture contract retain partial-input behavior. Historical bundles may supply partial evidence, but a full audit reports incomplete input whenever its promised exports or required evidence columns are absent, regardless of capture date. Do not infer a legacy exemption from the missing files themselves.” Require a negative case using an older full-tier bundle missing a promised export, alongside a valid lower-tier partial-input case. Keep valid empty filters distinct from missing exports.

## R2. Describe the current gap as nonblocking collection failure, not a falsely attributed site defect

`forks-merged.md:6` and `forks-map-A.md:8` say the audit attributes the framework's omission to the site. The existing contract instead explicitly calls `data_not_available` a data gap, not an error (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:177`). Triage calls it “Data gap, not a site defect” and directs the reader to run a richer crawl or correct the export bundle (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:141`, `:196`).

**Exact fix:** describe the defect as “a missing input promised by the full audit receives the same nonblocking gap treatment as a legitimate partial audit.” Keep D4's full-audit preflight. Do not change site severity or fixability merely to correct this producer omission.
