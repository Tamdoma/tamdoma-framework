# Merged map, chart slice-refs

Skipped relabelling, one return. Seat B, t6js, session b45ba05c-8b75-4295-9c05-3338fc30316d, collected 2026-12-17. Points tagged A or B.

## Points

M1 (A, B). The binding refs are the one way to say which H3 a section takes. The build drops resolveSharedSourceSlices, sliceRefTargets, the slice branch of effectiveBindingProps, sourceConsumers and the derived consumer ID.
M2 (A, B). The data key is the consumer ID everywhere. The coverage verifier drops selectExpectedCustomKey, the derived keys and N1_SOURCE_UNRESOLVED. n1-source.js keeps only slugifyN1Heading and what it calls.
M3 (B). M1 and M2 alone still fail the report. Coverage resolves `hub#alpha` against an entry that holds `body` and no blocks, and prints SECTION_FIELD_EMPTY. It happens on an unshared source too, on main. Fix in propTargetedProps (section-contract.js): with no blocks, every ref targets the prop's own field. One condition changes.
M4 (A, B as a fact). Two sections with one consumer ID pass the gate and stop the build with CONSUMER_ID_COLLISION. The gate refuses them under its existing id-collision rule, writer and props-only sections only, one added condition.
M5 (A). The rest of the verifier's shared-source block goes too: N1_SOURCE_MANIFEST_KEY_OVERRIDE, N1_SOURCE_CARDINALITY_MISMATCH and N1_SOURCE_DUPLICATE_BODY, with consumerCountByPage and the shadow row in composition-validator.md Gate 7.
M6 (B). Keep the three checks of M5. They look at facts that do not depend on heading props. When a section's default consumer ID equals the shared source, write one shadow row without canonicalDataKey.
M7 (B). Let template scalar props take an H3 heading line as prose, as custom pages do (derive.ts claimableText). Ask it explicitly.
M8 (B). The offer lane's check-extracted-entries refuses a section with an H2 heading plus a slice. A separate mechanism.
M9 (A, B). An H3 no section binds prints EVIDENCE in the gate and stops the build with ORPHAN_CONTENT.
M10 (B). Test and doc lines to change, listed in the B return R2 and R3.

## Options

- Refs only (M1 to M5). Cost: a caller that skips the gate loses the rescue of bare refs.
- Refs first, props as fallback. Cost: both selectors stay, and the fallback serves only compositions the gate refuses. Coverage still fails.
- The gate asks for matching props. Cost: display copy that differs from the H3 is refused, and scalar coverage still fails.
- The gate refuses the shape. Cost: refuses legal pages.

## Evidence

- E1. slots/charting-cases.ts runs the real gate, derivation (check and write) and coverage verifier on 21 sites, each as custom and template, on main 9296001e44 and on it with slots/charting-diff.patch (M1 to M5), 2026-12-17.
- E2. With the patch every custom site the gate passes derives and passes coverage, except an H3 no section binds (M9). Templates: the same, plus three sites with a scalar prop bound to an H3 (M7). The report's own shape with shape hero passes as custom.
- E3. An eyebrow that names the other section's slice derives the ref's copy on main. The prop never chose copy for a gate-passed page.
- E4. Heading-prop slicing dates from 2026-06-25 and 2026-10-07, binding refs from 2026-10-08.
- E5. The template side of M7 was set on purpose on 2026-11-24 by 018d88fe15, "keep custom subheadings out of template scalars".
- E6. consumerCountByPage is read only by the verifier lines M5 removes.
- E7. With M6 a page where one section keeps the default ID needs a special row: the source's row is also that section's own row, which Gate 7 tells the composer to write with canonicalDataKey, and the verifier refuses that.

## Pitfalls

- Bare refs on a shared source derive the whole source twice (A, B). Removed by: the gate refuses them. On main the build already does this for two single-source sections.
- A doc line that still names eyebrow matching brings the second selector back (A, B). Removed by: all lines change in the same leaf.
- Fixtures of refused compositions keep the old path alive (A, B). Removed by: they go, or move to a gate negative that does not exist yet.

## Current leaning per question, one position among the rest

M1, M2, M3, M4, M5. M9 is filed as its own report.

## Not carried

- M6: every fact these checks read is either written by the composer about itself (count, key) and used by nothing else, or already refused upstream (two sections claiming one unit, gate n1-unresolved). Ground: an extra moving part, and E7.
- M7: E5, a settled choice, and it changes unshared templates. Its gate side goes with the M9 report.
- M8: the offer lane never reaches this build. Its header states the limit.
- "Retarget the three fixtures to gate negatives" (B, part of M10): composition-spine.test.ts already holds the bare-ref and overlap negatives. Ground: duplicate of kept tests. The duplicate-consumer negative is new and is added.

## Open questions

- Does anything outside the verifier act on a wrong manifest count or a duplicate body?

## Where positions differ

M5 against M6. M7.

## Rebuttal batch map-rebuttal, 2026-12-17

Skipped relabelling. Seat B, t6js, session b45ba05c-8b75-4295-9c05-3338fc30316d.

- B defends M6 for the duplicate-body check only, with a page where it is the one stop on main: `### U-8` on line 7 over a paragraph on line 8. The build gives both the ID `hub#u-8`, drops the paragraph, and both bodies end up alike. No page found for the two manifest checks. Outcome: the failure is real and carried as M11. With M11 the page ships the right copy, so the check catches nothing again. Run 2026-12-17, case heading-like-line-id.
- B defends against M3 alone with the same cause: body `hub#u-8` on one section ships "U-8" without its paragraph, and coverage stops it today by accident. Outcome: carried as M11, case heading-like-line-id-alone.
- M4: no page found that the new gate condition wrongly refuses.
- M11 (B, rebuttal). In writer-units.ts the IDs and localIds of every unit that is not a heading start with `@u-` in place of `u-`. No heading slug can hold `@`. Carried.
