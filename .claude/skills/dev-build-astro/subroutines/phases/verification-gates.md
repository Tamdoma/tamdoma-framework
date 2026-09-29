---
name: verification-gates
parent_skill: dev-build-astro
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  - key: project_path
    type: path
    description: Astro project path.
  optional:
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config)
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components.
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - auto
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env as SITE.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: component_library_path
      type: path
      description: Path to component library from design-create-components
    - key: composition_maps_path
      type: path
      description: Path to composition maps from design-create-compositions
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
    - key: analytics_config_path
      type: path
      description: Path to analytics-config.yaml from arch-create-analytics-config
---

# Subroutine: phases/verification-gates

## Purpose

Enforce architecture compliance through mandatory checkpoint gates. Includes mockup fidelity checks, pre-page assembly verification, and post-execution validation.

## When to Use

Invoke at three critical points:
1. After Phase 7 (components) - Mockup fidelity check
2. Before Phase 10 (pages) - Pre-page assembly gate (BLOCKING)
3. After Phase 15 (build) - Post-execution verification (BLOCKING)

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `project_path` | string | Yes | Path to Astro project |
| `mockup_path` | string | No | Path to original mockup for fidelity comparison |
| `gate_type` | string | Yes | One of: `fidelity`, `pre-page`, `post-build` |

## Process

### Gate 1: Mockup Fidelity Check (Phase 7B)

For each component derived from mockup:

**Verification checklist:**
- [ ] Same outer tag/`id`/exact `class` string as mockup
- [ ] Same `data-section` value as mockup
- [ ] No added/removed/reordered elements/attributes
- [ ] JSON/content strings are verbatim (no paraphrase)

**If mismatch:** fix the component to match the mockup, or HALT.

**Automated check** (when `mockup_path` provided):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --strict
```

**Component library parity** (when `component_library_path` provided):
- [ ] Each `.astro` component mapped to a `comp-*` ID matches the library's canonical markup
- [ ] Authority: library definition takes precedence over `mockup_path` when they disagree
- [ ] `_component-map.json` status values are accurate (no `needs-creation` items remaining)
- [ ] `_component-map.json` source values are valid (`variant`, `content`, or `ia`) for all entries
- [ ] No styling-mechanism drift: styling stays in the mechanism the component library uses. When the library defines styling via Tailwind utility classes, Tailwind-expressible properties (spacing, typography, colors, layout, sizing, borders, transitions) stay in HTML `class` attributes, not moved to scoped `<style>` blocks. When the library styles through carried CSS (`_variant-code/`), its selectors and markup stay unchanged and the carried stylesheets mount through `src/styles/variant.css`, not converted to Tailwind utilities or scoped `<style>` blocks.

**Composition map parity** (when `composition_maps_path` provided — automated Check 16):
- [ ] All CUSTOM pages have corresponding composition files in `custom/`
- [ ] All named template types have corresponding composition files in `templates/`
- [ ] All `comp-*` references in composition sections exist in the component library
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

**Automated check** (when `component_library_path` provided and `mockup_path` available):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --component-library-path <library-path> --strict
```

**When `mockup_path` is not available** (composition_maps_path-primary flow): skip mockup fidelity script; rely on component library parity and page composition parity checks above. The `composition_maps_path` checklist items are manually verified during Gate 1.

**Content Specimen structural check** (when `component_library_path` provided):
- [ ] Content Specimen present with two-tier `<details>/<summary>` structure
- [ ] All 10 required element types present (h3, h4, p, ul>li, ol>li, blockquote, table, hr, a, strong)

```bash
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```

### Gate 2: Pre-Page Assembly (CHECKPOINT - BLOCKING)

Runs before page assembly.

**Manual verification checklist:**

| # | Check | Command | Expected |
|---|-------|---------|----------|
| 1 | No `pages.json` exists | `ls src/data/pages.json 2>/dev/null` | File not found |
| 2 | No centralized bundles | `ls src/data/services.{ts,json} 2>/dev/null` | File not found |
| 3 | Per-page data files exist | `ls src/data/pages/*.json \| wc -l` | >= page count |
| 4 | Section components created | `find src/components -name "*.astro" \| wc -l` | >= mockup sections * 0.8 |
| 5 | No inline HTML planned | Review Phase 7 output | All sections are components |
| 6 | Page composition alignment (when `composition_maps_path` present) | Compare data files against composition spec | Section order matches template composition |
| 7 | Astro scripts in package.json | Check package.json scripts block | dev, build, preview all present |
| 8 | Composition consumption proof (when `composition_maps_path` provided) | For each page with a composition JSON: inspect data file for structured entries with `sectionId` + `parseStatus: "structured"` + `component` + `blocks[]`. CUSTOM pages must have a `sections` wrapper object. | **HALT** if any composition-driven page has zero structured sections. Report: "N structured per page." |

