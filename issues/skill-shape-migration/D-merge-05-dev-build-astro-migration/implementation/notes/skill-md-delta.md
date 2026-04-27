# dev-build-astro SKILL.md Delta Inventory

Generated during implementation Pass 1 and updated through the extraction passes.

| current-section | start-line | end-line | expected-destination | reconciliation-action | verification-evidence |
|---|---:|---:|---|---|---|
| # Input Manifest | 12 | n/a | frontmatter inputs/variants | kept in SKILL.md; singular selected-target surfaces pluralized | frontmatter now uses `subroutines` and preserves other fields |
| ## Subroutines | 182 | n/a | contract catalog | replaced with id/purpose/use when/multi-fit/key inputs/key outputs table | `bun run skills:scan --json` checks catalog and surjection |
| ## Key Principles | 224 | n/a | slim SKILL.md rules plus library/subroutine pointers | slimmed to universal-rule table | overflow details moved to library and assembly subroutines |
| Phase 1 Environment Check | 530 | n/a | subroutines/phases/environment-check.md | existing subroutine authoritative; full-DAG copy also preserved | spot-check parity via retained process in whole-skill-default |
| Phase 2 Setup | 581 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 3 Mockup Analysis | 610 | n/a | subroutines/phases/mockup-analysis.md | existing subroutine authoritative; full-DAG copy also preserved | catalog row and whole-skill-default process present |
| Phase 3B Component Library Analysis | 643 | n/a | subroutines/phases/component-library-analysis.md | existing subroutine authoritative; full-DAG copy also preserved | catalog row and whole-skill-default process present |
| Phase 3C Page Composition Resolution | 663 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 4 / 4C Content Extraction | 677 | n/a | subroutines/phases/content-extraction.md plus prep/batch/finalize helpers | existing subroutines authoritative; full-DAG copy also preserved | catalog rows present |
| Phase 4D Media Asset Integration | 975 | n/a | subroutines/phases/media-asset-integration.md | existing subroutine authoritative; full-DAG copy also preserved | catalog row present |
| Phase 4E Team Data Integration | 1031 | n/a | subroutines/phases/team-data-integration.md | existing subroutine authoritative; full-DAG copy also preserved | catalog row present |
| Phase 5 Tailwind Setup | 1070 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 6 Content Collections | 1089 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 7 / 7B Components / Fidelity | 1099 | n/a | subroutines/phases/component-build.md and verification-gates.md | existing subroutine plus overflow pointer; full-DAG copy preserved | catalog rows and verification commands present |
| contentAreaClasses declarations | 1162 | n/a | libraries/content-separation-patterns.md | moved to library | library contains `## Overflow Rendering Pattern` |
| Phase 8 Layouts | 1302 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 9 Islands | 1344 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Pre-Page Assembly Checkpoint Gate | 1382 | n/a | subroutines/phases/verification-gates.md | existing subroutine authoritative; full-DAG copy also preserved | gate subroutine contains executable commands |
| Phase 10 Pages | 1423 | n/a | subroutines/phases/page-assembly.md plus prep/batch helpers | existing subroutines authoritative; overflow pointer added | catalog rows present |
| Phase 11 Middleware | 1614 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 12 SEO | 1638 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 13 Optimize | 1649 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 14 Testing | 1660 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 15 Build | 1670 | n/a | subroutines/phases/build-verify.md plus whole-skill-default.md | reuse existing build target and preserve full-DAG context | catalog row present |
| Phase 16 Verify Mockup | 1702 | n/a | subroutines/phases/verification-gates.md plus whole-skill-default.md | reuse existing verification target and preserve full-DAG context | catalog row present |
| Phase 17 Document | 1711 | n/a | subroutines/phases/whole-skill-default.md | bundled orphan phase | orphan decision recorded in plan |
| Phase 18 Post-Execution Verification | 1715 | n/a | subroutines/phases/verification-gates.md and build-verify.md | existing verification subroutines authoritative; full-DAG copy preserved | catalog rows present |
| ## PROHIBITED Operations | 1845 | n/a | slim SKILL.md table plus verification-gates.md | slimmed to universal prohibition table; commands moved | verification-gates has `## Prohibition Enforcement Commands` |
| ## Validation Checklist / Quality Criteria / Sources | 2070 | n/a | final verification pointers in SKILL.md and command detail in verification-gates.md | collapsed into `## Final Verification` and sources | SKILL.md points to verification owners; verification-gates retains command detail |

## Cross-reference Inventory

- `rg` found external `dev-build-astro/SKILL.md#...` references only in this issue's planning and implementation consultant notes.
- Runtime and workflow surfaces did not contain old anchor links requiring relocation.
- The one shared convention comment uses a bare reference to the skill, not a deleted section anchor, and remains valid.

## Parity Notes

- Existing targeted subroutines remain first-class advertised targets.
- The old full `## Process` body is preserved in `subroutines/phases/whole-skill-default.md` to prevent orphan-phase behavior loss.
- Overflow rendering and `contentAreaClasses` details are now owned by `libraries/content-separation-patterns.md` and referenced by component/page assembly.
- Prohibition command detail is now owned by `subroutines/phases/verification-gates.md`.
