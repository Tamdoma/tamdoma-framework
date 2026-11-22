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
   - Check 26 proves `astro.config.mjs` binds and invokes the sibling sitemap finalizer exactly once and that `sitemap-finalizer.cjs` is byte-equal to the framework kit contract.
   - Check 27 proves `astro.config.mjs` resolves `site:` through `resolveSiteUrl` and that `site-url.cjs` is byte-equal to the framework kit contract; an unresolved site URL halts the build with `SITE_URL_MISSING`.
   - Check 28 proves every kit `.cjs` helper the config binds comes from one `createRequire(import.meta.url)` block; the ESM import form is a named stale finding.

2. **Data Granularity:**
   - Largest JSON recorded

3. **Content Safety:**
   - `markdown-leak-dist` finds no raw markdown syntax in built HTML output
   - `h1-meta-content` finds exactly one non-empty H1 in each built HTML route
   - `default-404` verifies `dist/404.html` exists, is no meta-refresh redirect stub, carries the `noindex` robots token in `<head>`, and has zero canonical, `og:url`, or `twitter:url` head tags
   - `first-paint` verifies every built HTML route's first-viewport candidates (direct text, media, `url()` backgrounds, `data-lcp`) are visible at first paint, at 412x823 and 1440x900, by comparing a frozen-animation stubbed-IntersectionObserver pass against a settle-then-scroll pass; emits `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>` per hidden candidate and `FIRST_PAINT_CANDIDATE_MISSING:<route>:<viewport>:<selector>:<img src>` per `<img>` that shows a candidate-bearing site-media photo while offering none of that photo's smaller candidate urls, and fails closed on sentinel, missing-Playwright, missing-Chromium, or zero-route conditions
   - `lighthouse-floor` verifies the sample of built HTML routes (404 excluded) selected from `.page-map.json` — home, then the first route of every page file rendering at least two built routes, then single-route pages (including rows whose `sources` resolve to zero or more than one `src/pages/` file) by path until five; a missing or invalid `.page-map.json` fails with one `PAGE_MAP_*` line naming the `page-map` gate, with no first-five fallback — score at least 85 on Lighthouse mobile performance through the pinned Lighthouse 12.8.2 CLI resolving Chromium from the project's Playwright install. The gate reuses eligible stored passes as described in `verification-gates.json`. It measures each remaining page once and reruns a below-floor page up to two more times, stopping when one run reaches the floor. The best score governs. Every run prints `lighthouse-floor: route=<route> version=<v> chrome="<ua>" throttling=simulate score=<n|missing> benchmarkIndex=<n|missing> load1=<n>`; a below-floor run measuring `benchmarkIndex <= 1000` (an underpowered or contended host per Lighthouse's own signal) emits `LIGHTHOUSE_ENVIRONMENT:<route>` at that run with earlier run lines still printed — a measurement result, not a site defect — and the gate exits non-zero without running remaining pages (remedy: rerun the gate once on a quiet machine, then the operator). `LIGHTHOUSE_FLOOR:<route>:score=<n>` carrying `lcp_ms` fires only when three below-floor runs all measure `benchmarkIndex > 1000` or absent, plus `LIGHTHOUSE_FLOOR_BLOCKING:<route>` lines naming render-blocking URLs per under-floor route, `LIGHTHOUSE_RUN_FAILED:<route>` with the CLI exit code and stderr when no report is produced, and fails closed on missing-Playwright (`LIGHTHOUSE_PLAYWRIGHT_MISSING`) or missing-Chrome (`LIGHTHOUSE_CHROME_MISSING`) conditions
   - `sitemap-shape` uses the finalizer's shared built-route reader and the URL-policy record in `dist/.build-origin.json` (`site`, `base`, `format`, `trailing_slash`, `built_root`, `build_id`, `built_at`, `routes`) to prove local output shape and indexable-route parity, with no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries (a `<loc>` must equal the URL derived from the record); it also requires each indexable route's `<head>` to carry exactly one canonical, `og:url`, and `twitter:url` tag equal to the record-derived URL, and `noindex` routes to carry none; an unnecessarily split sitemap (`SITEMAP_UNNECESSARILY_SPLIT`) or extra sitemap artifacts beside the flat file (`SITEMAP_MULTIPLE_ARTIFACTS`) are review findings, not blockers; it does not prove remote build authority
   - `page-map` verifies `.page-map.json` exists with the entry shape, every dist route has an entry, every entry has a dist route, and declared top-level data `route` fields equal their entry route. Findings: `PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`, `PAGE_MAP_MISSING_ROUTE`, `PAGE_MAP_EXTRA_ROUTE`, `PAGE_MAP_DATA_ROUTE_MISMATCH`
   - `archetype-intent` verifies every route in `.indexability-intent.json` was built and carries robots `noindex`
   - `nav-closure` verifies every indexable built route is reachable from `/` over built `<a href>` links or declared in `.navigation-closure-intent.json`
   - `href-gate` verifies every internal href in the built output names a final URL: a same-site href passes only when its pathname is an exact `fileUrl` pathname of a built page, an exact path of a non-HTML file in `dist`, or the literal source of a `_redirects` `200` rule whose target resolves to a built page or file. Slash, `.html`, and case variants, an href matching a non-`200` `_redirects` source (the finding names the chain's final URL), a redirect source shadowing a built page or file, and an absolute self-link whose scheme or host differs from `policy.site` (the www/apex twin host counts as same-site) each block with `HREF_TARGET_MISSING` per occurrence plus one `HREF_TARGET_GROUPED:<href>:<final>:<count>` line per unique failing href. An `ok` target resolving to a built page also fails with `:missing-fragment` when its percent-decoded fragment id (`#id` on a route or a fragment-only href, other than `#`, empty and `#top`; a `:~:text=` directive is not an id) renders no element with that id on the resolved page, grouping under `<href>:<page>#<id>:<count>`. Splat `*` and `:` placeholder `_redirects` sources are a stated limit and never match; links matched only by a `prerender = false` route pattern and integration-injected routes such as `/_emdash/api/media/file/` are reported `HREF_TARGET_UNPROVEN` and never fail on their own. Follow [Failure Recovery](#failure-recovery) for URL and fragment findings.
   - `consent-lifecycle` finds no analytics Consent Mode lifecycle that can
     never open, using the shipped `dist/**/*.html` output and
     `analytics_config_path`; analytics detection keys on real loader scripts
     and consent calls in script bodies (plain string mentions do not count),
     and a missing `data-consent-accept` marker is a review finding, not a
     blocker
   - `csp-freshness` proves the built CSP evidence still represents the current
     contribution inputs: `verify-csp-freshness.ts` recomputes
     `contributions_sha256` and the compiled header from the same inputs the
     pre-build write-policy run used and compares both against the `csp` block
     in `dist/.build-origin.json`; any mismatch exits 1 with `CSP_STALE`, which
     means a contribution changed after the build and the site returns to the
     build owner. It also renders the expected `_headers` region from those
     inputs with the writer's own render function and compares it with the
     marked region of `dist/_headers`; a missing file exits 1 with
     `HEADERS_STALE` (reason `missing`), a file without markers with reason
     `no_region`, malformed markers with reason `malformed_markers`, and a
     differing region with reason `drift` — noncolliding foreign changes
     outside the region pass. All four return the site to the build owner. A site with no CSP inputs and no recorded `csp` block
     skips the record checks but never the file compare; a build predating the
     `csp` block while inputs exist is stale.
   - `schema-conformance` verifies bound schema-recommendations builds emit exactly one JSON-LD script containing one Schema.org `@graph` per planned route (noindex included) and per indexable unplanned route, resolve same-page `@id` references, and contain no producer tokens — planned expectations whose tokens bind nowhere print recorded unproven skips instead of failing
   - `form-declarations` verifies the Formspark forms the built pages render match `forms.yaml` both ways, per (route, action): every entry needs a built page at its source (`FORM_ROUTE_NOT_BUILT`) rendering a form to its action (`FORM_DECLARED_NOT_RENDERED`), every rendered submit-form.com form needs a matching entry (`FORM_UNDECLARED`) and method POST (`FORM_NOT_POST`), each (route, action) is declared once (`FORM_DUPLICATE_ENTRY`), no form keeps the deferred `formspark` action marker (`FORM_ACTION_UNWIRED`), an unparseable or null-row forms.yaml reports `FORMS_YAML_INVALID`, and a rendered form's `_redirect`/`_error` target whose path is not a built route on the build's own origin reports `FORM_TARGET_NOT_BUILT`. Its findings point to the producers: `finalize/forms-declaration` (which writes forms.yaml through `scripts/declare-forms.ts`) for missing or stale entries, `prep/forms-provision` (whose form-keys.yaml routes drive every entry) for a missing route or wiring, and the page templates for a rendered form posting elsewhere. Forms posting to another provider are out of its scope. `form-declarations` runs on the `build-verify` route only — forms.yaml does not exist yet at page-assembly-finalize.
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
   - No `<p set:html={md(` nesting in any component
   - No `RichBlocks` imports remaining
   - All sections props consumed (not just destructured)
   - All `<div set:html={md(` include map-specified `contentArea.proseClasses` or fallback `contentAreaClasses`
   - Content Specimen present in component library (when applicable)

**Commands** (the lead-in runs inside <project-path>):
```bash
# Baseline toolchain type check before the production build:
(cd <project-path> && npx astro check)
# Expect: exit 0 - zero errors; zero unclosed-tag errors required
(cd <project-path> && npm run build)
```

**CSP evidence pre-check:** Before running the gate registry, run freshness verification with the same contribution input flags used by the pre-build write-policy step. Omit inputs absent from that step and repeat `--embed` for every embed note; font delivery notes are discovered by name (`font-delivery.json`, `src/offers/<slug>/font-delivery.json`), so there is no font flag to pass. The check recomputes the fingerprint from the current inputs and renders the `_headers` region the writer would produce for them. A `CSP_STALE` result (record mismatch) or a `HEADERS_STALE` result (`dist/_headers` missing or its marked region absent, malformed or drifted, reason `missing`, `no_region`, `malformed_markers` or `drift`) blocks completion and returns the site to the build owner to rerun the pre-build write-policy step and rebuild.

```bash
bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <project-path> --dist-root <dist-root> [--analytics <analytics-config-path>] [--forms <forms.yaml>] [--embed <note.json>]...
```

**Gate list** (the single source of truth — this document does not enumerate gate commands):

Read `.claude/skills/dev-build-astro/verification-gates.json` and run its `gates` array in file order; file order is run order. For each gate:

- Skip the gate when `enabled` is `false`, or when the current route is not in the gate's `routes` array.
- Otherwise run `bun .claude/skills/dev-build-astro/<script>` with the gate's `args`. Each gate is its own Bash invocation — do not batch gates into loops or single commands, so a failure attributes to exactly one gate. Substitute `${key}` placeholders from the handoff inputs and outputs; `${dist_root}` resolves to `built_root` in `<project_path>/.build-published.json`. An unbound placeholder halts with the named input error `GATE_INPUT_UNBOUND` (matching the hook), naming the missing input.
- A non-zero gate exit BLOCKS completion; record the gate id and output in the report.

**Manual checklist commands** (checklist content, not gate-list entries — run inside <project-path>):
```bash
grep -rl 'SEO Principles\|Handoff Notes' src/data/ | head -5
# Expect: empty — writer metadata must not enter data files

grep -rn 'set:html=' src/components/ src/pages/ | grep -v 'md(' | grep -v 'sanitize'
# Expect: only non-markdown values

# Content completeness checks (Prohibition 6 — expanded to all .astro render files)
grep -rn "<p.*set:html={md" src/components/
grep -rn "RichBlocks" src/components/
# All MUST return empty
```

**Subroutine checks** (this subroutine's own verifiers — not gate-list entries; they are absent from `verification-gates.json` and are not part of the ordered gate list):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js <project-path>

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
- [ ] Largest JSON: [filename] ([size])

Content Safety Checks:
- [ ] `markdown-leak-dist` found no raw markdown in HTML output: [PASS/FAIL]
- [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]
- [ ] `default-404` found `dist/404.html` with the `noindex` robots token and zero canonical, `og:url`, or `twitter:url` head tags: [PASS/FAIL]
- [ ] `lighthouse-floor` verified the `.page-map.json` sample — home, then the first route of every page file rendering at least two built routes, then single-route pages (including rows whose `sources` resolve to zero or more than one `src/pages/` file) by path until five; a `PAGE_MAP_*` line is a `page-map` gate failure, not a floor result — at or above the 85 mobile performance floor using new measurements or reused passes: [PASS/FAIL]. Treat `LIGHTHOUSE_ENVIRONMENT:<route>` as inconclusive, rerun once on a quiet machine, and escalate a second environment result to the operator.
- [ ] `sitemap-shape` found a parseable `dist/.build-origin.json` carrying `site`/`base`/`format`/`trailing_slash`, a flat below-limit sitemap with indexable-route parity and no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries, and every indexable route's canonical/og:url/twitter:url head tag equal to the record-derived URL (split or multi-artifact sitemaps are review findings to clean, not FAILs): [PASS/FAIL]
- [ ] `csp-freshness` found the `csp` block in `dist/.build-origin.json` equal to the freshly recomputed `contributions_sha256` and header for the current contribution inputs, or the site carries neither inputs nor a recorded `csp` block: [PASS/FAIL]
- [ ] `page-map` found `.page-map.json` covering every dist route and entry with no `PAGE_MAP_*` findings: [PASS/FAIL]
- [ ] `archetype-intent` found every manifest-listed archetype route built and noindexed: [PASS/FAIL]
- [ ] `consent-lifecycle` found no permanently closed consent state (a missing `data-consent-accept` marker is a review finding, not a FAIL): [PASS/FAIL]
- [ ] `schema-conformance` found exactly one JSON-LD script containing one bound schema graph per indexable route with resolved same-page `@id` references and no producer tokens (unbound planned tokens count as unproven skips, not failures): [PASS/FAIL]
- [ ] `form-declarations` found the rendered Formspark forms matching forms.yaml both ways with no `FORM_*` findings: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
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
- **Route binding**: Gates bind skill routes through `"routes": ["<route>", ...]` and run only when the dispatch's resolved route is in the list. A route name absent from the skill's `routes:` map fails closed with `GATE_ROUTE_UNDECLARED`; a routes-bound file with no resolvable dispatch route fails with `GATE_ROUTE_UNRESOLVED`. A gate carrying `routes` together with a legacy `phases`/`phase` key fails with `GATE_BINDING_CONFLICT`; legacy `phases`/`phase` binding remains supported for non-routes-bound files.
- **`enabled` flag**: `enabled: false` skips a gate before binding or launch; absent or `true` runs it.
- **Argument binding**: `${key}` placeholders resolve from the dispatch handoff's inputs and outputs; a placeholder with no bound value fails the gate pre-launch with `GATE_INPUT_UNBOUND`, naming the missing input. `${dist_root}` resolves only to `built_root` in the published build record `<project_path>/.build-published.json` — a handoff-carried `dist_root` input never substitutes; a missing, unparseable, or stale record (record `built_at` earlier than dispatch open) fails `GATE_DIST_ROOT_FOREIGN_BUILD`.
- **Fail-closed**: Missing scripts, malformed JSON, and the binding errors above set a pending gate (block), rather than silently skipping.
- **Evidence gates**: In addition to `type: "script"` (default), the hook supports `type: "evidence"` for non-script BLOCKING checks using required evidence assertions from files/logs.
- **Architecture font, layout CSS, sitemap authority, archetype-intent, nav-closure, href closure, consent, and schema checks**: `verify-astro-architecture.js` checks 20-21, the global-CSS import check (22), motion mount (23), head-slot (25), sitemap pair (26), site-url pair (27), helper loading (28), and raster (29) are part of the architecture-compliance gate. `markdown-leak-dist`, `h1-meta-content`, `default-404`, `sitemap-shape`, `page-map`, `archetype-intent`, `nav-closure`, `href-gate`, `consent-lifecycle`, `schema-conformance`, and `form-declarations` are co-equal built-output gates. Gates currently marked `enabled: false` in the registry are skipped by both the hook and the Process gate list.
- **Navigation closure**: `nav-closure` is a co-equal built-output gate. Every indexable built route must be reachable from `/` over built `<a href>` links or declared in `.navigation-closure-intent.json`; missing `_navigation-spec.json` no longer vacuously passes, spec presence only runs shape validation. Present-but-invalid specs, orphaned indexable routes, and stale `.navigation-closure-intent.json` rows block.
- **Href closure**: `href-gate` is a co-equal built-output gate. An internal href whose pathname is not an exact `fileUrl` pathname of a built page, an exact non-HTML `dist` file path, or the literal source of a `_redirects` `200` rule whose target resolves blocks with `HREF_TARGET_MISSING` per occurrence plus one `HREF_TARGET_GROUPED:<href>:<final>:<count>` line per unique failing href; that covers slash, `.html`, and case variants, non-`200` redirect sources (the finding names the chain's final URL), redirect sources shadowing built pages or files, scheme or www/apex-twin self-links, and a percent-decoded fragment id (`#id`, or a fragment-only href, other than `#`, empty and `#top`; a `:~:text=` directive is not an id) absent from the built page an `ok` outcome resolves to, reported as `missing-fragment` under `<href>:<page>#<id>:<count>`. Splat `*` and `:` placeholder `_redirects` sources are a stated limit and never match. Links matched only by a `prerender = false` route pattern and integration-injected routes such as `/_emdash/api/media/file/` are reported `HREF_TARGET_UNPROVEN` and never fail on their own. Follow [Failure Recovery](#failure-recovery) for URL and fragment findings.
- **Mockup prefix fixtures**: `mockup-prefix` is not a consumer gate — it carries no `verification-gates.json` entry and runs only as the hermetic `--self-test` corpus in the fixture suite. `phases/build-mockup` invokes the same verifier against the real transformed mockup dist and runs the separate temporary-prefix HTTP check.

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
| Post-build | Missing sitemap, or `SITEMAP_UNNECESSARILY_SPLIT`/`SITEMAP_MULTIPLE_ARTIFACTS` review findings | Verify the Check 26 config/finalizer pair, then rerun the canonical Astro build closure; below-limit builds should leave only `dist/sitemap.xml` — a split or extra-artifact sitemap is a review finding to clean, not a gate failure |
| Post-build | `SITEMAP_NOINDEX_LISTED` | Repair the Check 26 config/finalizer pair and rerun the canonical Astro build closure. Do not hand-edit `sitemap({ filter })`; if the page should be indexed, remove the page-level robots `noindex` source instead. |
| Post-build | `SITE_URL_PAIR_STALE` or `SITE_URL_MISSING` | Repair the Check 27 config/helper pair through the Step 3C migration in `environment-check.md`, then rerun the canonical Astro build closure; the build supplies `SITE` through `.env.production` from the handoff `site_url` |
| Post-build | Relative, duplicate, mixed-host, malformed, dirty (`SITEMAP_DIRTY_LOC`), or out-of-parity sitemap `<loc>` | Fix sitemap generation so `dist/sitemap.xml` contains one absolute `<loc>` per indexable route equal to the `dist/.build-origin.json`-derived URL |
| Post-build | `SITEMAP_ORIGIN_MISSING` or `SITEMAP_ORIGIN_MALFORMED` | Follow the `Existing-site canonical repair` section in `kit/README.md`: install the `build-origin` integration beside `astro.config.mjs`, then rerun the canonical Astro build closure so the build writes `dist/.build-origin.json` |
| Post-build | `CSP_STALE` | A CSP contribution input (analytics, forms, font delivery, or embeds) changed after the build. Rerun the pre-build write-policy step from `phases/setup.md` against the current inputs, then rerun the canonical Astro build closure so `dist/.build-origin.json` records the new `csp` block |
| Post-build | `HEADERS_STALE` | The built `dist/_headers` is missing, carries no or malformed region markers, or its marked region differs from the writer's render of the current inputs. Rerun the pre-build write-policy step from `phases/setup.md` against the current inputs, then rerun the canonical Astro build closure so `dist/_headers` carries the rendered region |
| Post-build | `HEAD_TAG_MISSING`, `HEAD_TAG_DUPLICATE`, `HEAD_TAG_MISMATCH`, or `HEAD_NOINDEX_TAGGED` | Route the route's canonical, `og:url`, and `twitter:url` head tags through the shared `pageUrl` helper so each emits once on indexable routes and not at all on `noindex` routes, then rerun the canonical Astro build closure |
| Post-build | `FOUR_OH_FOUR_NOINDEX_MISSING` or `FOUR_OH_FOUR_TAGGED:<tag>` | Rebuild `src/pages/404.astro` so it emits a `noindex` robots meta and no canonical, `og:url`, or `twitter:url` head tags, then rerun the canonical Astro build closure |
| Post-build | `PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`, `PAGE_MAP_MISSING_ROUTE`, `PAGE_MAP_EXTRA_ROUTE`, or `PAGE_MAP_DATA_ROUTE_MISMATCH` | Restore the bindings chain: confirm `page-assembly-finalize` wrote `.page-bindings.json`, installed `page-map-writer.cjs`, and that `astro.config.mjs` carries the `page-map` hook; fix the named binding or data `route` and rerun the canonical Astro build closure. Do not hand-edit `.page-map.json`. |
| Post-build | `FORM_UNDECLARED`, `FORM_DECLARED_NOT_RENDERED`, or `FORM_ROUTE_NOT_BUILT` | Declaration and rendered forms disagree. Rerun `finalize/forms-declaration` (`scripts/declare-forms.ts`) so forms.yaml is rewritten from the current form-keys.yaml; a route the site renders but form-keys.yaml lacks goes back to `prep/forms-provision` to record it. Old-shape entries without `owner`/`form_key` are deleted first, then the script rewrites them. Never hand-edit forms.yaml. |
| Post-build | `FORM_DUPLICATE_ENTRY`, `FORM_NOT_POST`, or `FORM_ACTION_UNWIRED` | Fix duplicated entries through `finalize/forms-declaration`. For a form posting GET or carrying the deferred `formspark` action marker, fix `prep/forms-provision` or the page template. Then rerun the canonical Astro build closure. |
| Post-build | `FORM_TARGET_NOT_BUILT` | Point the named `_redirect`/`_error` target at a built route: wire the form's `thank_you_path`/`site_url` correctly in the page template or `prep/forms-provision`, or make `finalize` emit the missing status page. Then rerun the canonical Astro build closure. |
| Post-build | `FORMS_YAML_INVALID` | Restore a valid forms-config-v1 copy of forms.yaml with other owners' entries intact. The writer reads the existing manifest to preserve those entries. Rerun `finalize/forms-declaration`, then rerun the canonical Astro build closure. |
| Post-build | URL resolution findings (`HREF_TARGET_MISSING` / `HREF_TARGET_GROUPED`) | Replace each named href with its final URL in the site's source data or components for Astro projects, or in CMS content for EmDash pages. Then rerun the canonical Astro build closure. |
| Post-build | `missing-fragment` | Restore the server-rendered target ID where its owner should render it. If the section should show a form, restore it in composition. If the link points to the wrong target, fix the link at its origin. Then rerun the canonical Astro build closure. |
| Post-build | Open analytics consent lifecycle | Return to analytics implementation, emit the configured default and mode-appropriate opener; `CONSENT_ACCEPT_MARKER_MISSING` is a review finding, wire `data-consent-accept` on the accept control, no gate failure |
| Post-build | `FIRST_PAINT_HIDDEN` with a differing `src/scripts/motion-observer.js` | Re-copy `kit/pattern-motion-observer.js` per `libraries/motion-mount-guide.md` when the site copy is an unmodified older kit copy, then rerun the canonical Astro build closure |
| Post-build | `LIGHTHOUSE_FLOOR:<route>` | Fix the under-floor page per `libraries/performance-checklist.md`, then rerun the canonical Astro build closure |
| Post-build | `LIGHTHOUSE_ENVIRONMENT:<route>` | Measurement result, not a site defect: rerun the gate once on a quiet machine; a second environment result goes to the operator |
| Post-build | `LIGHTHOUSE_RUN_FAILED:<route>` | Rerun the gate's page URL with Lighthouse and fix the page or its resources |
| Post-build | `LIGHTHOUSE_CHROME_MISSING` or `LIGHTHOUSE_PLAYWRIGHT_MISSING` | `npx playwright install chromium`, then rerun the gate |
