# Brief: convert-route-families

## What
One route-family classification decides which `src/pages/<family>/[slug].astro` routes become EmDash collection routes. It is derived from the site's own files, with no new setting, and every convert step reads the same result.
- A family with a template composition (`templateType` equal to the family name) and a static `[slug].astro` route becomes a collection.
- `products` and `categories` stay the kit's static storefront families.
- A family whose route is SSR (`prerender = false`) and that has no template is kept untouched. SSR is read first. (B)
- Fit findings, added to the fit check from leaf convert-fit-check (its collector, its single list, its two call sites): a templated family whose route is SSR; a static `[slug]` family with no template (other than products and categories); a template with no matching route; a route the converter writes (root `[slug]`, home, 404, sitemap or an offer route) that would replace a site-owned SSR route or collide with another family, page or offer path; a kept static route that imports a file conversion replaces (BaseLayout or a chrome file) and that the converter does not adapt or that is not in `.page-map.json`.
- write-profile, build-seed, fill-local and export read the classification instead of their own products/categories rules, and write-profile's route cache rules follow it.
- write-profile's staging step refuses to write over any existing `src/pages/**` file whose `prerender` is `false` or cannot be read, as a backstop.

## Why
Tamdoma/tamdoma-framework#186 item 4: conversion infers collections from directory names and wrote its entry route over a site's SSR shop route (`write-profile.ts:526-534` writes over every family `[slug].astro` without reading it). The products/categories rule is held separately in write-profile, build-seed, fill-local and export, so the steps can disagree about which routes and entries exist.

## Done-criteria
1. A site with a `shop/[slug].astro` that has `prerender = false` and no `shop` template converts with that file byte-unchanged, and no `shop` collection, seed entry, route cache rule or export entry exists. Shown failing on the base revision first (the base overwrites the route).
2. A site with a `shop` template whose `shop/[slug].astro` has `prerender = false` is refused before any write, with the finding naming the family, the route and the template, listed together with any other fit findings.
3. A static `[slug]` family with no template, and a template with no matching route, are each a finding naming the family. The SSR family in criterion 1 and this static family are separate fixtures. (B)
4. A site-owned SSR `src/pages/[slug].astro`, and a family or page path equal to the offer slug passed to write-profile, are each a finding before any write. The offer case is proven at write-profile, since launch-preflight has no offer. (C)
5. A static family with a template converts as today: its entry route, collection schema, seed entries, route cache rule and export entries match the base revision's output for the current fixture.
6. `products` and `categories` routes are adapted as today and get no collection.
7. A kept static route that imports BaseLayout converts when the converter adapts it and the route is in `.page-map.json`; when either is not true it is a finding naming the route.
8. With the classification deliberately broken so it marks an SSR family as a collection, write-profile's staging step refuses the write naming the file, and nothing is written.
9. The convert route doc describes how families are classified and each finding's fix.
