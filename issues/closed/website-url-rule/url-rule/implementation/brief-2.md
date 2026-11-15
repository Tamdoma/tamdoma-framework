# Brief 2: local and cross-scope arch-create-ia files (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/url-rule-u2`

## 1. Goal

Remove every old URL depth rule and old URL pattern from the local and cross-scope arch-create-ia files. Each place that stated one now points to the URL Rule in `kit/contracts.md`. Plan decisions D3, D4, D5, D6, D7 (local part), D11.

The new rule (written in `kit/contracts.md` by a parallel worker; do not copy it into your files): a level is a non-empty path segment, home = 0, at most 2. Main services at root `/<service>`. `/services` is a one-segment hub with the root services nested under it **in the tree** (not in the URL). Category hubs at root `/<category>` (opt-in, `category_hub_pages` default false); a hub child may be `/<category>/<child>`. Service-in-town pages are `/<service>/<town>`; hyphen `/<service>-<town>` only when a record picks it or nesting would make 3 segments. `/locations/<city>` and `/service-areas/<area>` keep their prefix. National: `/solutions/<s>`, feature page `/solutions/<s>-<feature>`, articles `/resources/<slug>` or `/blog/<slug>`. E-commerce: `/products/<slug>`, each taxonomy level its own `/shop/<slug>`. Live URLs listed in business records are kept as they are.

## 2. Acceptance criteria

1. In the files you own, `bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 2"` reports no hit line. Hit lines in other units' files are expected until they land; ignore them.
2. Criterion 4 passes: `kit/quickref.md` gotcha 6 reads "**All scopes: duplicate URLs** — each route appears once in the tree. Read the route column before finalizing and fix any repeat." `url-design.md` "URL Uniqueness" has no code block and says: each route appears once in the tree; before writing, read the route column and give any repeated route its own slug. No script is named.
3. Pointer wording: "the URL Rule in `kit/contracts.md`" inside arch-create-ia. It replaces the old line where the reader needs the rule and restates no number or pattern.
4. PLB and SAB templates and the `site-tree-diagram.md` local examples nest root service rows (`/[service-slug]`, `/drain-cleaning`, `/botox`) under the `/services` hub row. The national example in `site-tree-diagram.md` has no 3-segment row (resource spokes become `/resources/<slug>` nested under their pillar row). The e-commerce example uses `/shop/<slug>` per taxonomy level (`/shop/camping-tents`, `/shop/sleeping-bags`, `/shop/hiking-backpacks`), nested in the tree.
5. Click depth, taxonomy depth, content depth and navigation layout text stay unchanged.

## 3. Read-first

- Every file in section 4
- `.claude/hooks/tests/url-rule.test.ts` (the `FORMS` list and criterion 2 and 4 cases)
- `.claude/skills/arch-create-ia/kit/contracts.md` current Site Tree Format paragraph (route spelling: slash-free, root `/`)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

Owned paths (all under `.claude/skills/arch-create-ia/`). No prerequisite, no shared test resource.

- `kit/process-local.md`: lines 25-26 and 75-76 (Category Pages Rule) say category groupings are nav-only by default; with `category_hub_pages = true` hubs sit at root per the URL Rule; services sit at root and nest under the Services hub in the tree. Lines 31, 38, 81, 88 drop "(3-level URL[s])". Line 116 becomes a pointer. Checklist line 135 becomes "Every new URL follows the URL Rule in `kit/contracts.md`; kept live URLs stay unchanged". Line 147 becomes "If `category_hub_pages = false`: no category hub URLs exist".
- `kit/architecture-template-physical-location-business.md`, `kit/architecture-template-service-area-business.md`: service row `/[service-slug]` nested under the `/services` hub row; add a SERVICE-LOCATION (PLB) / SERVICE-AREA-COMBO (SAB) example row `/[service-slug]/[city-slug]` (`/[service-slug]/[county-slug]`) nested under the service row.
- `kit/quickref.md`: gotcha 6 per criterion 2.
- `subroutines/mapping/plb-locations.md`, `subroutines/mapping/sab-service-areas.md`: input row (line 20) says hubs at root `/<category>`; lines 52-59 / 71-78 say services at root, nested under the Services hub in the tree; the anti-pattern line becomes "Do not nest a service URL under a category or under `/services/`"; combo lines (64-65, 83-84) use `/botox/summit-nj` and `/drain-cleaning/somerset-county` with no level note; table rows 73-74 / 91-92 use root routes.
- `libraries/location-page-guide.md` lines 53-55: `/{service}/{city}`, example `/botox/summit-nj`.
- `subroutines/structure/url-design.md`: drop the `max_depth` input row and the whole "URL Depth Rules by Scope" block, replaced by one pointer. Slug examples use root slugs (`/laser-hair-removal` ✓, `/Laser_Hair_Removal` ✗, `/laser-hair-removal-1` ✗). The e-commerce pattern table keeps only `/shop/[slug]` (taxonomy, each level unique) and `/products/[slug]`. Category hub section: hubs at root `/[category-slug]`, services at root. Line 110 drops the flat-over-hierarchical line. Lines 116, 121, 126 collapse into one checklist line "Every new URL follows the URL Rule in `kit/contracts.md`; kept live URLs stay unchanged". URL Uniqueness per criterion 2. Purpose line (5): "Design URLs following the URL Rule in `kit/contracts.md` and SEO slug practice for all scopes."
- `subroutines/output/site-tree-diagram.md`: examples per criterion 4.
- `SKILL.md` line 291: "URL depth rules" becomes "URL Rule". Line 215 (`structure/url-design` row): purpose "Design URLs following the URL Rule and SEO slug practice for all scopes."; key inputs `pages, scope, business_type`.

## 5. Do-not

- Do not edit files outside the list. `kit/contracts.md` and the national and e-commerce files are owned by parallel workers. Exception: none.
- Do not copy rule numbers or patterns into a pointer. One home only (locked decision Q1).
- Do not edit any test. A wrong or red planned test is a mismatch you return with output.
- Do not change click depth, keyword, navigation-order or pageType text (Q7).
- Do not add a script or refusal (blocks Q2).

Reasons and exceptions restated: parallel ownership (no exception); one rule home (Q1); tests are A's (mismatch); click depth and nav stay (Q7); no script (Q2).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit each file in section 4 (criteria 1, 3-5).
3. Edit quickref and url-design uniqueness text (criterion 2).
4. Run section 7 commands. Criterion 4 passes; criterion 2 shows no hit in your owned files.
5. Commit: `feat(arch-create-ia): local and shared files point to the URL Rule (url-rule D3-D7, D11)`. No co-author line.

Advisory size: 10 files, under 45 turns.

## 7. Commands

- `akrogon run-check --name u2-c4 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 4"`
- `akrogon run-check --name u2-c2 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 2"` then `akrogon log <path>` and confirm no hit line names a file you own.

## 8. Done-when and report

Criterion 4 green, no criterion 2 hit in owned files, commit made. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
