# Website-checkers: Slot B leaf review

Review date: 2026-10-29. Evidence below is inspected live source and the supplied drafts. Only disagreements and concrete contract gaps are listed. No source or draft was changed, and no tests were run for this review.

## LR1. Root-route-spelling and consent-script-execution contain prohibited test-file criteria

`root-route-spelling/brief.md` criterion 3 is “The existing test-verify/test/site-capture.test.ts cases keep passing.” `consent-script-execution/brief.md` criterion 3 similarly requires named EmDash test files to pass. These are test-file requirements rather than observable behavior. `composition-page-map` criterion 4 also defines its outcome through an unspecified set of existing hook-test findings rather than the preserved properties.

Evidence: chart `assets/shapes.md`, Leaf files and Preflight and validation, explicitly refuses done-criteria naming test files/assertions/counts and requires observable outcomes within ownership. This is a contract audit failure even if those suites would pass.

Required change: express the preserved behavior in each brief and retain the concrete test paths as proof instructions in its design. For root-route-spelling, criteria 1–2 already name the essential reader behavior. For the consent leaf, name preserved dist/base-URL/noop/provider behavior. For composition, distinguish actual retained regressions from expectations that the new identity rule deliberately replaces.

## LR2. Footer-action-entry cannot refuse every desktop action while leaving its validator unchanged

The footer brief's criterion 2 requires a desktop item carrying an action to be refused. Its design says desktop items keep `invalidLink` unchanged. Live `invalidLink` only checks the object, label and string href. A desktop item such as `{type: "link", label: "Settings", href: "/privacy/", action: "consent-open"}` currently passes. `invalidNavigationItem` does not reject the extra action property either.

Evidence: `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js`, `invalidLink` and `invalidNavigationItem`.

Required change: explicitly own rejection of action-bearing desktop entries while retaining their existing valid link shapes. Clarify whether the refusal covers nested dropdown/category links as well as top-level items. A negative containing only `href: null` would pass the test for the old href-type reason and would not prove the stated boundary.

## LR3. Composition-page-map assumes exclusive template ownership of a route file

The correction/design defines any entry on a template's route source whose `unit_id` is outside that template's `pages[]` as stale. That also rejects another legitimate template family's member when both families use the same `[hub]/[slug].astro` dispatcher. The new `unit_id` associates a route with a writer unit. It does not establish exclusive ownership of a source file by one template composition.

Evidence: `.claude/skills/_shared/scripts/family-membership.ts`, `resolveFamilies`, establishes unit membership but no source-file exclusivity. Composition contracts, Required Fields (template-level), define the per-family member IDs. Page-map bindings carry route, unit ID and sources, but the proposed schema supplies no per-entry template-composition identity. The draft's criterion 1 explicitly supports a shared dynamic route shape without stating a one-family restriction.

Required binding decision: either support multiple declared families using one route source and define stale membership relative to their authoritative assignments, or explicitly limit a source to one template family and justify the new restriction. Do not classify another family's declared member as stale by source-file equality alone.

## LR4. Composition-page-map changes the stale-file regression it promises to preserve

The current reader-consistency coverage test fails on a leftover data file that has no emitted member page. It then deletes only that file and expects coverage to pass. The proposed stale rule observes page-map entries, not unbound leftover files. Adding a stale entry to the map changes the case, and deleting only the data file leaves that stale entry behind.

Evidence: `.claude/hooks/tests/reader-consistency.test.ts`, test `coverage boundary: pages[] scope rejects the stale member file, then passes on exactly M`. It invokes coverage, removes `src/data/service/<STALE_FILE>`, and invokes coverage again. `verify-composition-coverage.js` currently discovers JSON/TS files under the family directory and reports nonmembers. The draft's criterion 4 and architecture promise unchanged findings while removing that discovery rule.

Required change: decide whether an unbound leftover data file remains a defect under the new contract. If it does, name the authoritative way to discover and classify it. If it does not, identify this outdated expectation and replace it with the new bound-membership regression, with the reason required by standing design. “Only add page-map entries; expectations unchanged” cannot deliver both semantics.

## LR5. Composition-page-map must migrate binding inputs, not just map outputs

Several named consumers run the new kit writer before invoking any checker. Their copied `.page-bindings.json` files currently lack `unit_id`. Adding a generated `.page-map.json` will not prevent the writer from rejecting those inputs as `PAGE_MAP_BINDINGS_INVALID`.

Evidence: `.claude/hooks/tests/writer-proof.test.ts`, `proofBuild`, copies `RENDER_SCAFFOLD` and invokes `PAGE_MAP_WRITER`. `.claude/hooks/tests/composition-spine.test.ts`, `spineBuild`, does the same with `STAGE11_SCAFFOLD`. `dev-build-astro/test/mpa-navigation/.page-bindings.json` also lacks the new field and is consumed by its build hook. The draft currently describes these migrations as adding page-map entries.

The design also assigns status-binding production to `scripts/generate-status-pages.mjs`, but live `generateStatusPages` only reads existing bindings through `loadBindings`; it writes page/data files and returns a report. It does not write `.page-bindings.json`. Finalize step 11 is the existing binding collector.

Required change: name migration of the input binding fixtures/scaffolds and the installed writer copy where needed. Clarify whether status `unit_id: null` is added by the finalizer collector, by returned generator metadata, or by a newly introduced generator write. Do not leave two implicit writers for the binding file.

## LR6. Composition-page-map's offer-root promise has no automatic gate binding

The design adds `--component-root` to architecture and says offer builds pass `src/offers/<slug>/components`, while explicitly leaving `verification-gates.json` unchanged. Neither the architecture gate nor the coverage gate currently passes `--component-root`. Their defaults point to `<project>/src/components`, so that automatic invocation cannot resolve an offer-only matched component through the promised root.

Evidence: `dev-build-astro/verification-gates.json`, `architecture-compliance` and `composition-coverage` argument arrays; `verify-composition-coverage.js`, `componentRoot` initialization; `_shared/libraries/component-loader/index.js`, `componentFileFor`; page-assembly, Offer-Scoped Paths, requires components under `src/offers/<slug>/components`.

Required binding decision: name the caller that supplies the offer root, or own the necessary gate/input propagation. If offer handling is excluded, remove the promise rather than leaving “offer builds pass” without a producer. An additional CLI flag alone does not wire an automatic gate.

## LR7. Consent-script-execution's EmDash fixture needs loader deferral, not an accept-marker check

The design leaves an open question about whether `fixture-simple-banner` carries `[data-consent-accept]`. It does. The actual incompatibility is that its layout injects GTM immediately, before that button is clicked. The new pre-grant check must reject this fixture even though its configured mode is `simple_banner` with `default: denied`.

Evidence: `.claude/skills/dev-build-emdash/test/fixture-simple-banner/src/layouts/BaseLayout.astro` contains the accept marker, an immediate GTM bootstrap script and a direct `/gtm.js?id=GTM-BANN01` script. Its `inputs/analytics-config.yaml` declares deny-first consent. The accept handler updates consent and persistence but does not own those initial loader requests. The draft's Changed preconditions section names this fixture yet only proposes checking the marker. Its Owned surfaces omit the layout and generated fixture dist.

Required change: decide whether this fixture should be repaired into a genuinely deferred-loader site or retained as a deliberate preload-negative. Name the corresponding fixture/layout/build-output ownership and dependent expectations. The two named base-URL/dist-binding tests do not exercise the banner's real loader timing, so their green result cannot resolve this incompatibility.

