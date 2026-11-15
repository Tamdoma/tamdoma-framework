# Leaf final check, issue website-url-blocks (slot D)

LR2-1, LR2-2, LR2-3, LR2-5, LR2-7, LR2-8, LR2-9, LR2-10, LR2-11: sound, and the briefs carry them.

Two disagreements and one carry note. Paths under `.claude/skills/`.

## LR2-6 storefront key: the data folder test misses the approved mirror

- The key is "members' `data_file` lies under `src/data/products/` or `src/data/categories/`".
- A built site's binding can name the approved mirror instead. `dev-build-astro/subroutines/phases/page-assembly.md:206` sets a page's `data_file` to `src/data/_approved/pages/[slug].json`, and `:245` loads family collections from `src/data/_approved/<family>/`.
- Stored page maps hold both forms. Command: `grep -rhoE '"data_file": *"[^"]+"' --include=.page-map.json --include=.page-bindings.json .claude .temp`, grouped by folder. Result: 20 entries under `src/data/_approved/` (services, proof), about 360 under `src/data/<family>/`.
- `build-seed.ts:624-628` `dataFamily` returns path part 3, so for a mirror path it returns `_approved`. The existing static-routes key the correction copies has the same gap.
- Effect: a storefront family whose bindings name the mirror is not seen as storefront. Its rest file is then replaced or refused.
- Fix with no new part: key on the family key the scan already reads from `family-membership.ts` (LR2-8). `route-families.ts:343` already tests `STATIC_FAMILIES.has(templateType)` for templates. No data path is read.

## LR2-4 naming: a parent segment that starts with a digit throws

- The rule sends each parent segment through `toSchemaSlug`. That function requires a leading letter: `^[a-z][a-z0-9_]*$` (`dev-build-astro/kit/emdash/schema-slug.ts:9-16`).
- A service slug such as `24-hour-plumber` becomes `24_hour_plumber` and throws `SCHEMA_SLUG_INVALID`. The joined name `service_location_24_hour_plumber` would be valid, because the family slug supplies the leading letter.
- Under the rule every service with town pages is a parent, so this is a likely input.
- Fix: join family slug and parent segments with `_` first, then pass the whole name through `toSchemaSlug` once. The slash never reaches it, and the probe results in LR2-4 stay the same.

## Carry note: criterion 1 dropped the storefront exemption from `STATIC_FAMILY_NO_TEMPLATE`

- W5 Taken says "storefront exceptions kept". Today a storefront folder is classified before the template test, so it never gets that finding (`route-families.ts:213`).
- The edited criterion 1 says the storefront route file "stays static and is never replaced", but the `STATIC_FAMILY_NO_TEMPLATE` line no longer excludes it. A storefront family with no template would get the finding under the criterion as written.
- Fix: add "or a storefront family" to that line's exclusions.
