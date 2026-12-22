# Who says a composition can be built

## Question

Q1. What makes a website composition that passes the design step derive, so leftover copy is found there and not in the build?
Research: better-than-training, check-candidate-bindings.js, candidate-binding.js, composition-validator.md, derive-page-data.ts, extract-template-family.ts, derive.ts, images.ts and their git history, read and run 2026-12-17 on main 44f25315ff. The build has a no-write mode since before #1071. The gate counts a line as used when a ref names it, the build when a prop takes it. That turned the question from "which rule does the gate miss" into "why does the gate guess".

- O1. The design step runs the build in check mode, through derive-page-data.ts. Cost: one command, two inputs, and check mode must judge what it is given.
- O2. The candidate gate calls the build's page derivation inside itself. Cost: the extractor's loading of members, routes and plan moves to a shared module, for the same answer.
- O3. The gate refuses every unbound line, or learns the role rules. Cost: the first misses the template case and refuses legal pages. The second is a third copy of the build's rules.
- O4. The build accepts the copy or reads the `kept` record. Cost: pages ship with copy missing.

Q2. What happens to the `kept` record on website pages?
Research: better-than-training, the same files and a page run through both, 2026-12-17.

- O1. It stays as it is. Cost: none.
- O2. It goes on websites. Cost: a paragraph under a bound heading can be left out, the build passes, and the EVIDENCE line is the only sign.

Q3. Should an H3 count as body copy on a template?
Research: better-than-training, commit 018d88fe15, 2026-11-24.

- O1. No, the composition binds it to a list prop. Cost: none.
- O2. Yes. Cost: undoes 018d88fe15, which keeps subheadings out of template text.

### Carries

- Signposts 3a, 4a, 5a.
- issues/chart/composition-refs/forks/gate-reads-as-build.md: the gate looks refs up with the build's reader.

## Findings

- Merged notes and rebuttal: slots/merged/map.md. Returns: slots/map-B.md, slots/map-rebuttal-B.md (seat B, t6kb).
- Leftover copy is one of many. The same gap lets PROP_NOT_IN_ROLE, COLLECTION_MIXED_UNITS, TABLE_COLUMNS, blank shown lists and wrong projections through. The recorded composer home page passes the gate and fails the build on PROP_NOT_IN_ROLE.
- The answer needs the SEO plan. A hero with an H2 derives without it and is ORPHAN_CONTENT with it.
- Check mode ignores the component map and the page plan today, so it passes pages the write refuses. It also asks for alt text on slots that get their photo one phase later.
- page-composition.md asks for `{ slot, media_path }` without `alt`, while the contract requires it. On one real project all 18 placed photos of the custom pages have none, and the build stops on each page.
- Standing dissent: B would put the derivation inside the gate command (O2). B's last return calls the two surviving stops "not reasons to move the runner into the candidate CLI".

## Charting proofs

- 2026-12-17, free, local, no identity, main 44f25315ff. `bun slots/charting-cases.ts <tree>` runs the gate, the check, the normal run of the same runner and coverage on 35 small sites, both pages of #1077 among them, each as custom and as template, on an export of main and on one with slots/charting-diff.patch. Late stops: 23 of 70 before, 3 after, all a slot with no photo yet.
- Same date. Two custom pages with leftover copy and one good page: the check names both and writes nothing, the normal run stops at the first as before.
- Same date. Custom home with `office-towns`: `--page-plan` gives PROJECTION_ROUTE_UNMATCHED, without it the check passes.
- Same date. Hero with an H2: DERIVE_CHECKED without `--meta-mapping`, ORPHAN_CONTENT with it.
- Same date. A shown list with no items passes without a component map, gives SECTION_FIELD_EMPTY with one and passes with a thin form. A gallery of two photos with one image gives GALLERY_IMAGE_COUNT and passes with two. Paths starting with `/.spec/` halt as not found, the same paths from the repository root work. Failed sets leave nothing in the temporary folder.
- Same date, change applied: 82 nearby test files, 2331 pass, 2 fail for a missing main branch in scratch. Six fixture commands pass. Two old expectations change, named in the leaf design.
- Cleanup: scratch only. Limits: small written sites and recordings, no live design run, no Astro render. An older client project stops at the membership step because its wireframes use an earlier form.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: Q1 O1, Q2 O1, Q3 O1, decided by signpost 3a and the evidence above.

1. On the website blueprints composition-validator runs `derive-page-data.ts --check` once over the whole set. Any finding stops the phase. It takes the place of Gate 11's marker walk there. The landing blueprint keeps the walk.
2. `--check` runs the same sets as the build, prints every failing set and writes nothing. A normal run still stops at the first.
3. Check mode judges everything it has the input for. Given a component map it judges blank lists. Given a page plan it judges projections. Without them it passes those, as today.
4. In check mode an image slot that holds a photo needs its alt text, and a slot with no photo yet passes. The gallery count stays.
5. composition-maps-finalize gets `meta_mapping_path` and `page_plan_path` on the three website blueprints, required by composition-validator there.
6. page-composition.md asks for `alt` with every photo the composer places.
7. The candidate gate, its lookup with the build's reader, the EVIDENCE lines and the `kept` record stay as they are.
8. Templates keep refusing H3 lines in text props.

Rejected: Q1 O2, O3, O4, Q2 O2 and Q3 O2 for the costs above.

Correction by A, 2026-12-17, after leaf review: in decision 1 the check runs as the last gate of the phase, on the files the phase hands on, because an earlier gate can still send a composition back for repair. It takes each path relative to the repository root. Failed sets leave no temporary folder. Decision 6 covers the worked example in page-composition.md too.
