# Intake: page-data-by-script

## Scope

K1 of the Buffalo session split (page-data-by-script/slots/map-merged.md): template page data and status page data are derived from writer pages by script in the build, in one declared shape every component reads, with no agent extraction run and no `_approved` copy for those pages.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#826
- GitHub: Tamdoma/tamdoma-framework#806
- GitHub: Tamdoma/tamdoma-framework#821
- GitHub: Tamdoma/tamdoma-framework#823
- GitHub: Tamdoma/tamdoma-framework#817
- GitHub: Tamdoma/tamdoma-framework#834
- GitHub: Tamdoma/tamdoma-framework#807
- GitHub: Tamdoma/tamdoma-framework#835 (added 2026-11-23 from the merge-suite-truth opening map, mirrored seed issues/seeds/835-image-prop-wiring-rewrites-extracted.md)
- GitHub: Tamdoma/tamdoma-framework#837 (added 2026-11-23 from the merge-suite-truth opening map, mirrored seed issues/seeds/837-extraction-turns-plain-bullet-lists-into.md)
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#826

# Template page data was typed by 127 agent extraction runs although a deterministic extractor exists, and the agent layer made its own defects and a stale _approved copy

Source: Tamdoma/tamdoma-framework#826
URL: https://github.com/Tamdoma/tamdoma-framework/issues/826

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-21 to 2026-11-22.

