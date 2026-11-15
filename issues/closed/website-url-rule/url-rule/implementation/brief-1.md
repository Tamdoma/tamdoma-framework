# Brief 1: URL Rule home in kit/contracts.md (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/url-rule-u1`

## 1. Goal

Write one `## URL Rule` section in `.claude/skills/arch-create-ia/kit/contracts.md` that replaces the `## URL Depth Rules` table, and fix the other old URL lines in that file. Plan decisions D1, D2. This file is the only place the rule's numbers, patterns and kept-URL examples live. Every other file will point to it.

## 2. Acceptance criteria

1. The file has exactly one `## URL Rule` heading, placed where `## URL Depth Rules` is now. The `URL Depth Rules` heading and table are gone.
2. No "N-level URL" text is left anywhere in the file. The registry rows SERVICE-LOCATION and SERVICE-AREA-COMBO read "Service + city combo (PLB)" and "Service + county combo (SAB)".
3. The section states, in this order:
   1. **Count.** A level is a non-empty path segment. Home `/` is 0. At most 2. Query, fragment and trailing slash add nothing. Routes keep the spelling the project's URL policy serves (the existing "Site Tree Format Specification" paragraph covers that; do not change it).
   2. **Where it applies.** The local-business (default), national-brand and ecommerce IA routes. New URLs written by the targeted route (no whole-site migration). Any route that dispatches arch-create-ia. It does not apply to satellite networks, landing-page offers or technical-seo-fix.
   3. **Kept URLs.** A page that replaces a live page keeps its URL, even when that URL has 3 segments or sits under `/services/`. The rule governs new URLs only. Live URLs are the ones the business records list. A redirect inventory is not proof a page is live. When the records name a live site but list no URLs, write the question under Handoff Notes **Open** (the operator reads it at the information-architecture checkpoint) and continue. Name every kept route in the IA's Handoff Notes **Decisions**, so a later targeted edit and any audit leave it alone. Show one example spelling of such a Decisions line and say it is an example, not a required spelling.
   4. **Patterns per scope.**
      - Local: `/services` is a one-segment hub page with nothing under it. Every main service sits at root `/<service>`. Category hubs sit at root `/<category>` and stay opt-in (`category_hub_pages` default false). A category hub's specialised child may sit at `/<category>/<child>`. A service-in-town or service-in-area page is `/<service>/<town>`. Use the hyphen form `/<service>-<town>` only when a business record picks it or when the nested form would make 3 segments (a hub child's town page). No page is required at `/<service>`. Breadcrumb and link parents come from the IA tree, never from cutting segments off the URL.
      - National: `/solutions/<s>`, `/industries/<i>`. The IA's existing page-or-section decision for a feature is unchanged. When a feature gets its own page it is `/solutions/<s>-<feature>`. Articles at `/resources/<slug>` or `/blog/<slug>`. Pillars are hub pages at the same level (`/resources/<pillar>`). Case studies at `/case-studies/<slug>`.
      - E-commerce: `/products/<slug>` for every catalog size. Each taxonomy level gets its own unique slug under `/shop/<slug>` (for example `/shop/camping` and `/shop/camping-tents`, never `/shop/camping/tents`). `/collections/<slug>` for curated sets, `/brands/<slug>`, `/guides/<slug>`, `/compare/<slug>`. Hierarchy lives in breadcrumbs and navigation, not in the path.
   5. **Prefixes that stay.** `/locations/`, `/service-areas/`, any geo prefix a business record defines, `/solutions/`, `/industries/`, `/resources/`, `/blog/`, `/case-studies/`, `/products/`, `/shop/`, `/collections/`, `/brands/`, `/guides/`, `/compare/`.
   6. **One worked example per scope**, each a fenced code block in the 5-column site tree format (`[emoji] Page Name | /url | TYPE | pageType | "keyword"`, tree characters `├── │ └──`), slash-free routes, root `/`:
      - Local (PLB): Home; `/locations` hub with two `/locations/<city>` rows nested under it; a `/services` hub row (CUSTOM) with at least two root SERVICE rows (`/bed-bug-control` style) nested under it; one SERVICE-LOCATION row `/<service>/<town>` nested under its service row; one kept live row with 3 segments (for example `/services/botox/summit-nj` as a SERVICE-LOCATION row, kept) placed in the tree; About, Contact, Privacy, Terms. Under the block, one line names the kept row and why (an example Decisions line).
      - National (B2B): `/solutions` hub with two `/solutions/<s>` SOLUTION rows, one of them with a nested feature row `/solutions/<s>-<feature>` (type SOLUTION); `/industries/<i>` rows; `/resources` hub with a pillar `/resources/<pillar>` and a spoke `/resources/<slug>` nested under the pillar; a `/case-studies/<slug>` row.
      - E-commerce: `/shop` hub; two taxonomy levels as `/shop/<dept>` and `/shop/<cat-slug>` CATEGORY rows nested in the tree; `/products/<slug>` PRODUCT rows nested under their category; one `/collections/<slug>`, one `/guides/<slug>`, one `/compare/<slug>`.
      Only one worked example may contain a `/services` row (the test finds the local one that way). National and e-commerce examples must not contain `/services`.
4. Slug Format examples become `/laser-hair-removal` ✓ and `/Laser_Hair_Removal` ✗. Navigation Output Contract examples become `- Repair → /repair` and `Core Services → /core-services` (the hub stays `/services` where it appears).
5. Text says each fact once. No other section restates the rule.

## 3. Read-first

- `.claude/skills/arch-create-ia/kit/contracts.md` (the whole file)
- `.claude/skills/write-content/scripts/map-unit-types.ts` lines 95-180 (`parseIaRows`, `mapRows`: tree rows, `has_child_pages` from the next row's longer tree prefix)
- `.claude/skills/arch-create-ia/subroutines/output/site-tree-diagram.md` (tree format examples to copy)
- `.claude/hooks/tests/url-rule.test.ts` describe "criterion 1"
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

- Only `.claude/skills/arch-create-ia/kit/contracts.md`. Owned path: that file. No prerequisite. No shared test resource.
- Interface others rely on: the heading text `## URL Rule` (exact). Other files will point to it as "the URL Rule in arch-create-ia `kit/contracts.md`".

## 5. Do-not

- Do not edit any other file. Other units own them, and parallel edits conflict. Exception: none.
- Do not edit any test. Planned tests are A's. If a criterion 1 case looks wrong, return a mismatch with the failing output.
- Do not touch Keyword Ownership, Navigation Ordering Rules or the Site Tree Format paragraph beyond item 4. They are out of scope.
- Do not add a check script or a blocking rule (design: no IA refusal is added).
- Do not invent a business-record field name for live URLs. Say "the live URLs the business records list".

Reasons and exceptions restated: one file only because others are owned in parallel (no exception); tests are A's (return a mismatch); no refusal or script (locked design); no invented field (the records have no schema for it).

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the registry rows (criterion 2).
3. Replace `## URL Depth Rules` with `## URL Rule` (criterion 1, 3).
4. Fix Slug Format and Navigation Output Contract examples (criterion 4).
5. Run the command in section 7. All three criterion 1 cases must pass.
6. Commit with message `feat(arch-create-ia): URL Rule section in kit/contracts.md (url-rule D1, D2)`. No co-author line.

Advisory size: 1 file, under 12 turns.

## 7. Commands

`akrogon run-check --name u1-c1 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 1"`

## 8. Done-when and report

All criterion 1 cases pass, the commit exists, and the four lines below are filled. Cite the `check u1-c1: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
