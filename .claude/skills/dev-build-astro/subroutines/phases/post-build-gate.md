---
name: phases/post-build-gate
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Post-execution verification gate. Runs architecture, data-granularity,
  content-safety, composition-compliance, and completeness checks before
  the skill reports completion; also carries hook-enforced gate docs and
  the gate failure-recovery table.
inputs:
  optional:
  - key: project_path
    type: path
    description: "Astro project path."
  - key: schema_recommendations_path
    type: path
    description: "Path to seo-planning schema-recommendations.md (authoritative source for structured-data recommendations when supplied)"
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where the Astro project was built under the active workspace artifact root"
  - key: project_name
    type: string
    description: "Project identifier (from blueprint)"
  - key: mockup_path
    type: path
    description: "Path to HTML/Tailwind mockup file(s) to convert"
  - key: chosen_variant_path
    type: path
    description: "Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority"
  - key: component_library_path
    type: path
    description: "Path to design component library HTML (_component-library.html with comp-* IDs)."
  - key: composition_maps_path
    type: path
    description: "Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions)."
  - key: media_manifest_path
    type: path
    description: "Path to media manifest JSON mapping photos to pages/sections"
  - key: team_data_path
    type: path
    description: "Path to structured team JSON with provider-location assignments"
  - key: analytics_config_path
    type: path
    description: "Path to analytics-config.yaml (from arch-create-analytics-config)"
  - key: dist_root
    type: path
    description: "Absolute path of the published build root (from `.build-published.json`); required for built-output gates."
outputs:
  - key: verification_report
    type: object
    description: "Post-execution verification report"
---

# Subroutine: phases/post-build-gate

## Purpose

Run the Gate 3 post-execution verification (BLOCKING) and record the verification report.

## When to Use

Invoke on the page-assembly-finalize route after phases/build-verify, before the skill reports completion.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `project_path` | string | No | Astro project path |
| `schema_recommendations_path` | string | No | Path to authoritative structured-data recommendations |
| `output_path` | string | No | Path to Astro project |
| `project_name` | string | No | Project identifier |
| `mockup_path` | string | No | Path to original mockup |
| `chosen_variant_path` | string | No | Path to client-chosen mockup variant |
| `component_library_path` | string | No | Path to design component library HTML |
| `composition_maps_path` | string | No | Path to composition maps directory |
| `media_manifest_path` | string | No | Path to media manifest JSON |
| `team_data_path` | string | No | Path to structured team JSON |
| `analytics_config_path` | string | No | Path to analytics-config.yaml |
| `dist_root` | path | No | Absolute path of the published build root (from `.build-published.json`); required for built-output gates |

## Process

### Gate 3: Post-Execution Verification (BLOCKING)

Runs before the skill reports completion.

**Checks:**

1. **Architecture Compliance:**
   - No pages.json exists
   - No centralized bundles
   - Per-page data files: [count]/[expected]
   - Section components: [count]/[expected-sections] (from composition_maps_path or mockup)
   - No inline HTML in pages
   - No bulk re-export index files
   - `BaseLayout.astro` imports `../styles/app.css` in frontmatter and does not load `../styles/` from a `<style>` tag
   - `BaseLayout.astro` preserves `<slot name="head" />` for page-specific robots/preload/meta tags
   - Motion observer is mounted at layout level, `motion.css` is imported once through `app.css`, reduced-motion CSS is present, and component files do not create duplicate reveal observers
   - Variant parity (when the component library carries `_variant-code/`): run `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --variant <chosen_variant_path> --dist <dist-root> --code <_variant-code/manifest.json> --record <_motion-record.json> --out <report-dir>` on the real build; a non-zero exit BLOCKS completion
   - Check 24 Inline URL Synthesis Detector blocks `.replace()` href derivation, template-literal sibling-slug href construction, and local href/url/route variables derived from sibling slugs. Fixture coverage lives in `scripts/verify-route-source-fixtures.js` and the seven cases under `test/route-source-fixtures/`.
   - Check 26 proves `astro.config.mjs` imports and invokes the sibling sitemap finalizer exactly once and that `sitemap-finalizer.cjs` is byte-equal to the framework kit contract.
   - Check 27 proves `astro.config.mjs` resolves `site:` through `resolveSiteUrl` and that `site-url.cjs` is byte-equal to the framework kit contract; an unresolved site URL halts the build with `SITE_URL_MISSING`.

2. **Data Granularity:**
   - No dist JSON > 200KB
   - Largest JSON within budget

