# U2 worker report — canonical-list-binding

Commit: f75739b831 (detached HEAD, one commit over creation commit 2d98f6fb4c)

## Probe output (akrogon run-check u2-derive-probe)

check u2-derive-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framing-plus-items/canonical-list-binding/implementation/check-u2-derive-probe-1795620370089-3299376.log

```
built items: [{"title":"Alpha","href":"/a"}]
misfits after good build: []
dual-key misfits: ["PROJECTION_DUAL_KEY items"] items: undefined
unknown misfits: ["PROJECTION_UNKNOWN"]
no-plan misfits: ["PROJECTION_PLAN_MISSING"]
unmatched misfits: ["PROJECTION_ROUTE_UNMATCHED"]
check-mode good misfits: [] items: undefined
check-mode unknown misfits: ["PROJECTION_UNKNOWN"]
```

Matches the brief's expected lines exactly.

## Supplementary probe (criterion 6 coverage + stability), bun output

```
check-mode shown errors: []
write-mode empty-list items value: [] shown errors: ["SECTION_FIELD_EMPTY shown:items"]
stable item roundtrip: true
check-mode unknown shown errors: []
```

## Test output

projection-builder.test.ts (run with the planner-confirmed one-line import
correction applied locally, uncommitted; see Known limitations):

```
 6 pass
 0 fail
 911 expect() calls
Ran 6 tests across 1 file.
```

item-stability.test.ts regression: 8 pass, 0 fail, 14 expect() calls.

## Typecheck

bun run hooks:typecheck: exit 0, zero error lines, none naming either owned file.
bun run skills:typecheck (direct coverage, files live under .claude/skills): exit 0, zero errors.

## Section 8 lines

Changed files and reasons: .claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts (NEW — office-towns builder, verbatim normalizeRoute copy, PROJECTION_BUILDERS registry per the pinned interface) and .claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts (projection imports, DeriveContext optional check/pagePlan/pageRoute fields, propBinding cast projection variant, BoundProp projection/refused fields, phase-0 raw-value classification with the four refusals, write-mode built-items write before orderedValues, shownErrors check-mode coverage skip).

Tests run: bun test ./.claude/hooks/tests/projection-builder.test.ts (6 pass, 0 fail, 911 expects); akrogon run-check u2-derive-probe probe (exit 0, all expected lines); supplementary shownErrors/stability probe (all expected); bun test ./.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts regression (8 pass); bun run hooks:typecheck and skills:typecheck (both exit 0, no errors).

Known limitations: the committed test file's import specifier in my worktree resolves to a nonexistent .claude/.claude/skills path (planner's typo, confirmed). Per parent instruction I verified against a locally-applied, uncommitted copy of the lane fix (lane commit 216e21646 corrects it to '../../skills/...'), so the test passes once my commit lands on the lane but fails cannot-find-module inside my worktree as committed. DeriveContext.check/pagePlan/pageRoute are declared but unpopulated — U3's extractor wiring populates them. Runtime projection-kind parsing by propBinding is U1's parallel unit; my phase-0 interception does not depend on it. projection-extraction.test.ts stays red as expected (needs U1 + U3). PROJECTION_ROUTE_UNMATCHED also fires when ctx.pageRoute is undefined in write mode, reading an absent route as unmatchable.

Unverified criteria: none. Criteria 1-2 pass in the planned test, 3-5 verified by the probes, 6 verified by the supplementary probe, 7-8 hold by construction (projection props carry refs: [] so every claiming phase skips them; the write-loop guard refuses check mode and refused props), 9 as limited above.
