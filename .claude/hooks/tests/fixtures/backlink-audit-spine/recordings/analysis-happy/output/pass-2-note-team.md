---
report_sha256: 2b7cde6bd0e807eeced00d3456cb26cbf2a67220a22bcceb1d6792f0c61c5541
---

# Pass-2 review note: report-team.md

Advisory only. No medium or high concerns. The report reads as a plain analyst deliverable: sections state counts, name hosts, and cite kit keys without inflated significance or assistant residue.

## Concerns

1. Location: Analyst Notes, line 315. Severity: low. Reason: "Most medium grades (51 links)" undersells the fact that the run has exactly 51 medium grades, so the reader may look for the remainder. Suggested rewrite: "All 51 medium grades come from followed links on src-064.test, src-065.test, src-066.test, src-067.test, src-069.test and src-072.test with UR below 15 [ahrefs-url-rating]."

2. Location: Disavow Candidates, line 301. Severity: low. Reason: "Upload advice: recommended" sits directly under "No disavow candidates identified this run." and can read as a contradiction. The value is the builder's justification-based advice, not a statement that lines exist. Suggested rewrite: keep the verbatim line and add "The advice reflects the manual-action justification. This run produced no upload lines."

3. Location: Link quality audit, per-link table. Severity: low. Reason: the full ahrefs_signals JSON column makes the 90-row table very wide for review. This is a layout point, not AI residue, and the contract requires the full snapshot. No rewrite needed.
