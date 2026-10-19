# Design: export-ingest

## Binding decisions, verbatim

### Export set
Verbatim from [export-set](../../../chart/seo-crawl-exports/forks/export-set.md) `## Taken` and Proof records:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../chart/seo-crawl-exports/slots/forks-merged.md), [forks-rebuttal-B](../../../chart/seo-crawl-exports/slots/forks-rebuttal-B.md) R1-R2.

- Q1: names come from installed `--help export-tabs|bulk-export|save-report` on 24.3, without a crawl. Filenames, columns and zero-row behavior come from the one shared real crawl. Candidates: `Images:All`, `Content:All`, `Pagination:All`, `JavaScript:All` and the five `Security:Missing * Header` filters (`.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/crawl_overview.csv:59-63`). `Images:Missing Alt Text` stays. (A,B)
- Security: each confirmed missing-header filter family gets an ingest handler that maps Address plus filter identity to `security-header`. No header values or policy quality are inferred. Security:All stays inventory. (A,B)
- Drift: `EXPORT_TIER_FLAGS` stays the authority. Each ingest handler row declares its literal selector, and a check in `integrations/tests/seo-spider-shared.test.ts` reads those declarations and proves the real built full-tier command requests each one. No runtime parsing of prose. (A,B)
- Sensor: today a missing input promised by the full audit gets the same nonblocking gap treatment as a legitimate partial audit (`spider-findings-ingest.md:85,177`, `spider-findings-triage.md:141,196`). A full-audit ingest preflight reports incomplete input when a promised export or required evidence column is absent, regardless of bundle age. Lower tiers keep partial behavior. A header-only filter export is valid zero matches when the crawl shows that behavior. Site severity and fixability do not change. (B R1, R2; A moved from a manifest-level check)
- Rendering: technical-audit-v1 renders (CrawlerMode RENDER at byte 8364, digest matches `integrations/seo-spider/config.yaml:24`). No profile change. Near-duplicate content needs post-crawl analysis the builder does not run, recorded as a proof limit. (B)
- Split: one leaf export-ingest, held. No local leaf transfers now: no real recording holds the new exports, and guessed names would pass the drift check while Screaming Frog could reject them. (B; A dropped its local leaf)
- Held proofs: P1 help capture and `bun run integration seo-spider pull --url https://modernmedicalfl.com/ --config technical-audit-v1 --export-tier full`, one run shared with redirect-inventory run-binding. P2 real ingest model-stage capture on that bundle (`.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts:5`). P3 the capture driver is pinned to another manifest (`scripts/capture-page-inventory-ingest.ts:37,43,158`), so a reusable invocation is named in the plan or delivered as a prerequisite leaf. P4 no positive defect count is required. (B)

