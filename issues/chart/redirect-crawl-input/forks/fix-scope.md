# Fix scope

## Question
Q1. Does the fix cover only the crawl phase, or every redirect-continuity phase whose required input is its own output?

### Carries
- Operator 2026-09-29: "ok, let's chart them out and cover them."

## Findings
- Same defect in propose-map, review-and-freeze, emit-map and test-verify redirect-continuity (INTAKE agent findings). Fixing the crawl alone moves the block to the next phase.
- `target_url` is operator-supplied at handoff resolution by design (`extension.md:5`).

Research: better-than-training · frontmatter of `test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, `dev-build-redirects/subroutines/phases/{propose-map,review-and-freeze,emit-map}.md`, `test-verify/subroutines/verify/redirect-continuity.md` and `validate-handoff-schema.ts:772-787` (read 2026-09-29) · each lists the file it creates as a required path input, and required path inputs must exist · fixing the crawl alone moves the block to propose-map.

## Taken
2026-09-29 operator: "1a"
The fix covers every redirect-continuity step whose required path input is the file it creates: redirect-inventory (`existing_url_inventory_path`), propose-map (`proposed_redirect_map_path`, `mapping_decisions_path`), review-and-freeze (`approved_redirect_map_path`), emit-map (`public_redirects_path`) and verify redirect-continuity (`redirect_coverage_report_path`). Files that exist on a rerun are still accepted. Reason: the extension must run start to finish on a fresh project. Foreclosed: crawl only.
