# Merged map: directions-duplicate-site

A, 2026-11-11, from slots/map-A.md and slots/map-B.md (both blind). Tags name the slots that wrote the point. Paths are under `.claude/skills/design-satellite-homepage/` unless given in full.

## Facts

- M1 (A,B) The report is right. Two different rows for one configured site pass `validateHomepageDirections` (`scripts/check-homepage-directions.ts`) and both come back. Both slots ran a pure call.
- M2 (A,B) The first returned row is mixed: its own direction, lockup and pinning with the last row's ideas and arrangements. Not in the report.
- M3 (A,B) Inside the validator a repeat is counted in the lockup and pinning spread and in the duplicate-direction and denied-token checks on directions. Ideas and arrangements keep the last row only. A repeat can cause a spread refusal and cannot hide one (B ran a three-site case, A reasoned it).
- M4 (B) An earlier row's ideas escape the denied-token check. They are also never used.
- M5 (A,B) One production consumer: `scripts/design-prep.ts` builds a Map by `site_id`, last row wins, and writes one spec per config site from that row. B proved it with the real prep script on a scratch copy in /tmp (exit 0, one handoff, last row's steering), scratch deleted.
- M6 (A,B) Nothing wrong reaches a site today. The row that is used is fully checked. The harm is a dead row in the stored file, refusals caused by a row nobody uses, a mixed return value, and no rule for a reader who opens the raw file (B: the site-design worker may read it, with no tie-break).
- M7 (A,B) No real case found. One fixture file on this machine (three copies), two sites, no repeat, in all three of its git revisions (B). Client project files were not on this machine.
- M8 (A,B) The likely source of a repeat is repair mode in `subroutines/units/network-plan.md` ("rewrite only the violating entries"): a model appends a corrected row and leaves the old one. Frequency is unmeasured (B).
- M9 (A,B) Rule 1 in `network-plan.md` says exactly one entry per site. The gate `homepage-directions-valid` (`verification-gates.json`) says "fails set-exact site coverage". Neither text is pinned verbatim.
- M10 (B) Missing-site coverage also guards a crash: prep reads `direction!.direction` for an affected site. So the coverage block as a whole earns its place.
- M11 (A,B) Later steps do not recover it. `check-site-design.ts` and the rendered review read specs and packages, never the directions file.
- M12 (A,B) Refusing the repeat turns no existing test red (B ran `homepage-directions.test.ts`: 25 pass). No instruction text changes. No recording replays a repeat, the chain fixture's plan is hand-written, so nothing paid is needed.
- M13 (A,B) An in-flight network with a repeat would go back to plan repair once on its next prep run. A live network does not run this step again.

## Keep test

- M14 (A,B) Outcome prevented: a site's steering picked by row order, a mixed returned row, a dead row bending the spread counts. Valid variation accepted: rows in any order, one complete row per configured site. It guards a file shape the next script needs.
- M15 (A,B) A new refusal is a change to what blocks. The operator decides it (signposts, check-retirement Taken 2).

## Options

- O1 (A,B recommend) Refuse a repeated `site_id` in the existing coverage block. Message names the site and asks for one complete row (B: also the row positions). Array, CLI and gate stay.
- O2 (A,B reject) Object keyed by `site_id`. `JSON.parse` keeps the last of two equal keys silently, so the repeat is hidden, not refused. Migrates writer, validator, prep and about ten fixture builders (B's list).
- O3 (B rejects) First row wins, normalized before all checks. Drops an intended correction.
- O4 (B: coherent if the operator wants it; A rejects) Last row wins, normalized before all checks, rule 1 rewritten. Silent loss of the earlier row.
- O5 (A,B reject) Drop the coverage block. Leaves the prep crash and orphans.
- O6 (B rejects) Script owns the site list and takes one result per site. A redesign with no evidence for it.
- O7 (A) Change nothing and close #596 as recorded.

## Pitfalls

- P1 (B) A length check alone repeats the mistake (a repeat plus a missing site keeps the length).
- P2 (B) Do not return on the first coverage error. Prep tests pin collected violations.
- P3 (A,B) A vague message makes a repair worker delete the wrong row or append again. The message states the site and the one-row result.
- P4 (B) No second uniqueness checker in prep. The validator already serves the CLI and prep.

## Siblings, recorded only

- S1 (A,B) A config whose `sites` repeats a `site_id` passes this validator and inflates the site count. The config schema has no uniqueness rule and `init.ts` `runInit` does not check the sequence (B read it, A's grep found nothing). A config-owner matter, not #596.
- S2 (B) `_shared/scripts/family-membership.ts` `resolveFamilies` (custom composition slugs), `batch-lane.ts` `validatePartition` (repeated manifest ids with distinct paths), `image-slot-assignment.ts` `loadManifest` and `checkComposition` (last assignment wins). Function-level gaps, production reach not traced.

## Where the slots differ

- None on the recommendation. B keeps O4 open as an operator choice. A lists O7 (do nothing) as an operator choice. Both go into the fork.

## Split

- (A,B) One destination, one leaf, no prerequisite, free proof, after the operator's decision.
