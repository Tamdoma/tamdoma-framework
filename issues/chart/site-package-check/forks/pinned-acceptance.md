# Pinned acceptance

## Question

1. Where does the save check learn the renderer version? 1a (rec) `resolveRendererVersion` with the network's `00-network/renderer-upgrade.json`, then the build record, then `RENDERER_VERSION`; 1b a caller flag.
2. What does it do with it? 2a fail any pin below the live version; 2b replace the live checks with the pinned bundle's full render; 2c (rec) keep every live check and add the pinned bundle's own acceptance by running its `prepare` mode on a scratch copy of the site; 2d a version-keyed rule table.
3. Also move the stale pin automatically? 3a (rec) no; 3b repin on save.

### Carries

Signposts (forks/signposts.md, Taken): 2a reading layer, 4a structured records (the pin) decide and a fix never widens what passes, 5a frozen bundles never edited and no client `.spec`. Intake #546.

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `check-site-design.ts` runs live `validateSitePackage`, live `CONTACT_FIELD_PROFILES`, live render checks and resolves no version; the build runs the frozen pinned bundle (1.12.0 `checkContactForm` requires name/email/message). better-than-training, 2026-11-04.
- (B,C) `resolveRendererVersion` (render-sites.ts) is the build's resolver; `check-chrome-set.ts` and `verify-network.ts` already read the network upgrade file.
- (C, rebuttal) In frozen 1.12.0, `renderSitePackage` runs `validateSitePackage`, `parseSitePackage` and `checkPackageRender` before its first write; `prepare` then writes only `05-design-system/tokens.yaml` and `06-images/preview`; `loadSiteInputs` reads only inside the site root (persona, sitemap, pages, schema, link plan, chrome, package). Writes use `writeFileSync` (truncate in place), so a hardlink copy would overwrite real files. `06-images` and `07-build` are not read.
- (B F3) `prepare` covers the frozen package validator and render check, not the 404 page or live page emitter checks; full render needs seed, site URL, photos and favicon inputs the save check lacks (C).
- (B F4) An equal version string does not prove the live source equals its frozen bundle.
- (B F1) Keeping live checks also refuses some packages their own frozen renderer accepts (1.12.0 allows extra fields; live enforces the drawn profile). (B F2) Only profiles missing one of name/email/message (the reported `service` profile) have no form that passes both.
- (C) `stagePersonasFor` (frozen-bundle-inputs.ts) must run on the scratch root with the pinned version dir; `versionDirFor` halts RENDERER_RUNTIME_UNTESTED on an untested Bun.
- (C) photo-gate.ts prepares package sites through live `prepareSiteDist`: same class, different tool, recorded only.
- No external operation; B ran `frozen-contact-package.test.ts` (2 pass, Bun 1.4.4) proving the bundle-execution seam.

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Reason: one resolver shared with the build (systems thinking); a flag moves the bug to the caller. Rejected 1b.
- 2c. The save check keeps every live check and also runs the resolved renderer's frozen bundle in `prepare` mode on a byte copy of the site root (excluding `06-images` and `07-build`, never hardlinks), with `stagePersonasFor` applied to the copy, and fails with the bundle's SITE_PACKAGE_* (or other halt) message naming the version and where it came from (upgrade file, build record or default). It runs for every resolved version, including the current one (B F4). Resolution failures (malformed upgrade file, version below `PACKAGE_MIN_RENDERER`, untested runtime) print a violation line naming version and source, never fall back to live rules. The real site root is never written. Decided by signpost 4a: the pin decides acceptance and nothing that passes today starts passing. Accepted cost (B F1, F2): on old pins some packages their own renderer would accept are still refused by live rules, and for profiles missing name, email or message no form passes both, so the check reports the pin conflict at save time and repinning stays the operator's step. Rejected 2a (every older pin red at each freeze, forcing full rebuilds), 2b (needs build inputs the save check lacks and drops live-only rules, widening what passes), 2d (decays every freeze). B's standing preference: full render for 404 coverage; recorded, not taken.
- 3a. Reason: removing over adding; auto-repin changes what network-build renders and belongs to the design round. Rejected 3b.

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04:
- Resolution failures print the source path and the failure, with the version when available, otherwise "unresolved" (B F1).
- A resolved version below `PACKAGE_MIN_RENDERER` from any source (upgrade file or build record) prints SITE_PACKAGE_VERSION_UNSUPPORTED naming version and source before any bundle runs, the same gate network-build applies; the resolver stays unchanged (B F2, C 1).
- No prepare runner exists today: `runFrozenBundle` sends no `mode` and needs site URL and seed. One exported prepare runner (request `mode: "prepare"`, the same stderr halt parsing) is added to render-sites.ts; photo-gate.ts stays unchanged (C 2).
- Precondition named: running the current version's bundle means `renderers/<RENDERER_VERSION>/` must exist with the running Bun in its runtimes; a version bump and its freeze land together (C 3).
- Measurement by C (2026-11-04, scratch copy of the fixture homepage-chain site-1): 1.12.0 prepare halts `SITE_PACKAGE_CONTACT_FORM ... missing field name` in 37 ms; 1.15.0 prepare passes in 54 ms; no bundle 1.12.0-1.15.0 contains a `00-network` path.
