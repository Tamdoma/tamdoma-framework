# Worker brief R4 — label-expectations: full producer replication for options and prefix strip (check.fix F8/F9 product half)

## 1. Task

Repair `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` only. Two defects, both red-proven on the current head by committed cases in `acceptance-labels.test.ts` (never edit any test):

**F8 — selectOptions must replicate the full producer emission.** `build-seed.ts:327–337` emits kind options as: `[labelFor(labels,"kind-standard"), labelFor(labels,"kind-landing")]`, then appends project-defined `kind` strings found in page data docs, in this exact order and manner:
- iterate the custom compositions (files in `inputs/composition-maps/custom/*.json`, sorted by filename — same order `loadCustomCompositions` in `scripts/lib/convert-shared.ts:159` yields), EXCLUDING the offer page (`comp.page === "/" + offerSlug`) when an offer exists;
- for each custom composition, resolve its page route to a `data_file` through the project `.page-map.json` rows (`entry.route` → `entry.data_file`);
- read that data file's top-level `kind`; if present and not already in the options list (JSON-stringify comparison in the producer — replicate with simple string equality since kinds are strings), append it verbatim.
The derivation must perform this same scan independently (reading seed validation back would be circular). Determining the offer slug: offer collections in the seed carry `group: "Offers"`; the offer page route is the custom composition whose `comp.page` slug (leading slash stripped, hyphens→underscores per `toSchemaSlug`) equals the offer collection slug. Simpler and sufficient: exclude any custom composition whose page matches an Offers-grouped seed collection by that transformation. When `.page-map.json` or `inputs/composition-maps/custom/` is absent (synthetic seeds), the scan contributes nothing and options are just the two catalog values. Read `comp.page` from each custom file directly (`page` key); a file without a valid page or whose route has no data_file contributes nothing — do not throw. A missing data file on disk: skip it (the conversion would have thrown before seeding anyway; the derivation runs on converted output).

**F9 — offer-prefix strip only after the direct chain misses.** Current code strips the longest Offers-prefix from every block slug BEFORE the catalog chain. Correct order, replicating the producer (`block-mapping.ts:283` looks up the unprefixed type, never the prefixed slug, but UNGROUPED blocks keep their full slug):
1. Run the catalog chain on the full slug. Hit → done. (This is what keeps ungrouped `client_gallery` resolving `client-gallery` → `Galerija klijenata` even when `--offer-slug client` exists.)
2. Only on miss, if the slug starts with `<offerCollectionSlug>_` for some seed collection with `group: "Offers"` (longest such prefix wins, remainder non-empty), run the catalog chain on the stripped remainder.
3. Fallback humanize applies to the last-chained key (the stripped remainder when stripping happened, otherwise the full slug).

## 2. Owned paths

- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` — the only file you edit.

## 3. Read first

- The current file; `scripts/build-seed.ts:247–340` (pageCustoms construction, kindOptions emission — replicate exactly); `scripts/lib/convert-shared.ts:159` (sorted order); `scripts/lib/block-mapping.ts:279–290` (producer label logic); `dev-build-astro/kit/emdash/schema-slug.ts` (`toSchemaSlug`).
- The two red test cases at the bottom of `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` (read-only).
- review-B.md F8/F9 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/review-B.md` and their probe logs in `implementation/check-b-recheck-*.log`.

## 4. Constraints

- No test edits. No other file edits. One returned commit. No git stash. Update the file's top doc comment to match the final behavior.
- Beware: `.page-map.json` entries use `route` values like `/`; the homepage custom composition is `homepage.json` with `page: "/"` in the fixture. In fixture-root-routes the custom files include `spring-sale.json` (the offer, EXCLUDED when converted with an offer slug) plus `homepage.json`/`about.json`/`about-team.json` (INCLUDED).
- Non-string `kind` values in data files: the producer appends them verbatim via JSON-stringify comparison; replicate by appending the raw value when it is not already present (compare with JSON.stringify for exact parity), since options in the producer are `unknown[]`. ExpectedLabels.selectOptions stays string[] — cast only string values; a non-string kind is malformed conversion the seed validators catch elsewhere, so skipping non-strings with a comment is acceptable and simpler. Choose one, document it in the report.

