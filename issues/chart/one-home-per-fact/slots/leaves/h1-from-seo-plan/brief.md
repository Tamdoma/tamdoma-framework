# Brief: h1-from-seo-plan

## What

Add one script that calls `_shared/libraries/meta-slice/meta-mapping.js` `parseMetaMapping` and writes the meta lookup as route to `{title, description, h1}`. The build entry command from `page-data-build-entry` takes the blueprint's `meta_mapping_path` binding as an argument, runs the script before the derivation, and passes the lookup to the derivation. The derivation writes the lookup's `h1` into the hero heading prop the page renders, the field `extractPage` fills from `heroHeading` today. It halts naming the route when the lookup lacks the route's `h1`, and halts for a write-content manifest given no lookup. The writer `#` line stays the H1 only for projects with no SEO plan. `dev-build-astro/subroutines/prep/shared-data-prepass.md` Step 4 (an agent writing the lookup from prose) is deleted. Consumes the build entry command and the script derivation of family, custom and status pages from `page-data-build-entry`, which already depends on `page-data-derivation` and `custom-and-status-page-data`.

## Why

An SEO plan H1 change never reached 19 built pages because page data took the H1 from the writer page's copy; shipping it cost an SEO run, a copy review run, 19 pages of agent re-extraction and a build, and every gate passed with the old H1s (Tamdoma/tamdoma-framework#832). The SEO plan is the H1's one home (signpost 1a); downstream reads it by script.

## Done-criteria

1. In a fixture workspace whose `meta-mapping.md` H1 for a route differs from that route's writer `#` line, the build entry command writes page data whose hero H1 is the `meta-mapping.md` H1, for one family page, one custom page and one status page.
2. After one H1 row in that `meta-mapping.md` changes, rerunning only the build entry command changes that page's hero H1 in page data and in the built page, with no writer page, unit spec or extraction step touched (#832 Expected behavior: "A change to it reaches the built page through the build alone, with no copy review or agent re-extraction").
3. A lookup that lacks a route's `h1` stops the derivation with a halt naming the route.
4. With no meta lookup given, the derivation takes the hero H1 from the writer `#` line for a manifest not written by write-content, and halts naming the manifest for a write-content one.
5. `shared-data-prepass.md` no longer has an agent write the meta lookup; the reviewing seat reads the diff.
