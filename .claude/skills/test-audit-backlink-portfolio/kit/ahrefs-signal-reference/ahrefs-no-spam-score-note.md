---
source_type: vendor_documentation
citation_key: ahrefs-no-spam-score-note
title: "No predefined numeric spam score note"
publisher: "Ahrefs"
citation_string: "Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04"
source_url: "https://help.ahrefs.com/"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

[15] intentionally avoids any numeric Ahrefs-owned spam-score predicate. The live `data/ahrefs-backlinks-pull` request selects `is_spam`, DR, UR, traffic, and link attributes; it does not select a 0-100 spam-score field. Uploaded CSVs can still carry `spam_score_raw` as user-provided enrichment, but no grading rule consumes it.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-no-spam-score-api-select-guard -> analysis/ahrefs-spam-signals: reject rule predicates that read fields not selected by `data/ahrefs-backlinks-pull`.
- [interpretive] hook_id=ahrefs-no-spam-score-csv-enrichment-boundary -> analysis/ahrefs-spam-signals: keep `spam_score_raw` outside `LinkGradeFinding` and `link-grades.json` derivation.

## Caveats

This entry is an anti-folklore guard, not a detector. It supports `ungraded` handling and review of missing required API fields. It does not create a replacement metric.

## Citation string

Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

## Source

Ahrefs help center: https://help.ahrefs.com/

Local API select evidence: `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`
