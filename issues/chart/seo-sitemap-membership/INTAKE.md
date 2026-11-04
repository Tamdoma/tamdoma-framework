# Intake: seo-sitemap-membership

## Scope

Destination: framework. test-audit-technical-seo ingest treats every row of Screaming Frog sitemaps_all.csv as sitemap membership, but the export lists every crawled URL; findings then miscount non-indexable URLs in the sitemap and never report indexable pages missing from it (#538).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#538
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#538

# test-audit-technical-seo ingest treats every row of SF 24.3 sitemaps_all.csv as sitemap membership, but the export lists every crawled URL (555 rows vs 449 in sitemap.xml)

Source: Tamdoma/tamdoma-framework#538
URL: https://github.com/Tamdoma/tamdoma-framework/issues/538

Origin repo: MDConsultingNY/face-med-store

Unverified intake.

## Observation

In a full-tier Screaming Frog 24.3 crawl of facemedstore.com (run `2026-11-02T14-45-20Z-52ffbebf`, profile `technical-audit-v1`), `raw/sitemaps_all.csv` holds 555 rows: all 455 internal HTML pages, all 87 redirects (blank Content Type), 7 `/cf-fonts/*.woff2` files, 5 PDFs and `sitemap.xml` itself. The live `sitemap.xml` lists 449 URLs. The same run's `raw/all_inlinks.csv` has exactly 449 rows of Type `XML Sitemap` with Source `/sitemap.xml`, matching the live file.

The ingest registry rule says to treat presence in `sitemaps_all.csv` as sitemap membership. Applied literally, this run would report 103 non-indexable URLs in the sitemap. The true count is 10. It would also never report an indexable page missing from the sitemap, because every crawled URL appears in the export.

The analysis pass worked around it by taking membership from the `all_inlinks.csv` `XML Sitemap` rows (log decision D1). The emitted findings still cite `source_file: sitemaps_all.csv`.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:117` (`sitemaps` handler, `sitemap-membership` facts)
- Export selector `Sitemaps:All` in `integrations/seo-spider/shared.ts:173`
- Fixture `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/` (its `sitemaps_all.csv` holds only sitemap URLs, so tests pass)
- Analysis log: `.spec/workspaces/seo/logs/testing/test-audit-technical-seo/2026-11-03-full-crawl-analysis.md` (D1, line 59)

## Reproduction

1. `bun run integration seo-spider pull --url https://facemedstore.com` with the full export tier and profile `technical-audit-v1` (SF 24.3).
2. Compare `raw/sitemaps_all.csv` rows with the `<loc>` entries of the live `/sitemap.xml`, or with `all_inlinks.csv` rows where Type is `XML Sitemap`.

Seen on every run checked (1 run). Frequency on other sites: Not provided.

## Expected behavior

Sitemap-membership facts (non-indexable-in-sitemap, missing-from-sitemap, sitemap-only orphan) are based on the URLs the sitemap actually lists.

## Urgency

Without the workaround, the audit pack reports about 10x false "non-indexable in sitemap" errors and misses every "missing from sitemap" case, and those feed auto-fixable remediation items. Workaround: derive membership from `all_inlinks.csv` `XML Sitemap` rows, or fetch the live sitemap.

## Suspected cause

Supported hypothesis: the `Sitemaps:All` export is Screaming Frog's Sitemaps tab "All" filter. Without Crawl Analysis it lists every crawled internal URL, not only the URLs in the sitemap. The profile `technical-audit-v1` runs no Crawl Analysis (the run has no post-crawl analysis columns). The ingest contract assumes the export holds only sitemap URLs. The fixture shaped to that assumption hides the gap. Whether Crawl Analysis would narrow the export was not tested.
View: agent and reporter.
Files read: `spider-findings-ingest.md` (line 117), `integrations/seo-spider/shared.ts` (export selector list), the run's `raw/sitemaps_all.csv`, `raw/all_inlinks.csv` and `manifest.json`, the fixture `triage-rule-edges/INDEX.md`, the analysis log. `integrations/` and `.claude/skills/` in the origin repo are framework release copies (last updated by commit `115bc048f`, "framework: update to release 2b0ad8e…"), not the destination source.
Not inspected: the destination source tree, SF behavior with Crawl Analysis enabled, other SF versions.
Related reports: none found (Tamdoma/tamdoma-framework, queries "sitemaps_all sitemap membership" all states limit 10, and @me since 2026-11-01 limit 20).

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
