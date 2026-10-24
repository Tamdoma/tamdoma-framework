# Brief: sourced-page-titles

## What

Newly planned satellite sites title their pages with sourced names instead of placeholders or titleized slugs:

- the home page `display_title` is the site's persona `business_name`, not "Home";
- `provider_review`, `service_city` and `geo_cluster` pages take `display_title` from the `provider_name`, `city` and `geo_scope` already on the same sitemap record, so casing, "&", periods and accents survive;
- replanning a site that has a deployed snapshot keeps each snapshot-covered page's recorded `display_title`, so the existing `PLAN_DRIFT` check stays unchanged and does not fire;
- the renderer omits the ` | <business name>` suffix in `<title>` when the page title already equals the business name, shipped as a new frozen renderer version.

Slugs and URLs do not change. Already-deployed pages keep their recorded titles.

## Why

GitHub #323: every satellite home page renders the H1 "Home", a generic, identical H1 across a network. GitHub #327: `provider_review` titles are rebuilt from the slug ("Ar E Health" for "Arōe Health"), so business names are misspelled in titles, link text, meta descriptions and JSON-LD, and review rules forbid editing the satellite `title` afterwards. Both come from `generate-sitemap.ts` writing a placeholder or `titleize(slug)` while the real name exists. The same loss hits city and area pages.

## Done-criteria

1. A fresh network plan (no deployed snapshot) writes each site's `03-ia/sitemap.json` with the home page `display_title` equal to that site's `01-persona/persona.json` `business_name`, and every output that plan derives from the home `display_title` shows the same name: the home schema payload where its template binds `page.display_title`, and the home client-link anchor when placement selects an exact-match anchor on the home page. Other placement and anchor behaviour is unchanged. Two sites with different business names get different home titles. (A,B,C)
2. In a fresh plan, every `provider_review`, `service_city` and `geo_cluster` page's `display_title` equals its `provider_name`, `city` or `geo_scope` byte for byte, including a provider whose name mixes case and contains "&", "." and a non-ASCII letter. Slug-pool page kinds keep their current titles, and every slug and `url_path` is unchanged from before the fix.
3. Replanning in update mode a site whose deployed snapshot sitemap holds the old titles (home "Home", a titleized provider title) completes without `PLAN_DRIFT` and leaves every snapshot-covered page's `display_title` as recorded, the home page included.
4. A fresh home page and a fresh `provider_review` page prepared from that sitemap (`prepare-briefs.ts`, then `assemble-page.ts`) carry the sourced name as their frontmatter `title`. (A,C)
5. The frozen renderer 1.8.8 bundle, run on a page whose title is the sourced name, prints that name as the hero H1 text, including a provider name with "&" and an accent (HTML-escaped, equal after decoding). On a page whose title equals the business name, `<title>` contains the business name exactly once. A page whose title differs keeps `<title>` as `title | business name`. (A,B,C)
