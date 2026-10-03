# U6r worker return (landed as lane commit a67fe60 + follow-ups)

Commit: a67fe60975fe13df80d4a89e271e842cee1bc01e

## Delivered (C1-C3 hold)

- `crawl-compare.ts`: exits 1 with `TEXT_NOT_ON_STATIC` then `COMPARE_MISMATCH` (first route+aspect) after writing files, else 0; read-only (dev-bypass removed, redirect sources from `src/emdash/redirect-sources.json`); exact dist-static file form.
- `normalize.ts`: 3 observed dev-only script strippings, each documented with must-not-hide cases.
- Tests updated: exit/code asserts, file-form asserts, read-only asserts, TEXT-priority test.

## Open for U11 (C4/C5 crawl-clean fail with 50 issues)

Happy path: 50 `COMPARE_MISMATCH`, 0 `TEXT_NOT_ON_STATIC`, both fixtures. Failing aspects per content route: title, meta-description, canonical, json-ld, links, navigation, section-text, scripts; plus gallery `<img>` missing on `/` (`{id}` media unresolved) and empty `/categories/*` + `/products/*` (static pages pass `title`, EmDash layout expects `seo`).
Evidence (committed under `implementation/u6r-evidence/`): `main-compare-report.json`, `main-emdash-index.html`, `main-static-index.html`, `main-crawl-manifest.json`, `offer-*` files, `commands.txt`.
Offer fill parts hold: `offers.spring_sale` set, `/spring-sale` in page-entry-map.

## Evidence

- Skill dir at U6r time: 135 pass. Section 7 green. `--resolve` vs real TLS stays a limitation (L8).
