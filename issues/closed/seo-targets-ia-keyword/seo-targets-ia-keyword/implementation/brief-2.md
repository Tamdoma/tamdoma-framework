# Brief 2 (U2): one title tag rule, P1 keyword source, length targets removed

## 1. Goal

Plan decisions D4, D5, D6, D7 and D8. These implement seed decision #707 items 0-5 and 7 in model-facing text:
- the one title tag rule lives in `on-page-elements-guide.md`
- each scope subroutine keeps only its slot values
- meta-tag P1 takes the Target Keyword from the page plan entry's `keyword`
- every other title tag rule copy, `|` title tag example and 60 or 50-60 character title tag target is removed
- meta description caps stay exactly as they are

## 2. Numbered acceptance criteria

The operator's locked rule, verbatim. "Title tag" is the HTML `<title>`. Never write "title" alone for it in text you add.

> 0. Separator rule, every title tag on every page of every website type: segments are joined by ` - ` (hyphen with one space each side). Never `|`, `:`, `•` or brackets.
> 2. Commercial pages: strict. `[IA keyword words in keyword order] - [City, ST] - [ending]`.
>    - Local commercial (home/office landing, service, service-in-location, geo, commercial and industry hubs): place is `City, ST`, written once, never twice. The ending is one site-wide short call to action, e.g. `Bed Bug Exterminator - Lockport, NY - Call Us Today!`.
>    - National commercial (service, solution, industry, comparison, pricing): no place, ending is the brand.
>    - Ecommerce product: product name first, no price, no category name, ending is the store. Category and collection: category keyword, ending is the store.
> 3. Non-commercial pages (about, contact, blog or guide, legal, functional), all scopes: loose, `[page name or headline] - [Brand]`.
> 4. Length: no length limit. Put everything that matters (keyword and place) in the first 50 characters. The ending may run past that, and truncation is acceptable.
> 5. H1: loose. Aimed at the audience and persuasion. Contains every IA keyword word with the same meaning, in any order and word form. A two-letter state code is optional in the H1. Never claim what no business record backs. Operator examples are examples, not templates. H1 quality is model judgment, with no script check.
> 7. `primary_keyword` (the Target Keyword) is the IA keyword cell, not the read query.

1. `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md`:
   - Under `### Mapping Guidelines`, replace `**For Title Recommendations:**` and its three bullets with the one title tag rule:
     - item 0 as its own rule line
     - item 2 with its three scope variants
     - one sentence that the place words of the page plan keyword form the place segment, written `City, ST` once
     - item 3
     - item 4
     - one line that the keyword is the page plan entry's `keyword` for the route
   - In `**For H1 Recommendations:**`, keep the two existing bullets and add item 5's content.
   - Delete `### Character Limits` under Title Tags, the `Not truncated in SERPs` validation row, the `Too long` and `Too short` Common Issues rows, and the `- Too long: X` report line under Title Tags.
   - Rewrite the example "Recommended Title" values and the ONPAGE-002 example titles so they follow the rule, joined by ` - `.
   - Leave every Meta Descriptions line unchanged.
2. The three planning subroutines under `.claude/skills/test-audit-technical-seo/subroutines/planning/`:
   - `meta-tag-generation.md` (local), `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md`.
   - Find title tag rule copies by content, not line number: the `Title Guidelines` bullets, the "names the page's main concepts and entities" sentence, "Brand at end with separator…" (local about :149, national and ecommerce about :151, which mandate ` | `), national about :203 "Brand name appears in every title", ecommerce about :204 "Product/category keywords present in titles" and about :207 "Brand name appears in every title".
   - Replace each copy with one pointer line to the rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines", plus that scope's slot values only:
     - Local: the ending is one site-wide short call to action, chosen once and reused on every commercial page, and the place is `City, ST`.
     - National: no place, the ending is the brand.
     - Ecommerce: product pages put the product name first with no price and no category name, and end with the store. Category and collection pages use the category keyword and end with the store.
   - Keep the `### H1 (P4)` pointer lines, the local custom-page outcome-page title tag line (about :151) and outcome-page H1 line (about :176), and the "All titles are unique" checklist lines.
   - Example title tags use ` - `. A `Chars` column in an example table is not a target and may stay.
3. Meta-tag P1 in all three subroutines (local about :142, national and ecommerce about :144) reads in substance: "The **Target Keyword** is the page plan entry's `keyword` for the route (`page_plan_path`, stamped by `arch-create-ia/scripts/stamp-page-plan.ts`), `-` when that keyword is `-`." Nothing says `evidence.read.query` any more.
4. `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md`:
   - Both Target Keyword rows (about :55 and :68) become `| **Target Keyword** | [page plan keyword, or -] | page-plan.yaml keyword |`.
   - `## Title Tag Guidelines Applied` (about :75-80) becomes one pointer line to the guide rule.
