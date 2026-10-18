# Merged map, seo-crawl-exports

## Systems view
1. Inflow: the full-tier selector list `integrations/seo-spider/shared.ts:158-177`. Outflow: ingest handler rows `spider-findings-ingest.md:100-121`. Two hand-kept lists, no check between them. Four `:All` tabs the ingest reads are not requested (A,B).
2. Wrong sensor: `manifest.status: complete` is unconditional (`shared.ts:702`). It reports the crawl transport, not audit input completeness (A,B).
3. Wrong attribution: absent conditional exports become `data_not_available`, info severity, external fixability (`spider-findings-ingest.md:85,174-177`, `spider-findings-triage.md:67,141,196`). Our own omission reads as a site data gap (A,B). Not "silent": the gap is visible but misattributed (B).
4. images-all is not conditional (`:176`), so its absence emits nothing (A).
5. Security:All has no header columns. The recorded real crawl proves it (`.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/.../security_all.csv:1`, recorded findings.json:420-427). Header facts come from `Security:Missing * Header` filter membership. A new security file without a handler row lands as `unrecognized-export` (`:72`) (A,B).
6. Content, pagination and javascript rows require only Address. An Address-only CSV clears the gap while proving no fact (B).

## Decisions proposed
- D1 names: from installed `--help export-tabs|bulk-export|save-report` on 24.3, no crawl needed. Columns, filenames, header-only zero-row behavior: from the one shared real crawl (A,B). Candidates E1-E4 `Images|Content|Pagination|JavaScript:All`, E5-E9 the five missing-header filters from `crawl_overview.csv:59-63` (B). Keep `Images:Missing Alt Text` (B).
- D2 security: recognize each confirmed missing-header filter family, map Address plus filter identity to `security-header`. No invented header values or policy quality claims. Security:All stays inventory (B, A agrees).
- D3 drift: keep `EXPORT_TIER_FLAGS` as authority. Each ingest handler row declares its literal selector. A test in the existing suite (`integrations/tests/seo-spider-shared.test.ts:260,284`) reads those declarations and checks the real built full-tier command requests every one. No runtime prose parsing (A,B).
- D4 sensor: a full-tier ingest preflight names a missing promised export or required evidence column as an incomplete-input result, distinct from site data gaps. Lower tiers and legacy bundles keep partial behavior. Empty filters stay valid when observed as header-only (B; A moved from manifest-level presence, which would redefine every integration manifest).
- D5 rendering: technical-audit-v1 has CrawlerMode RENDER (byte 8364), digest matches `config.yaml:24`. No profile change. Near-duplicate content needs post-crawl analysis the builder does not run: a proof limit, not a reason to change the profile (B).
- D6 split: one held leaf export-ingest. No local leaf transfers now: no real recording holds the new exports, and guessed names would pass a drift test while Screaming Frog could reject them (B; A dropped its L1).
- Held proofs: P1 help capture plus real crawl `bun run integration seo-spider pull --url https://modernmedicalfl.com/ --config technical-audit-v1 --export-tier full`, shared with redirect-inventory run-binding, one run. P2 real ingest model-stage capture on that bundle (`ingest-recording.test.ts:5`). P3 capture runner pinned to another manifest (`capture-page-inventory-ingest.ts:37,43,158`), so a reusable invocation must exist or be a prerequisite leaf. P4 no positive defect count required (B).
- Grant: one new operator grant covering the SSH `--help` reads and the crawl, shared with redirect-inventory (A,B).
