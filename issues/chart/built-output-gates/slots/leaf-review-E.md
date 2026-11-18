# Leaf review E: built-output-gates

Defects only, checked at `def6a2465a`, 2026-11-18.

built-link-orphans: none

schema-route-identity: none

pre-page-evidence: none

layer-import-check: the criteria have no proof surface inside the owned files. The leaf owns only `css-checks.js` "and its self-test cases", but Check 19 has no self-test cases at head: a grep for the check outside `verify-astro-architecture.js` finds only its import and call there (`:69`, `:1323`, practitioner), and the architecture self-tests (`test:sb-arch-selftests`, the leaf's readiness proof) live in that same file, which the design names as pre-page-evidence's. Proving criteria 1 to 3 means adding cases to a file this leaf does not own, or inventing a new test home the design never names.

bfcache-window-events: two defects.

1. Criterion 1 requires `kit/typed-header-template.astro` to bind `pagehide` on `window`, but the typed header binds no `pagehide` at all (only a `pageshow` at `:360`; grep for `pagehide` returns nothing, practitioner). As written the criterion can only pass by inventing a teardown handler no binding pick asks for. Taken F5 says use the `window` target in the typed header, which is its existing `pageshow` only.
2. A changed-state consumer is missing from Owned. The raster-gate fixture projects are the compliant base for full-CLI cases that assert `run.status === 0 && !run.output.includes('[FAIL]')` (`verify-astro-architecture.js`, source-checks self-test, run by `test:sb-arch-selftests`), and both fixture layouts carry the old lines (`scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro:11-12`, same in `offer-bound/`, practitioner). Under the new Check 23 ban the base is non-compliant, so those cases fail, and neither fixture is in this leaf's owned list nor is `test:sb-arch-source-checks` among its readiness proofs.

page-map-data-pairing: none

astro-fence-reader: none
