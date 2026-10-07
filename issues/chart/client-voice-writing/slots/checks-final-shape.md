# Checks: proposed final shape after operator answer (A draft for one focused check)

Operator 2026-10-07, verbatim: "1a - but It needs some kind of a prose rule to steer it to contain the concepts in the title. So for example, if we are talking about the keyword Botox in Summit New Jersey, it should include Summit New Jersey and Botox in the title, which eventually should be persuasive.And this is not only for local but for everything else, so the main concepts and entities should be in the title but they don't have to be the exact match. | 2a | 3a - We need a subphase after the main content is written done by a smarter model. So for example, if Opus 5.5 on medium effort is writing the content, maybe we should hae OPA 5.5 high, or maybe not even a smarter model, maybe Sonnet 5.5 medium is also good enough because of the costs to see if the main writer missed something. |"

## Q1-1a title
- Remove the substring check and `WRITE_TITLE_KEYWORD_MISSING` (content-writing-coverage.md:51,58).
- Add one prose sentence where titles are authored, in every lane that writes a page title: the title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and reads as persuasive.
- Open for this check: where titles are authored today. extract-unit-specs.md:142,152,300 copies "SEO title from meta-mapping" (seo-planning output) into the spec. Does the writer author the final title, or does seo-planning? The sentence goes to whichever authors it, once.

## Q2-2a render-ready
- Keep the five leaked-label prefixes (render-ready-prohibitions.json), drop taxonomy-particle (render-ready-core.ts:156-172). Script moves into content-writing-verify.

## Q3-3a review step
- New phase `content-writing-review` after `content-writing-finalize`, before `content-writing-verify`, in LBW, NBW, ECOM. Landing and pitch get the same step after their copy phase (scope 1a: all client-copy lanes).
- One new skill owns it. Its model and effort pin is decided in the writer-model fork (operator named Opus 5.5 high or Sonnet 5.5 medium, chosen by cost).
- It reads all affected pages together with the writer's brief, voice.md, approved copy, research.md and fact sources. Lens: does it make sense, is every claim backed by a record, does it sound like the owner, did the writer miss what the brief asked for.
- It edits concrete defects in place, each logged with passage, conflicting source or brief line, and reason. Approved text is never edited, only flagged. Taste remarks and anything it cannot resolve go to Handoff Notes for the operator.
- No repairs.json, so no L3 loop. content-writing-verify runs after, so edits cannot break structure. This avoids depending on subset rewrites through write-batch (batch-lane.ts:90-109).

## Check
Report only disagreements or gaps with file:line evidence, under 15 lines, codes F1..Fn:
1. Where are page titles authored in website, landing and pitch? Where does the title sentence go?
2. Does reviewer-edits-in-place fit write ownership (writer-source files, manifest sync in finalize, declared-output windows), or must the review run before finalize?
3. Anything wrong or missing, including landing and pitch phase names for the review step.
