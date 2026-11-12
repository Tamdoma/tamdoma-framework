# Rebuttal: ecommerce-keywords, slot C

Evidence tier: primary local sources, read 2026-11-12, unless noted.

## Verified

- Loading claim is wrong, and the `(A,B,C,D; loading D)` tag cites me for it. `arch-create-ia/SKILL.md` context_loading `targets.full` and `targets.subroutines.targeted/apply-change` each load all seven libraries, including `national-keyword-guide.md`, for any scope. So the cannibalization text was in context on a full e-commerce run and collisions still shipped. Change the line to that; it strengthens Q1 (rule must move into contracts and a process step, not stay buried in a national-named library loaded among all others).
- Parser bullet tag `(B,C)`: I wrote only the field-name mechanism, not the row counts or the discovery glob. Substance verified by me today: `parseMetaMapping` (meta-slice/meta-mapping.js) on the Flexadur files returns EN 43 rows all with `primary_keyword`, HR 0 rows; `test-verify/subroutines/verify/meta-content-coverage.md` discovery globs only `*/meta-mapping.md`. Keep the facts, retag to B.
- My own map line "design does not consume the keyword column" was wrong and the merge is right to override it: `design-create-compositions/subroutines/prep/page-planner.md` Step 1 extracts Target keyword from the IA. Not a disagreement with the merge; recorded because it changes my D1 reasoning below.

## Mechanism

- One wording disagreement: "meta, writing and the ad hoc localization copy the IA cell" states copying as the designed behavior. `test-audit-technical-seo/kit/planning-meta-mapping-template.md` says `Target Keyword | [from IA]`, but the planning subroutine Input omits the keyword, so copying held by template habit, not by contract. Change to "copy by template, not by input contract"; Q6 is then a contract repair, not new behavior.

## Options per fork

- Q7, "(D: one check only, meta copy makes a second a duplicate)": disagree for locale files. A translated keyword is a new string born in the locale meta artifact, not a copy of the IA cell, and the verify glob never discovers that file. One compare function, two run points (IA artifact, locale meta file) is not a duplicate derivation. Change: forbid a second compare on the same-language meta copy only.
- All other fork lines as tagged to C: none.

## Removal candidates

- Disagree with removing buying-guides "No duplicate topics across buying guides" (`subroutines/mapping/buying-guides.md` Validation). It is the only cross-row topic-level line in the IA subroutines; the exact-keyword check cannot catch the two-gym-guides intent overlap in report #603. Keep it until a contracts rule covers guide topics, or fold it into L1's re-scan instead of deleting it.
- Rest: none. (ECOM-1c count lines: removal now matches my D4 update below.)

## Differences, current position

- D1: I move from meta-summary-only to the IA artifact as the blocking attach point, reusing the same compare on locale meta files per Q7 above. Reasons: the keyword is born and changed there (full and targeted routes), an IA row parser already exists (`write-content/scripts/map-unit-types.ts` parseIaRows reads the five-column rows and discards the keyword field), page-planner consumes the IA keyword directly, and catching at meta bounces an already-checkpointed IA back for rework.
- D2: Keep the bilingual pair, split on ` / ` per segment. Bilingual IA is a live pattern, not new intake: the Flexadur IA carries `## Bilingual URL Map` and `## Hreflang Scheme` in the same deliverable, and "one language per cell" leaves the second language's keyword with no home at the IA checkpoint.
- D3: Keep diacritics unfolded in the mechanical compare. Folding is a language-specific intent judgment (signposts 4a keeps those with the writer), it can equate distinct words, and all 3 exact Flexadur groups are already caught unfolded.
- D4: I move to replace: the deciding rule is "a category exists only when it answers a query different from each of its products"; the at-least-3 count is a proxy for that property and a fixed threshold of the kind 4a rejects. Keep ECOM-4a's "a guide links at least 3 products" as a content rule for guides, which is about what a guide can recommend, not a category threshold.
- D5: Keep 2 leaves, recomposed by D1: L1 IA producer rule plus the IA-artifact compare, L2 meta inheritance plus locale-file reuse of the same compare. A separate third inheritance leaf adds a handoff without adding a checkable outcome L2 does not already state.