3. **Content Safety:**
   - `markdown-leak-dist` finds no raw markdown syntax in built HTML output
   - `h1-meta-content` finds exactly one non-empty H1 in each built HTML route
   - `default-404` verifies `dist/404.html` exists, is no meta-refresh redirect stub, carries the `noindex` robots token in `<head>`, and has zero canonical, `og:url`, or `twitter:url` head tags
   - `sitemap-shape` uses the finalizer's shared built-route reader and the `{"site", "base"}` record in `dist/.build-origin.json` to prove local output shape and indexable-route parity, with no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries (a `<loc>` must equal the URL derived from the record); it also requires each indexable route's `<head>` to carry exactly one canonical, `og:url`, and `twitter:url` tag equal to the record-derived URL, and `noindex` routes to carry none; it does not prove remote build authority
   - `page-map` verifies `.page-map.json` exists with the entry shape, every dist route has an entry, every entry has a dist route, and declared top-level data `route` fields equal their entry route. Findings: `PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`, `PAGE_MAP_MISSING_ROUTE`, `PAGE_MAP_EXTRA_ROUTE`, `PAGE_MAP_DATA_ROUTE_MISMATCH`
   - `archetype-intent` verifies every route in `.indexability-intent.json` was built and carries robots `noindex`
   - `nav-closure` verifies every indexable built route is navigation-resident or declared in `.navigation-closure-intent.json`, and every internal navigation href resolves to a built route
   - `consent-lifecycle` finds no analytics Consent Mode lifecycle that can
     never open, using the shipped `dist/**/*.html` output and
     `analytics_config_path`
   - `schema-conformance` verifies bound schema-recommendations builds emit exactly one JSON-LD script containing one Schema.org `@graph` per indexable route, resolve same-page `@id` references, and contain no producer tokens
   - No writer metadata in data files (SEO Principles, Handoff Notes)
   - All `set:html` sinks use `md()` or explicit sanitization

4. **Page Composition Compliance** (when component map has `composition_maps_path`):
   - Built pages' section order matches `composition_maps_path` spec for each template type
   - Background classes applied per composition spec
   - SVG symbols and global decorations rendered when specified
- [ ] Section render order matches composition JSON order (Check 16 — automated, FAIL on mismatch)
- [ ] Every composition section has corresponding component import (Check 16 — automated, FAIL on missing)
- [ ] Render count matches composition section count for both CUSTOM and template pages (Check 16 — automated)
- [ ] No extra section-level components appear that aren't in the composition
- [ ] Template dynamic routes render contentArea.sections in order (Check 16 — automated, FAIL in strict mode when route missing)

**CUSTOM page file strategy** (when `composition_maps_path` provided — automated Check 18):
- [ ] Every CUSTOM composition in `custom/` has a dedicated `.astro` page file (Check 18 — automated, BLOCKING)
- [ ] No CUSTOM page is served by a dynamic route (`[slug].astro` or `[...slug].astro`) (Check 18 — automated, BLOCKING)

**Overflow strategy alignment** (all pages):
- [ ] Components with `contentArea.overflow` have corresponding overflow rendering in page assembly
- [ ] Overflow content renders in the correct position relative to the parent section
- [ ] When `contentArea.maxParagraphs` is set, page assembly applies overflow when content exceeds threshold
- [ ] Overflow strategy matches resolution order: composition `overflowStrategy` > component `overflowStrategies[0]` > `"subsection"` default
- [ ] `"accordion"` overflow uses `<details>`/`<summary>` elements with proper open/close behavior
- [ ] `"readmore"` overflow has JS toggle and accessible show/hide state

5. **Content Completeness (Prohibition 6):**
   - No `substring(0,` in any `.astro` render file
   - No `blocks[0]` cherry-picking in any `.astro` render file
   - No `<p set:html={md(` nesting in any component
   - No `RichBlocks` imports remaining
   - All sections props consumed (not just destructured)
   - All `<div set:html={md(` include map-specified `contentArea.proseClasses` or fallback `contentAreaClasses`
   - Content Specimen present in component library (when applicable)

