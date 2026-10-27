# U1 — capture manifest binds the site-design package hash (plan D1)

## 1. Goal

`captureSite` writes `site_package_hash` into `08-review/capture/manifest.json` so a declared package-file change invalidates captures and peer pairs. The stub's `design_profile` block dies with profile review. Plan decision D1 in the leaf's `plan.md`.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/satellite-site-capture.ts` writes `site_package_hash` (a sha256 hex of `sitePackageHash(siteRoot)` from `./site-design`) beside `build_record_hash`/`dist_tree_hash` in the manifest object, and adds it to the inline write schema as an optional `{type:'string', pattern:'^[0-9a-f]{64}$'}` property. Only computed for sites where `hasSitePackage(siteRoot)` is true; pooled sites emit no key.
2. `CAPTURE_SCHEMA_VERSION` stays `'1.0.0'`.
3. `stubDesignProfile` and `stubMeasuredJson`'s `design_profile` key are deleted; imports `homepageDesignFamilies`, `packageDesignFamilies`, `fontStack` are removed. `loadProfilePool` and `fontStack` stay ONLY if `expectedAssignmentProfile` still needs them — check: `expectedAssignmentProfile` uses `loadProfilePool` + `fontStack`, both stay.
4. `satellite-site-capture.test.ts` is updated to whatever its current assertions need after the `design_profile` removal — read it first; the only test edit allowed is removing assertions that reference `design_profile`/`stubDesignProfile` and adding a case asserting `site_package_hash` lands for a packaged site and is absent for a pooled one. If the file has no profile assertions, leave it untouched apart from the new case.
5. No other file changes.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (whole file)
- `.claude/skills/_shared/libraries/site-design.ts` (`hasSitePackage`, `sitePackageHash`, `SITE_PACKAGE_DIR`)
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- `ponytail.md` in this skill folder

Pattern to copy: `sha256File(buildRecordPath(siteRoot))` usage in `captureSite`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/libraries/satellite-site-capture.ts`, `.claude/skills/_shared/libraries/satellite-site-capture.test.ts`.
- Interfaces consumed (unchanged): `hasSitePackage(siteRoot): boolean`, `sitePackageHash(siteRoot): Promise<string>` — both already exported from `./site-design`.
- Lands first (W1): nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `page-measure.mjs` (unowned; live captures keep emitting `design_profile`, it is ignored downstream).
- Do not change `capturePageSet`, `stateCaptureJobs`, capture widths, or the `CaptureState` union — the capture set itself is already complete (every sitemap kind + menu-open + headers); only the manifest hash binding changes.
- Do not add fields beyond `site_package_hash`.
- Do not edit or write tests other than criterion 4 above; a planned test that is wrong or red for another reason returns a mismatch.
- Restated: a mismatch returns to A with evidence rather than changing scope; the exception is a revised brief.

## 6. Ordered steps

1. Read `satellite-site-capture.ts` fully; find `captureSite`'s manifest literal and write schema (≈line 600).
2. Add `site_package_hash: hasSitePackage(siteRoot) ? await sitePackageHash(siteRoot) : undefined` — check how the file handles optional manifest keys; simplest is a conditional spread `...(hasSitePackage(siteRoot) ? { site_package_hash: await sitePackageHash(siteRoot) } : {})`. Schema `additionalProperties` is absent from the inline schema, so an optional property key is enough.
3. Delete `stubDesignProfile`, the `design_profile:` line in `stubMeasuredJson`, and the now-dead imports (`homepageDesignFamilies`, `packageDesignFamilies`; `fontStack`/`loadProfilePool` only if `expectedAssignmentProfile` doesn't use them — grep first).
4. Check `satellite-site-capture.test.ts` for `design_profile` references; remove those assertions and add the package-hash case if cheap (a packaged site staged with a minimal `05-design-system/site-design/manifest.json` + a stub capture, asserting the manifest's `site_package_hash` equals `await sitePackageHash(root)`).
5. Run the test file; run `bun run skills:typecheck` if the workspace exposes it, else `bunx tsc --noEmit` on the file is NOT required — `bun test` covers it.

Advisory size: 2 files, under 16 turns.

## 7. Commands

- `bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`

## 8. Done-when, evidence and report

Manifests written by `captureSite` carry `site_package_hash` for packaged sites, no `design_profile` in stub output, capture tests green, commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
