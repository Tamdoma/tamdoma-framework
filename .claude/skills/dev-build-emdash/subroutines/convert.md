---
name: convert
parent_skill: dev-build-emdash
version: "1.0.0"
description: Run the six convert scripts in order on the static project and halt on the first non-zero exit.
inputs:
  required:
    - key: project_path
      type: path
      description: Verified static Astro project root to convert.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with account_label for registry lookup.
    - key: composition_maps_path
      type: path
      description: Composition maps directory with section roles for seed building.
    - key: analytics_config_path
      type: path
      description: Analytics config used by conversion and verification gates.
  optional:
    - key: design_system_path
      type: path
      description: Design-system deliverable directory or tokens.yaml file used to generate the social card.
    - key: redirect_map_path
      type: path
      description: Approved redirect map for seed and worker table split.
    - key: offer_slug
      type: string
      description: Landing offer slug for per-offer collection and routes.
outputs:
  - key: conversion-receipt
    type: path
---

# Convert

Run the six scripts in order. Halt on the first non-zero exit with its code and detail.

Resolve the evidence dir once before running the scripts:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/
```

`<repo_root>` is the repository root, resolved by running `git rev-parse --show-toplevel` in the checkout holding `.spec`. Pass that absolute path as `--evidence-dir <evidence_dir>` to fill-local and export; the import route passes it to import.

1. Write the EmDash profile. The verified static project must contain the build owner’s compiled `csp-policy.json`. Conversion copies it byte-equal to `src/emdash/csp-policy.json` for the Worker, and the export inventory includes that file. It also writes `src/emdash/security-headers.json` as the merged map of the baseline security headers plus the analytics `security.headers` overrides, and `src/emdash/canonical-host.json` from the deploy config’s `worker.canonical_host`. The Worker response wrapper applies the merged security headers, the compiled CSP, and `noindex` on non-canonical hosts; the middleware no longer merges security headers:

```bash
bun .claude/skills/dev-build-emdash/scripts/write-profile.ts \
  --project <project_path> \
  --deploy-config <deploy_config_path> \
  --analytics-config <analytics_config_path> \
  --composition-maps <composition_maps_path>
