# Merged map: site-package-check (#546)

Sources: A's reading, slots/map-B.md, slots/map-C.md, 2026-11-04.

## Today (A,B,C)

`check-site-design.ts` imports live `validateSitePackage`, live `CONTACT_FIELD_PROFILES`, live `checkPackageRender` and `checkPackagePagesRender`; it resolves no renderer version. network-build runs the frozen pinned bundle, whose own validator (1.12.0 `checkContactForm`: fixed name/email/message) refuses the package. Frozen bundles expose a CLI with `prepare` and render modes, no validation export (B E5, A). (C) The pin was written by design-prep as `to_version: RENDERER_VERSION` at prep time and never moved when 1.13.0 shipped profiles.

## Q1. Where does the save check learn the version? (B,C agree)

Reuse `resolveRendererVersion` (render-sites.ts) with the network's `00-network/renderer-upgrade.json` (site_ids membership), then the build record, then `RENDERER_VERSION`, as `check-chrome-set.ts` and `verify-network.ts` already do. A new flag only moves the bug to the caller (C). Malformed records or unsupported versions print a violation naming version and source, never fall through to live rules (B,C).

## Q2. What does it do with the version?

- O2a name the mismatch: any pin below live `RENDERER_VERSION` fails with SITE_PACKAGE_RENDERER_PIN (C pick). Break later: every older-pinned network's save check goes red at each renderer freeze, even when its package is compatible, and the only way out is a repin plus full rebuild (#546's workaround cost) (B, A).
- O2b run the untouched pinned bundle on a scratch copy of the site and take its verdict; feed its HTML to the rendered checks; stop running the live validator and live render checks as a gate (B pick, full render incl. 404). Cost: scratch copy, subprocess, asset render; separates design-intent checks from renderer acceptance.
- O2c version-keyed rule table in the live library (B,C reject: decays every freeze).
- (A) O2d keep every live check as today and add the pinned bundle's acceptance: when the resolved version differs from `RENDERER_VERSION`, run its `prepare` mode on a scratch copy (no writes to the real site; photo-free per B) and fail with its SITE_PACKAGE_* error naming the pinned version and source. Nothing that passes today starts passing (signpost 4a). On a pin below 1.13.0 with a profile-drawn sitemap no form passes both (C's "no passable form"); the check then says so at save time instead of at build, and repin stays the operator's step.

## Q3. Close the stale-pin cause too? (C)

C: no, only the save check; auto-repin on save widens into the design round. B: not raised.

## Pitfalls (B,C)

Scratch execution must not touch real dist, tokens, previews, build records or ledger (B Q3; C on prepare side effects). Reuse `stagePersonasFor` for persona adaptation (B). `resolveRendererVersion` throws for pins below `PACKAGE_MIN_RENDERER`; map to a violation line (C). Fixtures: check-site-design.test.ts sites have no build record; a pin fixture must not leak into package-output-signatures sig-c3 (C). photo-gate.ts prepares package sites through live `prepareSiteDist` too: same class, recorded only (C). No external operation (B,C).

## Where slots differ

Q2: C names the mismatch; B replaces live acceptance with the pinned bundle's full render; A proposes live checks plus pinned `prepare` acceptance.
