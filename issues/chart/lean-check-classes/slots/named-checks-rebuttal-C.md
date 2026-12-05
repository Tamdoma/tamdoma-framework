# Named-checks rebuttal (slot C)

Rebuttal to `issues/chart/lean-check-classes/slots/named-checks-merged.md` (disagreements, misclassifications, and missing facts only).

## Pain data

none.

## Q1 the 14 gates

none.

## Q2 judges and scanners

1. **Disagreement with nominating `check-writing-pages.ts`'s landing order check under `classes` `2a`.**
   - **What is wrong:** `## Q2 judges and scanners` nominates `"not after ... in census sequence order"` in `.claude/skills/test-verify/scripts/check-writing-pages.ts` (`landingSectionIssues`) as a `2a` form cut.
   - **Evidence:** `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (`censusSections`) binds `landing-page.md`'s `##` blocks **positionally by array index** against `prep/section-sequence.md`: `names.map((name, index) => [kebabId(name), blocks[index]])`. Allowing out-of-order `##` headings silently binds the wrong copy block to the wrong composition section downstream.
   - **Change wanted:** Remove the landing sequence-order check from `classes` `2a` nominees and keep it under `4a` (objective contract) unless `censusSections` first switches from index zipping to heading-identity binding.

2. **Wrong claim that `check-review-edit.ts` emits "style findings" whose rerun/HALT condition goes under `3a`.**
   - **What is wrong:** `## Q2 judges and scanners` says *"`check-review-edit.ts`: style findings and their rerun/HALT condition go under 3a; `copy_shape` is not cut as a class because it holds `LINK_TARGET_DROPPED`."*
   - **Evidence:** Live inspection of `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, `.claude/skills/write-review-copy/SKILL.md`, and `.claude/skills/dev-build-astro/scripts/lib/page-data/{derive.ts,item-grammar.ts}` shows `check-review-edit.ts` emits **zero** style or quality-score findings. Every local finding is a structural or N3 invariant (`approved_text_changed`, `input_changed`, `body_changed_outside_scope`, `frontmatter_changed`, `section_markers_changed`, `metadata_delimiter`, `section_blank`, `heading_changed`, `page_title_changed`, `structured_field_changed`, `prose_field_empty`, `link_sentinel_changed`, `link_targets_changed`, `title_changed`, `page_missing`), and every code in `COPY_SHAPE_CODES` (`ITEM_FIELD_MISSING`, `LINK_LED_BODY`, `TABLE_COLUMNS`, `COLLECTION_MIXED_UNITS`, `OFFICE_ROWS_UNLABELED`, `ITEM_NOT_NORMALIZED`, `GROUP_WITHOUT_PROP`, `LINK_TARGET_DROPPED`) is a deterministic parser failure from `dev-build-astro/scripts/extract-template-family.ts --check` that breaks Astro derivation. Touching `SKILL.md`'s `REVIEW_EDIT_FINDING` rerun/HALT line under `3a` would weaken N3 `approved_text_changed` enforcement.
   - **Change wanted:** Delete the *"style findings and their rerun/HALT condition go under 3a"* claim; keep `check-review-edit.ts` + `SKILL.md`'s `REVIEW_EDIT_FINDING` HALT line intact here, and assign any change to `COPY_SHAPE_CODES` / `extract-template-family.ts` to `lean-astro-lane`.

## Q3 satellite network (operator questions)

1. **T1(a) assumes an existing reviewer reads `network-comparison.json` / Lighthouse scores — none does today (`classes` `3a` gap).**
   - **What is wrong:** T1(a) says *"the numbers stop nothing, go on the report read by the reviewer and the operator at the network gate"*, without noting that no review or approval step currently consumes them.
   - **Evidence:** `git grep -n "network-comparison.json\|advisory_near_similarity\|lighthouse_floors\|check-lighthouse" .claude/skills/ .claude/workspaces/seo/` confirms that `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`, `.claude/skills/cast-satellite-status-report/scripts/`, and `.claude/skills/admin-satellite-approve/scripts/` do **not** read `network-comparison.json` or per-site Lighthouse scores. Under `classes` `3a` (*"numeric measurement stays only when an existing review step reads it (stdout or file), else deleted"*), keeping 15–20 minute Lighthouse runs (#520) or pairwise numbers without wiring a reader violates `3a`.
   - **Change wanted:** Make T1(a)'s choice explicit for the operator: either wire `cast-satellite-status-report` / `admin-satellite-approve` (or `rendered-satellite-variety`) to display the 4 metrics in the same leaf, or—per `classes` `3a`—delete `check-lighthouse` (and any unconsumed fuzzy metric) instead of paying 15–20 min runs nobody reads.

2. **Contradiction between Q1 (`All four keep all 14 under 4a... Not asked`) and Q3 T2(b), plus understatement of `homepage-directions-valid` denylist.**
   - **What is wrong:** `## Q1 the 14 gates` already keeps `homepage-directions-valid` and `editorial-direction-complete` without asking, yet T2(b) puts *"homepage direction and editorial intent duplicates"* and *"a token in a private planning sentence"* back into an operator ask. Calling `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`'s denylist *"a token in a private planning sentence"* also misses that `00-network/homepage-directions.json` drives `design-satellite-homepage` and image/site design prompts—and already exempts all `subjectTokens` (industry, `persona_angle`, `target_keywords`), refusing only bare client/brand/domain tokens.
   - **Change wanted:** Keep `homepage-directions-valid` (N3 denylist + `4a` exact duplicate) and `editorial-direction-complete` (`4a` exact intent collision) in Q1's kept list rather than reopening them in T2(b).

## Research added

none.
