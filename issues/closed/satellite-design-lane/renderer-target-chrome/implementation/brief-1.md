# Brief 1 — design-prep intent narrowing + chrome migration (U1)

## 1. Goal

Implement plan decisions D1, D2, D3 and D6 for `renderer-target-chrome`: narrow `renderer-upgrade.json` to below-floor build records, stop the plan-only branch writing it, and migrate admitted sites' roots-shape chrome.json to `nav_routes` in the same prep step.

## 2. Acceptance criteria

- C1: admitted built roots-shape site (record < 1.12.0) → listed at `RENDERER_VERSION`, chrome.json gets `nav_routes` = section roots in sitemap order, labels unchanged, `loadSiteInputs` accepts it.
- C2: never-built admitted site → same migration, absent from `site_ids`.
- C3: unadmitted package site at/above floor → unlisted, chrome bytes and resolved renderer unchanged.
- C4: plan-only run leaves an existing `renderer-upgrade.json` byte-identical; absent stays absent.
- C5: migrated doc re-validated under the routes rule; a refusal writes `CHROME_MIGRATION_REFUSED: site=<id> field=<field>` to stderr and exits 1 (currently unreachable under strict roots-parse eligibility — guard ships per locked design).

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the file you own; plan-only write at ~:375, intent writer at ~:555-568, `designUnits` collector at the end of the site loop.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` :81-206 — `RENDERER_VERSION`, `PACKAGE_MIN_RENDERER`, `siteUsesNavRoutes`, `versionLt`, `resolveRendererVersion`.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `parseChromeJson`, `sectionRoots`, `ChromeNavRule`, `ChromeCopyHalt` (has `.field` and `.code`).
- `.claude/skills/_shared/libraries/build-record.ts` :140 — `parseBuildRecord(siteRoot)` (async, throws `BuildRecordHalt` on malformed).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — `loadSitemap(file)` returns `{pages, site_type}`.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the committed criterion tests you must make green; read the new `describe("design-prep renderer upgrade intent")` block for exact expectations.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/design-satellite-homepage/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`. No shared test resource; no prerequisite unit (shares wave W1 with U2, disjoint paths).

1. Delete the `writeJson(join(networkRel, 'renderer-upgrade.json'), ...)` line inside the `!existsSync(directionsPath)` branch (~:375). Nothing else there changes.
2. Replace the `designedSiteIds` filter and intent write (~:557-568): `site_ids` = sites where (`readPackage(siteRoot) !== null` OR `designUnits` member) AND `existsSync(07-build/build-record.json)` AND `versionLt((await parseBuildRecord(siteRoot)).renderer_version, PACKAGE_MIN_RENDERER)`. `to_version` becomes `RENDERER_VERSION` (import it; drop the `PACKAGE_MIN_RENDERER` import if unused — it's still needed for the filter). Compute into `upgradeSiteIds: string[]` before writing.
3. After the intent write, before `writeBlockedRows`, migrate each `designUnits` member's chrome:
   - `version = await resolveRendererVersion({ siteRoot, siteId, upgrade: { to_version: RENDERER_VERSION, site_ids: upgradeSiteIds } })`; skip unless `siteUsesNavRoutes(version)`.
   - `sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'))` — let `ArtifactLoadStop` propagate.
   - Read `04-content/chrome.json`; `!existsSync` or `JSON.parse` `SyntaxError` → skip.
   - `roots = sectionRoots(sitemap.pages, sitemap.site_type).map(r => r.route)`; `parseChromeJson(doc, siteId, { kind: 'roots', routes: roots })` — `ChromeCopyHalt` → skip; other errors propagate.
   - `migrated = { ...doc, nav_routes: roots }`; `parseChromeJson(migrated, siteId, { kind: 'routes', sitemap: sitemap.pages })` — `ChromeCopyHalt` → `process.stderr.write('CHROME_MIGRATION_REFUSED: site=' + siteId + ' field=' + error.field + '\n'); process.exit(1)`.
   - Success → `writeJson(join(siteRoot, '04-content', 'chrome.json'), migrated)`.
4. `SKILL.md` :51 — rewrite the sentence so `site_ids` covers only designed sites whose build record pins below the floor; add that prep migrates admitted sites' chrome.json to the section-root `nav_routes` and that plan-only runs leave the file untouched.
5. `runbook.md` :65 — same narrowing in the table cell (one-line edit, keep the cell's other content).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test — the committed tests are the contract; a red or wrong test returns a mismatch to A, never a worker test fix.
- Do not change `resolveRendererVersion`, `parseChromeJson` or any shared library — the design freezes them unchanged.
- Do not migrate sites outside `designUnits` (unadmitted sites keep their chrome bytes — criterion 3).
- Do not read or merge the existing `renderer-upgrade.json` content — it is not an input to the listing decision.
- Do not touch `check-chrome-set.ts` or `chrome-gate.test.ts` — U2 owns them.
- Do not add fallbacks: malformed build records and corrupt sitemaps halt the run (propagate), never skip silently.
- Reason for each: locked design D1/D3 and standing rules; the exception to any of these is a revised brief from A authorizing the change. If a planned expectation looks wrong, return a mismatch with evidence.

## 6. Ordered steps

1. Read `design-prep.ts` fully and the new test block. (AC: understand the loop order — `designUnits` is complete only after the loop.)
2. Apply changes 1-3 above.
3. Apply doc edits 4-5.
4. Run the targeted test; iterate until green.

Advisory size: about 3 files and under 12 turns.

## 7. Commands

- `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`

## 8. Done-when, evidence and report

All 17 tests in `design-prep.test.ts` pass. Commit product+docs changes only (tests already committed at plan). Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