- 127 dev-extract-batch runs turned writer markdown into page JSON (`.spec/workspaces/website/logs/development/dev-extract-batch/`). Every copy edit needed 14 to 17 more of them, then data-extraction-finalize and the `_approved` save, before a build could show it.
- 123 of the 134 page data files are template family members. Only 11 are custom pages.
- The agent layer made defects the browser review found later: a dropped space before a link ("inEast Amherst"), a closing paragraph moved to the intro, a rating line moved out of its card, a list stored twice (#806), its own block keys (#821), and data older than the copy (#823).
- A deterministic extractor for exactly these pages exists. I ran it on the location-sanborn family (6 pages) into a temp folder: exit 0 in seconds, all 6 files written. Its text matches the agent data closely (95 to 100 percent of words on most sections; the hero is lower because the agent copies composition button labels into it).
- Its output shape has drifted from what the site components read: no typed `heading`, `intro` or `content` (blocks only), hero `body`/`subheadline` instead of `content`/`ctaText`/`formTitle`, and no `route`, `slug` or `pageType`. So it cannot replace the agent today without one shared shape.
- Claude Fable (bv29 C1, F326-F331) and AGY Neon (bv29 F310, F318) each named this the largest cost of the walk, independently.

## Location

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:3`: "deterministic Mode A extraction for one template family". No phase or lane runs it. It is named once in passing at `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:208`.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:203`: "The agent chooses the entry structure its content needs; there is no shape cross-check against the declared role."
- `.claude/skills/dev-extract-batch/SKILL.md:34-43`: each batch run loads injected context for up to 10 pages.
- `.claude/skills/dev-build-astro/scripts/approved-page-data.js:3-13`: route files read a saved `_approved` copy, because agent output cannot be made again the same way.
- `.claude/workflow/orchestrator/parallel.md:101-114`: the selected-page rewrite chains copy edit, agent re-extraction, finalize and snapshot by hand.

## Reproduction

1. Edit any template page's writer markdown.
2. The page shows the change only after an agent re-extraction batch, finalize and the `_approved` save.

Every copy round in this walk (rounds 1 to 7).

## Expected behavior

Template page data comes from the writer markdown by a script, the same way every run, inside the build. Components read one declared shape. A writer page that does not fit its binding fails at writing time with file and line. No agent run and no saved copy stand between a copy edit and the built page.

## Urgency

High. This was the largest repeat cost of the walk and the source of a class of defects. Workaround: none cheaper than the current agent loop.

## Suspected cause

- Supported hypothesis (agent and both consultants): the framework kept agent extraction for template pages after the deterministic extractor was written, and the two drifted apart. The `_approved` copy and several checks exist only to guard the agent output.
- Files read: the files above, one extraction log (`2026-11-22-ext-mb-r9-b9.md`), and the temp extractor output.
- Not inspected: the 49 split templates and custom pages. The extractor covers template families only.
- Related reports: #806, #814, #817, #821, #823 (each guards agent extraction output; this would make them moot), #805 (thin states), closed #103, #153 and #252 (earlier extractor bugs, fixed). None names agent extraction as the layer to remove. Searched Tamdoma/tamdoma-framework, all states, queries "extract-template-family", "dev-extract-batch deterministic" and "agent extraction delete", limit 6.

## Source: Tamdoma/tamdoma-framework#806

# The services grid printed all 12 pests twice, as cards and as link tiles, because page data held the list as typed items and as a link-list block

Source: Tamdoma/tamdoma-framework#806
URL: https://github.com/Tamdoma/tamdoma-framework/issues/806

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, 2026-11-21.

- On `/locations/buffalo-ny/kenmore` and the Getzville page, the services grid showed all 12 pests twice: once as cards, once as link tiles.
- At HEAD, `website/src/data/home/kenmore.json` `services-grid` holds 12 typed `items` and a `link-list` block with the same 12 items.
- The hero on the Amherst page showed its call line twice. At HEAD the data holds it as `ctaText` and again as a `cta-link` block (`website/src/data/service-location-bed-bugs/amherst-ny.json:15,24`). This one has a second cause upstream of extraction: the wireframe brief asks the writer to resolve "the next step" in the hero (`.spec/workspaces/website/deliverables/architecture/wireframes/buffalo-exterminators/wireframes/briefs/service-location-bed-bugs/bed-bugs/amherst-ny.yaml:22`), and the composition also sets the hero button text as a literal. So the call line exists once in copy and once in the composition, and both render.
- The C1 DOM census missed the double grid because the second grid is link tiles (test-verify log `2026-11-21-e340a1b9-…md:76`).

## Location

- `.claude/skills/dev-build-astro/kit/contracts.md:21-23`: structured entries hold typed props and also a `blocks[]` array.
- `.claude/skills/dev-build-astro/kit/contracts.md:108`: components must render every block.
- Site evidence: `website/src/components/layout/SectionServicesGrid.astro:43,65` at HEAD reads `items` for cards and `blocks.filter(isLinkList)` for tiles.

## Reproduction

1. Extract a list section whose copy is a markdown link list into a component that has a typed `items` prop.
2. The entry gets typed `items` and a `link-list` block with the same entries.
3. Build a component that renders `items` and also renders blocks, as `contracts.md:108` requires.
4. The list renders twice. Every gate passes.

Frequency: any site where extraction writes both shapes for one list. It depends on the block label the extraction worker picks.

## Expected behavior

One copy unit has one home in page data. Content stored twice, or rendered twice in one section, fails a check before handoff.

## Urgency

Medium. It ships visible duplicate content and passes every gate.

## Suspected cause

Supported hypothesis: the page data contract stores one content unit twice. An entry holds typed props and `blocks[]` for the same copy (`contracts.md:21-23`). Components must render every block (`contracts.md:108`). A component that also reads the typed prop prints the unit twice.

- The site has a helper that drops blocks a typed prop already shows (`website/src/utils/section-content.ts:252-255`, `unclaimedBlocks`). It is opt-in per component. `SectionServicesGrid.astro` at HEAD did not use it for link-list blocks.
- No extraction check compares typed collection props with block items.

Whose view: agent and both consultants. Neon adds item 8 (census miss) to this group. The operator's grouping puts the rendered-check gap in seed S1.

Files read: `dev-build-astro/kit/contracts.md:18-25,106-110`, `section-content.ts:250-268`, `SectionServicesGrid.astro` (HEAD and working tree), `kenmore.json` (HEAD), test-verify log `e340a1b9`.

Not inspected: `dev-extract-batch` skill and its parsers, `content-rendering-helpers.md`, `check-extracted-entries.js` duplicate handling.

Related reports:
- None found with this mechanism.
- Searched "blocks typed props duplicate", "link-list block", "rendered twice", all states, limit 8. Matches were satellite duplicates (#346, #343) and render-coverage false positives (#771), all different mechanisms.

## Source: Tamdoma/tamdoma-framework#821

# Built pages dropped review quotes and nested lists because extraction picks its own block keys (`quote`, nested `blocks`) and the shared block reader reads a fixed set, with no gate between them

Source: Tamdoma/tamdoma-framework#821
URL: https://github.com/Tamdoma/tamdoma-framework/issues/821

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, client-review mini-blueprint, third browser review (test-verify log `.spec/workspaces/website/logs/testing/test-verify/2026-11-22-80276dfe-e8b7-4d2a-816d-dee13dce3fc7.md`), 2026-11-22. All 19 build-verify gates had passed.

- `/locations/buffalo-ny/kaisertown`: two review quotes render as empty `<blockquote>` elements. Only the attribution lines show. The data stores the quote text as `{ "shape": "quote", "quote": "..." }` with no `content` (`website/src/data/_approved/home/kaisertown.json:213-214`, `:239`). The built file `website/dist/locations/buffalo-ny/kaisertown.html` holds 2 blockquotes whose only content is a newline.
- `/mice`: the sections "Where mice get in" and "Cleaning up after mice" show a heading with nothing under it. The data stores the list inside a nested `blocks[]` of an `h3-unit` block.
- The site's block reader type `Block` (`website/src/utils/section-content.ts:118-131`) has `content`, `items`, `attribution` and others, but no `quote` and no nested `blocks`, so both are dropped without an error.
- The previous repair round fixed the same nested-`blocks` drop on `/bed-bugs` inside one component (`SectionFeatureBlocks.astro`). `/mice` uses other components (`SectionSplitProse`, `SectionProcessSteps`) that read through the shared reader, so the drop came back on another page.
- Claude Fable counted the site's data files (`website/src/data/*/*.json`): 15 block shape names and 7 ways to store a list (`items` of `{content}` in 27 blocks, a markdown list inside `content` in 19, `items` of strings in 5, `{body,title}` in 5, `{content,lead}` in 2, `{content,href,label}` in 1, nested `blocks` in 2). Quote text sits under `content` in 5 blocks and under `quote` in 2. Only 1 of 53 list blocks carries `href`, which the town-tile mode needs.
- AGY Neon counted 7 of the review's 12 component defect classes as caused by per-page data shapes: nested `blocks`, `quote` instead of `content`, raw HTML `<blockquote>` in `body`, link-only list items carrying both `label` and `content`, a plain phone string with no link, `items: []` beside a bullet list, and markdown link items with no `href` (AGY Neon review, 2026-11-22).

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:203`: "The agent chooses the entry structure its content needs; there is no shape cross-check against the declared role."
- `.claude/skills/dev-build-astro/kit/contracts.md:23`, `:48`, `:50`, `:108`: every entry has `blocks[]`, unmatched content becomes `body-prose`, a worker adds a new shape when it meets one, and components must render all blocks. Nothing names the keys a block may use.
- `.claude/skills/dev-build-astro/kit/section-content.ts:7-28`: the framework block reader accepts only `{ heading?, content: string, shape? }` and returns `null` for a block without `content`.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: checks that writer units are bound, not which block keys exist.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and the other build-verify gates: check that props are filled, not that each block's text reaches the page.

## Reproduction

1. Extract a template family with dev-extract-batch. Let one worker store a quote as `{ shape: "quote", quote: "..." }` or a list inside a nested `blocks[]`.
2. Build and run build-verify. All gates pass.
3. Open the page. The quote block or list is empty.

Frequency: here, 2 empty quotes on one town page and 2 empty lists on one service page in the third review, after the same class was fixed on another page one round earlier.

## Expected behavior

Text stored in a page's data either reaches the built page or fails a check before verify-render. A block key the reader does not know is not dropped without a signal.

## Urgency

Medium to high. Content silently disappears from live pages while every gate passes. Repairs made in one component leave the same data shape broken in the others, so the class returns page by page.

## Suspected cause

Supported hypothesis: the data contract fixes `blocks[]` but leaves the keys inside a block to each worker, while components and the shared reader read a fixed key set. Nothing compares the two, so any new key is lost quietly. A repair rule that lets a fix land in one component instead of the shared reader lets the class return.

Whose view: agent, AGY Neon and Claude Fable.

Files read: the lines above, `kaisertown.json:205-245`, the Kaisertown built HTML, `section-content.ts:118-131`, review log "Present in this check".

Not inspected: how many other data files across the 134 routes use keys outside the reader's set. Whether the render-paragraph-coverage gate would catch an empty quote if the quote were in a writer paragraph it matches.

Related reports:
- Tamdoma/tamdoma-framework#746 (closed 2026-11-21): extraction workers did not receive `kit/contracts.md` and invented shapes. This site's framework now injects contracts (`dev-build-astro/SKILL.md:152-154`), and the shapes still vary because the contract leaves block keys open.
- Tamdoma/tamdoma-framework#806 (open): the same list stored twice, as typed items and as a block. A different shape defect.
- Tamdoma/tamdoma-framework#804 (open): no rendered check before verify-render. This report is one cause it would catch.
- Searched "blocks shape schema", "section-content block quote", "extracted block shape", "h3-unit blocks", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#823

# A browser review ran on page data older than 115 edited writer pages, and a third of its findings were text the writer had already fixed

Source: Tamdoma/tamdoma-framework#823
URL: https://github.com/Tamdoma/tamdoma-framework/issues/823

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- Copy review round 4 edited 115 writer pages (`.spec/workspaces/website/logs/writing/write-review-copy/2026-11-22-c8a959b7-e0c2-4427-9b90-664f307a4164.md`).
- A full browser review (test-verify verify-render, handoff `a616f23a`, run 2) then ran on a freshly built dist. That dist was still built from `website/src/data/_approved/`, which predated the copy edits because re-extraction and finalize had not run yet for about half the pages.
- 54 of its 164 findings showed text the writer had already fixed, plus 6 hero buttons cut at 360 by an intro the writer had already shortened. The census flagged 49 routes for the same reason (`.spec/workspaces/website/logs/testing/test-verify/2026-11-22-a616f23a-587b-4573-ae22-517edf3c8e9e.md:43,69,105,110,123`).
- Nothing warned before the build or the review that the page data was older than the writer files. The review noticed only by reading the copy.
- Both consultants flagged it as new (Claude Fable bv28 F300-F305, AGY Neon bv28 F300).

## Location

- `.claude/skills/test-verify/SKILL.md:41` and `.claude/skills/test-verify/subroutines/verify/render-coverage.md:24`: the review asks only for a "Freshly rebuilt Astro dist directory".
- `.claude/skills/dev-build-astro/scripts/approved-page-data.js:8-13,85-120`: compares `src/data/` with `src/data/_approved/` only and never reads the writer files.
- `.claude/skills/_shared/scripts/unit-outcomes.ts:38,321-324`: each extraction outcome already stores an `input_revision` hash of its inputs. No step reads it before a build or a browser review.
- `.claude/workflow/orchestrator/parallel.md:101-114`: the selected-page rewrite is a list of manual steps, and line 114 accepts "the writer outcome record is stale for pages the review edited" as normal.

## Reproduction

1. Run write-review-copy on a finished site.
2. Rebuild and run the browser review before re-extraction and `data-extraction-finalize`.
3. The review checks old page data, and nothing reports that it is stale.

Seen once. Not repeated on purpose.

## Expected behavior

A build or browser review does not start silently on page data older than its writer files. It names the units whose writer file changed since their page data was extracted.

## Urgency

Medium. One review cost about 25 minutes and a third of its findings were noise. Workaround: the orchestrator runs re-extraction, finalize and the approved-data save before every build that a review will check.

## Suspected cause

- Supported hypothesis (agent and both consultants): freshness is checked only between dist and `src`, never between `src/data` and the writer pages. The stored `input_revision` would show it but nothing reads it at that point.
- Files read: the files above and the review, copy and finalize logs.
- Not inspected: whether every extraction manifest row lists its writer page as an input. If it does not, `input_revision` cannot show this.
- Related reports: #817 (binding not rechecked after a copy edit, a different check), #807 (status pages only), #804 (no rendered check). None covers stale page data. Searched Tamdoma/tamdoma-framework, all states, queries "stale writer extraction" and "input_revision", limit 5 to 8.

## Source: Tamdoma/tamdoma-framework#817

# A review-copy edit changed section item counts and the selected-page rewrite re-extracted against the old composition, because nothing rechecks the binding after a copy edit

Source: Tamdoma/tamdoma-framework#817
URL: https://github.com/Tamdoma/tamdoma-framework/issues/817

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-22.

- Review-copy round 2 changed 129 pages. It turned thin FAQs into short question and answer pairs, rewrote process steps as numbered items and replaced pointer sentences with town links.
- Those edits changed item counts in sections whose composition was chosen from the old counts. The bed-bugs FAQ `shown` list lacked `items`, and the Niagara Falls service-area-map binding no longer fit its copy.
- The orchestrator had to add a composition recheck by hand before re-extraction (compositions log `2026-11-22-116e69d0-…md`). Without it, extraction would have run against stale bindings.
- An earlier round of the same walk hit the same gap: a copy edit left a testimonials `shown` intro blank, and finalize failed on it.

## Location

- `.claude/workflow/orchestrator/parallel.md:101-113`: the selected-page rewrite. Its steps are write-content prep, rewrite, review, extraction rewrite, finalize and build. No step rechecks the composition.

## Reproduction

1. Run a selected-page rewrite whose copy edit adds or removes list items in a section bound to a collection component.
2. Follow `parallel.md:101-113`.
3. Extraction runs against the old composition. The mismatch shows at finalize or in the browser review.

Frequency: any rewrite or review that changes item counts.

## Expected behavior

After a copy edit that changes a section's item count, the composition binding for that section is rechecked before extraction runs.

## Urgency

Medium. It fails late (finalize or the browser review) and needs a manual composition round.

## Suspected cause

Supported hypothesis: the rewrite runbook assumes a copy edit keeps the section shape. Nothing compares the new copy's item counts with the composition's `shown` lists and bindings.

Whose view: agent and Claude Fable (bv25 F189, F197).

Files read: `parallel.md:101-113`, compositions log `116e69d0`, review-copy log `2026-11-22-a4534fc4-…md`.

Not inspected: whether `check-extracted-entries.js` could detect the mismatch earlier.

Related reports:
- none found. Searched "rewrite composition recheck", "selected-page rewrite", all states, limit 6. #617 (closed) is a different batch-lane rewrite refusal.

## Source: Tamdoma/tamdoma-framework#834

# A dev-extract-batch run logged DONE for 8 units but its unit outcomes were never recorded, so batch-lane sync marked them pending and they had to run again

Source: Tamdoma/tamdoma-framework#834
URL: https://github.com/Tamdoma/tamdoma-framework/issues/834

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, re-extraction round 11, 2026-11-22.

- Batch `ext-mb-r11-b10` (8 units) wrote its log with `result: DONE`, `coverage: complete` and every unit `done` (`.spec/workspaces/website/logs/development/dev-extract-batch/2026-11-22-ext-mb-r11-b10.md`).
- `unit-outcomes.json` still held the round 10 attempt (`ext-mb-r10-b10`, recorded 06:24) for those units. The file hashes no longer matched, so `batch-lane.ts sync` marked all 8 pending.
- The orchestrator saw "Skill dev-extract-batch passed" lines for the other batches of that agent, but none for b10.
- `recheck-completion.ts --step development-data-extraction` refused: "completion already passed".
- The only route was a new rewrite round (`ext-mb-r12-b10`): one more agent run that changed nothing and saved the record. Later, 3 more units (lockport, privacy, terms) went pending the same way and needed `ext-mb-r13`.

## Location

- `.claude/skills/_shared/scripts/batch-lane.ts:885-890,932`: sync keeps complete only while recorded revisions match disk.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitStatus`).
- `.claude/hooks/scripts/recheck-completion.ts`: no replay for a passed phase-step record.

## Reproduction

Not provided. Seen once, for one batch of three run in sequence by one agent through `meta-batch-slot-10`.

## Expected behavior

A batch whose log is DONE has its unit outcomes recorded, or a lost record can be replayed from the log without another agent run.

## Urgency

Low to medium. It costs one extra agent run per lost batch and blocks finalize until noticed. Workaround: rewrite the units as a new round.

## Suspected cause

- No supported hypothesis. Evidence needed next: the hook-state record of the b10 dispatch (claimed or not, lock timeout or not).
- Files read: the files above and the b10 log.
- Not inspected: hook-state for that dispatch.
- Related reports: #522 (closed; a forked batch whose completion lost the hook-state lock could not be replayed, a possible recurrence), #800 (satellite batch marked complete wrongly, a different direction), #826 (agent extraction; removing it removes this record layer). Searched Tamdoma/tamdoma-framework, all states, queries "unit-outcomes not recorded", "unit outcome lost" and "batch-lane sync pending", limit 6.

## Source: Tamdoma/tamdoma-framework#807

# Reviewed /thank-you and /form-error copy never reached the site, because generate-status-pages.mjs never refreshes an existing status data file

Source: Tamdoma/tamdoma-framework#807
URL: https://github.com/Tamdoma/tamdoma-framework/issues/807

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-21.

- The writer pages `custom-pages/thank-you.md` and `custom-pages/form-error.md` exist and were edited by write-review-copy (review log `2026-11-21-2dd69f69-…md` names them 4 times).
- The writer's thank-you page says "We'll call you within 15 minutes to hear what you're seeing and set up an inspection." and lists office phone numbers.
- The built page shows the generator's fixed copy instead: "Your submission reached us." and "A team member will follow up shortly." (`website/src/data/pages/thank-you.json` at HEAD, lines 9 and 13). A later apply-change run copied the writer text into the data file by hand (dev-build-astro log `2026-11-21-6aaf7e13-…md`). The generator is unchanged, so the next site gets the same fixed copy.
- An apply-change run hand-set only title, description and H1 in both data files. Its log says the eyebrow, lead and block text were not changed, and that the generator keeps an existing data file (dev-build-astro log `2026-11-21-cacb9df6-…md:32,46`).

## Location

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs:27`: "Missing data files are produced; project-authored files are never rewritten."
- `generate-status-pages.mjs:296`: an existing status page is never touched.
- `generate-status-pages.mjs:328`: data is written only when the file does not exist.
- `generate-status-pages.mjs:47-52`: `STATUS_COPY`, the fixed copy it writes.

## Reproduction

1. Run page-assembly finalize on a site with a form. The generator writes `src/data/pages/thank-you.json` from `STATUS_COPY`.
2. Write or review `custom-pages/thank-you.md`.
3. Rerun finalize. The data file exists, so it is kept. The built page still shows `STATUS_COPY`.

Frequency: every form site. The writer copy for status pages never reaches the site, first run or later.

## Expected behavior

Status page copy comes from the writer page, and a change to that page reaches the built site.

## Urgency

Medium. The client sees placeholder copy on the page every lead lands on after the form.

## Suspected cause

Supported hypothesis: the generator treats any existing data file as project-authored and keeps it (`:27`, `:328`). It seeds new files from fixed copy (`:47-52`), not from the writer page. Nothing else maps the writer status pages to the data files.

Whose view: agent and both consultants.

Files read: `generate-status-pages.mjs:20-30,47-52,290-335`, `thank-you.json`, writer `thank-you.md`, dev-build-astro log `cacb9df6`.

The extraction manifest (`.spec/workspaces/website/context/development/buffalo-exterminators/manifest.yaml`) has no row for `thank-you` or `form-error` (checked by Claude Fable).

Not inspected: the `page-assembly` finalize subroutine that calls the generator.

Related reports:
- Tamdoma/tamdoma-framework#247 (closed): status page data had no producer. Fixed by seeding; this seed is the follow-on, the seed is never refreshed.
- Tamdoma/tamdoma-framework#718 (closed): write-content prep now writes /thank-you and /form-error. Their copy still has no path to the data file.
- Tamdoma/tamdoma-framework#774, #775 (closed): `_approved/` pairing and StatusPanel styling. Different mechanisms.
- Searched "generate-status-pages", "status page data", "thank-you copy", all states, limit 8.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Source: Tamdoma/tamdoma-framework#835 (added 2026-11-23)

# image-prop wiring rewrites extracted page data after extraction recorded it, so the units go pending and need a no-change agent run

Source: Tamdoma/tamdoma-framework#835
URL: https://github.com/Tamdoma/tamdoma-framework/issues/835

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, client-review repair round 10, 2026-11-22.

- A hero photo change went: composition (`55dd8461`), then re-extraction `ext-mb-r17` of `contact` and `services` (DONE; it removed the old wired `src`, `alt`, `width`, `height`, `candidates` and left them empty until wiring ran), then site round `50a7b411` (site-media-map, publish, image-prop wiring) which wrote the new values into `website/src/data/pages/contact.json` and `services.json`.
- After that, `batch-lane.ts sync` reported `129 complete, 2 pending`: the two units' recorded artifact revisions no longer matched disk. Finalize `85eb6e8d` passed but its log says the two units must be re-recorded before advance-phase accepts them.
- The only route was another agent round (`ext-mb-r18`) told to change nothing, just to record current bytes.
- Every image change on an extracted page pays this: extraction run, wiring run, then a second extraction run that changes nothing.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md:117` (Step 5 "Normalize And Write Back") writes image fields into the page data files.
- `.claude/skills/_shared/scripts/unit-outcomes.ts:231-233`: `artifact_revision` is a raw sha256 over every declared artifact, so any later write by another step voids the record.

## Reproduction

1. Change a hero image slot in a composition.
2. Re-extract the page (DONE, recorded).
3. Run site-media-map, publish and image-prop wiring.
4. `batch-lane.ts sync`: the page reads pending.

Every image change on an extracted page.

## Expected behavior

One owner per byte of page data. A step that runs after extraction never invalidates extraction's record, so no agent run exists only to re-record unchanged work.

## Urgency

Medium. One extra agent run per changed page per image change, and finalize or advance-phase stall until it is noticed. Workaround: a no-change rewrite round.

## Suspected cause

- Supported hypothesis (agent): two steps own the same file. Extraction records a hash of the whole page data file, then image-prop wiring writes image fields into that same file. Contributing: extraction strips wired fields it does not own, so the order cannot be swapped either.
- Files read: the files above, the r17 and 50a7b411 logs, finalize log `85eb6e8d`.
- Not inspected: whether wiring could write a separate image file that pages merge at build.
- Related reports: #834 (units go pending from a lost record, a different cause, same cost), #826 (agent extraction instead of the existing script; removing agent extraction removes this record layer), #823 (stale page data). Searched Tamdoma/tamdoma-framework, all states, queries "image-prop-wiring" and "revisions_current pending", limit 6.

## Source: Tamdoma/tamdoma-framework#837 (added 2026-11-23)

# Extraction turns plain bullet lists into title-only cards and flattens H3 groups, so card sections ship with a sentence as the title and no body

Source: Tamdoma/tamdoma-framework#837
URL: https://github.com/Tamdoma/tamdoma-framework/issues/837

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 4 (2026-11-21): card sections were inconsistent. Some cards had no real title, in others the title took over the whole card.
- Cause seen on this site: the writer wrote a plain bullet list or H3 groups. Extraction made each bullet a `{title: <whole sentence>}` card with no body, and H3 groups lost their grouping.
- The browser census later counted these as `item4_title_only_cards`. They were fixed per page in repair rounds.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:166` (Step 3 Writer Content Integration).
- `content-extraction.md:220` (step 8): a Block Detection Gap is recorded as a finding only for CUSTOM pages and is "never a halt".

## Reproduction

1. Writer copy has a plain bullet list in a section bound to a card component.
2. Extract.
3. Each bullet becomes a title-only card.

Every card section whose writer copy is a plain list.

## Expected behavior

H3 groups stay groups. A plain bullet list becomes a checklist or list block, never `{title: sentence}` cards. A section whose shape does not fit its component fails at extraction, not in the browser.

## Urgency

Medium. Visible on many pages, found only in the final browser review. Workaround: per-page repair rounds.

## Suspected cause

- Supported hypothesis (agent): the shape check maps any list item to the bound component's item shape, and the gap finding is advisory and limited to custom pages.
- Files read: `content-extraction.md` lines 166 and 220; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found; #154 (closed) is a different shape-check false positive. Searched Tamdoma/tamdoma-framework, all states, query "title-only cards" and "BLOCK_DETECTION_GAP", limit 5.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