**If ANY check fails:**
1. STOP - Do not proceed to Phase 10
2. IDENTIFY which phase was incomplete
3. RETURN to incomplete phase
4. RE-RUN this checkpoint

**Automated check** (include `--mockup-path` only when `mockup_path` is available):
```bash
# With mockup path:
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path>

# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path>
```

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
   - Variant parity (when the component library carries `_variant-code/`): run `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --variant <chosen_variant_path> --dist <dist-dir> --code <_variant-code/manifest.json> --record <_motion-record.json> --out <report-dir>` on the real build; a non-zero exit BLOCKS completion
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
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path> --strict
# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path> --strict

bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js <project-path> --max-json-kb 200

bun .claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js <project-path>

bun .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js --project-path <project-path> --composition-maps-path <composition-path>

bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js

# Content safety checks
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <project-path>
# Expect: exit 0 — no raw markdown syntax in built HTML outside script/style/pre/code

bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js <project-path>
# Expect: exit 0 - exactly one non-empty H1 in each built HTML route

bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <project-path>
# Expect: exit 0 - dist/.build-origin.json parses with {"site", "base"}, below-limit builds expose one flat sitemap.xml whose <loc> entries equal the record-derived URLs with indexable-route parity (or legitimate multi-file output), and every indexable route's canonical/og:url/twitter:url head tag matches that URL

bun .claude/skills/dev-build-astro/scripts/verify-404.js <project-path>
# Expect: exit 0 - dist/404.html is a real page with the noindex robots token and no canonical, og:url, or twitter:url head tags

bun .claude/skills/dev-build-astro/scripts/verify-page-map.js <project-path>
# Expect: exit 0 - .page-map.json covers every dist route with the entry shape and no PAGE_MAP_* findings

bun .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js <project-path> --indexability-intent-path .indexability-intent.json
# Expect: exit 0 - manifest-listed archetype routes exist in dist and carry robots noindex

bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js <project-path> --composition-maps-path <composition-path> --navigation-closure-intent-path .navigation-closure-intent.json
# Expect: exit 0 - all indexable built routes are navigation-resident or declared, and all internal navigation hrefs build

bun .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <project-path> --analytics-config-path <analytics-config-path>
# Expect: exit 0 - analytics output has a closed consent lifecycle, or no analytics output exists

bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <project-path> --schema-recommendations-path <schema-recommendations-path>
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
- [ ] Composition consumption proof: [N] structured per page: [PASS/FAIL]
- [ ] CUSTOM pages have sections wrapper: [PASS/FAIL]
- [ ] Zero composition-driven pages with 0 structured entries: [PASS/FAIL]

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

## Prohibition Enforcement Commands

This subroutine owns the executable prohibition-check commands.

## PROHIBITED Operations (BLOCKING)

Any of these fails the skill. Run verification before each phase completes.

### Prohibition 0: Raw Image Tags

Never use raw `<img>` tags without explicit width/height:

```astro
<!-- PROHIBITED -->
<img src={image.src} alt="Photo" />
<img src="/images/photo.jpg" alt="Photo" />

<!-- ALLOWED: Astro Image with dimensions -->
<Image src={photo} alt="Photo" width={800} height={600} />

<!-- RECOMMENDED: OptimizedImage wrapper -->
<OptimizedImage src={photo} alt="Photo" />
```

**Why:** Raw `<img>` without dimensions causes CLS (layout shift) when images load. Always use Astro's `<Image>` component with imported ImageMetadata, or the OptimizedImage wrapper.

**Reference:** `kit/pattern-optimized-image-template.astro`

### Prohibition 0B: External Decorative Assets

Never load decorative assets (textures, patterns, gradients) from external origins:

```css
/* PROHIBITED */
background-image: url('https://grainy-gradients.vercel.app/noise.svg');
background-image: url('https://external-cdn.com/pattern.png');

/* REQUIRED: Self-host in public/ or src/assets/ */
background-image: url('/textures/noise.svg');
```

**Why:** External decorative assets create:
- Dependency chain (delays page render)
- Downtime risk (third-party outages)
- Caching unpredictability
- Privacy/tracking concerns

Self-host all decorative assets. No exceptions for visual effects.

**Reference:** `libraries/performance-checklist.md#third-party-origins-policy`

### Inline Script Requirements

Every `<script>` that touches the DOM must:

1. **Initialize on `DOMContentLoaded`, re-run on `pageshow` when persisted**
   ```javascript
   function init() {
     // DOM initialization here
   }

   document.addEventListener('DOMContentLoaded', init);
   document.addEventListener('pageshow', (event) => {
     if (event.persisted) {
       init();
     }
   });
   ```

2. **Re-query DOM nodes inside the handler**
   ```javascript
   // GOOD: Fresh query
   function init() {
     const el = document.querySelector('.my-element');
   }

   // BAD: Stale global reference
   const el = document.querySelector('.my-element');
   ```

3. **Prevent duplicate listeners** (event delegation recommended)

