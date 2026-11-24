# page-copy blind notes, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `BUF/` = the Buffalo walk root, `LOG/` = `BUF/.spec/workspaces/website/logs/`. Counts marked "probe" are my own runs.

## Q1 (#843) H1s that share one form

### System

- Maker: `FW/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` `### H1 (P4)`. The rule is per page ("names the page's main subject in plain words"). One session writes every H1 and nothing tells it to read a family together.
- Late sensor: the operator on the built site (item 10). No script reads H1s across pages. `meta-plan-summary.js` checks title and description only. `check-seo-plan.ts` faults a blank H1. `dev-build-astro/scripts/verify-h1-meta-content.js` counts H1s on one page.

### Pick

P1. One right answer, script decides: exact duplicate planned H1. Add one line to `FW/test-verify/scripts/meta-plan-summary.js` `planViolations`, reusing the `duplicates` helper: `META_PLAN_H1_DUPLICATE`. Add "All H1s are unique" to the planner's `## Validation` list. Cost: one line and one focused test.

P2. Model's choice, planner decides: same form in a family. Rewrite `### H1 (P4)` so the planner writes H1s one family at a time and reads them side by side. Canonical parts of the Buffalo fix:
- a. Pages of one `page_role` that share a service or a place do not share one sentence form (`LOG/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-...md:79`).
- b. Each H1 keeps the page's Target Keyword words and its place (`LOG/testing/test-audit-technical-seo/2026-11-21-eadc87f4-...md:19`).
- c. Every qualifier comes from a business record. Buffalo rewrote 11 H1s for "Top-Rated" and "Trusted" with no record (`...fa65859c-...md:19`).

Cost: prose in one section. No script, no new field.

P3. Evidence a script may compute without deciding: a listing of planned H1s grouped by page-plan `page_role`, then `services`, then `area`. All three are named fields the planner already reads at P1. It prints rows and no verdict. Build it only if K1 shows the planner cannot hold a 133-row family in its one session.

Not canonical from Buffalo:
- "8 to 10 forms per family". It contradicted itself: 27 bed bug pages cannot use 10 forms once each (`...eadc87f4-...md:42`).
- "At most 3 times per pest". The audit set that number after the fact to fit the output (`BUF/.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-21-test-audit-technical-seo.md:33-34`).
- The `## H1 Forms Applied` table in the mapping. It is a second home for the forms and was stale after two passes (`...455f3973-...md:59`).

### Rejected

