# Map C: site-package-check (#546)

Read 2026-11-04. Confirmed: check-site-design.ts resolves no renderer version. It imports the live validateSitePackage and live CONTACT_FIELD_PROFILES, so it judges the package by renderer 1.15.0 rules while the build runs the frozen 1.12.0 validator. Second cause, not in the intake: the pin itself is stale by design. design-prep writes `to_version: RENDERER_VERSION` at prep time, then #469 shipped profiles in 1.13.0 and the pin stayed 1.12.0 with no repin step. The operator's workaround (bump to 1.14.0) is what a design-prep rerun does.

## Forks

F1. Where the save check learns the version.
- 1a. Reuse resolveRendererVersion (render-sites.ts) with `dirname(siteRoot)/00-network/renderer-upgrade.json`, the same read check-chrome-set.ts, verify-network.ts and photo-gate.ts already do. Pick. Cost: one import, one file read; check-site-design already derives the network root this way for homepage-design-specs.
- 1b. New `--renderer <version>` flag. Rejected: the caller (site-design.md final gate) would have to know the pin, which is the bug moved one level up.

F2. What the save check does with the version once known.
- 2a. Name the mismatch: when the resolved version is below the live RENDERER_VERSION, print one SITE_PACKAGE_RENDERER_PIN violation (site pinned to X, save check validates against Y, repin or rebuild) and exit 1. Pick. Cost: ~10 lines plus one test. Reason: lock 5a (frozen bundles never edited) and the fact that a package written to the live design contract can never pass a 1.12.0 build anyway, so "validate against the pin" would only tell the designer to produce a form the live contract forbids. The honest answer is that the pin is behind the contract.
- 2b. Validate against the pinned rules by spawning `renderers/<pin>/render.js` in `mode: "prepare"` (frozen bundle already runs its own validateSitePackage there, then halts SITE_PACKAGE_INVALID). Rejected: prepare writes tokens.yaml and 06-images/preview as a side effect of a save check, and stagePersonasFor must wrap it; also a pass against the pin plus a fail against the live contract leaves no passable form on pins below 1.13.0 (intake "no form passes both").
- 2c. Build a version-keyed rule table in the live library. Rejected: duplicates frozen bundle behaviour, decays with every freeze.

F3. Whether to also close the stale-pin cause.
- 3a. Only the save check (F2 pick). The pin stays operator-moved by design-prep rerun or hand edit, as today. Pick for this chart. Cost: none extra.
- 3b. Make the site-design unit or design-prep repin to RENDERER_VERSION whenever a package is saved. Rejected here: widens into the design round and changes what network-build renders; a separate seed if wanted.

F4. Scope of the mismatch rule.
- 4a. Any pin below RENDERER_VERSION fails the check. Pick. Reason: rule drift is not contact-only; 1.15.0 added CLIENT_LINK, HEADER, PINNING, REACHABILITY, TEXT_REPEAT over 1.12.0, and profiles inside each frozen bundle freeze with it, so any older pin can disagree. Also the simplest rule.
- 4b. Fail only when the pin is below 1.13.0 (the profile boundary). Rejected: encodes one change as a constant that will be wrong at the next freeze.

## What each pick could break or invite

- 2a + 4a turns every older-pinned network's save check red the moment a renderer freezes, until the pin moves. That is the intended signal, but it makes design-prep rerun (or a pin edit) a required step after every freeze on networks with saved packages. Acceptable: the build would halt or diverge anyway.
- 2a reads renderer-upgrade.json and build-record.json from the save check. A site with neither resolves RENDERER_VERSION and passes, same as today; a malformed upgrade file throws from resolveRendererVersion as JSON parse, which should surface as a SITE_PACKAGE_SITEMAP-style failure line, not a stack.
- Not fixed by any pick: photo-gate.ts prepares package sites through the live prepareSiteDist with the resolved version only as a floor, so it validates package sites with live rules too. Same class, different tool. Name it as a seed, do not widen.

## Practitioner questions and pitfalls

- resolveRendererVersion throws SITE_PACKAGE_VERSION_UNSUPPORTED for a new site pinned below 1.12.0; the save check must map that to a printed violation line, consistent with its exit contract.
- design-prep imports resolveRendererVersion already, so the import from `_shared/scripts` into `dev-render-satellite/scripts` is an existing cross-skill pattern (check-site-design already imports site-package-render from there).
- Tests: check-site-design.test.ts stages a fixture site with no build record; the new test needs a `07-build/build-record.json` or an upgrade file under `<root>/00-network/`. package-output-signatures.test.ts sig-c3 asserts a clean package passes end to end, so a pin fixture must not leak into it.
- No external operation. No proof call needed.

## Evidence

- Better-than-training (inspected code, 2026-11-04): check-site-design.ts imports and `contactProfile`/`validateSitePackage` block; render-sites.ts resolveRendererVersion, RENDERER_VERSION 1.15.0, PACKAGE_MIN_RENDERER 1.12.0, runFrozenBundle, versionDirFor; render-bundle-entry.ts prepare mode; renderers/1.12.0/render.js checkContactForm with fixed CONTACT_FIELDS name/email/message, runPipeline; renderers/1.13.0 and 1.15.0 render.js checkContactForm by profile; rule-name diff 1.12.0 vs 1.15.0; design-prep.ts upgrade file block writing `to_version: RENDERER_VERSION`; check-chrome-set.ts and verify-network.ts upgrade reads; photo-gate.ts prepareSite and package-site prepareSiteDist call; site-design.md final gate; git log b5d8c67228 (freeze 1.13.0), 09e3977a40 (#469 profile check).
- Operator: intake observation and workaround (pin bumped to 1.14.0, rebuilt ten sites).
- Model-knowledge: none relied on.

## Fog

- Whether the lock "4a the pinned version decides" was meant for this chart as "validate against the pin" (F2 2b) rather than "name the mismatch" (2a). I read it as the pin being the source of truth for which version applies, which 2a honours. If the door reads it as 2b, the side-effect and no-passable-form problems above still stand.
- Whether the operator wants the pin to move automatically on package save (F3 3b). The intake says "not provided: which of the two".