Rejected: names fixed now from docs alone (could be rejected by the installed tool, A,B). Deriving the tier from the ingest markdown at runtime (prose parsing, A,B). A manifest-level completeness flag (changes every integration manifest's meaning, B). A legacy-bundle exemption (B R1).

## Proof records

### P1, 2026-10-18, grant G2
- Command: `scratchpad g2/help.ts` over SSH (`SEO_SPIDER_SSH_*`, framework `.env`), `powershell.exe -EncodedCommand` running the installed CLI with `--help export-tabs`, `--help bulk-export`, `--help save-report`.
- Version: Screaming Frog SEO Spider 24.3.
- Result: captures at `slots/help-24.3/{export-tabs,bulk-export,save-report}.txt` (1152, 358, 65 lines). Every candidate name is listed: `Content:All`, `Images:All`, `Images:Missing Alt Text`, `JavaScript:All`, `Pagination:All`, `Security:All` and the five `Security:Missing * Header` filters.
- Cleanup: none, read-only.
- Limits: proves names are accepted by the installed help, not the output filenames, columns or zero-row behavior.

### Shared crawl, 2026-10-18T06:33:38Z to 06:39:06Z, grant G2
- Command: `bun run integration seo-spider pull --url https://modernmedicalfl.com/ --config technical-audit-v1 --export-tier full`, exit 0, 5m28s.
- Result: run `2026-10-18T06-33-38Z-6fcb2760`, manifest status complete, sf_version 24.3, profile technical-audit-v1, digest matches `integrations/seo-spider/config.yaml:24`, 152 URLs, 24 files. Bundle in the git-ignored `seo/modernmedicalfl-com/crawls/`.
- Limits: the full tier today requests none of the new candidates, so the bundle holds `images_missing_alt_text.csv` (20 rows) and `security_all.csv` (152 rows, no missing-header columns) but no `Images:All`, `Content:All`, `Pagination:All`, `JavaScript:All` or `Security:Missing * Header` export. Filenames, columns and zero-row behavior for those stay unproven. The integration has no load-saved-crawl path, so getting them needs a second real crawl with the candidate flags, which G2 does not cover.

### G2b candidate crawl, 2026-10-18T11:03:29Z to 11:09:17Z, grant G2b
- Command: the same `seo-spider pull --url https://modernmedicalfl.com/ --config technical-audit-v1 --export-tier full`, run from a scratch worktree of origin/main whose only change adds the nine candidates to the full tier's `exportTabs` (`recordings/candidate-flags.diff`). Exit 0, 5m48s. The worktree was removed afterward.
- Result: run `2026-10-18T11-03-29Z-d91f1b47`, status complete, 152 URLs, 33 files. Screaming Frog accepted every candidate and wrote: `content_all.csv` (57 rows, 19 columns), `images_all.csv` (116), `javascript_all.csv` (57, 30 columns), `pagination_all.csv` (57), and `security_missing_{hsts,xcontenttypeoptions,xframeoptions,contentsecuritypolicy,secure_referrerpolicy}_header.csv`. All have a UTF-8 BOM. The missing-header filters share `security_all.csv`'s 10 columns. Missing CSP has 152 rows. The other four are header-only, which is the real zero-match shape.
- Finding: the existing handler rows for `images-all`, `content`, `pagination` and `javascript` (`spider-findings-ingest.md:112,117,118,120`) declare columns that do not exist in 24.3 output (for example `Alt Text`, `Width`, `Height`, `Near Duplicates`, `rel=next`, `Rendered Status Code`). Real headers are in the recording.
- Recording: `recordings/modernmedicalfl-2026-10-18-candidates/` (manifest, the nine candidate CSVs, `security_all.csv`).
- Cleanup: none on the site, read-only crawl. The stdout of this run also confirms Screaming Frog log lines on stdout and PowerShell progress XML on stderr.
- Limits: one site. Near-duplicate and semantic columns are empty without post-crawl analysis, as the Taken notes.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: the built crawl command (criterion 1), ingest discovery, column checks, extraction and the full-tier stop on the complete real 24.3 G2b bundle (criteria 2-4), and one real `claude -p` ingest-stage session (criterion 5, the pre-spine agent-stage proof in `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts:5-10`).
- Outside stages: no new crawl. The nine names and their output were proven live by G2b (`readiness.yaml` proofs).
- Deliberate breaks: drop `Images:All` from the tier (criterion 1 red), restore the old `images-all` columns (criterion 2 red), return `data_not_available` for a full-tier missing export (criterion 4 red).

## Leaf architecture
Owned surfaces: `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS` full tier, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` handler registry and conditional rules, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` gap wording, `integrations/tests/seo-spider-shared.test.ts`, the ingest preflight, the capture driver's manifest input, the ingest recording fixtures.

Literal interfaces: the nine selector strings, filenames `content_all.csv`, `images_all.csv`, `javascript_all.csv`, `pagination_all.csv`, `security_missing_{hsts,xcontenttypeoptions,xframeoptions,contentsecuritypolicy,secure_referrerpolicy}_header.csv`, manifest `export_tier`, finding category `security-header`.

States and their consumers: `findings.json` gains `security-header` findings, read by triage. Incomplete input is a new ingest outcome for full tier only.

Exclusions: crawl profile changes, near-duplicate analysis, header value parsing, redirect inventory (redirect-inventory chart).

Dependencies: none.

Open for the plan: none. The capture driver contract is fixed in the brief (B F1).
