# Map rebuttal, chart place-pages, slot B

Evidence read 2026-11-19. Framework paths are relative to `.claude/skills/`. Areas not listed: no disagreement.

## K1 page identity on the brief

- Q2: I withdraw my ref swap and accept D's assembly-written topic. Added fact for it: `sectionBriefs` drops the section `source` before the writer sees it (`_shared/libraries/wireframe/wireframe.ts` `sectionBriefs`, `source: _source`). A changed section ref would never reach the unit spec. A topic does.
- Q3, misstated: my omission was per page at the writer, not in the stem list. `AREA_SECTION_MISSING` reads the stem list (`arch-create-wireframe/scripts/verify-section-traceability.ts`, `entry.list.includes('local-area')`), so there is no gate conflict. C's build point stands (a non-conditional section absent on a page halts; C's cite, not re-checked by me), and marking the section conditional is a model stage. I withdraw the omission. The section stays, and a page with no own rows writes it from its served-place record only.
- Q4, misstated: I proposed `roles` as a map under the stem (`<stem>: {roles: {<page_role>: {required_topics, prohibited_topics}}}`), not a key on each topic entry. Topics are plain strings today (`arch-create-wireframe/kit/contracts.md` §Overrides, `required_topics: {<section id>: [<topic>, ...]}`). A per-entry `roles` key turns each topic into a string-or-object union in the strict shape, and every reader of `ov.required_topics` must branch. The map form keeps topics as strings and reuses the existing four fields.

## K2 #710 joins and risks

- Q2 (against D, keep `offices[0]`): a contract sentence does not change the output. On a landing with two offices, every child page cites the first office's `geo-areas.md`, and the gate passes because `resolve` checks file existence only. That is the #710 defect for the second office. Occurrence is unverified, so the cost of leaving `office` unset there is a halt on a case nobody has shown to exist.
- Q3 (against D, key `hasRouteFacts` on `area`): a read-less office landing or office service page then gets no page brief. K1 Q1 and K2 Q4 (A, B) carry `office` to write-content through the page brief, so those pages would reach prep with no office. `joinRoute` falls back to the stem brief for them (`carry-wireframe-briefs.ts`, `view.page_brief ?? view.stem_brief`), whose ref holds the literal `<office>`.
- Q4 (against D, route facts as the record write-content reads): `carry-wireframe-briefs.ts` takes `--wireframes`, `--meta-mapping`, `--page-plan` and `--specs`. It has no evidence-folder input. Reading `route-facts.yaml` adds an input to the script and to Step 5c, and a second file prep depends on. The page brief is already on that path.
- Q5, dropped consequence: the merge files this under #710's Not in scope. That list was written before #713. With the #713 leaf, `pageSection` takes `resolution_brief` from the sidecar for every page (`issues/open/page-briefs-take-the-stem-brief/page-briefs-take-the-stem-brief/brief.md`, What). Today a one-office sidecar text reaches only pages without a live card. After #713 it reaches all of them, so every Sanborn page of the `location` stem gets "service area around Niagara Falls" (INTAKE #710 Observation). If no leaf of this chart owns the pool-stems rule, #710 lands with correct refs and wrong text. It needs an owner here or a recorded Off route with the consequence.

## K3 #711 child links

No disagreement. C's finding on the write-content ban on listing child pages is accepted.

## K4 #719 area facts

- Q1 (against C, D, page plan as the source): fine for `area`. For office, the plan has no `office` on office-level service pages (INTAKE #710 background, `plan-units.ts` copies `entry.office`). An allocator reading the plan must walk `parent` to the landing's `offices[]`, which is a second copy of `officeOf`. Take `area` from either file, and `office` only from the brief.
- Q3 (against A, C, prep model excludes ids per unit): the judgment runs per unit and per prep, about 131 units on Buffalo, and a later prep can decide differently. It also runs after the script has dealt the pool, so a unit that loses a row ends short while a matching row sits in a sibling's spec. A research tag is decided once per fact (260 on Buffalo), before dealing, and the script then deals matched rows first.
- Q3, dropped fact: the `services` tag is also the framework producer for the #722 item U6 (`pest_town_facts`, Buffalo-only `facts/pest-town-evidence.md`, INTAKE Agent findings). Without it U6 keeps a second record or stays Buffalo-only.
- Q3: I agree with the merge that D's word match is a text match standing in for a model choice. Buffalo's hand version needed a per-industry family list (prep-3 log, Decisions point 6).
- Q5 (against D, one folder row per place): Buffalo `folder_text` is a provenance note, for example "Alden, NY (source: old bed bug page https://web.archive.org/...)" (`.spec/shared/business/facts/local.md`, `scope.places`). The unit files tell the writer to use a folder row's text as written (`write-content/subroutines/units/location-page.md`, Area rows). One row per place still puts that note in one spec. If D's form is taken, the row must be limited to places whose folder text is owner prose, which no field marks.

## K5 recordings and split

No disagreement.