**Commands** (include `--mockup-path` only when `mockup_path` is available):
```bash
# Baseline toolchain type check before the production build (run inside <project-path>):
(cd <project-path> && npx astro check)
# Expect: exit 0 - zero errors; zero unclosed-tag errors required
(cd <project-path> && npm run build)

# With mockup path:
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path> --strict --dist-root <dist-root>
# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path> --strict --dist-root <dist-root>

bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js <project-path> --max-json-kb 200 --dist-root <dist-root>

bun .claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js <project-path>

bun .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js --project-path <project-path> --composition-maps-path <composition-path>

bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js

# Content safety checks
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <project-path> --dist-root <dist-root>
# Expect: exit 0 — no raw markdown syntax in built HTML outside script/style/pre/code

bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js <project-path> --dist-root <dist-root>
# Expect: exit 0 - exactly one non-empty H1 in each built HTML route

bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <project-path> --dist-root <dist-root>
# Expect: exit 0 - <dist-root>/.build-origin.json parses with {"site", "base", "built_root", "build_id", "built_at", "routes"}, below-limit builds expose one flat sitemap.xml whose <loc> entries equal the record-derived URLs with indexable-route parity (or legitimate multi-file output), and every indexable route's canonical/og:url/twitter:url head tag matches that URL

bun .claude/skills/dev-build-astro/scripts/verify-404.js <project-path> --dist-root <dist-root>
# Expect: exit 0 - <dist-root>/404.html is a real page with the noindex robots token and no canonical, og:url, or twitter:url head tags

bun .claude/skills/dev-build-astro/scripts/verify-page-map.js <project-path> --dist-root <dist-root>
# Expect: exit 0 - .page-map.json covers every dist route with the entry shape and no PAGE_MAP_* findings

bun .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js <project-path> --indexability-intent-path .indexability-intent.json --dist-root <dist-root>
# Expect: exit 0 - manifest-listed archetype routes exist in dist and carry robots noindex

bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js <project-path> --composition-maps-path <composition-path> --navigation-closure-intent-path .navigation-closure-intent.json --dist-root <dist-root>
# Expect: exit 0 - all indexable built routes are navigation-resident or declared, and all internal navigation hrefs build

bun .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <project-path> --analytics-config-path <analytics-config-path> --dist-root <dist-root>
# Expect: exit 0 - analytics output has a closed consent lifecycle, or no analytics output exists

bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <project-path> --schema-recommendations-path <schema-recommendations-path> --dist-root <dist-root>
# Expect: exit 0 - no binding passes as not applicable; readable bindings emit one bound @graph per indexable route with same-page @id resolution and no residual producer tokens

grep -rl 'SEO Principles\|Handoff Notes' src/data/ | head -5
# Expect: empty — writer metadata must not enter data files

grep -rn 'set:html=' src/components/ src/pages/ | grep -v 'md(' | grep -v 'sanitize'
# Expect: only non-markdown values

# Architecture-compliance Check 13 verifies component-map markdownFields use set:html={md()} or set:html={mdInline()}.

# Content completeness checks (Prohibition 6 — expanded to all .astro render files)
grep -rn "substring\|\.slice\|\.split.*\[0\]" src/components/ src/pages/ --include='*.astro' | grep -v "allLocations"
grep -rn "blocks\[0\]" src/components/ src/pages/ --include='*.astro'
grep -rn "<p.*set:html={md" src/components/
grep -rn "RichBlocks" src/components/
# All MUST return empty

# Content Specimen structural validation (when component_library_path provided)
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```

## Output

**Verification Report (include in execution log):**