## 5. Verify (targeted, via akrogon run-check)

After `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane --name r4-acceptance-labels -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

All 6 cases green including the two new regressions. Cite the printed `check r4-acceptance-labels: <exit> <path>` line. If a case stays red once you believe the derivation is correct, return a mismatch with exact output — do not edit the test.

## 6. Report

Fill section 8 before returning: changed file, before/after derivation behavior for `posebna` options and `--offer-slug client` blocks, the non-string-kind choice, commit id, check line.

## 7. Commit

One commit citing review-B F8/F9. No Test-Change trailer (no test file touched).

## 8. Worker report (fill before returning)

- Changed file: `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` only. Commit `43f88cd29e` — one commit citing review-B F8/F9, no Test-Change trailer, nothing else touched. `bunx tsc --noEmit -p tsconfig.skills.json` clean.
- Check line: `check r4-acceptance-labels: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r4-acceptance-labels-1796181810750-4142429.log` — 5 pass / 1 fail.
- F8 before/after for `posebna` options. Before: `selectOptions` was always exactly `[standardna, odredišna]` (the two catalog values), so the committed `posebna` case was red on the derivation. After: the derivation replicates the producer scan — custom compositions filename-sorted (`about.json`, `homepage.json` in the Croatian fixture), offer page excluded, routes resolved through `.page-map.json`, each data file's top-level string `kind` appended when not already present — and returns `[standardna, odredišna, posebna]`. That case now passes, as do the three earlier option-exact cases (`posebna` seeded via the real builder; synthetic seeds without composition maps still contribute nothing).
- F9 before/after for `--offer-slug client` blocks. Before: the longest Offers prefix was stripped from every block slug before the catalog chain, so ungrouped `client_gallery` resolved as `gallery` → `Gallery`. After: the chain runs on the full slug first (`client_gallery` → `client-gallery` → `Galerija klijenata`); only on a miss does the longest matching Offers prefix strip and the chain rerun on the remainder, with humanize applying to the last-chained key. Verified against a completed offer-prefix-collision conversion (the probe's full setup): seed carries collection `client` in `Offers` and `client_gallery` as `Galerija klijenata`; `expected.blockLabels` contains `Galerija klijenata` and no bare `Gallery`.
- Non-string kind choice: skipped with a comment (the simpler sanctioned option) — non-string kinds are malformed conversion the seed validators catch elsewhere, and `selectOptions` stays `string[]`. Dedup uses string equality, exact for strings under the producer's JSON.stringify comparison.
- MISMATCH — the F9 regression case fails before the derivation runs, in the test's own build-seed invocation, on the current head with the product fix in place. Exact output:
  `196 |   expect(proc.exitCode).toBe(0);`
  `error: expect(received).toBe(expected)`
  `Expected: 0`
  `Received: 1`
  `at runBuildSeedWithOffer (acceptance-labels.test.ts:196:25)`
  Reproduced standalone: with only the test's composition rewrite applied (`spring-sale.json` page set to `/client`), `build-seed.ts --offer-slug client` exits 1 with stderr `OFFER_DATA_MISSING: missing offer data src/offers/client/data/pages/client.json`. The committed fixture ships offer data only under `src/offers/spring-sale/`; the test rewrites the composition page but never copies or renames the offer data directory, so build-seed cannot produce a seed for the derivation to read. Review-B's F9 probe evidently completed the rename (its log shows the seeded `client` collection), but the committed test does not. Only `label-expectations.ts` was in my owned paths, and the brief forbids test and other-file edits, so this case cannot go green from the product side — the failing line is inside the test's own builder call, not the derivation, which is proven correct on the completed setup above.

