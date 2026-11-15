# Brief: url-rule

## What

arch-create-ia `kit/contracts.md` gains one `URL Rule` section. It replaces the `URL Depth Rules` table and the "(3-level URL)" notes in the template type registry. The section holds the count and cap, the patterns per scope, the kept-URL rule, the scope exclusions, the prefixes that stay, and one worked example per scope. Every owned file that states an old URL depth cap or URL pattern points to that section and keeps no copy. Those files are the other arch-create-ia files, the national-brand and ecommerce website blueprints, `_shared/libraries/r1-r7-execution-method.md` (its URL depth line) and `test-audit-technical-seo/libraries/site-architecture-guide.md` (its example URLs). `url-design.md` keeps slug format, uniqueness and hubs, and loses its `max_depth` input and depth table. The process files stop passing `max_depth`. The uniqueness lines in `kit/quickref.md` and `url-design.md` say what the agent does, because no script backs them. Three real arch-create-ia runs are recorded as committed fixtures: a new local (default-route) run, a new national-brand run, and a re-record of the existing e-commerce run, whose re-record trigger this leaf fires.

This leaf waits for build-routes. The new IA puts main services at root, and only build-routes makes the Astro build serve those routes and gives the `/services` hub its `has_child_pages` from the tree.

## Why

Tamdoma/tamdoma-framework#620. On 2026-11-12 the operator set the URL rule for website buildouts: every URL flat or at most 2 levels, no `/services/` prefix, `/<service>/<town>/` preferred over `/<service>-<town>/`. For rebuilt sites the operator added that live URLs keep their paths, because moving ranking URLs adds redirects for no gain. The framework states the old rule (2 levels plus 3-level combos, deeper for national and e-commerce, services under `/services/`) in about 17 files. The IA writer reads several of them on every route, so it keeps producing the old shape. One rule home that every route already loads removes the disagreeing copies. `kit/contracts.md` is injected on the default, ecommerce, national-brand and targeted routes (signposts 3a, 7a; forks/rule-shape.md Taken).

## Done-criteria

1. `kit/contracts.md` has one `URL Rule` section stating each item of binding decision rule-shape Q1 to Q8. Its local worked example shows the `/services` hub row with the root service rows nested under it in the tree. The `URL Depth Rules` heading and every "3-level URL" note are gone from the file. Kept-URL examples appear only in this file.
2. None of the owned files except `kit/contracts.md` contains any of these forms:
   - `max_depth`
   - an "N-level URL" note
   - a URL depth cap or combo depth exception
   - a main service route with a segment after `/services/`
   - `/shop/[category]/[product]`, `/shop/[dept]/[cat]/[product]` or `/products/[category]/[product]`
   - a Hybrid or Hierarchical product URL strategy row
   - an "IA Depth" or "URL hierarchy" line giving a level count

   Click depth, taxonomy depth, content depth and navigation layout text stay. Each owned file that stated one of these forms on the base now points to the `URL Rule` section where the reader needs it.
3. In `site-architecture-guide.md` the example URLs show services at root, and one line says path depth follows the IA's URL Rule. Its Site Depth table rows and Calculating Click Depth list change only in URL spellings.
4. `kit/quickref.md` "Run uniqueness check before finalizing" and the `url-design.md` URL Uniqueness JS block are replaced by text saying what the agent does: each route appears once in the tree. No script that does not exist is named.
5. A recorded real arch-create-ia default-route session over a synthetic local business is committed. The business records list live URLs, including one 3-segment `/services/<service>/<town>` and one `/locations/<city>`, plus services with no live page. In its IA:
   - every route the records do not list as live has at most 2 non-empty segments
   - no route that is not kept starts with `/services/` followed by a segment
   - new services sit at root `/<service>`
   - a `/services` hub row has the root services nested under it in the tree
   - at least one `/<service>/<town>` page exists
   - each listed live URL appears unchanged, and its route is named in the IA's decisions section
6. A recorded real arch-create-ia national-brand session over a synthetic national business is committed. Every route in its IA has at most 2 non-empty segments. Solutions sit at `/solutions/<s>`, any feature page at `/solutions/<s>-<feature>`, and articles at `/resources/<slug>` or `/blog/<slug>`.
7. The e-commerce recording at `.claude/hooks/tests/fixtures/keyword-intent/` is re-recorded on the leaf head by its README capture steps. Its IA keeps every keyword-intent property the fixture showed before. Every route has at most 2 non-empty segments, products sit at `/products/<slug>`, and taxonomy sits at `/shop/<slug>`.