4. **Tear down on `pagehide`**
   ```javascript
   document.addEventListener('pagehide', teardown);
   ```

Scripts that don't access DOM (pure logic, analytics config) are exempt.

**Reference:** `libraries/view-transitions-guide.md#inline-script-compliance`

### Prohibition 1: Scaffolding Commands
**NEVER:** `npm create astro@latest`, `npx create-astro`, etc.
**Evidence:** `README.md` contains scaffolding template text
**Check:** `grep -l "npm create astro" README.md` should return nothing
**Auto-enforcement:** Skill FAILS if detected

### Prohibition 2: Module Type Change
**NEVER:** Change root `package.json` from `commonjs` to `module`
**Reason:** Breaks `.claude/hooks/*.ts` tooling
**Check:** Root package.json `type` field must remain unchanged
**Auto-enforcement:** Skill FAILS if root package.json type changed

### Prohibition 3: Nested Project Without Flag
**NEVER:** Create `site/`, `app/`, `web/` subfolders for single-project blueprints
**Check:** `ls -d site/ app/ web/ 2>/dev/null` should return nothing unless `multi_project: true`
**Auto-enforcement:** Skill FAILS if subfolder exists without flag

### Prohibition 4: Centralized Multi-Page Bundles (CRITICAL)
**NEVER create files that contain multiple pages' content:**
- `src/data/pages.json` <- EXPLICITLY PROHIBITED
- `src/data/services.ts` or `src/data/services.json`
- `public/data/services.json` or `public/data/pages.json`
- `src/data/<family>/index.ts` that re-exports every per-page module

**Validation command:**
```bash
# This MUST return empty. Any output = VIOLATION
ls src/data/pages.json src/data/services.{ts,json} public/data/services.json 2>/dev/null
```

**Auto-enforcement:** Run `verify-astro-architecture.js` before Phase 10 and after Phase 15

### Prohibition 5: Inline HTML in Page Files (CRITICAL)
**NEVER write `<section>` tags directly in `.astro` page files.**
- Pages are COMPOSITION ONLY
- Every section must be a component imported from `src/components/`
- If writing `<section>` in a page, you SKIPPED Phase 7

**Validation command:**
```bash
# This MUST return empty. Any output = VIOLATION
grep -l "<section" src/pages/*.astro
```

**Evidence of violation:**
- Page file contains `<section class=...>`
- Page file contains raw HTML instead of `<ComponentName {...props} />`
- Page file has >50 lines of HTML content

### Prohibition 6: Content Truncation in Components (CRITICAL)

**NEVER truncate or cherry-pick structured content in components:**
- NEVER use `.substring()`, `.slice()`, or `.split('\n')[0]` on content fields to discard content. (Exception: partitioning content-unit arrays for overflow handling is allowed -- `.slice()` on a paragraph array that distributes ALL content across main + overflow partitions is not truncation. See Principle 6 Overflow Implementation Pattern.)
- NEVER pass structured content to `SectionHeader body=` (which renders as a plain string `<p>`)
- NEVER access only `blocks[0]` when a section has multiple blocks
- NEVER use `.filter(b => b.type === ...)` to discard block types (e.g., filtering out lists/callouts)
- NEVER use a `RichBlocks` intermediate rendering component
- ALWAYS render content via `md()` + `set:html` on a `<div>` with the component's `contentArea.proseClasses` from the map (or `contentAreaClasses` fallback)
- Use mode-appropriate persisted content sources: Mode A uses structured section-ID entries; Mode B uses `rawSections`. Do not require `rawSections` in Mode A outputs.

**Validation commands:**
```bash
# All MUST return empty. Any output = VIOLATION
grep -rn "substring\|\.slice\|\.split.*\[0\]" src/components/*PageContent*.astro | grep -v "allLocations"
grep -rn "blocks\[0\]" src/components/*PageContent*.astro
grep -rn "RichBlocks" src/components/
grep -rn "\.filter(b =>" src/components/*PageContent*.astro
```

### Prohibition 7: Nested `<p>` Tags in Markdown Output (CRITICAL)

**NEVER use `<p set:html={md(...)}>`.** `md()` (marked.parse) wraps text in `<p>` tags. Placing this inside another `<p>` produces `<p><p>...</p></p>` -- invalid HTML that browsers break by auto-closing the outer `<p>`, destroying paragraph spacing and layout.

- ALWAYS use `<div set:html={md(...)}>` for block-level markdown output
- Use `mdInline()` (marked.parseInline) for inline contexts: `<li>`, `<span>`, `<td>`, inside existing `<p>`

**Validation command:**
```bash
# Must return empty. Any output = VIOLATION
grep -rn "<p.*set:html={md" src/components/
```

### Prohibition Enforcement Script

Run the strict `verify-astro-architecture.js` command from the Gate 3 Commands block above, before Phase 10 and after Phase 15.

**Exit code 0 = PASS, Exit code 1 = BLOCK (do not proceed)**

