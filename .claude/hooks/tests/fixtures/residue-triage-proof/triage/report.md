# Triage Report

## unit-triage-seed

Location: .temp/residue-triage-proof/seed-page.md
Effect: seed page ships without its sidebar module
Recommendation: fix
Evidence: worker log line 12: sidebar deferred to phase 2 by operator note on 2026-10-01
Uncertainty: sidebar module may still be required by launch checklist item 4

## unit-triage-cta

Location: .temp/residue-triage-proof/cta-block.md
Effect: stale call-to-action block ships on the pricing page
Recommendation: fix
Evidence: worker log line 30: CTA block left as-is; no reason recorded
Uncertainty: none recorded

## build

Location: checker:coverage-check:cov9d2f4a1b7c3e5d8
Effect: uncovered branch in the pricing calculator ships untested
Recommendation: fix
Evidence: gate output: branch at calc.ts:88 never taken across 42 cases (full output attached)
Uncertainty: none recorded
