# Rebuttal C: site-package-check (#546)

Pick changed: O2d over my O2a. The O2a break B and A name is real and O2d avoids it by failing only when the pinned bundle actually refuses. Conditions below are what makes O2d hold against the code.

## O2d judged against renderers/1.12.0/render.js (read 2026-11-04)

1. Reads stay inside site_root. loadSiteInputs reads 01-persona/persona.json, 03-ia/sitemap.json, 04-content/pages, 02-schema/schema.json, 04-content/link-plan.json, 04-content/chrome.json, plus the package dir. No 00-network or ledger read, so a scratch copy of the site root alone is a complete input. Checked 1.12.0 only; the handoff should assert the same for every bundle at or above PACKAGE_MIN_RENDERER before relying on it.
2. Validation precedes every write. renderSitePackage runs validateSitePackage, parseSitePackage and checkPackageRender, halting SITE_PACKAGE_INVALID or SITE_PACKAGE_RENDER, before the first write (05-design-system/tokens.yaml). Then prepare writes tokens.yaml and 06-images/preview only, and can halt TOKEN_VERIFY_FAILED, BODY_H1_PRESENT and per-page SITE_PACKAGE_RENDER from renderPackagePage. That is the whole pinned package acceptance; it covers every rule that differs between versions because it is the pinned rule set itself.
3. Not covered by prepare: photo rules (prepare passes photos []), favicon commit, and the audit legs. None are package rules; the save check never claimed them.
4. Hazard: the bundle writes with plain writeFileSync, which truncates in place. A hardlink copy (cp -al) would overwrite the real tokens.yaml. The scratch must be a byte copy. It can skip 06-images and 07-build: the bundle reads neither and prepare recreates preview.
5. stagePersonasFor (_shared/libraries/frozen-bundle-inputs.ts) must run on the scratch root with the pinned version dir, or old bundles halt on about_title and the check reports a persona error instead of a package verdict. versionDirFor also halts RENDERER_RUNTIME_UNTESTED on an untested Bun; map it to a violation line like the other resolution failures.

## Disagreement with O2b (B)

Full render needs seed, site_url, photos.json and favicon inputs the save check does not hold, and replacing the live gate lets a package that fails live-only rules (CLIENT_LINK, HEADER, PINNING, REACHABILITY, TEXT_REPEAT, all absent in 1.12.0) pass on an old pin. That is the direction signpost 4a forbids. Prepare mode plus the live checks (O2d) gives the pinned verdict without either cost.

## What would move me back to O2a

A bundle at or above 1.12.0 that reads outside site_root, or a scratch copy cost the operator rejects after excluding 06-images and 07-build.
