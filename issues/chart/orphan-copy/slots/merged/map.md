# Merged map, chart orphan-copy

Skipped relabelling, one return. Seat B, t6kb, session 2026-12-17T01-14-46-160Z_70ae5385-11e0-4b74-ade0-1ea50692ffc0, collected 2026-12-17. Points tagged A or B.

## Points

M1 (A, B). The design step asks the real build. The gate keeps its own checks and stops guessing what the build does.
M2 (A). How: derive-page-data.ts gets `--check`. It passes the flag extract-template-family.ts already has, runs every set, prints every failure and writes nothing. composition-validator runs it once over the whole set.
M3 (B). How: the candidate CLI calls the extractor's page derivation in-process for manifest pages and shares member loading, route and plan selection.
M4 (A, B). Every build stop shows, not only ORPHAN_CONTENT. PROP_NOT_IN_ROLE, COLLECTION_MIXED_UNITS, TABLE_COLUMNS and others pass today's gate too.
M5 (A, B). The check needs the SEO plan. With a plan the hero heading takes the plan's H1, so an H2 bound to it is left over. The website blueprints bind meta_mapping_path on composition-maps-finalize, and the validator declares it.
M6 (A, B as a fact). Check mode judges image alt text, but photos and alt text are filled after this phase, and a thin section is refused for an image the build never renders. Check mode leaves images out.
M7 (A). The gate's second lookup with the build's reader (buildUnits, from #1071) goes. Finding a page by manifest unit_id stays.
M8 (A). Gate 11 on websites is the new command in place of the hand-walked marker steps. The steps stay for the landing blueprint.
M9 (B). `kept` stays on websites. A paragraph under a claimed heading can be left out and the build still passes, so the EVIDENCE line is the only sign of it.
M10 (A, B). A template scalar still refuses H3 lines. The composition binds them to a list prop such as items.
M11 (B). Landing pages, their labels and their records stay as they are.
M12 (B). One pass over pageClaims could replace two loops in the orphan sweep.

## Options

- M2. Cost: one more command in the validator and one input. 73 lines added and 57 removed in all, with M5 to M8.
- M3. Cost: the extractor's loading moves into a shared module, and the gate takes over plan, route and family rules.
- The gate refuses every unbound unit. Cost: misses the template scalar case, and refuses legal pages (M9).
- The build accepts the copy or reads kept. Cost: pages ship with copy missing.

## Evidence

- E1. slots/charting-cases.ts runs the gate, the check, the write build and coverage on 31 sites, each as custom and template, on main 44f25315ff and on it with slots/charting-diff.patch. Late stops: 17 before, 2 after. Both are a photo slot with no alt text yet, which the image-slot phase fills.
- E2. Same sites with and without buildUnits: the same 2.
- E3. The 78 kept test files that name this surface, with the patch: one real failure, the props-forms step that pins buildUnits. Two byte-freeze steps fail only because the scratch tree has no main ref.
- E4. A hero with an H2 and a bound plan: DERIVE_CHECKED without --meta-mapping, ORPHAN_CONTENT with it.
- E5. B's heading-only page: gate prints EVIDENCE, the check exits 0, the paragraph is not on the page.
- E6. Recorded agent output: the composer's home page passes the gate and fails the check on PROP_NOT_IN_ROLE. The recorded service family passes both.
- E7. Template scalars refuse H3 lines on purpose since 018d88fe15.

## Pitfalls

- The check runs without the plan and passes a page the build refuses. Removed by: a required input, and the runner already halts META_MAPPING_REQUIRED on a write-content manifest.
- The check refuses a page for a photo nobody has placed yet. Removed by: M6.
- The composer drops copy to make the check pass. Removed by: the finding text says bind it. The build's stop was the same before.

## Current leaning per question, one position among the rest

M1, M2, M4 to M11.

## Not carried

- A's earlier claim that `kept` never comes true on a website: E5 disproves it.
- M3: the extractor already has a no-write mode and a runner that loads members, routes and the plan. Moving that into the gate adds a shared module for the same answer. The gate also serves landing pages and manifest-free runs, which the build never sees.
- "The reported candidate command alone still passes" (B, against M2): true. The phase is what hands compositions to the build, and it runs both.
- M12: a cleanup the outcome does not need.
- Gate 0's own membership command: it also writes _secondary-units.txt and serves landing. Left alone.

## Open questions

- Does Gate 11's old website walk stop any page that would ship wrong and that the check passes? An empty marker no section names is the only known difference, and it holds no copy.
- Does anything that runs extract-template-family.ts --check today rely on its image stop?

## Where positions differ

M2 against M3. M7. M8.

## Rebuttal batch map-rebuttal, 2026-12-17

Skipped relabelling. Seat B, t6kb, return slots/map-rebuttal-B.md. Every claim was read in the code, and all but the M7 page were run again with the change.

- B on M2 and M4: two stops other than photos survive. A blank shown collection, because check mode takes no component map, and a projection on a page the plan gives no data for. Outcome: carried as M13.
- B on M2: printing every failure also changed the normal write, which went on to write later sets after one failed. Outcome: fixed. Only a check run goes on.
- B on M6: the copy review relies on the gallery count in check mode. Outcome: M6 is narrowed to M14. The gallery count stays.
- B on M7: a hero `subheadline` ref the section's own prop overrides is never looked up by the build. The gate's second lookup is the only stop, and without it the hours line is lost. Outcome: M7 dropped, the lookup stays.
- B on M8: no page found. Carried.
- M13 (B, rebuttal). Check mode judges everything it has the input for. It reads the component map and the page plan when they are given, and the validator gives both.
- M14 (A, after B). In check mode a slot that holds a photo needs its alt text. A slot with no photo yet passes.
- M15 (A). page-composition.md tells the composer to write a photo without alt text, although the contract requires it. All 18 placed photos on the custom pages of one real project have none. The instruction asks for `alt` too.
- E1 rerun with M13 to M15 on main 44f25315ff, 34 sites as custom and template: late stops 23 before, 3 after. All 3 are slots with no photo yet.
- E3 rerun: 82 test files, 2331 pass, 2 fail, both because the scratch tree has no main branch. The patch is 71 lines added and 25 removed, tests included.
