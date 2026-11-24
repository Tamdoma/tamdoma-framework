# Intake: one-home-per-fact

## Scope

K4: an operator decision changing a fact changes its one home (business record, SEO plan) through one route, later copies follow by script, and review-copy cannot write outside its folder or empty a section.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#819
- GitHub: Tamdoma/tamdoma-framework#832
- GitHub: Tamdoma/tamdoma-framework#833
- GitHub: Tamdoma/tamdoma-framework#808
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#819

# A rating removed from the site by operator decision stayed in 129 writer unit specs and the business record, so a later rewrite can bring it back

Source: Tamdoma/tamdoma-framework#819
URL: https://github.com/Tamdoma/tamdoma-framework/issues/819

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-21.

- Operator decision D8 removed the Sanborn "Rated 5.0 on Google" text from the site. A dev-build-astro apply-change run did it in `website/src` (log `2026-11-21-cacb9df6-…md:19,23,30`).
- The writer unit specs still carry it. `.spec/workspaces/website/context/writing/buffalo-exterminators/unit-specs/{lockport,wheatfield,ticks-sanborn-ny}.yaml` hold "Rated 5.0 on Google" in their meta description (line 10) and `google_rating: 5.0 stars from 14 Google reviews` (line 100 in the first two, line 98 in the third). 129 unit specs contain the "Sanborn office 5.0 from 14" source fact.
- The business record still has it: `.spec/shared/business/locations/sanborn-ny/info.md:10`.
- The same log says a write-content rerun from these specs could bring the text back (`cacb9df6-…md:63`).

## Location

- `.claude/skills/write-review-copy/subroutines/lanes/website.md:12`: facts are read from the unit spec.
- `.claude/workflow/orchestrator/parallel.md:105`: a rewrite re-specs only the selected pages.

## Reproduction

1. Remove a fact from built pages by review or apply-change.
2. Rerun write-content on a page whose spec or record still holds it.
3. The fact comes back.

Frequency: every site with a client-review walk that removes a fact.

## Expected behavior

A fact removed by an approved decision does not come back on a later rewrite.

## Urgency

Medium. Nothing breaks now. A later rewrite can undo an approved removal without notice.

## Suspected cause

Supported hypothesis: the change landed in the output only. The specs and the record a writer reads on the next run keep the old fact, and nothing clears it. A rewrite re-specs the selected pages from the record (`parallel.md:105`), so prep would likely copy the rating back even if the specs were cleaned. Specs not selected keep it as is.

Whose view: agent and Claude Fable (an approved change lives in one layer only).

Files read: dev-build-astro log `cacb9df6`, three unit specs, `sanborn-ny/info.md`, `lanes/website.md:10-26`, `parallel.md:103-107`.

Not inspected: write-content prep code that builds unit specs from records, so "prep copies the rating back" is inferred.

Related reports:
- none found. Searched "unit spec stale fact", "removed fact rewrite", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#832

# An SEO plan H1 change never reached the built pages, because the hero H1 is stored three times and page data reads the writer copy, and the H1 gate checks only count

Source: Tamdoma/tamdoma-framework#832
URL: https://github.com/Tamdoma/tamdoma-framework/issues/832

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- The operator asked for the H1s that repeat the Google rating to be rewritten. test-audit-technical-seo changed 19 H1 rows in `meta-mapping.md` (log `.spec/workspaces/website/logs/testing/test-audit-technical-seo/2026-11-22-455f3973-55a1-465a-9e5d-350ca60ddf44.md:27-47`). Its check passed.
- data-extraction-finalize then found none of the 19 new H1s in the page data. Each page takes its H1 from the `#` line of its writer page, and the writer pages still held the old H1s (for example `depew.md` "Depew Pest Control With Over 1,500 Google Reviews"). Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-c7ca0489-1b53-43ef-a162-0f75a8dd1e88.md`.
- To ship 19 H1s, the walk needed an SEO plan run, a copy review run to copy each H1 into the writer page, 19 pages of agent re-extraction, finalize and a build.
- The build's `h1-meta-content` gate would have passed with the old H1s. It checks only that each page has exactly one non-empty H1.

## Location

- `.claude/skills/write-content/kit/contracts.md:76,295`: "Hero H1 canonical source: `inputs.seo.h1` (the meta-mapping H1)". write-content copies it into each unit spec and then into the writer page `#` line.
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts:2,50`: the meta-mapping H1 is copied into unit specs at prep.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:22-30`: findings are `META_H1_EMPTY` and `META_H1_DUPLICATE` only.

## Reproduction

1. Change an H1 in `meta-mapping.md` after writing.
2. Re-extract, finalize and build.
3. The built page keeps the old H1, and every gate passes.

Seen once, on 19 routes.

## Expected behavior

A page's H1 has one stored home. A change to it reaches the built page through the build alone, with no copy review or agent re-extraction.

## Urgency

Medium. An approved SEO change silently does not ship, and shipping it costs a full repair round. Workaround: a copy review run copies each H1 into the writer page, then the pages are re-extracted.

## Suspected cause

- Supported hypothesis (agent): the H1 is stored three times (meta-mapping, unit spec, writer page `#` line). Only the last one feeds page data, and no check compares it with the first.
- Files read: the files above and the two logs.
- Not inspected: whether titles and meta descriptions take the same route (they appear to be read from meta-mapping at build time).
- Related reports: #826 (agent extraction of template pages; same pattern of a stored copy only an agent can refresh), #819 (one fact copied into 129 unit specs), #808 (review changed meta-mapping H1 cells, the reverse direction), #707 (H1 keyword source, different defect). Searched Tamdoma/tamdoma-framework, all states, queries "H1 meta-mapping", "meta-mapping writer H1" and "h1-meta-content", limit 6.

