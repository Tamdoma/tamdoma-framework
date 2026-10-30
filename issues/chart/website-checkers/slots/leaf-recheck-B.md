# Website-checkers: Slot B focused recheck of Correction 2

Reviewed 2026-10-29 against Correction 2, the revised drafts and the live functions cited below. Resolved findings are omitted. No source/draft edits or runtime measurements were made.

## RC1. New filename-only import matching can certify the wrong component

Correction 2 and composition-page-map's architecture now match an import when its filename equals the mapped `astroComponent` filename. That is weaker than the declared component identity. A map entry can resolve to `src/components/sections/SectionHero.astro`, while the page imports `src/components/legacy/SectionHero.astro` under the expected local alias. The proposed comparison accepts it even though the page never imports the mapped file. Both files can exist and satisfy the filename convention.

Evidence: `_shared/libraries/component-loader/index.js`, `componentFileFor`, preserves the entire `astroComponent` path under the bound root. Component contracts, Naming Convention, specify filenames but do not guarantee that every file anywhere in the project with that basename is interchangeable. `composition-spine.test.ts` already covers category-relative mapped paths.

Required correction: retain source identity when associating the import with the mapped component. Resolve the import to the mapped file, or explicitly refuse an association that cannot be proven. Do not silently treat a basename match as proof. Include a wrong-source/same-basename deliberate break in the existing missing/wrong-component outcome.

## RC2. The revised stale-member rule leaves its CUSTOM exemption undefined

The new rule says the entry's `unit_id` must be in no template `pages[]` and “match no custom composition.” Template matching has an explicit field. CUSTOM matching does not: a composition's required identity field is the route-valued `page`, not `unit_id`.

An implementer must choose whether this exemption compares the binding route to `composition.page`, compares `unit_id` to a custom membership ID, or compares it to the composition filename. Those are different joins. The design currently specifies none of them.

Evidence: `design-create-compositions/kit/contracts.md`, Required Fields (page-level), declares `page`, `pageType`, title and sections. `_shared/scripts/family-membership.ts`, `loadCompositions` and `resolveFamilies`, separately define a custom membership ID using `slug`/the composition filename. The revised resolver does not name that membership rule or an alternative normalized-route join.

Required correction: name the CUSTOM exemption's exact association and source. Keep it distinct from the already-specified `composition.page` → page-map route lookup so the implementer does not invent a second identity convention.

## RC3. The consent brief calls an existing noop a refusal

Consent-script-execution criterion 3 says “missing-config-path refusal” behaves as today. Today an explicitly supplied nonexistent config path returns exit 0 and writes verdict `noop`. It is not a refusal. The design otherwise preserves existing noops, so the criterion should name that same outcome explicitly.

Evidence: `verify-script-execution.js`, `verifyScriptExecution`, the `!fs.existsSync(analyticsConfigPath)` branch finishes with verdict `noop` and exit 0. Its `selfTest` case `missing-config-path` expects exactly those results.

Required correction: preserve the missing-config-path noop in the brief. A nonzero refusal would be a separate behavior change and would contradict the stated preservation of today's verdicts.