```

write-profile runs the same read-only fit check launch-preflight runs, because this route can run without preflight. Any finding prints one `CONVERT_UNFIT` error listing every finding and exits 1 before any write and before the step records reset.

Block types come from the kit block map plus a site-owned rows file `<composition_maps_path>/block-map.project.json` when present. A project row uses the kit `BlockMapRow` shape and adds a block type the kit does not carry; the same file refusals apply everywhere the map is read (`write-profile`, `build-seed`, `add-offer`). A section's data key resolves from `binding.consumer_id`, else `consumer`, else a single `content_source`/`content_mapping` item. The role is never a data key. Missing or non-object section data stops seed building, naming file, page, role and key, except a conditional block section with no data, which is left out unless an unclaimed `<source>--<slug>` slice key is present. A block's `_key` is its section's data key. A `dataSource` section is supported only as `related-links` with projection `related-page-routes`: its `items` come from `related-page-routes--<page route slug>.json` in `src/data/shared/` (or `src/offers/<offer slug>/data/` for an offer), checked row by row, and its framing props come from the composition section. After mapping any section, a static link that is not in the mapped fields, counting repeats, stops conversion with `SECTION_LINK_LOST` naming the page, section id and link.

| Finding code | What trips it | Fix |
| --- | --- | --- |
| `SITETITLE_MISSING` | the base layout has no literal `siteTitle` const | add the literal `siteTitle` const to BaseLayout |
| `SHARED_DATA_MISSING` | `src/data/shared/site-chrome.json` or `navigation.json` is absent or invalid | restore the file as valid JSON |
| `BRAND_FILE_MISSING` | the logo is not under `/images/brand/`, the logo file is gone, or no favicon exists | restore the logo and favicon under `public/images/brand/` |
| `STATIC_BUILD_EVIDENCE` | no `dist/` or `dist-static/`, no `.build-origin.json` site literal, or no root `csp-policy.json` / `.page-map.json` | rebuild the static dist |
| `MIDDLEWARE_EXISTS` | a hand-written `src/middleware.ts` without the generated marker | remove the hand-written file |
| `DATA_IMPORT_REMAINS` | a source module outside the product and category routes imports from `src/data` | move the content into the EmDash seed and drop the import; only product and category routes keep data imports |
| `ALIAS_UNRESOLVED` | a tsconfig path alias resolves to no file | fix the `paths` target or remove the import |
| `ASTRO_CONFIG_EXTRA` | an integration, adapter, or vite plugin outside the kit config | remove it; the EmDash kit config replaces the project config |
| `ASTRO_CONFIG_UNREADABLE` | `integrations` is not an inline array literal | write `integrations` as an inline array literal |
| `REPLACED_FILE_EXTRA` | a file the kit replaces imports something the replacement drops | move the component or behaviour off that file |
| `CHROME_DATA_OUTSIDE_REWRITE` | a component other than Header, MobileNav, Footer reads `src/data/shared` | move the read into those files or pass the value as a prop |
| `ROLE_UNMAPPED` | a section role has no row in the kit block map or the project rows file | add a row to `block-map.project.json` (or the kit map for framework-wide roles) or rename the composition shape |
| `DATASOURCE_SECTION_REFUSED` | a section declares a canonical `dataSource` projection other than `related-links` with `related-page-routes` | replace it with page section data or drop the section; a `dataSource` section never reads page sections |
| `RELATED_PAGE_ROUTES_INVALID` | a `related-links` section with projection `related-page-routes` has no page route, or its dataset file is missing, unreadable, not a non-empty array, or has a row without a string `id`, `slug`, `label` or `href`, or with a non-boolean `isFeatured` | fix or regenerate the named dataset file (`related-page-routes--<page route slug>.json` under `src/data/shared/`, or under `src/offers/<offer slug>/data/` for an offer); every row needs string `id`, `slug`, `label` and `href` and, when present, boolean `isFeatured` |
| `SECTION_LINK_LOST` | a static link in a section's data is not in the mapped fields, counting repeats | for a block fed by writer data, build the differing design as its own site block (see the stop-and-ask rule below: new role and row in `block-map.project.json`, section switched to that role, `content_source` kept on the original key); for the hero or a canonical `related-links` section, remove the extra link from the static data or report the missing kit field |
| `BLOCK_MAP_INVALID` | `block-map.project.json` reuses a kit role, duplicates a project role, collides with another block slug after `toSchemaSlug`, holds a row with a null `blockType`, or is malformed | fix the project rows file; project rows add block types only |
| `ROLE_COMPONENT_FORK` | two different components draw the same registry key (one role, or the `hero` key for two hero designs) | see the stop-and-ask rule below |
| `BLOCK_RENDERER_MISSING` | a mapped section has no `src/components/<name>.astro` | add the component file |
| `FORMS_DECLARED` | the project declares forms | remove them; EmDash has no forms until #269, stay static |
| `FORMS_YAML_INVALID` | the forms declaration is unreadable or not a list | fix or remove the declaration |
| `WORKER_UPLOADS` | the deploy config records `worker.uploads` | keep the static runtime until a supported path keeps old upload links working |
| `DEPLOY_CONFIG_INVALID` | the deploy config is missing or unreadable | fix the deploy config |
| `GENERATED_FILE_CHANGED` | a file write-profile generated changed or vanished since the conversion | restore it, or delete it and re-run clean |
| `COMPOSITION_INVALID` | a composition map is unreadable or lacks its required shape | fix the composition file |
| `SSR_FAMILY_TEMPLATED` | a templated family's bound dynamic route file (`src/pages/<family>/[slug].astro`, or its bound `src/pages/[...<param>].astro` on rule-built sites) is SSR (`prerender = false` or unreadable) | set the route static or drop the template; a templated family must convert as a collection |
| `STATIC_FAMILY_NO_TEMPLATE` | a dynamic family route file (legacy `<family>/[slug].astro` or root `[...<param>].astro`) binds members of no template family, outside products/categories storefronts and custom/SECONDARY page files | add `templates/<family>.json` or remove the route family |
| `TEMPLATE_NO_ROUTE` | a template composition's family has no member: no matching `src/pages/<family>/[slug].astro` on legacy sites, no `.page-map.json` member on rule-built sites | add the route family or the member binding, or remove the template |
| `SSR_REST_ROUTE_CONFLICT` | a root `src/pages/[...<param>].astro` is server-rendered and the conversion cannot replace or prerender it | make it static or remove it; the EmDash `[...route].astro` handler needs that routing surface |
| `ROUTE_OVERWRITES_SSR` | a route the converter writes (index, 404, sitemap, root or family `[slug]`, offer routes) would replace a site-owned SSR file | remove `prerender = false` from that file or keep the site static |
| `OFFER_URL_TAKEN` | the offer slug equals an existing page file or route directory | rename the offer or remove the colliding page (fires only when `--offer-slug` is passed) |
| `KEPT_ROUTE_IMPORT_DROPPED` | a kept static route imports a file conversion replaces and is not rewritten or is missing from `.page-map.json` | give the route a `<BaseLayout title=...>` shape and a `.page-map.json` row, or remove the import |

Families are classified from the site’s own files, once per conversion, and every step reads the same result: write-profile, build-seed, fill-local and export. A `src/pages/<family>/[slug].astro` whose frontmatter declares `export const prerender = false`, or whose frontmatter cannot be read, is kept SSR and left untouched. A static `[slug]` family with a template composition (`templateType` equal to the family) becomes a collection; `products` and `categories` stay the kit’s static storefront families. On a rule-built site (root `src/pages/[...<param>].astro` files) membership comes from template `pages[]` and `.page-map.json` source bindings instead: each bound dynamic route file converts to collections grouped by literal route parent (`/<parent>/{slug}`, root `/{slug}`), bound template files are removed while dedicated custom page files stay on the kept-route adaptation path beside their bucket/seed entries, a bound storefront rest file (all members under `src/data/products/` or `categories/`) stays beside the SSR handler with `prerender = true`, and the handler `src/pages/[...route].astro` replaces the per-family entry-route copies and the root `[slug].astro`. One `src/emdash/route-collections.json` record carries the same plan for the handler, the sitemap and fill-local. The same classification feeds the fit check, the route cache rules and the export inventory.

As a backstop to the classification, write-profile’s staging step refuses any write over an existing `src/pages/**` file whose `prerender` is `false` or unreadable: it fails with `SSR_WRITE_REFUSED` naming the file, before anything is written.

On `ROLE_COMPONENT_FORK` stop and show the finding to the operator before continuing. The finding names the registry key, the role and every component; conversion would keep only the first. The operator chooses:

- Use one design for both sections: drop the losing `component` from the composition sections so every section under the key names one component, then rerun the whole route from step 1.
- Build the second design as its own site block (not offered for `hero`, which must use one design):
  1. Add a role and row for the second design to `<composition_maps_path>/block-map.project.json`.
  2. In the site's own composition files, switch the sections that use the second design to the new role and set their `content_source` to the original content key so their seed data stays bound.
  3. Reuse the second design's component when it already accepts the props the row's adapter produces; otherwise adjust it under the component-build contract in `dev-build-astro/subroutines/phases/component-build.md`.
  4. Rerun the whole conversion from step 1, including seed content and crawl-compare.

A section inside the grouped offer collection gets an offer-prefixed registry key, so a role drawn by one component on pages and another inside the offer is not a fork; each renders its own component. The same project block type therefore appears once per offer collection that uses it.

2. Build the setup and fill seeds:

```bash
bun .claude/skills/dev-build-emdash/scripts/build-seed.ts \
  --project <project_path> \
  --composition-maps <composition_maps_path>
```

3. Fill the local site:

```bash
bun .claude/skills/dev-build-emdash/scripts/fill-local.ts \
  --project <project_path> \
  --evidence-dir <evidence_dir>
```

4. Write the default social card into `public/og-image.jpg` so the crawl serves it:

```bash
bun .claude/skills/dev-build-astro/scripts/social-card.ts \
  --project-path <project_path> \
  --design-system <design_system_path>
```

A missing input halts with `SOCIAL_CARD_INPUT_MISSING:<input>`.

5. Crawl and compare:

```bash
bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts \
  --project <project_path>
```

6. Read `built_root` from `<project_path>/.build-published.json` after crawl-compare completes. Pass that exact absolute path as `<dist_root>` to the verification gates, together with the handoff analytics and composition inputs:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-gates.ts \
  --project <project_path> \
  --dist-root <dist_root> \
  --composition-maps-path <composition_maps_path> \
  --analytics-config-path <analytics_config_path>
```

7. Export the site package:

```bash
bun .claude/skills/dev-build-emdash/scripts/export.ts \
  --project <project_path> \
  --evidence-dir <evidence_dir>
```

Pass `--redirect-map <redirect_map_path>` to build-seed when the handoff carries it. Pass `--offer-slug <offer_slug>` to write-profile and build-seed when the handoff carries it. Do not reorder, skip, or retry a failed step; the first non-zero exit ends the route.
