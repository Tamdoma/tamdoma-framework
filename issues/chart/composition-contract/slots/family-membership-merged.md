# family-membership: merged A + B

HEAD 09f8b8047, 2026-10-06. Sources: slots/family-membership-A.md, slots/family-membership-B.md.

## Agreed
- Writer page_type is a content label, never membership (A,B). Readers that recompute membership differently (B table, A agreed): extract-template-family.ts:72-76,526-548,569-579; compute-content-batch-assignments.md:81-89,132-147 (missing composition becomes SECONDARY); composition-validator.md:59-65; verify-composition-rules-fixtures.js:80-104 (`pages || []`); verify-composition-coverage.js:797-809 (family directory guess, stale files counted), :187-197; coverage.md:55,68-74 (page_type path guess); compute-batch-assignments.md:51; page-assembly.md:129-136,308-313; whole-skill-default.md:550-557,896-897 (data files on disk become members); composition-checks.js:170-182,410-421.
- Template-composition write example omits pages[] (template-composition.md:184-220) though the contract requires it (contracts.md:167-173). The planner must hand the composer the full member list (B, A agreed).
- Navigation family routes (shared-data-prepass.md:156-164) are a separate navigation source, not composition membership (B).
- Generated 404/thank-you/form-error pages keep their finalize producer. A writer-authored 404 needs an assignment (B).

## Q1 · Authority
- 1a (recommended, A,B): approved template composition pages[] owns family membership. Custom compositions and the planner's explicit SECONDARY list complete the assignment. One shared resolver supplies batching, extraction, candidate binding checks, output paths, assembly and coverage. Folder names and data files never add members.
- 1b (A,B): the composition plan owns per-page assignment, pages[] becomes a checked copy. Second saved record that can drift.
- Dropped: A's 1c (writers label correctly), same bug class.

## Q2 · Join key
- 2a (recommended, A,B): writer page ID (`units[].unit_id`, the slug) per write-content kit/contracts.md:65-68,368-375. Path and route read from the writer manifest. Family job IDs stay distinct from page IDs (page-planner.md:132,155-166).
- 2b (B): public routes. URL moves change membership.

## Q3 · Function check
- 3a (recommended, A,B): one complete assignment check at composition finalize, rerun on the consumed revision before extraction dispatch. Every written page has exactly one custom, family or explicit SECONDARY assignment. Every member resolves to one writer page. Duplicates, two-family claims, custom-plus-family, empty families, unresolved files and route/output collisions fail. Outputs reconciled afterward. Function failure, so it stops dispatch.
- 3b (B): extract resolvable pages, collect defects, block completion. Partial outputs need careful accounting.

## Done cases (A,B)
Same-type custom decoy stays custom. Listed page with no writer page fails. Unassigned writer page fails. Two-family and custom/family collisions fail. Explicit SECONDARY passes. Duplicate IDs or routes fail. A moved member's old family file neither renders nor counts as coverage.

## Rebuttal applied (slots/family-membership-rebuttal-B.md)
- F1 accepted: the census is the approved intended page inventory, not written or `status: complete` files (compute-content-batch-assignments.md:86 filter, write-content kit/contracts.md:368-373 pending/failed units, sync-manifest.md:41,55). Every expected writer unit resolves to its artifact and exactly one assignment before dispatch. IA pageType is not a second family classifier. Added done case: expected unit with neither artifact nor assignment fails (A,B).
- F2 accepted: shared resolver also covers the section vocabulary merge (composition-validator.md:204-207) and its reader (verify-composition-coverage.js:1008-1029), scoped to the resolved family's members, never a membership source. whole-skill-default.md:356-370 reads writer `pages[]` but the real contract is `units[]` (write-content kit/contracts.md:368-375); it changes to consume units[] (A,B).
