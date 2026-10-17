# Brief U3: build-seed, fill-local, export (leaf convert-route-families)

## 1. Goal

Make build-seed, fill-local and export read the route-family classification instead of their own products/categories rules (plan decisions D6/D7 as refined in plan.md's Implementation notes). Worktree: `/home/ivan/.akrogon/worktrees/framework/convert-route-families-u3`. Prerequisite landed: `scripts/lib/route-families.ts` (U1) — read its exports before editing.

## 2. Numbered acceptance criteria

1. `build-seed.ts`: `scanRouteFamilies(projectDir, mapsDir, args.offerSlug)` runs once after `loadTemplateCompositions`; the two template loops (family plans ~`:268` and `recordSections` ~`:531`) keep templates whose `templateType` is in the scan's `collection` family slug set instead of the `products|categories` literal skip. The `static-routes.json` block (~`:570`) replaces the `src/data/products/`/`src/data/categories/` prefix check with: `toSchemaSlug(<first src/data/ segment>)` is a `storefront` family slug in the scan. `.page-map.json` handling, `staticRoutes` sort order and all other outputs unchanged for the fixture.
2. `fill-local.ts`: in the page-map loop (~`:494`), `STATIC_FAMILIES.has(toSchemaSlug(family))` becomes `!slugToId.has(toSchemaSlug(family))` — the fill seed's collection slugs (from `seed/seed.json`, built by build-seed from the classification) are the allowed set; `STATIC_FAMILIES` leaves the file.
3. `export.ts` `computeWrittenPaths` (~`:164-180`): export takes no `--composition-maps`, so it derives the family set from `seed/seed.json`'s collection slugs — the file it already assumes exists post-conversion and which build-seed produces from the classification. Read `<project>/seed/seed.json`, collect `collections[].slug`, and in the pages-dir loop push `src/pages/<dir>/[slug].astro` when `toSchemaSlug(dir)` is a collection slug OR `dir` is `products`/`categories` (storefront); keep today's variant/offer checks only for dirs whose `toSchemaSlug(dir)` is a collection slug or that are absent from the family set entirely (offer dirs are not families). If `seed/seed.json` is absent, keep today's all-dirs behavior (write-profile-only callers use `computeWrittenPaths` before build-seed runs). `STATIC_FAMILIES` leaves the file; `toSchemaSlug` is imported from `../../dev-build-astro/kit/emdash/schema-slug`.
4. No other outputs change: export `rels` for the current fixture are identical to base, fill-local's page-entry-map records for the fixture are unchanged.

## 3. Read-first list

- `scripts/lib/route-families.ts` (U1's landed module — `RouteFamily`, `RouteFamilyKind`)
- `scripts/build-seed.ts` (`:264-280` family plans, `:529-535` recordSections, `:566-575` staticRoutes; imports of `loadTemplateCompositions`, `toSchemaSlug`)
- `scripts/fill-local.ts` (`:45` `STATIC_FAMILIES`, `:484-510` page-map loop, `slugToId` construction ~`:409`)
- `scripts/export.ts` (`:35` `STATIC_FAMILIES`, `:128-180` `computeWrittenPaths`)
- `test/build-seed.test.ts` (`route-families build-seed keeps SSR family out of seeds` — the planned test; do not edit it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `scripts/build-seed.ts`, `scripts/fill-local.ts`, `scripts/export.ts`. Interfaces: `scanRouteFamilies(projectDir, compositionMapsDir, offerSlug)` returns `families: Array<{dir, slug, kind: "collection"|"storefront"|"kept_ssr", route, template}>` — build-seed imports it from `./lib/route-families` (same lib dir as `convert-fit.ts` which is already imported by sibling scripts). fill-local needs only `toSchemaSlug` (already imported) and `slugToId` (already built). export needs `toSchemaSlug` (add the import). U2 (same wave) owns convert-fit/write-profile; nothing passes between you.

## 5. Do-not, reasons and exceptions

- Do not touch tests, write-profile.ts, convert-fit.ts, convert-shared.ts, route-families.ts, or docs — a module defect or wrong planned test returns a mismatch with evidence.
- Do not add a `.emdash/` record file — the implementation notes replaced it with seed-collections for fill-local/export.
- Do not change `staticRoutes` ordering or seed shape.
- Restating: deviations need a mismatch return, not a wider diff.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. build-seed: add the scan call and swap both template filters plus the static-routes family check per criterion 1.
3. fill-local: swap the skip check per criterion 2; remove `STATIC_FAMILIES`.
4. export: rewrite the pages-dir loop per criterion 3; remove `STATIC_FAMILIES`, add the `toSchemaSlug` import.
5. Typecheck the three files plus `lib/route-families.ts`.
6. Run the targeted tests in section 7.
7. Commit your files in one commit.

Advisory: 3 files, under 35 turns.

## 7. Commands

- `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/scripts/build-seed.ts .claude/skills/dev-build-emdash/scripts/fill-local.ts .claude/skills/dev-build-emdash/scripts/export.ts`
- `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t 'route-families'` — the planned test; report any red, never fix it.
- `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t 'happy path|offer slug|registry|redirect'`
- `bun test ./.claude/skills/dev-build-emdash/test/export.test.ts` if present; otherwise note its absence.

## 8. Done-when, evidence and report

Three files changed, typecheck clean, `route-families` build-seed test green or a red mismatch returned with output, commit id returned. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
