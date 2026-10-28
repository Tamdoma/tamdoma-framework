# Plan: renderer-target-chrome

Design-prep's renderer-upgrade intent narrows to sites whose own build record pins below the floor, the plan-only branch stops writing the file, admitted sites get roots-shape chrome.json migrated to `nav_routes` in the same step, and `check-chrome-set.ts` names the resolved renderer and its source on each nav-contract refusal.

## Read-first

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — owned. Intent writers at :375 (plan-only) and :563-568 (final); admission decision in the site loop :440-540; `designUnits` collector.
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — owned. `checkSite` :36-75 resolves the renderer; `formatFailure` :30-32 prints the line.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` :81, `PACKAGE_MIN_RENDERER` :84, `siteUsesNavRoutes` :92, `resolveRendererVersion` :185-206.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `parseChromeJson` :123, `sectionRoots` :64, `ChromeNavRule` :26, `ChromeCopyHalt` :33.
- `.claude/skills/_shared/libraries/build-record.ts` — `parseBuildRecord` :140 (throws `BuildRecordHalt` on malformed records).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — `loadSitemap` (validates; throws `ArtifactLoadStop`).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `--root` fixture harness (network.json + per-site dirs, no ledger).
- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — repo-level gate fixture (CLAUDE_PROJECT_DIR temp repo, ledger + config + sitemaps, `writeBuildRecord`, `writeUpgrade` helpers).
- `.claude/skills/design-satellite-homepage/SKILL.md` :51 and `.claude/workspaces/seo/satellite-network/runbook.md` :65 — describe the intent file's `site_ids` coverage; claims go stale.

## Decisions

- **D1 — Intent list is a build-record filter, not a design filter.** `site_ids` = every site that `design-prep` classifies as package-carrying (`readPackage` non-null) or admitted this run (`designUnits` member) AND whose `07-build/build-record.json` exists and parses to `renderer_version < PACKAGE_MIN_RENDERER`. `to_version` becomes `RENDERER_VERSION` (constant, not `PACKAGE_MIN_RENDERER`). Sites with no record and records at or above the floor are never listed. The existing intent file is never read. Import `RENDERER_VERSION`, `versionLt` from `render-sites.ts`; `parseBuildRecord` from `_shared/libraries/build-record.ts`. A malformed record propagates its `BUILD_RECORD_INVALID` halt (corrupt input, no fallback).
- **D2 — Plan-only branch never touches the intent file.** The `!existsSync(directionsPath)` branch drops its `writeJson(renderer-upgrade.json)` line entirely. An existing file stays byte-identical; an absent file stays absent.
- **D3 — Migration eligibility runs through `resolveRendererVersion` itself.** For each `designUnits` member: `resolveRendererVersion({ siteRoot, siteId, upgrade: { to_version: RENDERER_VERSION, site_ids: upgradeSiteIds } })`; skip unless `siteUsesNavRoutes(version)`. Then `loadSitemap(<site>/03-ia/sitemap.json)` (propagate `ArtifactLoadStop` — an admitted site's corrupt sitemap halts prep) and `JSON.parse` `04-content/chrome.json` (missing file or `SyntaxError` → skip). `parseChromeJson(doc, siteId, { kind: 'roots', routes: sectionRoots(sitemap.pages, sitemap.site_type).map(r => r.route) })` succeeding means roots-shape; `ChromeCopyHalt` → skip, other errors propagate. Result: copy the parsed doc, set `nav_routes` = section roots in sitemap order, `nav_labels` unchanged, re-validate under `{ kind: 'routes', sitemap: sitemap.pages }`. A `ChromeCopyHalt` there writes `CHROME_MIGRATION_REFUSED: site=<siteId> field=<error.field>` to stderr and exits 1 before any blocked-rows/prep write. Success → `writeJson` the chrome file (doc order preserved, `nav_routes` appended). Runs after the intent write, before `writeBlockedRows`.
- **D4 — `check-chrome-set.ts` carries the resolution on refusal rows.** `checkSite` records `version` and `source` (`upgrade_intent` when `upgrade.site_ids` lists the site, else `build_record` when the record exists, else `current`) alongside `resolveRendererVersion`; `formatFailure` appends ` renderer=<version> source=<source>` when present. Only `ChromeCopyHalt` rows carry it (the nav-contract refusal criterion 6 names); `ArtifactLoadStop`, missing-file, JSON-parse and version-resolution failure rows print unchanged.
- **D5 — Consumers tolerate the narrowed list, verified by reading.** `resolveRendererVersion` is the single path: `check-chrome-set.ts` :93-97, `verify-network.ts` :1738-1743 + :397, `record-homepage-chain.ts` :1057 (passes `--upgrade`), `run-sites.ts` :59-68, `photo-gate.ts` :749-758 all feed `site_ids`-absent sites into the build-record-or-current fallback. An unlisted site resolves exactly what it resolved before this leaf (its pin, or `RENDERER_VERSION`), so no consumer edit.
- **D6 — Docs updated one line each.** `design-satellite-homepage/SKILL.md` :51 (site_ids covers below-floor build-record sites only; plan-only runs do not write the file; prep migrates admitted sites' chrome), `runbook.md` :65 (same narrowing), `write-satellite-content/subroutines/phases/prep.md` :56 (CHROME_SET_INVALID lines also name `renderer=`/`source=`). `chrome-copy-instruction.md` stays: it states the writer contract (pinned sites write roots chrome), and migration is prep-side, not a writer behavior.
- **D7 — Fixture upgrades in existing test files only.** `design-prep.test.ts` `fixtureNetwork` gains `builtVersion` (default `1.11.3`, writes a schema-valid `BuildRecord` — `parseBuildRecord` now reads it for listed candidates), a `directions: false` option, real per-site `sitemap`/`chrome` inputs, and `persona.json`/`schema.json` so `loadSiteInputs` can consume the migrated chrome. `chrome-gate.test.ts` gains a `runDesignPrep` helper (spawns the real script against a `network.json` written into the repo fixture's artifact root). One stale expectation updated: "the renderer upgrade pin lists every designed site" — old expectation contradicts the Q4-correction list rule; new expectation is the narrowed list (brief criteria 1-3, design Q4 correction). Existing `built: true` usages keep working (version irrelevant to their assertions).

## Interface changes

- `design-prep.ts`: new imports `RENDERER_VERSION`, `versionLt`, `siteUsesNavRoutes`, `resolveRendererVersion` (render-sites), `parseBuildRecord` (build-record), `loadSitemap` (sitemap-contract), `parseChromeJson`, `sectionRoots`, `ChromeCopyHalt` (chrome-copy). New unexported step `migrateAdmittedChrome(designUnits, upgradeSiteIds)`. No exported surface.
- `check-chrome-set.ts`: `ChromeSetFailure` gains optional `renderer?: string; source?: 'upgrade_intent' | 'build_record' | 'current'`.

## Condition check (decisions vs done-criteria)

- C1 "no content phase rerun": D3 migrates at prep, before handoffs dispatch — nothing downstream rewrites chrome. Covered by T1's parse assertions.
- C1 "intent at RENDERER_VERSION": D1 could emit `site_ids` including an unbuilt site (would pin a new site below floor — `resolveRendererVersion` would throw on consume). T4 asserts `site_ids` excludes the never-built site; the listing predicate is traced: `parseBuildRecord` is only reached when the record file exists.
- C3 "resolved renderer unchanged": D1 could list a ≥floor site (raising its resolution). T5 pins version `1.12.0`, runs prep, asserts `resolveRendererVersion` still returns `1.12.0` and bytes unchanged.
- C4 "byte-identical": D2's deletion is the only write path; T6 hashes before/after across a plan-only run.
- C5 refusal halt: traced — under D3's strict roots-parse eligibility the routes rule cannot refuse the emitted doc (`nav_routes` = `sectionRoots`: every entry a string, unique by sitemap validation, in `sitemapPaths` by construction, non-noindex by `isSectionPage`/`isAboutPage` filter; `nav_labels` key-set equals roots by the roots parse). The halt guard ships per the locked design but is dead under current rules; T7 proves the invariant and the halt's firing is shown via the deliberate break below.
- C6 "each nav refusal names version+source": D4 must not drop the fields when resolution throws mid-way (source then unknown → row prints without them; acceptable per criterion wording — no version resolved). T8 covers all three sources.

## Waves

- **W1-U1 (design-prep)**: `design-prep.ts` + `test/design-prep.test.ts`. Owns D1-D3, T1-T7. No dependency on W1-U2; gate-side acceptance for criterion 1 is proven in U2's fixture with prep's own output.
- **W1-U2 (chrome gate)**: `check-chrome-set.ts` + `test/chrome-gate.test.ts`. Owns D4, T8, plus the T1 consumer-acceptance half (gate run over prep-written intent and migrated chrome). Docs edits (D6) land in U1 (touches design-prep SKILL.md) and U2 (prep.md) by file adjacency; runbook.md goes to U1.
- Two disjoint file sets, no shared test resource, no ordering → one wave, 2 units.

## Tests (all new/changed cases committed before product code)

### design-prep.test.ts (extends; `Test-Change:` trailer cites added cases + fixture upgrades)

- **T1** — criterion 1,2 core: fixture `site-1` built@1.11.3 operator-named, `site-2` never-built new (both get real sitemap+chrome); run prep. Assert intent `{to_version:"1.12.0", site_ids:["site-1"]}`; `site-1` chrome.json `nav_routes` equals `sectionRoots` order, labels byte-equal to before; `site-2` chrome migrated and absent from `site_ids`. Both files parse under `{kind:'routes'}` via `parseChromeJson`, and `loadSiteInputs` accepts `site-1`'s dir (check-site-design's own chrome path, site-dist.ts:273).
- **T2** — criterion 1 gate half lives in chrome-gate.test.ts (T8 fixture): repo fixture with `site-1` below-floor; run real `design-prep --root`, then real `check-chrome-set` → exit 0.
- **T3** — criterion 1 spec: emitted spec for `site-1` still carries `chrome_path: 04-content/chrome.json` (no spec schema change).
- **T4** — criterion 2: `site_ids` empty for a run whose only admissions are never-built.
- **T5** — criterion 3: `site-1` hasPackage+built@1.12.0 unadmitted → not listed; chrome bytes and `resolveRendererVersion` unchanged.
- **T6** — criterion 4: `directions:false` fixture with a seeded `renderer-upgrade.json` → byte-identical after run; and a second fixture without the file → still absent.
- **T7** — criterion 5 invariant: a table of roots-shape chromes over valid sitemaps (incl. a label-order-mismatched `nav_labels`) — every migrated doc parses under routes. Plus the deliberate break: inject `nav_routes.push('/bogus')` post-migration in product code → prep must halt nonzero naming site and field `nav_routes:/bogus`; recorded below, then discarded.
- **Update**: "the renderer upgrade pin lists every designed site" → narrowed assertion (D7).

### chrome-gate.test.ts (extends; `Test-Change:` trailer cites added cases)

- **T2 (above)** — end-to-end criterion 1: real prep + real gate.
- **T8** — criterion 6: three refusal rows — (a) upgrade-listed site with roots chrome → line carries `renderer=1.12.0 source=upgrade_intent`; (b) built@1.11.3 unlisted site whose chrome carries `nav_routes` → `renderer=1.11.3 source=build_record`; (c) unbuilt site missing `nav_routes` → `renderer=1.12.0 source=current`.

## Criterion → observation

| # | Boundary | Before → after | Failure it catches | Proof command | Size / rerun |
|---|----------|----------------|--------------------|----------------|--------------|
| 1 | design-prep CLI over `--root` fixture; `parseChromeJson`+`loadSiteInputs` on emitted chrome; `check-chrome-set` subprocess on repo fixture | roots chrome + record 1.11.3 → `nav_routes`=roots, intent lists site@1.12.0, gates accept | Intent missing the site (gate resolves by record, refuses migrated nav_routes); chrome left roots-shape (gate refuses); labels reordered | `akrogon run-check --name plan-t1 -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`; `akrogon run-check --name plan-gate -- bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | seconds; rerun on any design-prep or chrome-rule change |
| 2 | same T1/T4 assertions | never-built admitted → migrated, `site_ids` empty | Never-built site listed → `resolveRendererVersion` throws `SITE_PACKAGE_VERSION_UNSUPPORTED` for a to_version < floor pin (and falsely pins when ≥floor) | same commands | seconds |
| 3 | T5 | ≥floor unadmitted site → unlisted, bytes+resolution unchanged | Listing it raises resolution to to_version and forces nav_routes chrome the brief does not mandate | design-prep.test.ts | seconds |
| 4 | T6 | existing intent survives plan-only run byte-identical | Plan-only branch wipes the pin → next build loses every site's upgrade | design-prep.test.ts | seconds |
| 5 | T7 + break | roots-parseable chrome always migrates clean; the halt path exits 1 naming site/field if routes ever refuses | Silent half-migration or swallowed refusal | design-prep.test.ts | seconds |
| 6 | T8 | refusal lines name version+source for all three sources | #431 regression: `field=nav_routes` alone, operator hand-debugging | chrome-gate.test.ts | seconds |

