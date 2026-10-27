# Brief 3 — audit/review package surfaces (plan D10, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/renderer-package-cutover-u3

## 1. Goal

Audit and rendered-review surfaces treat a site carrying `05-design-system/site-design` as designed: package favicon records verify against `mark.svg`, chrome-repeat skips package sites, and verify/prep/capture read package manifests for revision, repairs_used, acceptance and design_profile. Plan D10 and Implementation notes 2026-10-26 in the leaf folder are the contract.

## 2. Acceptance criteria

- `verifyFavicon` in `audit-core.ts` handles a `favicon-assignment.json` with `source: 'package'`: schema accepts the record; `svg_sha256` re-verifies against `05-design-system/site-design/mark.svg`; `png_sha256`+`png_size` re-verify against `dist/favicon.png`; the existing per-page icon-link and `FAVICON_RECORD_MISMATCH` semantics are unchanged. Catalog records (`source` absent or `'catalog'`) keep byte-identical behaviour.
- `checkChromeRepeat` in `chrome-repeat.ts` skips sites where `hasSitePackage(siteRoot)` — model-authored chrome strings are judged by the rendered review, not `chrome.json`.
- `verify-rendered-review.ts`: `designedSiteIds`/site-merge read `site-design/manifest.json` (`hasSitePackage` + `parseSitePackage`) for `repairs_used`/`revision`; `mergeVarietyFindings`' `(repairs_used ?? 0) + 1 < DESIGN_REPAIR_ALLOWANCE` gate unchanged; acceptance write keeps the manifest-relative `acceptance` key but `design_hash = sitePackageHash(siteRoot)`; the `design-review-request.json` path/schema/`source: 'homepage-variety'` string stay unchanged; `requireProfileMeasured` gains a package branch expecting `{ heading_family, body_family }` from `packageDesignFamilies(siteRoot)`.
- `prepare-rendered-review.ts`: `designRevision` map reads package manifests; `unitFor`'s `pinned_modules` becomes `modules: {}` for package sites.
- `satellite-site-capture.ts` `stubDesignProfile` package branch: manifest `heading`/`body` role families via `packageDesignFamilies` — no spacing/radius keys, no profile pool read.
- `apply-review-repair.ts` compiles untouched; if its imports from `variant-assignment`/`profiles` modules are unchanged it needs no edits — do not rewire it.
- `package-audit.test.ts` green; `verify-rendered-review.test.ts` still green (frozen 1.8.7-table tests unchanged).

## 3. Read-first

- `plan.md` D10 + Implementation notes — leaf folder.
- `.claude/skills/_shared/libraries/site-design.ts` — `hasSitePackage`, `parseSitePackage`, `sitePackageHash`, `packageDesignFamilies` (unit 1 adds the last two/three; read the landed file).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `verifyFavicon` (~line 673), `FAVICON_ASSIGNMENT_SCHEMA` validation, `verifyIconLinks`, `inferSiteRootFromPayloadPath`.
- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — `checkChromeRepeat`, `siteChrome`.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `designedSiteIds`/`mergeSites`, `mergeVarietyFindings`, `requireProfileMeasured`, `expectedDesignProfile`, `writeJsonAtomic` + `DESIGN_REVIEW_REQUEST_SCHEMA`, acceptance write (search `homepageDesignHash`, `acceptance`).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `designRevision`, `unitFor`, `hasHomepageDesign` usage.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `stubDesignProfile`, `loadProfilePool`/`fontStack`/`homepageDesignFamilies` imports (~line 13).
- `.claude/skills/_shared/libraries/homepage-design.ts` — `DESIGN_REPAIR_ALLOWANCE`, `homepageDesignFamilies` (legacy path stays).
- `.claude/shared/favicon-marks/favicon-assignment.schema.json` (as unit 1 edited it) + `favicon-assign.ts` `commitPackageFavicon` record shape.
- `.claude/skills/test-audit-satellite-network/test/package-audit.test.ts` — the committed red test you must make green (its record literals are authoritative for the package record shape).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Prerequisite: unit 1 landed (`hasSitePackage`, `packageDesignFamilies`, `sitePackageHash` exports; `source:'package'` record schema; `commitPackageFavicon` shape `mark_id='pkg-'+svgSha16`, `mark_svg_path`, `svg_sha256`, `png_href:'/favicon.png'`, `png_sha256`, `png_size`). You own:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `verifyFavicon` package branch. Reuse the existing icon-link + mismatch-halt style; for package records replace the catalog `markId(shape,accent,letter)` recompute + `drawFaviconPng` redraw with: `record.mark_id === 'pkg-' + svgSha.slice(0,16)`, `record.svg_sha256` vs the mark file bytes, `record.png_sha256`/`png_size` vs `dist/<png_href>` bytes.
- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — import `hasSitePackage` and skip package sites in `checkChromeRepeat` before `siteChrome` reads.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the D10 rewires; keep `homepageDesign*` imports working for the frozen/legacy path; `design_hash` for package sites = `sitePackageHash`; the `home.html`/`home.css` existence gate becomes "package manifest exists" for package sites.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `designRevision` + `unitFor` package branches.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `stubDesignProfile` package branch.

Interface contracts (unit 1 landed): `hasSitePackage(siteRoot): boolean`, `parseSitePackage(packageDir): SitePackage` (manifest_version 2, `repairs_used`, `revision`, `acceptance`), `sitePackageHash(siteRoot): Promise<string>`, `packageDesignFamilies(siteRoot): {heading_family, body_family} | null`, package record fields above.

## 5. Do-not, reasons and exceptions

- Do NOT change the `design-review-request.json` schema, `source` string, or file path — producer reads it downstream.
- Do NOT rewire `apply-review-repair.ts` or delete its imports — legacy compile-compat is the contract (design line 60); a package site in an assignment repair is a recorded limitation, not a rewrite.
- Do NOT edit `page-measure.mjs`, `capture` scripts, `fixture-ctx.ts`, `record-expectations.ts`, `run-fixture-network.ts`, freeze files, or any test file (except fixing your own typos — the committed red tests stay byte-identical; if one stays red after your work is correct, return a mismatch).
- Do NOT let the package branch drift `PayloadFavicon` shape — `{mark_id, linked_href, linked_sha256}` stays.
- Do NOT run criterion tests owned by other units or `akrogon verify`.

## 6. Ordered steps

Advisory: ~5 files, ~30 turns.

1. `audit-core.ts` `verifyFavicon` package branch — run `bun test ./.claude/skills/test-audit-satellite-network/test/package-audit.test.ts` first case.
2. `chrome-repeat.ts` skip — second test case.
3. `verify-rendered-review.ts` rewires — keep `verify-rendered-review.test.ts` green.
4. `prepare-rendered-review.ts` + `satellite-site-capture.ts` branches.
5. `bun test` the files in §7 and `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json`.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/test-audit-satellite-network/test/package-audit.test.ts`
- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `bun test ./.claude/skills/test-audit-satellite-network/test/` (broad — whatever else lives there must stay green)
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` (run `bun install` first if needed)

## 8. Done-when, evidence and report

§7 green; package-sourced favicon record verifies, drifted record mismatches; package sites skipped in chrome-repeat; verify/prep/capture read package manifests. Commit on branch `renderer-package-cutover`; commits touching an existing `src/test-files.ts`-matched test file carry `Test-Change:` trailers — none expected.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
