# Leaf review: satellite-content-gaps, slot B (2026-12-03)

Read: the three draft owner folders, the fork's `## Taken`, and the source cited below at HEAD 8db219ee4b. Paths are relative to `.claude/skills/`. No draft touches `issues/` in its owned surfaces.

## thank-you-intents / brief-direction-kinds

**D1 · Criterion 4 names a test as its result.** brief.md criterion 4 ends "the instructions agreement test reads the set from `editorial-direction.ts` rather than a copied list". That is a statement about a test file. Change: state the product property, for example "prep's Editorial direction step names exactly the kinds in the exported set", and move the test wording to the design's proof paragraph.

**D2 · A false consumer and a missing one.** design.md "Changed state and its consumers" lists `assemble-page.ts` as a reader of the brief's `direction`. It reads none: the only `direction` in that file is the ranking sort field (`write-satellite-content/scripts/assemble-page.ts:103`). The one reader the draft does not name is the paragraphs repair writer: "Repair prose follows the brief's `direction` and voice fields" (`write-satellite-content/subroutines/targeted/repair-paragraphs.md:21`). A contact or thank-you repair has no `direction` after this leaf. Change: drop `assemble-page.ts`, and add `repair-paragraphs.md` to the owned surfaces with that sentence reworded for briefs that carry no `direction`.

**D3 · One listed test has no stated reason.** design.md owns `test/content-batch-schemas.test.ts`. Its only `section_intents` use is a sample brief for another kind (`write-satellite-content/test/content-batch-schemas.test.ts:53`), and the brief schema does not change. Change: remove it from the list, or say which expectation in it becomes false.

## identity-truth / identity-text-truth

**D4 · The brief's example list is wider than Taken and collides with allowed wording.** brief.md What adds "studies, data" and "agreements and terms" to the promised-evidence list. Taken names "price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, 'shows its math'". The rule sentence already covers the extra cases, and a longer list reads as a word list to match, which the leaf excludes. Change: copy Taken's examples and let the rule sentence carry the rest.

**D5 · An existing pin constrains the rewrites and is not carried as a constraint.** `site_reason frames` refuses two records sharing their first three normalized words and any record opening with "This site" (`arch-define-entity/test/select-identity.test.ts:209-226`). `BANNED_PATTERNS` refuses `writer`, `team`, `editors`, `patient` and any digit in every field (`select-identity.test.ts:80-86`). Criterion 3 says these pass, but the design does not tell the implementer they bound the wording of the rule sentence's natural phrasing ("what the writer does"). Change: one line in design.md Leaf architecture naming both as wording constraints on the new texts.

**D6 · The fixture grep misses one folder.** design.md's open grep covers `arch-define-entity/`, `arch-plan-satellite-network/` and `write-satellite-content/test/`. Old pool text also sits in 16 brief files under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/`. They are recorded fixtures and need no edit, but the plan should say so. Change: add that folder to the grep with the disposition "recorded data, left as is".

## within-site-repeats / within-site-heading-floor

**D7 · readiness.yaml's second proof belongs to another leaf.** Its result line reads "all five thank_you lists ask to confirm receipt; contact lists on sites 3, 4, 5 ask what happens after sending", with limits about "the gate or brief behavior". That is the #1004 record. Change: replace the result with this leaf's evidence from the same files (site-5 `question_detail` intent "finish with the follow-up question a patient is likely to ask next", site-4 `provider_review` four fixed moves, site-5 `required_facts`), and call it evidence for the Why, since no criterion depends on it.

**D8 · Criterion 5 names a test as its result.** brief.md criterion 5 ends "and the rule file's agreement test passes". Change: end the criterion at "`verify.md` Purpose and Judge step match" and keep the test in the design's proof paragraph.

**D9 · "`heading` entries" is ambiguous between two fields.** An entry has `field` and `role`. Page-body headings carry `field: 'heading'` with a page slug (`_shared/libraries/network-text/index.ts:852-853`). The home-display headline carries `role: 'heading'` with `field: 'headline'` and `page: null` (`index.ts:887-888`), and a site-package entry can also take the heading role (`index.ts:1011`). Change: design.md says the function selects `field === 'heading'` entries with a non-null page.

**D10 · A consumer of the new code is not named.** The route's allowed kinds are a fixed list (`_shared/scripts/gate-repairs.ts:42`). `paragraphs` is already on it, so the new finding routes. The design should name this file under consumers so the plan confirms it and does not add to it.
