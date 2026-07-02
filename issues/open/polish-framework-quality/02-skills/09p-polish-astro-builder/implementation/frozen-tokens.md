# Frozen Tokens — polish-astro-builder

Stage-0 freeze map. Every token below must be byte-identical after this leaf's work. Captured 2026-07-02 from worktree `issues/worktrees/polish-astro-builder` at branch point `39a9d579`.

## Registry snapshot (`verification-gates.json` — file is byte-frozen)

All 11 gates carry `id`, `phases`, `blocking`, `script`, `args`, `description`, `timeout_ms`. Correction to the synthesis-time plan note: the live registry DOES carry a `timeout_ms` field per gate (Codex's implementation position was right; recorded in plan `## Doc/Code Tensions`).

| id | script | args | timeout_ms |
|---|---|---|---|
| default-404 | scripts/verify-404.js | `${project_path}` | 15000 |
| composition-coverage | scripts/verify-composition-coverage.js | `--project-path ${project_path} --composition-maps-path ${composition_maps_path}` | 15000 |
| data-granularity | scripts/verify-astro-data-granularity.js | `${project_path} --max-json-kb 200` | 15000 |
| architecture-compliance | scripts/verify-astro-architecture.js | `${project_path} --composition-maps-path ${composition_maps_path} --component-library-path ${component_library_path} --strict` | 30000 |
| markdown-leak-dist | scripts/verify-markdown-leak.js | `${project_path}` | 30000 |
| h1-meta-content | scripts/verify-h1-meta-content.js | `${project_path}` | 15000 |
| sitemap-shape | scripts/verify-sitemap.js | `${project_path}` | 15000 |
| archetype-intent | scripts/verify-archetype-intent.js | `${project_path} --indexability-intent-path .indexability-intent.json` | 15000 |
| consent-lifecycle | scripts/verify-consent-lifecycle.js | `${project_path} --analytics-config-path ${analytics_config_path}` | 15000 |
| analytics-id-presence | scripts/verify-analytics-id.js | `${project_path} --analytics-config-path ${analytics_config_path}` | 15000 |
| schema-conformance | scripts/verify-schema-conformance.js | `${project_path} --schema-recommendations-path ${schema_recommendations_path}` | 15000 |

All gates `"phases": ["development"]`, `"blocking": true`.

## Entrypoint exports (frozen shape)

- `verify-astro-architecture.js` line-final: `module.exports = { checkHeadSlotCarrier, checkInlineUrlSynthesis };` — consumed via `require('./verify-astro-architecture.js')` by `verify-route-source-fixtures.js:4`.
- `verify-composition-coverage.js`: no exports; invoked only as a subprocess (`spawnSync(process.execPath, ...)`) by the four composition fixture runners and the gate runner. `main()` is called unconditionally at module load (line-final `main();`) — this must stay true.

## Tier 1 — byte-exact stdout

- `scripts/fixtures/canonical-data-source/*/expected.txt` — the canonical-data-source fixture runner diffs verifier stdout byte-for-byte.
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` and `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` — legacy library-injection prompt snapshots asserted by `.claude/hooks/tests/test-library-injection.ts`; the dev-build-astro snapshot was intentionally refreshed during C-fix to match the polished prose.
- Parity-harness before-image (all 13 lanes' stdout+stderr+exit): session scratchpad `baseline/` (implementation evidence, non-committed). Lanes: canonical-data-sources, section-required-fields, n1-content-source, image-prop-wiring, route-source, analytics-id-gate, schema-conformance, sitemap-shape, nonindexable-archetypes, arch-self-test-markdown, arch-self-test-head-slot, arch-usage-noargs (exit 1), composition-usage-noargs (exit 2, stderr usage line).
- `kit/` template identities: `git hash-object` of all 22 kit files captured in `baseline/kit-hashes.txt`; kit templates are byte-frozen (comments included).

## Tier 2 — assertion-matched strings (fixture runners grep these)

Frozen diagnostic/HALT codes (all occurrences in scripts and prose):

`SECTION_FIELD_EMPTY`, `IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_ASSET_MISSING`, `IMAGE_PROP_UNSAFE_PATH`, `IMAGE_PROP_COMPONENT_NOT_FOUND`, `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH`, `UNVERIFIABLE_IMAGE_PROP_WIRING`, `N1_SOURCE_UNRESOLVED`, `N1_SOURCE_DUPLICATE_BODY`, `N1_SOURCE_CARDINALITY_MISMATCH`, `N1_SOURCE_MANIFEST_KEY_OVERRIDE`, `UNVERIFIABLE_TS_BINDING`, `UNVERIFIABLE_RENDER_COVERAGE`, `COMPOSITION_CONTRACT`, `COMPOSITION_IGNORED`, `INLINE_URL_SYNTHESIS`, `LAYOUT_HEADSLOT_MISSING`, `MISSING_PLUGIN_DEPENDENCY`, `META_H1_EMPTY`, `META_H1_DUPLICATE`, `CANONICAL_DATASET_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, `SITEMAP_MISSING`, `SITEMAP_MALFORMED`, `SITEMAP_UNNECESSARILY_SPLIT`, `SITEMAP_EMPTY_URLSET`, `SITEMAP_EMPTY_INDEX`, `SITEMAP_DUPLICATE_LOC`, `SITEMAP_RELATIVE_LOC`, `SITEMAP_MIXED_HOST_LOC`, `SITEMAP_NOINDEX_LISTED`, `SITEMAP_MISSING_ROUTE`, `SCHEMA_MISSING_ENTITY`, `SCHEMA_MISSING_ID`, `SCHEMA_DANGLING_ID`, `SCHEMA_DOUBLE_JSONLD`, `SCHEMA_JSONLD_PARSE`, `SCHEMA_RESIDUAL_TOKEN`, `SCHEMA_WRONG_SCOPE`, `SCHEMA_SPEC_UNCONSUMED`, `INDEXABILITY_INTENT_MALFORMED`, `INDEXABILITY_INTENT_SCHEMA_MISMATCH`, `INDEXABILITY_INTENT_ROUTE_NOT_BUILT`, `CONSENT_LIFECYCLE_OPEN`, `CONSENT_LIFECYCLE_FAILED`, `CONSENT_DEFAULT_MISMATCH`, `CONSENT_DEFAULT_MISSING`, `CONSENT_DEFAULT_OVERGRANT`, `CONSENT_AD_SIGNAL_OVERGRANT`, `CONSENT_ANALYTICS_GRANT_MISSING`, `CONSENT_CONFIG_NOT_FOUND`, `CONSENT_MISSING_CONFIG`, `ANALYTICS_ID_MISSING_CONFIG`, `ANALYTICS_ID_CONFIG_NOT_FOUND`, `ANALYTICS_ID_MISSING_OUTPUT`, `ANALYTICS_ID_INVALID`, `ANALYTICS_ID_PLACEHOLDER`, `ANALYTICS_ID_WRONG_PROVIDER`, `ANALYTICS_ID_FAILED`, `ANALYTICS_ID_RULES_SOURCE_DRIFT`

Also frozen: every check number and verdict/message string in both giant verifiers (`--- Check N: ... ---` headers, `[PASS]`/`[FAIL]`/`[WARN]` lines and their message text), the architecture summary block, the composition report section headers, and both no-arg usage strings with their exit codes (architecture: exit 1; composition: usage on stderr, exit 2).

## Tier 3 — prose-cited contract sentences

Prose files that cite frozen codes (grep-diff these after every prose edit):

- `kit/contracts.md` (§C canonical dataSource contract sentences; `SECTION_FIELD_EMPTY`; `IMAGE_PROP_*`)
- `subroutines/phases/content-extraction.md`
- `subroutines/phases/image-prop-wiring.md`
- `subroutines/phases/verification-gates.md`
- `subroutines/phases/whole-skill-default.md`

Grep-diff command (run per edited prose file, compare before/after counts and lines):
`grep -nE "SECTION_FIELD_EMPTY|IMAGE_PROP_|N1_SOURCE_|UNVERIFIABLE_|COMPOSITION_IGNORED|COMPOSITION_CONTRACT|LAYOUT_HEADSLOT_MISSING|INLINE_URL_SYNTHESIS|MISSING_PLUGIN_DEPENDENCY|META_H1_|CANONICAL_|HALT" <file>`

## Baseline (pre-edit, all green)

- `bun run hooks:verify` — exit 0, 30.9s.
- `bun run framework:verify` — exit 0 (full umbrella).
- Fixture-lane runtimes (node, worktree): canonical-data-sources 1188ms, section-required-fields 1876ms, n1-content-source 1159ms, image-prop-wiring 2036ms, route-source 58ms, analytics-id-gate 70ms, schema-conformance 91ms, sitemap-shape 85ms, nonindexable-archetypes 56ms, arch-self-test-markdown 57ms, arch-self-test-head-slot 54ms.

## Live inventory (Stage-0 re-derivation)

24 `scripts/` files, 7,832 lines total. `verify-astro-architecture.js` 2,661 lines (25 checks + 2 self-test lanes + 2 exports); `verify-composition-coverage.js` 1,794 lines (no exports, `main()` at load, module-level `loadSectionRequiredFields(repoRoot)` side effect reading `_shared/schemas/section-shape-contract.ts` — leaf-05 coupling pin, `verify-composition-coverage.js:87`).

Leaf-05 re-run trigger: if `polish-shared-skills` (already D-merge at stage 0) or any change to `_shared/schemas/section-shape-contract.ts` lands mid-flight, re-run the four composition fixture lanes plus `hooks:verify`.
