# Brief: stale-and-math-facts

## What
Fix the remaining S1 lines (`.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`, `.claude/workspaces/website/blueprints/ecommerce-website.md:691,1033`) and the wrong-by-math fact W1 (`.claude/skills/design-create-design-system/libraries/wcag-contrast.md`, the Green 600 row claims 4.5:1 and computes to 3.30:1).

## Why
The audit checks for and the blueprint recommends a pagination signal Google retired. The contrast table tells the model a failing colour passes AA.

## Done-criteria
1. The test-audit-technical-seo ecommerce validation and the ecommerce-website blueprint no longer present `rel="next"`/`rel="prev"` as a Google signal. A second agent re-read the Google Search Central pagination page (updated 2025-12-10) and its quote is in the report.
2. Every ratio and pass mark in `wcag-contrast.md` equals the value computed with `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:186-198` for the listed colour pair, with the formula source and inputs recorded in the report. Only rows that differ change.