```
POST-EXECUTION VERIFICATION REPORT
==================================
Date: [YYYY-MM-DD]
Project: [project-name]

Architecture Checks:
- [ ] No pages.json exists
- [ ] No centralized bundles (services.ts, etc.)
- [ ] Per-page data files: [count]/[expected]
- [ ] Section components: [count]/[mockup-sections] ([%])
- [ ] No inline HTML in pages: [PASS/FAIL]
- [ ] No bulk re-export index files: [PASS/FAIL]

Data Granularity Checks:
- [ ] No dist JSON > 200KB: [PASS/FAIL]
- [ ] Largest JSON: [filename] ([size])

Content Safety Checks:
- [ ] `markdown-leak-dist` found no raw markdown in HTML output: [PASS/FAIL]
- [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]
- [ ] `default-404` found `dist/404.html` with the `noindex` robots token and zero canonical, `og:url`, or `twitter:url` head tags: [PASS/FAIL]
- [ ] `sitemap-shape` found a parseable `dist/.build-origin.json`, a flat below-limit sitemap with indexable-route parity and no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries, and every indexable route's canonical/og:url/twitter:url head tag equal to the record-derived URL: [PASS/FAIL]
- [ ] `page-map` found `.page-map.json` covering every dist route and entry with no `PAGE_MAP_*` findings: [PASS/FAIL]
- [ ] `archetype-intent` found every manifest-listed archetype route built and noindexed: [PASS/FAIL]
- [ ] `consent-lifecycle` found no permanently closed consent state: [PASS/FAIL]
- [ ] `schema-conformance` found exactly one JSON-LD script containing one bound schema graph per indexable route with resolved same-page `@id` references and no producer tokens: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
- [ ] No substring(0, in any .astro render file: [PASS/FAIL]
- [ ] No blocks[0] cherry-picking in any .astro render file: [PASS/FAIL]
- [ ] 0 unaccounted render-eligible keys per page (strict mode): [PASS/FAIL]
- [ ] No <p set:html={md( nesting in any component: [PASS/FAIL]
- [ ] No RichBlocks imports remaining: [PASS/FAIL]
- [ ] All sections props consumed (not just destructured): [PASS/FAIL]
- [ ] All <div set:html={md( include map-specified proseClasses or fallback contentAreaClasses: [PASS/FAIL]
- [ ] Content Specimen present in component library: [PASS/FAIL]

Font Loading Checks:
- [ ] No @import url() external font stylesheet in source CSS: [PASS/FAIL] (automated: check 20)
- [ ] Font delivery evidence in built output (@font-face or <link> stylesheet): [PASS/FAIL] (automated: check 21)
- [ ] BaseLayout frontmatter imports ../styles/app.css and no <style>@import loads ../styles/: [PASS/FAIL] (automated: check 22)
- [ ] Motion mount contract: [PASS/FAIL] (automated: check 23)
- [ ] Font preload <link> tags present in built HTML <head> for 1-2 critical weights: [PASS/FAIL]
- [ ] font-display: swap present in @font-face declarations (if Fontsource path): [PASS/FAIL]
- [ ] If <link> fallback path: external origin documented, CSP relaxation noted: [PASS/FAIL]
- [ ] Visual spot-check: heading and body fonts render as specified, not as fallback: [PASS/FAIL]

Composition Fidelity Checks (when composition_maps_path provided):
- [ ] Composition consumption proof: [N] sections present per page, [M] marker findings: [PASS/FAIL]
- [ ] CUSTOM pages have sections wrapper: [PASS/FAIL]
- [ ] Zero composition-driven pages missing a declared section or its content: [PASS/FAIL]

Final Status: [PASS/FAIL]
```

## Hook-Enforced Gates

Verification gates are enforced by the posttool-skill hook via `verification-gates.json` in the skill directory. Key behaviors:

- **Execution before phase advance**: Gate scripts run _before_ the auto-advance logic, so a failing gate blocks progression to the next phase.
- **No bypass**: There is no `skipVerificationGates` flag. Gates always run when a `verification-gates.json` exists.
- **Same-skill retry recovery**: When a gate fails, the enforcement rule blocks all Skill spawns _except_ re-running the same skill. This allows the agent to fix issues and re-run without deadlocking.
- **Shell-safe execution**: Gate scripts are executed via `spawnSync(process.execPath, [script, ...args])` with `shell: false` — no shell interpolation of arguments.
- **`phases` array matching**: Gates use `"phases": ["development"]` (array) instead of the legacy `"phase"` string. The hook supports both formats for backward compatibility.
- **Fail-closed**: Missing scripts and malformed JSON set a pending gate (block), rather than silently skipping.
- **Evidence gates**: In addition to `type: "script"` (default), the hook supports `type: "evidence"` for non-script BLOCKING checks using required evidence assertions from files/logs.
- **Architecture markdown, font, layout CSS, sitemap authority, archetype-intent, nav-closure, consent, and schema checks**: `verify-astro-architecture.js` Check 13, checks 20-22, the head-slot carrier check, Check 26's byte-exact sitemap finalizer/config-pair proof, and Check 27's byte-exact site-url config/helper pair are part of the architecture-compliance gate. `markdown-leak-dist`, `h1-meta-content`, `default-404`, `sitemap-shape`, `page-map`, `archetype-intent`, `nav-closure`, `consent-lifecycle`, and `schema-conformance` are co-equal built-output gates.
- **Navigation closure**: `nav-closure` is a co-equal built-output gate. Missing `_navigation-spec.json` produces a vacuous pass with a printed notice; present-but-invalid specs, orphaned indexable routes, dangling internal nav hrefs, and stale `.navigation-closure-intent.json` rows block.
- **Mockup prefix fixtures**: `mockup-prefix` runs only the hermetic `--self-test` corpus in the registered development gate. `phases/build-mockup` invokes the same verifier against the real transformed mockup dist and runs the separate temporary-prefix HTTP check.

**TypeScript composition binding (composition-coverage gate):**

The `composition-coverage` gate covers both JSON and TypeScript composition paths. When `_compositions.ts` files exist in `src/data/` subdirectories, the gate:

