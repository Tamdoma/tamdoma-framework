# Slot B: blind fork map, seo-crawl-exports (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/seo-crawl-exports/INTAKE.md` (#257). Open fork: `forks/export-set.md`. Fog: exact tab and filter names and columns in the installed Screaming Frog (24.3 on the SSH host, see `issues/chart/seo-crawl-evidence/` schema-capture). Locks: `issues/chart/seo-crawl-evidence/CHART.md` lines 9-11. Related: `issues/chart/redirect-inventory/forks/crawl-input.md` Taken (held run-binding needs the same real crawl of https://modernmedicalfl.com/ with `technical-audit-v1 --export-tier full`). Repo at origin/main 481c0bf0f.

Surfaces: `integrations/seo-spider/shared.ts:136-177` (EXPORT_TIER_FLAGS), `.claude/skills/test-audit-technical-seo/` spider-findings-ingest.md Tab Exports table and docs/consumer-design-notes.md.

Systems lens: the export list is an inflow to the audit. Is it derived from what the consumers read, or hand-kept in two places? What sensor tells us a consumer's export is missing (silent "data not available" vs a loud failure)? Is the target "every CSV the audit ingests" right, given handlers marked Conditional?

Questions:
1. Q1: name the added exports now, or fix after one real crawl? Can `--help export-tabs|bulk-export` on the installed version give exact names without a crawl? What did seo-crawl-evidence record?
2. Security: are per-header facts in Security:All columns or only in `Security:Missing * Header` filters? Cite the consumer row and any recorded export.
3. Single source of truth: should the tier list be derived from (or checked against) the ingest table, so the two cannot drift? Smallest form.
4. What happens today when a consumer's file is absent (cite code or doc). Is that the wrong sensor?
5. JavaScript:All needs rendering. Does technical-audit-v1 render (seo-crawl-evidence found CrawlerMode RENDER at byte 8364)?
6. Leaf split: what can transfer locally now vs held for the shared real crawl grant? Any pitfall.

Cite path:line for every claim. Read-only. Write to `issues/chart/seo-crawl-exports/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
