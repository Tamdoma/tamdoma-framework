# Brief: family-membership-resolver

## What
The approved template composition's `pages[]` decides which pages belong to a template family:
- Custom compositions and an explicit SECONDARY list complete the assignment.
- Writer `page_type`, IA pageType, folder names and data files never decide membership.
- One shared resolver feeds every reader: extraction batching, extraction, composition validation and fixtures, coverage, page assembly and architecture checks.
- The join key is the writer `units[].unit_id`.
- One complete assignment check runs at composition finalize, and again on the consumed revision before extraction dispatch.
- This leaf owns the planner handoff (page-planner.md, its manifest and `_batch-assignments` for design-compose-batch). Each template unit carries its complete member unit IDs, routes and source references, separate from the 2-3 shape samples, and the composer worker's permitted reads or injected inputs cover every member. (B)

## Why
#163: readers disagree on family members today. A page can be built twice, skipped, or counted as coverage from a stale family file, and the failure shows up only after build.

## Done-criteria
1. The planner hands the composer the complete member list, and every approved template composition carries `pages[]`. (A,B)
2. A fixture family larger than the shape sample passes through page-planner, `batch-lane.ts fit` and design-compose-batch, and the composer's `pages[]` lists every member. The planner run is recorded through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), and replayed as spine stage 1. A member list hand-written straight into the composer does not meet this criterion. (B)
3. A family whose member list and samples exceed the batch context is refused or split by `batch-lane.ts fit` with its named reason, never truncated to the samples. (B)
4. A decoy page that looks like a family member but is not listed stays custom and is built from its custom composition. (B)
5. Each of these fails the complete assignment check with a named error routed to its producer: a listed page with no writer page, an unassigned page, an expected unit with neither artifact nor assignment, a page in two families, a page that is both custom and family, a duplicate unit ID, a duplicate route, an empty family. (B)
6. A page on the explicit SECONDARY list passes. A missing composition never counts as SECONDARY. (B)
7. After a member moves to another family, its old family file neither renders it nor counts it as coverage. (B)
8. Extraction batching, extraction, composition validation, coverage, page assembly and architecture checks return the same member set for the same compositions. (B)
9. Generated 404, thank-you and form-error pages keep their finalize producer. A writer-authored 404 without an assignment fails. (B)
10. The planner handoff stage (1) and the resolver and assignment-check stage (4) run in the composition spine (`bun run hooks:selftest`). This leaf creates the spine test if no earlier leaf has. (B)