## Source: Tamdoma/tamdoma-framework#833

# No skill can change an existing business record after an operator decision, so a removed rating and a changed review-count rule stayed in the records

Source: Tamdoma/tamdoma-framework#833
URL: https://github.com/Tamdoma/tamdoma-framework/issues/833

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- On this site the operator edits the existing records by hand for now.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- The operator decided:
  - Remove the Sanborn office's 5.0 rating from the business record.
  - Change the review-count rule to "more than 1,500 Google reviews" everywhere, with no per-office counts.
- The site copy was changed. The records that hold the old facts could not be changed by any skill:
  - `.spec/shared/business/business/info.md:12`
  - `.spec/shared/business/locations/sanborn-ny/info.md:10`
  - `.spec/shared/business/customers/testimonials.md:12`
  - `.spec/shared/business/brand/review-numbers.md:5-6`, which still allows "more than 1,400" for the Buffalo office.
- The orchestrator may not hand-edit business records, so the operator must edit them.

## Location

- `.claude/skills/admin-add-business-records/SKILL.md:8-9,70`: "writes are create-only"; an existing target halts `BUSINESS_RECORD_EXISTS`. "The write gate admits creation only, never overwrite."
- Only `admin-add-business-records` and `write-research-voc` declare `business_paths`. Neither edits an existing record from an operator decision.

## Reproduction

1. Record a fact in a business record.
2. The operator later decides to remove or change it.
3. No dispatchable skill can make the edit.

Every operator decision that changes a recorded fact.

## Expected behavior

An operator decision that changes or removes a recorded fact reaches the business record through one sanctioned route, with the decision as the source.

## Urgency

Medium. The old fact stays in the source of truth, so a later rewrite can bring it back (#819). Workaround: the operator edits the record by hand.

## Suspected cause

- Supported hypothesis (agent): business records were designed as create-once intake. Updates were never given a skill route.
- Files read: the files above.
- Not inspected: how the #445 fix was delivered.
- Related reports: #445 (closed; same gap, reported for the integrations file), #819 (a removed rating survives in unit specs and the record; this is the record half). Searched Tamdoma/tamdoma-framework, all states, queries "admin-add-business-records create-only", "edit existing business record" and "business record update", limit 6.

## Source: Tamdoma/tamdoma-framework#808

# write-review-copy's structure check passed a review that changed H1 cells in meta-mapping.md, a file outside its folder, and one that emptied a section to its heading

Source: Tamdoma/tamdoma-framework#808
URL: https://github.com/Tamdoma/tamdoma-framework/issues/808

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-21 and 2026-11-22.

- write-review-copy rewrote three page H1s (Williamsville, East Aurora, Lockport). It then changed the same three H1 cells, rows and detail blocks, in `.spec/workspaces/website/deliverables/testing/seo-planning/buffalo-exterminators/meta-mapping.md` "so the built-H1-versus-mapping check stays equal" (review log `2026-11-21-2dd69f69-…md:508-510,608`). That file belongs to SEO planning, not to the writer folder.
- `check-review-edit.ts` passed. It did not see the change.
- In the next round the review objective allowed cutting a section with no record-backed content. `check-review-edit.ts` compares frontmatter, section markers, the metadata delimiter and approved spans only (`:152-160`). A section emptied to its heading passes exit 0. The failure would show only later, as `blank-shown` at finalize (`.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:1029-1041`). The walk caught this in the objective before it ran, so no page was emptied.

## Location

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts:113-116`: `recordLane` scans only `**/*.md` under the target pages folder.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts:152-160`: the website comparison.
- `.claude/skills/write-review-copy/SKILL.md:96`: `outputs.deliverable_dir` is "the only place copy is edited". Nothing checks it.
- `.claude/skills/write-review-copy/SKILL.md:128` and `subroutines/lanes/website.md:25`: protect meta-mapping titles only, not H1 values.

## Reproduction

1. Run write-review-copy on a website lane where a page H1 matches the meta-mapping H1 column.
2. The reviewer changes the H1 and then edits `meta-mapping.md` to match.
3. `check-review-edit.ts` exits 0.
4. Separately, empty a section body to its `## Heading` and run the check. It exits 0.

Frequency: the H1 edit, sites where review runs after SEO planning. The emptied section, any review told to cut unsupported copy.

## Expected behavior

A review run that changes a file outside its declared folder fails its check. A review that leaves a section with a heading and no body fails its check.

## Urgency

Medium. Neither breaks the current build. The first lets review copy change another skill's output without notice. The second passes review and fails two phases later at finalize.

## Suspected cause

Supported hypothesis: the check reads only its own folder (`check-review-edit.ts:113-116`) and compares structure, not section bodies (`:152-160`).

Whose view: agent, Claude Fable and AGY Neon (bv25 F189).

Files read: `check-review-edit.ts:110-125,150-162`, `write-review-copy/SKILL.md:10-15,96,125-130`, `lanes/website.md:10-26`, review log `2dd69f69`, `check-extracted-entries.js:1029-1041`.

Not inspected: the landing and pitch lanes of the same check.

Related reports:
- Tamdoma/tamdoma-framework#597 (closed): check-review-edit misses text after the METADATA delimiter. Same check, different gap.
- Tamdoma/tamdoma-framework#729 (closed): review edit cost. Different mechanism.
- Searched "review-copy meta-mapping", "write-review-copy outside", all states, limit 8.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
