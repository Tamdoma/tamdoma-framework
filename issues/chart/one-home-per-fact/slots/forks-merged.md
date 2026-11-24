# Forks merged (A, B, C), one-home-per-fact, 2026-11-22

Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the seats whose map wrote the line. Framework main 9c9a9f63d7.

## Seed status

- #832 unchanged (A,B,C). Hero H1 comes from the writer `#` line (`extract-template-family.ts` `extractPage` `heroHeading`); the meta lookup holds title and description only and is written by an agent from prose (`shared-data-prepass.md` Step 4) (B,C). `META_PLAN_MISMATCH:<route>:h1` exists, late, agent-run (A,B,C). Custom pages are agent-extracted with the meta lookup authoritative for title and description only (`phases/content-extraction.md`, A).
- #833 unchanged (A,B,C). `decideRecordLaneWrite` admits create only for `admin-add-business-records`; any other live window's declared `business_paths` admits Write and Edit with no existence check (`matchDeclaredBusinessOutput`) (A,B). Two earlier forks rejected a general overwrite mode (`progression-evidence/forks/progression.md`, `business-write-orchestrator` Off route) (B); #833's lock is newer.
- #819 unchanged (A,B,C). Spec fact keys are model-written free form (`extract-unit-specs.md` Steps 2, 3, 5); `location_details.google_rating` is in no contract (B). Rewrite re-specs only selected units (A,B,C). Writers may not read records (`kit/contracts.md` "Forbidden Reads", `pretool-read.ts` `businessReadDecision`) (C); the reviewer already reads records whole (`lanes/website.md` Facts) (A,B).
- #808 partly (A,B,C). `sha256` exists for `supersedeReviewedPages` (C), not for scope (A). `recordLane` scans only the target (A,B,C). The write gate's window is not bound to its caller and Bash is not path-checked (B,C). `check-writing-pages.ts` `structureIssues` passes a heading-only section (B,C; A's map was wrong on this). C measured 0 of 1,963 Buffalo writer sections heading-only.

## F1 H1 home and reader

- Page data reads the H1 from the meta lookup now; writer `#` line stays as unread context (A a, B O3, C b). Removes the copy-review H1 run and re-extraction. No model-facing change if it rides the script derivation.
- End state: writer page carries no H1 and the spec drops `seo.h1`, paid (B O1, C a). A deferred it. Signpost 1a ("stored downstream copies ... are deleted") supports B and C.
- Script stamping the `#` line: rejected (A,B,C).
- Meta lookup written by a script calling `parseMetaMapping` with `h1`, replacing prepass Step 4 prose (B R3, C).
- A route with a writer page and no meta-lookup H1 halts, so the `#` line never becomes a second home by mode (B).
- Ordering: custom pages are agent-extracted today, so an H1 change reaches every page by build alone only after page-data-by-script's script covers custom pages (A); depends on `page-data-build-entry` (B,C) and the custom-page leaf (A).

## F2 record change route

- Amend route on the record lane, operator's words and date in the handoff, `from-client/` refused, `check-business-facts.ts` after (A,B,C).
- Gate shape differs: (A) no gate change, the amend route declares paths as ordinary `business_paths` like `write-research-voc`; (B) one branch in `decideRecordLaneWrite` for Edit to an existing declared amend path, claimed once per window; (C) a new `amend_business_paths` window class with single-use claim.
- Approval: procedural, the orchestrator quotes the operator (A,B); C notes it is self-attestable and an armed consent would revisit #109.
- Decisions/overrides file: rejected as a second home (A,B,C); collides with wireframe-brief-control `overrides.yaml` (C).
- Several records hold one fact (Buffalo: four) (B,C): the amend run searches the business folder for sibling mentions (B,C).

## F3 spec fact copies

- Specs stop copying record facts and point to record paths, writer reads them; paid re-record of client-voice-spine prep, write, review stages (B O2, C a). A leaned to leave copies (re-spec from records before every write).
- Re-deriving specs by script: impossible, records are free markdown and fitting facts to a page is a model's choice (B,C).
- Record paths must not join `context_paths`, or one record change marks every unit pending (B, LC).
- Writer input grows by about 7 to 10 KB per unit (B,C); `batch-lane.ts fit` must still pass (C).
- C splits a free groundwork leaf from the re-record; B keeps one paid leaf because the groundwork changes model-facing input.

## F4 the page still states a removed fact

- No script gate; the amend run's model names affected units with a reason in its log, evidence from searching records, specs, meta-mapping and writer pages (A,B,C). A blocking banned-string scan has no one-right-answer source (A,B,C).

## F5 review write scope

- In `check-review-edit.ts`: `record` hashes files the lane must not change, `check` fails on any change (A,B,C). Scope differs: (A) workspace `deliverables/` outside the target plus the business folder; (B) declared inputs found from the layout (specs, meta-mapping, business folder); (C) dirty state or sibling deliverables plus business checksums, with a non-git fallback.
- Hook route: against signpost 4a, note to hook-guards (B,C).
- "Any file outside its folder" cannot be proven without a full tree snapshot; `.spec/` is gitignored (B).

## F6 emptied section

- (C) one shared section-body predicate imported by both `check-review-edit.ts` and `check-writing-pages.ts`, so the writer check and the review check fail a heading-only section on the first walk.
- (B) before/after `section_emptied` in `check-review-edit.ts`, reusing one `sectionBody`; worried about heading-only sections by design (LC). C's Buffalo count found none.
- Plus page-data-by-script's check mode when compositions exist (B,C). Never copy `blankShownCovered` (B).

## Removals

- Copy-review H1 run and re-extraction (A,B,C). Prepass Step 4 prose (B,C). Spec `seo.h1`, writer `#` line, review rule 11, hero-H1 line in `structureIssues`, spec fact keys, spec `seo.title`/`description` (paid, B,C). `check-purchase-facts.ts` if writers read product records (C).
- Keep `verify-h1-meta-content.js` (A,B,C).

## Leaf split proposals

- record-amend-route: free, no dependency (A,B,C).
- review guards (F5, F6): free; dependency on `page-data-derivation` (B,C) vs merge order only, since file overlap is not a dependency (A).
- h1 from the SEO plan: free; blocked by page-data-by-script leaves (A,B,C).
- specs hold no copies plus writer page without H1: N2 (B, C as 4b).

## Where slots differ

1. F1 end state now or deferred (A vs B,C).
2. F2 gate change or none (A vs B vs C).
3. F3 one paid leaf or free groundwork plus paid (B vs C), and whether to do it at all (A).
4. F5 exact scope set.
5. F6 shared predicate vs before/after.
6. Review leaf blocked by `page-data-derivation` or not.