- X1. A script that fails "same form" (the seed's Expected line, and the mask-and-count idea at `BUF/.temp/fixes15-fable.md:127`). It is a text-match and count proxy. The verified Buffalo plan repeats forms up to 3 times inside one pest, so "no two" fails the approved site and any other number is invented.
- X2. A script check that each H1 contains the keyword and town. Keyword proxy. Buffalo's approved H1s say "bee removal experts", "Niagara Falls'" and "Buffalo Metro Area".
- X3. Group by the mapping's `**Template**` row. Probe: Buffalo's mapping files 17 town pages under `HOME`, 11 under `LOCATION` and the 12 service hubs under `SERVICE-LOCATION` with 76 geo pages. Template is not the family the operator saw. `page_role` plus service and place is.
- X4. Add `template` to `meta-mapping.js` records. It changes a record shape with nine importers and gives X3's wrong grouping.
- X5. `blocked-by` on one-home-per-fact `h1-from-seo-plan`. Not a real dependency. The rule and the check both act on the mapping at planning, and records carry `h1` since `79d361fb1c`.

### Evidence

| # | Fact | Tier | Source |
|---|---|---|---|
| E1 | Every H1 on town, geo and service pages had one pattern. Each must be unique and keep the main keyword. | operator | `BUF/.temp/brief-fixes15.md:24` |
| E2 | The first-pass planner writes one form per family: 16 of 16 town H1s are "Pest Control in {T}, NY". | better-than-training | probe on `T/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md` |
| E3 | The defect had 0 exact duplicates: the old plan had 134 distinct H1s. P1 alone would not have caught item 10. | practitioner | Buffalo agent tally of `BUF/.spec/.../seo-audits/2026-11-20-buffalo-exterminators-meta-mapping.md` |
| E4 | Varied wording raises the duplicate risk. Buffalo rewrote H1s in five passes (122, 11, 3, 19, 15) and rechecked uniqueness by hand each time. | practitioner | `...eadc87f4`, `fa65859c`, `455f3973`, `d5d66aac` logs |
| E5 | P1 breaks no recording: 0 duplicate H1 groups in all 12 committed mappings and in Buffalo's (133 of 133 distinct). | better-than-training | probe with `parseMetaMapping` |

All read 2026-11-23.

### Pitfalls

- K1. The planner may still drift to one form on a large family. Removed by a charting probe that cannot run unpaid. See fixtures.
- K2. The `### H1 (P4)` sentence is copied in `national-meta-tag-generation.md` and `ecommerce-meta-tag-generation.md`. Three copies of P2 breaks 1a. Removed by a charting probe: can the three routes read one shared H1 section?
- K3. `test-meta-tag-batch` writes in isolated batches of 3, so no worker sees a family. No blueprint names it. Removed by a leaf done-criterion: P2 states it applies to the single-session routes.
- K4. `plan_violations` is "data, not a verdict" (`FW/test-verify/subroutines/verify/meta-content-coverage.md` "Meta plan summary script") and the script exits 0. A duplicate H1 stops nothing unless the planner honors its checklist.

### Questions the fork does not ask

- QA1. Should a non-empty duplicate list stop the planning phase? `check-seo-plan.ts` is the phase's exit gate and already parses the mapping.
- QA2. The operator ruled on 2026-11-22 that no H1 repeats what the hero badge shows (19 rewrites, `...455f3973` objective). The planner runs before the mockup exists. Where does that rule live?

### Leaf, dependency, fixtures

Leaf `h1-varies-in-family`. No dependency. P1 makes no fixture stale. P2 makes the planner recordings stale in content only: `T/fixtures/schema-spine/recordings/producer-{local,national,ecommerce}` and `T/fixtures/ia-spine/seo-planning/{buffalo,national,ecommerce}`. Replays stay green. The only proof of P2 is a paid re-record of `ia-spine/seo-planning/buffalo`, an operator step under N5.

## Q2 (#844) Links as sentences, no copy about the site

### Finding first: the fork's HEAD quote is not on HEAD

- HEAD `FW/write-content/libraries/writer-brief.md` § 7 reads "Real links only: routes from the manifest or the internal links map, or contact links". It has 71 lines and no `internal_links` mention.
- The quoted line ("place every `inputs.internal_links` entry, in the section its `section` names") exists only in Buffalo's installed copy (95 lines, Buffalo commit `61909e327`, 13 files under write-content and write-review-copy). `git log --all -S` finds it in no framework ref outside `issues/`.
- The content matches writer-follows-spec leaves #721 and #722, which that chart's `## Autopilot` lists as unlanded drafts waiting on a paid proof. I infer this from content and did not read the drafts.

Buffalo's defect and its fix both happened under the #721 and #722 brief, not under HEAD.

### System

Three makers:
- M1. Prep writes a page name as `anchor_text`. `FW/write-content/scripts/carry-wireframe-briefs.ts` builds rows with `anchor_text: target.name`. Buffalo: `unit-specs/kenmore.yaml:86-89` holds "Bed Bugs in Kenmore". No file says how to use the field.
- M2. A placement rule with no sentence rule. On HEAD it sits in unit files. `location-page.md` Step 6 puts "[Internal link to service page]" on its own line, and Step 8 asks for links the spec does not list.
- M3. The #722 town-page rule in Buffalo's brief § 4: shared material "points to the parent page for the rest (its link may appear more than once)". That instructs pointer copy. Review round `807d746d` then added "has its own page" copy on about 49 routes (`BUF/.spec/workspaces/website/orchestrator/handoffs/c8a959b7-...json` objective), because the brief is the reviewer's only rule.

Late sensors: the operator (items 11, 12), then six review rounds (254 edits on 115 pages in one of them), then a site-local regex census.

### Pick

P4. One rule in `writer-brief.md` § 7, replacing the "Real links only" line. Canonical parts of the Buffalo fix:
- a. Place every `inputs.internal_links` entry, in its `section` when one is named, at `href` else `to_route` (the #721 line).
- b. In running text the link sits on the words that name its subject, inside a sentence about the service or the place. `anchor_text` names the target and is not the link text (`LOG/writing/write-review-copy/2026-11-22-c5664d2e-...md:87`).
- c. Copy never mentions pages, the site, lists or where to click (`c8a959b7` objective: "Never mention pages, the site or lists").
- d. One link is a sentence, never a table (`LOG/writing/write-content/2026-11-21-6ce6c7e2-...md:22`, 91 pages). A section whose brief asks for a list of links stays a list.
- e. Reword M3 so the parent link sits in a sentence about the subject.

P5. Copies the rule deletes on HEAD:
- The "Add Internal Links" step, its link-type bullets and its "Minimum N" bullet in 11 unit files: `buying-guide`, `case-study-page`, `category-page`, `commerce-functional`, `comparison-page`, `core-pricing`, `industry-page`, `product-page`, `resource-page`, `service-page`, `solution-page`.
- `custom-page.md` Step 5 and the `core-homepage.md` "where they fit" line. Both make required links optional.
- `location-page.md` Step 8 and the two own-line link lines in Step 6.

That is 14 link steps, not 12. The minimums go because the spec's list is the named source. A minimum is either already met or forces invented links. `write-batch/SKILL.md` holds no copy: it injects the brief whole plus one unit file. `write-review-copy` holds none and needs none. `core-contact.md` only lists the input.

Cost: prose in the brief and 14 unit files. No script.

### Rejected

- X6. Port the census `meta_page_copy` regex (`BUF/.spec/.../render-verify/buffalo-exterminators/c1-dom-census.ts:327-346`). Text-match proxy. It has four patterns and misses "see the X page" and "the X page covers", which the writer log names.
- X7. A script that fails a link alone on a line, or link text equal to `anchor_text`. Buffalo's approved pages keep link-only list lines (`BUF/.spec/.../pages/buffalo-exterminators/service-pages/cockroaches-kenmore-ny.md:114-117`).
- X8. Rename or drop `anchor_text`. It removes M1 at the source, but the seed locks "`anchor_text` is a hint". The field is in `kit/contracts.md`, `extract-unit-specs.md`, the carry script's lock-link path and committed capture inputs, so it strands recordings (`learnings/LESSONS.md:277`).
- X9. A copy of the rule in `write-review-copy/subroutines/lanes/website.md`. Second home.

### Evidence

| # | Fact | Tier | Source |
|---|---|---|---|
| E7 | Kenmore paragraph reads as gibberish. Bottom block is one card and an empty table. | operator | `BUF/.temp/brief-fixes15.md:25-26` |
| E8 | Pointer sentences are rewritten to tell the reader something, with the link inside. | operator | decision 2026-11-21, `handoffs/6ce6c7e2-...json` objective |
| E9 | Verified result: "Bed bugs live in mattresses and bedding rather than kitchens, and our [bed bug treatment in Kenmore](/bed-bugs/kenmore-ny) deals with them." | practitioner | `cockroaches-kenmore-ny.md:87` |
| E10 | Final audit: `meta_page_copy` 0, `empty_table` 0 on 134 routes. | practitioner | `qa-reports/2026-11-22-dev-build-astro.md:42-43` |
| E11 | HEAD brief and Buffalo brief differ as stated above. | better-than-training | `git show HEAD:` against Buffalo's file, `git log --all -S` |

All read 2026-11-23.

### Pitfalls

- K5. The leaf is written against HEAD and #722 lands later with M3 intact. Removed by the dependency below.
- K6. `FW/write-content/kit/templates.md` "Canonical Service Area Grid Framing" holds subheads that talk about the site ("Use the city links to compare local pages"). Compositions bind them as props, so the writer brief never reaches them. Removed by a part of the option: reword those subheads in the same leaf.
- K7. Item 12's lone bottom section exists because town pages reuse the home section list (`BUF/.temp/fixes15-merged.md:21`). P4d fixes the table, not the section. That needs a named fork.

### Questions the fork does not ask

- QB1. Is Buffalo's `61909e327` the #721 and #722 drafts? A can confirm from `slots/leaf-drafts/`.
- QB2. Which fork owns K7?

### Leaf, dependency, fixtures

Real dependency: writer-follows-spec #722, which is blocked by #721. The Buffalo fix was verified on their text, #721 already moves the placement line into the brief, and #722 adds M3.

My recommendation: fold P4 and P5 into the #722 draft before its handoff. Both are unlanded, and #721's pending paid proof (`capture-website.ts --case happy`) re-records the same writer session, so one paid launch proves both. Otherwise leaf `links-read-as-sentences`, `blocked-by` #722.

No hash pins the brief or unit files. Writer recordings go stale in content only: `T/fixtures/client-voice-spine/website/*`, `T/fixtures/composition-spine/recordings/write-content/`, `T/fixtures/writer-proof/recordings/writer/`. Re-record is paid.
