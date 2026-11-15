# Brief 3: national and e-commerce arch-create-ia files (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/url-rule-u3`

## 1. Goal

Remove every old URL depth rule and old URL pattern from the national and e-commerce arch-create-ia files. Each place that stated one now points to the URL Rule in `kit/contracts.md`. Plan decisions D7 (national and e-commerce parts), D8, D9.

The new rule (written in `kit/contracts.md` by a parallel worker; do not copy it into your files): a level is a non-empty path segment, home = 0, at most 2. National: `/solutions/<s>`, `/industries/<i>`; the IA's existing page-or-section decision for a feature is unchanged, and a feature page is `/solutions/<s>-<feature>`; articles at `/resources/<slug>` or `/blog/<slug>`; pillars are hub pages at the same level (`/resources/<pillar>`); case studies `/case-studies/<slug>`. E-commerce: `/products/<slug>` for every catalog size; each taxonomy level its own unique slug under `/shop/<slug>` (`/shop/camping`, `/shop/camping-tents`); `/collections/`, `/brands/`, `/guides/`, `/compare/` stay; hierarchy lives in breadcrumbs and navigation.

## 2. Acceptance criteria

1. In the files you own, `bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 2"` reports no hit line. Hits in other units' files are expected; ignore them.
2. Pointer wording: "the URL Rule in `kit/contracts.md`". It replaces the old line where the reader needs the rule and restates no number or pattern.
3. Product URL strategy: one strategy only. No Hierarchical or Hybrid row, no "flat or hierarchical" choice, no "match URL depth to taxonomy depth".
4. Click depth, taxonomy depth (department → category → subcategory as a taxonomy and in nav/breadcrumbs), content depth and navigation layout text stay. Keyword text stays.

## 3. Read-first

- Every file in section 4
- `.claude/hooks/tests/url-rule.test.ts` (`FORMS` list, criterion 2)
- `.claude/hooks/tests/keyword-intent.test.ts` criterion 3 (other text in these files that must not come back)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

Owned paths (under `.claude/skills/arch-create-ia/`). No prerequisite, no shared test resource.

- `kit/process-national.md`: line 16 "IA Depth" keeps "solution-first nav (not location-first)" with no level count and a pointer. Line 37 becomes optional feature pages at `/solutions/[solution]-[feature]` when the page-or-section decision makes one. Line 55 spokes at `/resources/[slug]` or `/blog/[slug]`. Line 99 `/learn/[topic]/[slug]` becomes `/blog/[slug]`. Line 129 invokes `url-design.md` with no `max_depth`. Lines 131-139 pattern list follows the rule (no "(3 levels)"). Checklist line 155 becomes "Every new URL follows the URL Rule in `kit/contracts.md`; kept live URLs stay unchanged".
- `kit/process-ecommerce.md`: line 16 "IA Depth" becomes taxonomy "department → category → subcategory, shown in navigation and breadcrumbs" with a pointer and no level count. Lines 36-47: department, category and subcategory each at `/shop/[slug]` (unique slug per level); product `/products/[slug]`; delete the flat-vs-hierarchical decision lines. Line 131 no `max_depth`. Lines 135-137 follow the rule. Line 163 becomes "Product URLs are `/products/[slug]`".
- `kit/process-ecommerce-addon.md` line 27: `/products/[slug]` only.
- `kit/architecture-template-b2b.md`: spoke rows `/resources/[slug]` nested under the pillar row. `kit/architecture-template-b2c.md`: same rule wherever a 3-segment row appears (check).
- `kit/architecture-template-ecommerce.md`: category rows `/shop/[cat-slug]` nested in the tree; line 97 Decisions placeholder drops "(flat/hierarchical)" (keep "collection strategy").
- `subroutines/mapping/solution-hierarchy.md`: lines 56-62 and 82 use `/solutions/[parent-slug]-[feature-slug]` and `/solutions/campaign-analytics-attribution` style; line 111 checklist points to the URL Rule.
- `subroutines/mapping/content-hub.md`: line 90 spokes `/resources/[article-slug]`; line 99 table row `/resources/scope-creep` (keep the `/blog/...` alternative column if present).
- `subroutines/mapping/product-catalog.md` lines 84-92: one strategy (`/products/[slug]`, taxonomy `/shop/[slug]`); remove the Hierarchical and Hybrid rows and the decision rule line.
- `subroutines/detection/ecommerce-model.md` lines 32, 45, 58, 71: each "URL pattern" line becomes "**URL pattern:** see the URL Rule in `kit/contracts.md`". Invent no new prefix.
- `libraries/content-hub-guide.md` around lines 140-180: URL strategy uses `/resources/[slug]` for pillars and spokes; the "Hierarchical (Recommended ...)" URL option goes; spoke-to-pillar linking text stays.
- `libraries/ecommerce-ia-guide.md` lines 94-100: facet example `/shop/running-shoes` (category) and `/shop/trail-running-shoes` (subcategory); parameter lines canonical to `/shop/running-shoes`. Line 22 (taxonomy "Unbalanced") stays.

## 5. Do-not

- Do not edit files outside the list. `kit/contracts.md`, url-design, site-tree-diagram, quickref, SKILL.md and the local files are owned by parallel workers. Exception: none.
- Do not copy rule numbers or patterns into a pointer beyond the concrete example routes a file needs (one rule home, Q1).
- Do not change the page-or-section decision for features (Q5).
- Do not edit any test. Return a mismatch with output instead.
- Do not reintroduce a minimum product count or a `shop [...]` keyword (keyword-intent criterion 3 guards these).

Reasons and exceptions restated: parallel ownership (none); one rule home (Q1); feature decision unchanged (Q5); tests are A's (mismatch); keyword-intent guards stay green.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit each file (criteria 1-4).
3. Run section 7. No criterion 2 hit in owned files; keyword-intent criterion 3 still passes.
4. Commit: `feat(arch-create-ia): national and e-commerce files point to the URL Rule (url-rule D7-D9)`. No co-author line.

Advisory size: 12 files, under 50 turns.

## 7. Commands

- `akrogon run-check --name u3-c2 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 2"`, then `akrogon log <path>` and confirm no hit line names a file you own.
- `akrogon run-check --name u3-ki3 -- bun test ./.claude/hooks/tests/keyword-intent.test.ts -t "criterion 3"`

## 8. Done-when and report

No criterion 2 hit in owned files, keyword-intent criterion 3 green, commit made. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