5. `.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md`: delete the `Title too long (>60 chars)` and `Title too short (<30 chars)` summary rows (about :28-29), and make `## Title Tag Guidelines Used` (about :71-77) one pointer line to the guide rule.
6. `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (about :90-91):
   - Delete the page-title "too long / too short" length row.
   - Keep a page-title inventory row if useful, but with no length bounds.
   - Keep the missing, duplicate and placeholder rows.
7. `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md` (about :81): delete the "Title too long" row.
8. `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`:
   - Delete about :172 "Title lengths are 50-60 characters".
   - About :211 keeps only the description range.
   - About :209 "Title tags use primary keyword near beginning" becomes a pointer to the guide rule.
9. `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md` (about :80): replace the claim that each subroutine "contains the full title format tables" with a pointer to the guide rule.
10. `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` (about :48-51): the title part of "Planning Mode: Length Guidance Met" goes. The description guidance stays.
11. `.claude/skills/_shared/libraries/r1-r7-execution-method.md` (about :79): drop "50–60 chars" (note the en dash) and "keyworded" for title tags.
12. Blueprints: the SEO planning Generates line loses "(50-60 characters…)".
    - `.claude/workspaces/website/blueprints/local-business-website.md` about :888-889
    - `national-brand-website.md` about :858-859
    - `ecommerce-website.md` about :884-885
13. `.claude/skills/arch-create-ia/libraries/product-page-guide.md` (about :150-156): the title tag formula and examples become product name first, no price, no category name, store ending, joined by ` - `. In `ecommerce-ia-guide.md` (about :59), the category title tag becomes the category keyword joined to the store by ` - `.
14. Do not change `.claude/skills/test-audit-technical-seo/SKILL.md`, which U1 owns.

Expected and accepted: `keyword-intent.test.ts:216` (`'evidence.read.query'` in the ecommerce subroutine) turns red after criterion 3. A fixes that test in a later unit. Do not touch it.

## 3. Read-first list

- The files above.
- The design's held reading: the H1 pointers and outcome-page rules stay. Item 1's old line ranges have moved, so delete by content.
- `/home/ivan/.akrogon/releases/47bca6c1c62a3e6e320179a7a98baf54443d1922/skills/implement-issue/ponytail.md`. Prefer deletion and one pointer line over restating the rule.

## 4. Change list and needed interfaces

- Owned paths: the files in criteria 1-13 only.
- Must land first: nothing. Shared test resource: none.
- Worker worktree created at commit: `4aeece61cea7e17d354b64b752a3477453e20af9`.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or recording, including `keyword-intent.test.ts` and anything under `.claude/hooks/tests/fixtures/`. Tests are locked. A owns test follow-ups.
- Do not change meta description caps or ranges (150-160, 160, 70). The brief keeps description caps unchanged.
- Do not add a rule the seed decision rejected: no H1 keyword check, no place-twice check, no pixel estimate, no fixed character range or minimum, no brand tail for local commercial pages, no `|`.
- Do not touch `dev-build-astro`, `dev-build-emdash`, mockup or satellite renderers that join with ` | `. They are a later chart's finding, not this leaf's surface.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one commit.
- If a needed change falls outside the owned paths, return a mismatch with evidence.
- Exception to all of the above: a revised brief from A.

Reasons restated: locked tests, unchanged description caps, a locked seed decision, scope limited to planning and audit text, and a shared stash. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Guide (criterion 1), then the subroutines (criteria 2-3), templates (4-5), then criteria 6-13.
3. Sweep. Paste the output in the report and explain every remaining hit (description cap, crawler CSV column, built-site or satellite code, test fixture):
   - `rg -n "50-60|50–60|60 char|Character Limits|Title too long|evidence.read.query" .claude --glob '!**/node_modules/**' --glob '!**/fixtures/**' --glob '!**/recordings/**' --glob '!*.jsonl'`
   - `rg -n '\| \[|\\\| ' .claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md .claude/skills/test-audit-technical-seo/subroutines/planning .claude/skills/test-audit-technical-seo/kit .claude/skills/arch-create-ia/libraries`, looking for `|` inside title tag examples
4. Run the commands in section 7.
5. Commit once: `docs(seo-planning): one title tag rule, plan keyword as Target Keyword, no title tag length target`. Add no trailers and no co-author line.

Advisory size: about 17 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u2-spider -- bun test ./integrations/tests/seo-spider-subroutines.test.ts`
- `akrogon run-check --name u2-skill-scan -- bun run skills:scan`
- `akrogon run-check --name u2-sections -- bun run sections:scan`

## 8. Done-when, evidence and report

Done when criteria 1-14 hold, the sweep output is explained, the section 7 commands are green (or a red is shown to exist on the creation commit too), and one commit exists. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