- Discovers TS composition declarations and extracts expected section types
- If `_vocabulary-manifest.json` exists in `composition_maps_path`: uses canonical keys from the manifest (deterministic validation)
- If no manifest: uses heuristic extraction from `_compositions.ts` (regex-based pattern matching)
- **Strict mode:** If heuristic extraction cannot deterministically resolve bindings, fails with `UNVERIFIABLE_TS_BINDING`. All section keys must match exactly (no substring matching).
- **Non-strict mode:** Ambiguous heuristic extraction emits WARN only. Unresolved sections are warnings, not violations.
- Validates that each expected section key exists in the corresponding TS data file

**Gate registry:** `.claude/skills/dev-build-astro/verification-gates.json`
**Enforcement rule:** `verification-gate-failure` (priority 16)

## Validation

- [ ] All blocking gates defined and enforced
- [ ] Blocking behavior implemented (both manual checklist AND hook-enforced)
- [ ] Verification scripts exist and are executable
- [ ] Report template followed
- [ ] `verification-gates.json` lists all blocking gates with correct script paths

## Failure Recovery

| Gate | Failure | Action |
|------|---------|--------|
| Fidelity | Markup drift | Return to Phase 7, fix components |
| Fidelity | Styling-mechanism drift | Return to Phase 7, restore the library's styling mechanism: move scoped CSS properties to Tailwind utility classes, or keep carried-CSS selectors and markup unchanged |
| Pre-page | Missing data files | Return to Phase 4, extract content |
| Pre-page | Few components | Return to Phase 7, create components |
| Post-build | Centralized bundles | Split into per-page modules |
| Post-build | Large JSON | Split by route, use import.meta.glob |
| Post-build | External font @import | Return to Phase 5, run font-setup subroutine |
| Post-build | No font delivery evidence | Return to Phase 5, verify Fontsource install succeeded |
| Post-build | Root-layout CSS import violation | Return to Phase 8, move the stylesheet import to BaseLayout frontmatter per `tailwind-integration.md` |
| Post-build | Missing or unnecessarily split sitemap | Verify the Check 26 config/finalizer pair, then rerun the canonical Astro build closure; below-limit builds must leave only `dist/sitemap.xml` |
| Post-build | `SITEMAP_NOINDEX_LISTED` | Repair the Check 26 config/finalizer pair and rerun the canonical Astro build closure. Do not hand-edit `sitemap({ filter })`; if the page should be indexed, remove the page-level robots `noindex` source instead. |
| Post-build | `SITE_URL_PAIR_STALE` or `SITE_URL_MISSING` | Repair the Check 27 config/helper pair through the Step 3C migration in `environment-check.md`, then rerun the canonical Astro build closure; the build supplies `SITE` through `.env` from the handoff `site_url` |
| Post-build | Relative, duplicate, mixed-host, malformed, dirty (`SITEMAP_DIRTY_LOC`), or out-of-parity sitemap `<loc>` | Fix sitemap generation so `dist/sitemap.xml` contains one absolute `<loc>` per indexable route equal to the `dist/.build-origin.json`-derived URL |
| Post-build | `SITEMAP_ORIGIN_MISSING` or `SITEMAP_ORIGIN_MALFORMED` | Follow the `Existing-site canonical repair` section in `kit/README.md`: install the `build-origin` integration beside `astro.config.mjs`, then rerun the canonical Astro build closure so the build writes `dist/.build-origin.json` |
| Post-build | `HEAD_TAG_MISSING`, `HEAD_TAG_DUPLICATE`, `HEAD_TAG_MISMATCH`, or `HEAD_NOINDEX_TAGGED` | Route the route's canonical, `og:url`, and `twitter:url` head tags through the shared `pageUrl` helper so each emits once on indexable routes and not at all on `noindex` routes, then rerun the canonical Astro build closure |
| Post-build | `FOUR_OH_FOUR_NOINDEX_MISSING` or `FOUR_OH_FOUR_TAGGED:<tag>` | Rebuild `src/pages/404.astro` so it emits a `noindex` robots meta and no canonical, `og:url`, or `twitter:url` head tags, then rerun the canonical Astro build closure |
| Post-build | `PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`, `PAGE_MAP_MISSING_ROUTE`, `PAGE_MAP_EXTRA_ROUTE`, or `PAGE_MAP_DATA_ROUTE_MISMATCH` | Restore the bindings chain: confirm `page-assembly-finalize` wrote `.page-bindings.json`, installed `page-map-writer.cjs`, and that `astro.config.mjs` carries the `page-map` hook; fix the named binding or data `route` and rerun the canonical Astro build closure. Do not hand-edit `.page-map.json`. |
| Post-build | Open analytics consent lifecycle | Return to analytics implementation, emit the configured default and mode-appropriate opener |
