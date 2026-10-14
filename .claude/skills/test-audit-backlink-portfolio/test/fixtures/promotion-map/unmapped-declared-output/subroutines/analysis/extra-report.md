---
name: "analysis/extra-report"
parent_skill: fixture-skill
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-team.md"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-client.md"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/findings.json"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/competitor-benchmark.csv"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/classification.csv"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/cluster.csv"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/diff.json"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/link-grades.json"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/toxic-links-summary.json"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/extra-report.json"
---

# Fixture subroutine

Declares all nine promotion map sources plus one run-folder output the map
neither maps nor excludes.
