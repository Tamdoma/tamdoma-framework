# w13-report — check.fix U13 (Sam)

Head before work: `4fb3ca12cc`. Commit: `22928588bbc91f8a0b3bfbfb846945b0f0edef03`
`fix(page-data): member-scoped failures degrade to located per-member misfits`

## Per-finding changes (review-B F15)

### Product — extract-template-family.ts

- `memberHalt()` deleted. Inside the per-member loop every former member halt now calls
  `memberFailed(code, sources, section, detail)`: pushes one `PAGE_DATA_MISFIT <code> <slug>
  <relFile>:<line> <section> <detail>` line (grammar unchanged, same `sectionAnchor` file:line
  anchoring U10 added) and returns `{ data: null }` for that member, so the page loop continues.
- Converted: `N1_SOURCE_UNRESOLVED` (resolveSharedSourceSlices, returns `null` with the misfit
  pushed; section field = shared source id), both `CONTENT_AUTHORITY_*` catches (section =
  first declared source or `-`), `UNRESOLVED_CONTENT_SOURCE` (section = first absent source),
  `CONSUMER_ID_INVALID/REQUIRED` (section = first writer source or `-`),
  `CONSUMER_ID_COLLISION` (section = the colliding consumer id).
- Members after a failed member still derive; exit stays non-zero via the existing
  `failures > 0` rule. A failed member accumulates and emits misfits already collected for it.
- Hard halts kept: `INVALID_INPUT` on args/composition/members/route and missing component ID,
  and `COMPOSITION_IGNORED` (a member page where the whole composition produced nothing is
  family-wide: it aborts the run as before).

### Lane — check-review-edit.ts

- Member failures arrive as `PAGE_DATA_MISFIT` lines keyed by slug, so `misfitsByMember`
  attribution is unchanged. `MEMBER_HALT` parsing kept: a `HALT:` naming a member still
  lands as a located `binding_drift` on that member when reviewed, nothing when not.
- New `DERIVED_MEMBER` parse of stdout: `DERIVED <family>/<slug>` marks a member checked.
- New evidence rule: when the run exits non-zero, each reviewed member with no misfit and no
  DERIVED outcome gets `binding_drift <slug> MEMBER_UNCHECKED <writer-path>:<first-marker-line>
  the run ended before this member produced an outcome` — a selected page can no longer pass on
  silence. The first HALT's named member counts as its own outcome, so no duplicate finding.

### Tests

- check-review-edit-derivation.test.ts (16 -> 15+2 net): rename case now asserts
  `binding_drift beta UNRESOLVED_CONTENT_SOURCE service-pages/beta.md:7`; new early-sibling
  red-first case (unselected alpha structural failure sorts first, selected beta keeps its own
  located `ITEM_FIELD_MISSING` finding, exit 1); new duplicate-marker abort case asserts
  `MEMBER_UNCHECKED` at `beta.md:7`; late-sibling, clean-selected-exit-0 and
  COMPOSITION_IGNORED family finding kept (+ its MEMBER_UNCHECKED for the skipped member).
- fail-partial-write extended: new member `alarm` (sorts first, missing bound `hero` source)
  emits `PAGE_DATA_MISFIT UNRESOLVED_CONTENT_SOURCE alarm service-pages/alarm.md:7 hero` while
  `plumbing` still writes its golden and `electrical` keeps ORPHAN_CONTENT; alarm.json added
  to absentFiles.

## Checks

- `bun run test:extract-template-family` -> 60 fixtures [PASS] + 28 snapshot/item tests, 0 fail, exit 0
- `bun test ./.claude/hooks/tests/check-review-edit-derivation.test.ts` -> 15 pass / 0 fail, exit 0
- `bun run hooks:typecheck` -> exit 0; `bun run skills:typecheck` -> exit 0
- Spot run (real repro shape: gasport renamed marker sorts first, wheatfield broken copy):
  `PAGE_DATA_MISFIT UNRESOLVED_CONTENT_SOURCE gasport location-pages/gasport.md:7 types ...` then
  `PAGE_DATA_MISFIT ITEM_FIELD_MISSING wheatfield location-pages/wheatfield.md:19 related href`,
  exit 1. Previously: `HALT: UNRESOLVED_CONTENT_SOURCE: gasport ...`, exit 1, wheatfield never ran.

## Residual HALT / abort behaviors verified

- `HALT: INVALID_INPUT` (args, composition schema, members file, missing component in the loop,
  missing route under --meta-lookup): hard exit, family finding `binding_drift <template.key>`
  with stderr passthrough in the lane.
- `HALT: COMPOSITION_IGNORED <slug>: ...`: hard exit mid-family; detail does not match
  MEMBER_HALT grammar so it stays a family finding; each reviewed member left with no outcome
  additionally gets MEMBER_UNCHECKED (asserted in the family-wide test).
- `parseWriterSections` bare `INVALID_INPUT` throw on duplicate markers: still uncaught, exits
  non-zero with no HALT line. New behavior: reviewed members with no outcome get located
  MEMBER_UNCHECKED findings instead of passing on silence (previously masked whenever an earlier
  member had misfit lines).
- `MEMBER_HALT` line from any other source: still attributes to the named member and counts as
  its outcome; unreviewed member's halt adds no finding, and the unchecked scan still guards the
  members behind it.

## Mismatches / notes

- A COMPOSITION_IGNORED-selected member now produces two findings (family HALT + its own
  MEMBER_UNCHECKED): intentional, the member finding is the located one.
- `memberFailed`'s CONTENT_AUTHORITY branch in the second section loop is unreachable for
  non-conditional sections (the first pass already returned for them); kept because the same
  catch must handle the conditional-skip path.
- No fixture expected a `HALT:` line, so no other fixture strings needed updates; the new
  misfit lines keep every code the fixtures assert.
