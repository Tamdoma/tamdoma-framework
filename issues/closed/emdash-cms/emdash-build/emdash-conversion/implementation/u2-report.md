# U2 worker return (landed as lane commit c14c9c9 + follow-ups)

Commit: c14c9c995525f29c6f49a6a10fbcca7e8df04151

## For U4 (write-profile/build-seed unit)

- `scripts/lib/redirect-split.ts`: split constant on `/\.\w{1,10}$/` + `splitRedirects(entries)`; throws `REDIRECT_LOOP`, `REDIRECT_CHAIN`, `REDIRECT_DUPLICATE_SOURCE`.
- `scripts/lib/block-mapping.ts`: `mapSectionsToSchema({collection, urlPattern, group, sections, blockMap, labels})` pure; hyphenated `spring-sale` + `body-prose` gives `spring_sale` / `spring_sale_body_prose`; unknown role throws `ROLE_UNMAPPED`.
- `scripts/lib/labels.ts`: load `labels/<lang>.json` by html lang with `en` fallback + resolve.
- Read the sources for exact type names (`SectionSpec`, `BlockMapRow`, `LabelCatalog`, `CollectionSchemaPlan`).

## For U6 (crawl-compare unit)

- `scripts/lib/compare.ts`: `capturePage(url: URL): Promise<CapturedPage>` (real fetch + sha1 per referenced image) and pure `comparePages(emdash, approved): CompareIssue[]` (issues name route + aspect).
- `scripts/lib/normalize.ts`: six documented rules only.
- Limitations: capture reads `img src` only (no srcset/picture/data-URLs); crop compares style attribute only; image matching is order-based; dev-only strip is non-greedy. Do not extend; use as-is unless a criterion fails, then mismatch to A.

## Evidence

- `bun test` on `test/unit/`: 55 pass, 0 fail. Section 7 command green. `tsc --noEmit` on owned paths exit 0.
