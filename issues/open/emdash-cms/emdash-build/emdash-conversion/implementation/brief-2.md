# Brief U2: pure lib functions and unit tests (emdash-conversion)

## 1. Goal

Implement the pure mapping/compare library `scripts/lib/` (except `markdown-roundtrip.ts`, owned by the build-seed unit per plan IN3) with unit tests proving brief C11 for the redirect split, block/label mapping, and compare normalizer. Plan decisions: D1.

## 2. Numbered acceptance criteria

1. `lib/redirect-split.ts` exports one split constant built on regex `/\.\w{1,10}$/` plus `splitRedirects(entries)` that sends `redirect`/`merged` rows with on-site targets and non-file-like sources to the seed list, file-like sources and off-site targets to the worker list, skips `live-route`/`excluded`, and throws `REDIRECT_LOOP`, `REDIRECT_CHAIN`, `REDIRECT_DUPLICATE_SOURCE` on loops, chains, duplicate sources. Unit tests cover each disposition and each code with independent expected tables.
2. `lib/block-mapping.ts` exports `mapSectionsToSchema(input: { collection: string, urlPattern: string | null, group: string | null, sections: readonly SectionSpec[], blockMap: readonly BlockMapRow[], labels: LabelCatalog }): CollectionSchemaPlan`, pure, returning `{ collection: {slug, label, urlPattern, group, supports}, blockTypes: [{slug, label, fields}], fields }` in REST schema field shape with every slug from `toSchemaSlug`. A hyphenated offer slug plus hyphenated role maps as the brief requires (`spring-sale` + `body-prose` gives collection `spring_sale`, block type `spring_sale_body_prose`, `urlPattern` keeps `/spring-sale`). Unknown role throws `ROLE_UNMAPPED`. Labels come from the passed catalog.
3. `lib/labels.ts` loads `kit/emdash/labels/<lang>.json` by `<html lang>` with fallback to `en`, and resolves collection/block/field labels. Unit tests cover Croatian lookup and the English fallback.
4. `lib/normalize.ts` exports the documented normalizer only: local/static origin swap, mapped media URLs, JSON key order, collapsible whitespace outside `pre`/`code`, documented dev-only nodes, asset hashes where assets are verified equal. Nothing else is normalized.
5. `lib/compare.ts` exports `capturePage(url: URL): Promise<CapturedPage>` (fetches one page plus the sha1 of each image it references) and pure `comparePages(emdash: CapturedPage, approved: CapturedPage): CompareIssue[]` applying the normalizer and the equality set (status, title, meta description, canonical, robots, JSON-LD; heading order, ordered section text, element structure/classes around each section; image sha1, alt, rendered dimensions, crop, per-image size budget; every link, navigation, forms, scripts by source; text checked in both directions). Every `CompareIssue` names route and aspect. Each normalizer rule has one unit case where it must not hide a real difference, plus mismatch cases for a changed heading, dropped script, changed image digest, missing alt, and `TEXT_NOT_ON_STATIC` for prose only on the EmDash page.
6. `capturePage` is proven against a real local HTTP server (started in-test), not a mocked fetch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (BlockMapRow shape: `role`, `blockType`, `pageFields`, `fields[]` with `name`/`type`/`required`/`markdown`/`items`)
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` (`toSchemaSlug`: hyphens to underscores, must match `^[a-z][a-z0-9_]*$`)
- `.claude/skills/dev-build-astro/kit/emdash/labels/hr.json` and `en.json` (flat key to label)
- `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json` (entries: `source`, `disposition` in `live-route|redirect|merged|external|excluded`, `target`)
- One existing repo HTML-parsing usage to copy (`node-html-parser` or `parse5`, both installed; grep for current imports)

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/scripts/lib/redirect-split.ts`, `block-mapping.ts`, `labels.ts`, `normalize.ts`, `compare.ts`, `.claude/skills/dev-build-emdash/test/unit/`.
Landed prerequisites: none (kit files exist at HEAD). Excluded: `lib/markdown-roundtrip.ts` and the root `emdash` dep (build-seed unit), `lib/contrast.ts` (e2e unit), page-entry-map shape test (fill-local unit).
Needed interfaces, copied binding facts: `toSchemaSlug(slug: string): string`; label catalog is `Record<string,string>`; redirect entries carry `source`/`disposition`/`target`; `SectionSpec`/`BlockMapRow`/`LabelCatalog`/`CollectionSchemaPlan`/`CapturedPage`/`CompareIssue` types are defined by this unit to match the design signatures above.

## 5. Do-not, reasons and exceptions

- Do not copy `checkSeed` rules or seed validation into the lib; `build-seed` calls kit `checkSeed`, and duplicated rules drift. Exception: none.
- Do not add normalization beyond section 2.4; extra rules hide real diffs. Exception: none.
- Do not add a new dependency; `node-html-parser`/`parse5` are installed. Exception: mismatch with evidence if neither parses a required case.
- Do not touch the fixture, scripts outside `lib/`, or `package.json`. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no seed checks, no extra normalizer rules, no new deps, lib plus unit tests only; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read block-map, labels, redirect schema, one HTML-parser usage (all criteria).
2. Tests first for redirect-split incl. loop/chain/duplicate and independent expected tables; implement (C1).
3. Tests first for block-mapping incl. hyphenated offer/role case and `ROLE_UNMAPPED`; implement (C2). Tests for labels incl. fallback (C3).
4. Tests first for normalize + compare incl. one must-not-hide case per rule, four mismatch cases, `TEXT_NOT_ON_STATIC`, both-directions text; implement with the installed parser (C4, C5).
5. Real-HTTP test for `capturePage` with an in-test server (C6).
6. Run `bun test` on owned paths plus the section 7 command.
Advisory size: about 10 files, under 30 turns.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results on owned paths and the section 7 command. Commit only owned paths; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
