# Triage table shape

## Question

Q1. Should the triage keep separate Severity and Fixability tables and patch the gaps, or merge them into one rule table where every rated pattern carries its fixability?

### Carries

- Intake #330: the orphan-only-in-sitemap pattern has a severity row but no fixability row, so the Runtime Safety Rule emits `unclassified-finding`.
- Governing Rules in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`: preserve current severities for handled families; runtime gaps stay visible, never quietly downgraded.
- Related forks: [orphan-row](orphan-row.md), [description-length](description-length.md), [live-proof](live-proof.md).

## Findings

- The tables are model-read prose; no script reads them. `integrations/tests/seo-spider-subroutines.test.ts` checks only category coverage of the two sections by regex, which passed while #330 existed. (A,B,C)
- The same gap shape exists beyond #330: `page-title` and `meta-description` too short/too long, `image-alt` very long, `structured-data-summary` warnings only, `security-header` mixed content, `redirect-chain` loop/broken target, `redirect` inventory, `http-status` indexable 3xx, inventory-only `h2`, `hreflang`, `external-link`, `inlinks` notes. (A,C)
- Options: 1a merge into one table (pattern, severity, fixability, guidance), splitting a row where fixability depends on intent, and rewrite the category-coverage test to read the merged table (A,C); 1b keep two tables and give every severity pattern a fixability pattern (C minimum); 1c patch only the orphan and description-length rows (B). A default "no fixability means review-needed" was rejected by all as a quiet downgrade.
- Research: better-than-training, the triage file and test above, read 2026-10-21. No outside practitioner source covers this repository's table layout (searches for Screaming Frog triage and orphan practice returned tool guidance only).
- Rebuttals: B holds that a merged table proves no missing cell, not correct semantic classification, and that other families belong to separate intake. C holds that 1c leaves the next #330 in place.

## Taken

A's pick (autopilot, 2026-10-21): 1a, merge into one rule table.

Reason: it removes the defect class (a rated pattern with no fixability) instead of patching its two reported instances, and a mechanical check can then assert every row has one valid severity and one valid fixability. Binding parts: every existing severity value and every existing fixability value is kept for the patterns it already covered; only patterns that had no fixability gain one, each listed in the leaf report; the category-coverage test in `integrations/tests/seo-spider-subroutines.test.ts` is rewritten to read the merged table, as are the other tests that slice `## Severity Table` or `## Fixability Table`; the Runtime Safety Rule stays.

Rejected: 1b, keeps two tables whose next edit can reopen the gap; 1c, leaves a dozen known instances of the same defect.

Standing dissent: B, merged table exceeds the two reports and does not prove semantic classification (semantic proof is the [live-proof](live-proof.md) fork).