`checks` commands (`cheap`/`verify`) run at implement end and merge per the command's own flow; no criterion names a whole-suite requirement, so none is added.

## Docs

`design-satellite-homepage/SKILL.md` :51, `satellite-network/runbook.md` :65, `write-satellite-content/subroutines/phases/prep.md` :56 — one-line updates each (D6). No other doc names the changed surfaces.

## Deliberate-break record

- T7 halt path (criterion 5): shown at implement end by a temporary edit that corrupts the emitted `nav_routes` before the routes-rule validation (e.g. pushing `'/bogus-route'`); design-prep must exit nonzero printing the site and refused field. The committed invariant test proves current rules cannot produce a refusal; the break shows the halt fires and reports correctly if they ever do. Discarded before the product commit; output recorded in `implementation/report.md`.

## Planning red record

- `check plan-design-prep-red: 1` — `implementation/check-plan-design-prep-red-1793131219057-812449.log`: 5 fails on live code — `nav_routes` missing after prep (criterion 1/2/5-e2e), `site_ids` over-listed (criteria 1/2/3), plan-only branch rewrote the file (criterion 4).
- `check plan-chrome-gate-red: 1` — `implementation/check-plan-chrome-gate-red-1793131225920-815893.log`: 2 fails on live code — prep+gate e2e (`nav_routes` undefined, gate refuses: `CHROME_SET_INVALID ... field=nav_routes code=CHROME_COPY_INVALID`, criterion 1) and no `renderer=`/`source=` fields on refusal lines (criterion 6).
