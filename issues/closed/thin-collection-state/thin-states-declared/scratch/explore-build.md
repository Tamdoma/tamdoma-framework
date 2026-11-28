# Exploration Report: thin-states-declared, build/render lane

Repo root: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared`
All paths below are repo-relative. Scan of the current worktree.

---

## 1. `.claude/skills/dev-build-astro/kit/section-content.ts` (595 lines) - paragraphGroups

### Exact implementation, lines 371-398

```ts
371: const blockSyntaxLine = /^(\s*[-*+>|#]|\s*\d+\.)/;   // opens block markdown: list item, table row, quote or heading
374: const continuationLine = /^(\s*[-*+>|]|\s*\d+\.)/;  // continues the paragraph before it; a heading never does
377: const headingStart = /^\s*#+\s/;

/**
 * Markdown split into paragraph groups: lists, tables and quotes stay with the paragraph before them; a heading starts a group
 * and keeps the paragraphs under it, and the first heading also joins a single plain intro line before it (a one-question FAQ
 * is one group: its intro line, the question and its answer).
 */
384: export const paragraphGroups = (markdown: string): string[] =>
     markdown
       .split(/\n\n+/)
       .filter((unit) => unit.trim() !== '')
       .reduce<string[]>(
         (groups, unit) =>
           groups.length > 0 && (
             continuationLine.test(unit)
             || (/^\s*#+\s/m.test(groups[groups.length - 1]) && !headingStart.test(unit))
             || (groups.length === 1 && headingStart.test(unit) && isPlainProse(groups[0]))
           )
             ? [...groups.slice(0, -1), `${groups[groups.length - 1]}\n\n${unit}`]
             : [...groups, unit],
         [],
       );
```

`isPlainProse` (lines 421-422):

```ts
export const isPlainProse = (content: string): boolean =>
  !/\n\s*\n/.test(content.trim()) && content.split('\n').every((line) => !blockSyntaxLine.test(line));
```

### Export and consumption

Exported as a bare `export const`. Nothing in the framework repo imports `paragraphGroups` yet (no importer in `.claude/`). The kit file is copied byte-unchanged into consumer projects at `src/utils/section-content.ts` (doc comment at the top of the kit file). Related helpers in the same file that the walk thin forms also use: `proseBody` (~line 445), `markdownItemCount` (~line 355), `leadingIntro` (~line 428), `blocksMarkdown`, `remainingBlocks`, `headingUnits` (line 401). The file has zero imports, so it copies anywhere with no dependency closure.

### Verification vs the walk - PASS for the functions, one file-level diff

Compared against the walk copy at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/utils/section-content.ts` by extracting doc comment plus implementation of each function:

- `paragraphGroups`: identical, byte for byte
- `isPlainProse`: identical
- `markdownItemCount`: identical
- `leadingIntro`: identical
- `proseBody`: identical

The files as a whole are NOT byte-equal. Exactly one diff, line 97: the walk has `export type Surface = 'canvas' | 'mist' | 'brand' | 'deep';` (site-specific surface union); the kit has `export type Surface = string;`. The design claim ("paragraphGroups already sits in kit/section-content.ts byte-equal to the walk") holds for the function; the file differs by that one type line.

Behavior matches the described walk behavior by construction: a unit opening with a list item, table row or quote (`continuationLine` includes `|`) joins the previous group; a heading starts a group and keeps the paragraphs under it; a first single plain-prose intro line joins the following first heading group, which is the one-question-FAQ-with-intro case.

---

## 2. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (183 lines)

### How components are built today

Seven steps: Step 1 reads comp definitions from `_component-library.html` plus `_component-map.json`; Step 2 builds `interface Props` (container + block pattern, `blocks[]` for section containers); Step 3 typed nav shell from kit templates; Step 4 HTML-to-Astro conversion; Step 5 image variants; Step 6 OverflowContent wiring; Step 7 writes files to `src/components/[category]/[ComponentName].astro`.

Key Step 2 rules: every markdown-typed prop renders through `md()`/`set:html` (block) or `mdInline()` (inline); prose rendering driven by the component map; href-bearing props come from props or data, never derived from sibling slugs. The Props contract is a literal `interface Props` or `type Props = {...}` only - anything else surfaces as a `props-unavailable` finding.

### data-section root - Step 4 item 6 (lines 128-129)

```md
6. **Add `data-section` attributes** using the root name (strip `comp-section-`, `comp-block-`, or `comp-` prefix in that specificity order from the component ID)
   - A section container root also renders `id={sectionId}`, copied from `kit/pattern-section-container.astro`. It replaces any literal mockup root id, so the composition consumer id that page-assembly passes lands on the root and lock fragments resolve. `data-section` stays a literal string.
```

Validation checklist lines 178-179 repeat both as checks.

### Collection rendering guidance today

None. The document never mentions collections, thin states, item counts, data-state, or fallback rendering. Step 6 handles overflow only (too much content), never too little. The thin-form guidance lands naturally as a new item in Step 4 (the conversion step, which already owns conditional markup wiring) plus a validation checklist line. The design leaf architecture lists this file as owned.

### How kit patterns are copied (instruction styles)

- Adapt-reference style, line 129: the root shape is "copied from `kit/pattern-section-container.astro`" - replicate the pattern with the component's own names.
- Instantiate style, line 115: "Instantiate `kit/typed-header-template.astro` ... per `libraries/typed-nav-rendering.md` Slot Recipe. Never rebuild the nav shell or mobile drawer from mockup HTML."
- Byte-copy style (kit/README.md): "Copy `pattern-page-url.ts` byte-unchanged to `./src/scripts/page-url.ts`. Do not adapt it; the architecture check enforces exact kit parity." For section-content.ts: "Copy `section-content.ts` to `./src/utils/section-content.ts`." - plain copy, no parity gate on that file.

---

## 3. `.claude/skills/dev-build-astro/kit/pattern-section-container.astro` (full file, 22 lines)

```astro
---
// Component: Section[Name] (section container root)
// Purpose: Root element every section container copies (component-build Step 4)
// Usage: <SectionFaq sectionId="faq">...</SectionFaq>
//
// Root attributes:
// - data-section is the static component root name (component-build Step 4.6).
//   verify-mockup-fidelity.js identifies components by it, so it stays a literal string.
// - id is the composition consumer id that page-assembly passes as sectionId.
//   It replaces any literal mockup root id so lock fragments (/page/#<id>) land on this element.

interface Props {
  sectionId: string;
  className?: string;
}

const { sectionId, className = '' } = Astro.props;
---

<section data-section="section-name" id={sectionId} class:list={['section-name', className]}>
  <slot />
</section>
```

No `data-state` and no conditional rendering anywhere in the pattern today. The design leaf owns this file; the attribute would be added here.
## 4. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (305 lines)

### Structure

Gate 3 check groups (lines 82-172): 1 Architecture Compliance, 2 Data Granularity, 3 Content Safety, 4 Page Composition Compliance, 5 Content Completeness. Each dist-bound check inside group 3 is written as a backtick-quoted gate id followed by a behavior sentence:

```md
107:   - `markdown-leak-dist` finds no raw markdown syntax in built HTML output
108:   - `h1-meta-content` finds exactly one non-empty H1 in each built HTML route
110:   - `first-paint` verifies every built HTML route's first-viewport candidates (direct text, media, `url()` backgrounds, `data-lcp`) are visible at first paint, at 412x823 and 1440x900, by comparing a frozen-animation stubbed-IntersectionObserver pass against a settle-then-scroll pass; emits `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>` per hidden candidate ...
```

The verification report template repeats each as a PASS/FAIL checklist line, e.g. line 225: `- [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]`. A Failure Recovery table starts at line 271 with one row per finding code, e.g. `Post-build | `FIRST_PAINT_HIDDEN` with a differing src/scripts/motion-observer.js | Re-copy kit/pattern-motion-observer.js per libraries/motion-mount-guide.md ...`.

A new data-state gate adds: one bullet in group 3, one checklist line in the report template, Failure Recovery rows, and a verification-gates.json entry.

### How checks run on dist - the verification-gates.json contract

`.claude/skills/dev-build-astro/verification-gates.json` (387 lines, `$schema: verification-gates-v1`) is the machine registry consumed by `.claude/hooks/scripts/run-verification-gates.ts`, invoked from SKILL.md line 471 as `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`. Every dist-bound gate entry has this exact shape (default-404 verbatim):

```json
{
  "id": "default-404",
  "routes": ["default", "build-verify", "page-assembly-finalize"],
  "blocking": true,
  "script": "scripts/verify-404.js",
  "args": ["${project_path}", "--dist-root", "${dist_root}"],
  "description": "Verifies the built site emits a real dist/404.html and rejects meta-refresh redirect stubs. ...",
  "timeout_ms": 15000,
  "artifacts": []
}
```

Conventions across all 17 entries: `blocking: true`; script path relative to the skill root; `${project_path}` as argv[0] positional, then `--dist-root ${dist_root}` for dist-bound gates; `timeout_ms` 15000 for pure static checks, 600000 for the two browser checks (`first-paint`, `lighthouse-floor`); `artifacts` usually empty. Gates needing the component library pass the directory: `--component-library-path ${component_library_path}` (architecture-compliance, composition-coverage). No existing gate passes a `_component-map.json` file path, so a data-state check either takes the library directory and joins, or introduces a new substitution. `component_library_path` is already an optional input of post-build-gate (frontmatter).

### Dist-root plumbing

All dist-bound scripts resolve dist through `scripts/lib/dist-dir.js`: `parseDistRoot(argv)` reads `--dist-root` (legacy `--dist-dir` refused as DIST_ROOT_LEGACY_FLAG); `assertDistRoot(projectPath, distRoot)` refuses DIST_ROOT_NOT_FOUND/NOT_DIRECTORY/EMPTY/FOREIGN_BUILD by comparing `dist/.build-origin.json` `build_id` with the project `.build-published.json` `build_id`. Gate CLI pattern (verify-404.js): positional project path first, findings one per line to stderr shaped `CODE: detail`, `verify-x: ok` on stdout, exit 1 on findings, plus a `--self-test` mode over `scripts/fixtures/<gate>/` cases driven by package.json scripts like `test:sb-404-gate`.

---

## 5. `page-assembly-finalize.md` - exact path and the paragraphGroups delivery claim - VERIFIED

Exact path: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (not phases/), version 1.2.1.

Step 13, lines 337-339:

```md
### Step 13: Install Section Content Reader

Copy `../../kit/section-content.ts` to `[output_path]/src/utils/section-content.ts`. Its `normalizePage` is the mandated read for all section entries in generated pages and components; page batches consume it as the mandated API but cannot read kit files themselves.
```

Validation checklist line 376: `- [ ] `kit/section-content.ts` was copied to `src/utils/section-content.ts`.`

The design claim holds: `paragraphGroups` reaches consumer sites inside that copy. The leaf uses it and does not own it - no change needed for delivery, only component-side consumption.

---

## 6. `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md` (127 lines, read completely)

- Purpose: cross-reference `comp-*` definitions against existing Astro components for gaps and drift. Phase 3B, after mockup analysis, before content extraction.
- Blueprint chain HALTs when `component_library_path` is absent (`HALT: MISSING_INPUT`); standalone/legacy/ad-hoc mode skips the phase entirely.
- Step 1: extract every element with an `id` matching `comp-*` from the library HTML, capturing canonical markup (tag structure, class strings, element hierarchy).
- Step 2: read the co-located `_component-map.json`, validate `$schema: "component-map-v1"`, extract `astroComponent`, `status`, `category`, `notes`, `contentArea` per entry; expose `proseClasses` and `overflow` downstream. No mention of any state field - a `thin_form` read belongs in this extraction list.
- Step 3 gap analysis: status matched/inline/needs-creation handling; drift detection; styling-mechanism drift (Tailwind-expressible properties must not move into `<style>` blocks); nav hierarchy coverage strategies A/B with HALT NAV_COVERAGE_FAILED in strict mode.
- Naming convention table: `comp-section-hero` -> `data-section="hero"`; `comp-block-feature-item` -> `data-section="feature-item"`; `comp-footer` -> `data-section="footer"`. Enforced by `verify-mockup-fidelity.js` `compIdToRoot()`. Quote: "The `data-section` attribute is the link between the design library definition and the built component - both producer (design-create-components) and consumer (dev-build-astro) must use this naming rule."
- Authority rule: the component library is authoritative for component internals; composition maps are authoritative for page-level composition.

No mention of states, specimens, or thin anything.
## 7. Required-field check text - `content-extraction.md` Step 3c (lines 232-233)

Verbatim:

```md
3c. **Required-field validation**:
   After the composition-override merge, the required-field check splits on whether the section carries a binding. A bound section checks only `binding.shown`. A valid `binding.outside` map exempts the props it declares. A malformed map exempts nothing. For the remaining shown props, resolve `binding.props` literals and refs against declared `sources` (block-carried values count). HALT with `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>` if a shown prop has no binding, or if it resolves blank and `blankShownCovered` returns false. The predicate exempts a blank ref-bound non-heading prop only when another prop of the same section renders non-heading body text from the same writer source. To qualify for the exemption when writer evidence is available, the source's H1/H2 text must also appear in an entry prop outside `blocks`. Blank shown headings and blank shown literals still halt. A section without a binding checks each field in the role's shape-defining `required_fields[]` from `.claude/skills/_shared/schemas/section-shape-contract.ts` (read the role from `content_atoms[].role` in atom mode or top-level `shape` in legacy mode) against the structured section entry's top-level field of the same name; if it is missing or normalizes to an empty string, HALT with `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>`.
```

Related line 216: props-only sections - "a bound section with an empty `shown` prop or an unbound section with an empty stats payload fails `SECTION_FIELD_EMPTY`". End of 3c: composition `props` can never satisfy a dataSource-owned defining prop (related-links `links`).

---

## 8. Required-field rule - `kit/contracts.md` Section G (lines 353-355)

```md
## G. Required Section Fields

Required fields come from each composition section's `binding.shown` — the prop names the approved design renders, learned before output and recorded in the composition — when the section carries a binding; a `binding.outside`-declared prop may stay empty. If a required shown prop resolves blank, `blankShownCovered` must pass or extraction halts with `SECTION_FIELD_EMPTY`. The predicate exempts a blank ref-bound non-heading prop only when another prop of the same section renders non-heading body text from the same writer source. To qualify for the exemption when writer evidence is available, the source's H1/H2 text must also appear in an entry prop outside `blocks`. Blank shown headings and blank shown literals still halt. A section without a binding keeps the role's `required_fields` contract: shape-defining collections (`stats`, related-links `items`, child-listing `items`) stay required by role via the section-shape vocabulary. The same split holds for props-only sections — bound ones check `shown` only — while an unbound props-only section keeps the stats-item contract (each `stats[]` item's `value` and `label`).
```

Closing line: "Consumed by `subroutines/finalize/coverage.md` Step 4.1." Both texts name `blankShownCovered` with no collection-vs-scalar split - that is what the leaf edits (design Correction 4: blankShownCovered stops applying to collection props only; scalar coverage unchanged).

Live blankShownCovered locations, grep-verified:

- Definition: `.claude/skills/_shared/libraries/binding-resolution/index.js`
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` line 31 (destructure import), lines 527/606/721 (`collectionSpec` reads), line 1063 `if (!blankShownCovered(field, { props, render, units: inventory }))` inside shownErrors (comment at line 1019)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` lines 5, 301, 317 (shownFieldErrors)
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` lines 100, 1194

Collection-prop detection source of truth: `.claude/skills/_shared/schemas/section-shape-contract.ts` - `PropSpec = PropKind | CollectionSpec` (line 28); `CollectionSpec` is the object form `{ kind, item_fields, required?, nested? }` (lines 21-26). `derive.ts` lines 99-100 read it exactly as the design states: `typeof spec === 'object' && spec !== null ? spec as CollectionSpec : undefined`. Example CollectionSpec rows: lines 63, 163, 276, 356, 453.

---

## 9. `_component-library.html` generation and the specimen mechanism

Producing skill: `design-create-components`. The library HTML is agent-authored during the phase; there is no generator script.

- `.claude/skills/design-create-components/subroutines/build/component-construction.md` Step 3 (line 139): "Build _component-library.html. Isolated component definitions with `comp-*` IDs ... This is the authoritative reference for component internal structure." Step 2: wrapper `<div id="comp-section-{root}" class="comp-wrapper">`; real content from `content_path` (never lorem ipsum); paragraph census - rendered `<p>` count must be >= source paragraph count.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` Step 6 (line 273) same; Step 7 builds `_component-map.json`; Step 8 "Add Content Specimen" (line 341): "Include Content Specimen section demonstrating all HTML elements that `md()` can produce. Tier 1 (visible): Real content preview - h3 heading + body paragraphs with bold and links. Tier 2 (collapsed `<details>`): Complete element reference - h4, ul, ol, blockquote, table, hr, a, strong." The specimen is one library section, taxonomy position 11 per `libraries/component-taxonomy.md` line 53.
- Map schema: `.claude/skills/design-create-components/kit/contracts.md` lines 170-215. Fields: astroComponent, status, source, category, mount, notes, imageVariant, imageVariantOf, requiresImage, imageTreatment, contentArea, consumes_shape, markdownFields. **No `thin_form` field exists today** - grep for `thin_form` across the entire repo returns zero matches. The schema table is where the new optional field lands.

Specimen mechanism on the consumer side: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` lines 330-360. Verbatim comment: "A wrapper may show the component in several states, each carrying `data-section="<root>"` (#641): the built component passes when it matches any one specimen, and a no-match compares against the first tag-matching specimen (or the first specimen when no tag matches)." `descendantDataSections()` (lines 107-118) collects descendant elements carrying `data-section` inside the comp element's range via `scanElements` from `scripts/lib/comp-section-scan.js`. The matcher compares tag + class only, never data-state. One hard constraint: duplicate `data-section` keys across DIFFERENT component files are a hard error (lines 232-238) - a thin specimen must live inside the same comp-wrapper as the full specimen, and inside one .astro file (line 216 comment: "A file may carry several literal markers (a composed component or several state specimens)").

---

## 10. Build-entry fixture pipeline

### The test

`.claude/hooks/tests/page-data-build-entry.test.ts`. It is NOT path-ignored in hooks:selftest, so it runs in the default lane (unlike validate-handoff-schema.test.ts, which is ignored there but covered by test:wiring-checks). Header lines 5-8: "It runs in hooks:selftest exactly the way build-routes.test.ts does: that file is not path-ignored and relies on per-test timeouts above the 30s default, so this file does the same (300s per test)." Spawn timeout inside `run()` is 280000 ms. No entry exists in `.claude/hooks/selftest-timings.json` for this file.

### Measured durations on this machine

- Legacy lane (bare index.astro, full entry chain including CSP compile and astro build): 687 ms for the whole test.
- Full pipeline (media pool + publisher map/publish + derivation of two members + CSP + astro build of a rest route plus static page): 1165 ms for the whole test including fixture creation with sharp raster generation. A thin-state fixture of similar size lands in the same ~1 s per entry-run ballpark.

### Fixture anatomy (shape of makeScenario)

```
<tmp>/                                    fs.mkdtempSync(path.join(os.tmpdir(), 'build-entry-'))
  .spec/shared/business/media/photos/hero.jpg
  .spec/shared/business/media/web/photos/hero-aaaa1111.webp   real sharp-generated webp
  .spec/shared/business/media/web/photo-map.json            {revision, recipe_version, entries[]}
  .spec/shared/business/media/video-uses.json               {uses: []}
  writer/manifest.yaml                    units[]: unit_id/unit_type/path/route/status
  writer/<member>.md                      YAML frontmatter + <!-- section: hero --> + <!-- METADATA -->
  compositions/_secondary-units.txt
  compositions/templates/service.json     template-composition-v1 with binding {consumer_id, sources, props, shown}
  compositions/assignment-manifest.json
  design/components/_component-map.json   OUTSIDE the project, "as component-build leaves it"
  project/                                the astro project
    node_modules -> symlink to the repo's own node_modules
    astro.config.mjs   trailingSlash never, build format file
    package.json       scripts.build = 'node node_modules/astro/bin/astro.mjs build' (no .bin shims in a symlinked node_modules)
    src/pages/[...service].astro   rest route reading import.meta.glob('../data/service/*.json')
    src/pages/index.astro          static
    public/site-media-map.json     generated by the REAL publisher map command during fixture setup
```

### How page data flows in

Pages do not statically import data. `[...service].astro` uses `import.meta.glob("../data/service/*.json", { eager: true })` inside `getStaticPaths()` and reads `data.sections.hero` typed props directly. The fixture does NOT copy `kit/section-content.ts` and does not run `normalizePage`. A thin-state fixture needs `src/utils/section-content.ts` in the project if the fixture component calls `paragraphGroups`/`proseBody` - trivial, since the kit file has zero imports.

### How components are written in fixtures

Real minimal .astro files, hand-written inline in the test as template strings - NOT copied kit patterns, no layouts, no Tailwind. Page files carry the markup directly. A thin-state fixture component (a SectionFaq-style port of the walk pattern) would be written by the test as a real component file under `project/src/components/`, following whatever kit note-card pattern the leaf adds.

### How dist output is asserted

Direct assertions on built files: `fs.existsSync(path.join(s.project, 'dist', 'services', 'plumbing.html'))`; `html` `.toContain(...)`; derived JSON assertions; ordering proofs (`site-media-map.json.published.json` mtime before derived JSON mtime); `dist/_headers` contains `tamdoma:headers:begin` and `Content-Security-Policy`.

### Helpers for end-to-end fixture builds

1. The test's own local helpers (`run`, `writeFile`, `writeJson`, `makeScenario`, `entryArgs`, `readData`) are file-local, not exported - a new test copies the recipe. The file itself says its anatomy "copies three harnesses: build-routes.test.ts (symlinked node_modules scratch astro site), site-media-publisher.test.ts (sharp raster pool + real map command), and extract-template-family-fixtures/pass-image-fold (writer page + composition binding shapes)".
2. `.claude/skills/_shared/libraries/fixture-install/index.mjs` - `createFixtureRoot(sourceDir, { installs })`: copies a committed fixture dir into a tmp root outside any git repo (asserts no .git ancestor), runs `bun install --backend=copyfile` per install dir, returns root/dispose. Heavier (real install) than the symlink recipe; used by the e2e specs.
3. Media skip: the legacy lane passes only `--project` and everything media/derivation is skipped; the publisher tolerates an absent pool ("an absent pool plans and publishes nothing"). A thin-state fixture can run the writer+compositions lane with no media pool at all when no component requires images - the committed-map generation step is then unnecessary.

### .build-published.json caveat for gate testing

`assertDistRoot` requires `dist/.build-origin.json` `build_id` to equal project `.build-published.json` `build_id`. The plain fixture config writes neither. Options: (a) install `kit/pattern-build-origin.cjs` into the fixture astro.config.mjs per kit/README "Existing-site canonical repair" (byte-copy plus createRequire wiring); (b) hand-write both records for red/green script tests - the design (Correction 2) explicitly expects the check script "proven red and green on hand-written dist and page data" first, with the generated-component proof on a real build.

### Playwright in fixtures

No fixture in `dev-build-astro/test/` or `.claude/hooks/tests/` builds a project through build-entry and then drives it in a browser in one flow. Existing browser use:

- `scripts/verify-first-paint.js` and `verify-lighthouse-floor.js` drive headless Chromium against real published builds: serve dist through `_shared/libraries/static-http.mjs` `serveStatic`, launch via `_shared/libraries/browser-owner/index.mjs` `launchTestBrowser(chromium, { channel: 'chromium', headless: true })`, import playwright dynamically with a FIRST_PAINT_PLAYWRIGHT_MISSING closed failure.
- `test/declared-surfaces/` and `test/emdash-kit/` are committed e2e fixtures with their own `playwright.config.ts` + `e2e.spec.ts`, run through package.json scripts `test:e2e:declared-surfaces` / `test:e2e:emdash-kit` (Playwright runner, workers 1, chromium project, browser-owner ensure). They are full committed site fixtures, not build-entry scratch scenarios.

All pieces for "scratch fixture plus headless Chromium assertion in one bun test" exist; no exact precedent.
## 11. HTML-reading helpers for dist checks

1. **node-html-parser** - repo dependency (package.json line 260, `^6.1.13`; parse5 ^7.2.1 also present at line 261). Import style everywhere: `const { parse } = require('node-html-parser');`. Used by `scripts/verify-404.js` line 5, `verify-consent-lifecycle.js` line 7, `verify-form-declarations.js` line 19, `verify-schema-conformance.js` line 5, `verify-sitemap.js` line 5, and `_shared/libraries/meta-slice/index.js` line 3. Usage idiom: `parse(html).querySelector('head')`, `querySelectorAll('meta')`, `getAttribute`. Natural fit for a data-state check: `root.querySelectorAll('[data-section]')` then read data-state attributes - no browser needed.
2. **scripts/lib/dist-dir.js** - `parseDistRoot(argv)`, `assertDistRoot(projectPath, distRoot)`, `readPublishedBuild`. CommonJS require from scripts.
3. **scripts/lib/walk-files.js** - `walkFiles(dir, ext)` and `walkFilesCached`. Route mapping idiom from verify-first-paint.js line 171: `'/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '')`.
4. **_shared/libraries/meta-slice/index.js** - `extractMetaSlice(distPath)`: walks dist HTML, parses with node-html-parser, returns per-route records (robots, title, h1, description). Head-meta focused, but proof of the parse-dist idiom.
5. **scripts/lib/comp-section-scan.js** - `scanElements(source)` quote-aware tag tokenizer with element ranges, `attrValue(openTag, name)`, `extractCompSections(html)`. For SOURCE .astro/library HTML (verify-mockup-fidelity), not dist. Dist checks prefer node-html-parser.

Gate script CLI pattern (verify-404.js): positional project path first, `--dist-root` required, findings one per line to stderr shaped `CODE: detail`, `verify-x: ok` on stdout, exit 1 on findings, `--self-test` mode over `scripts/fixtures/<gate>/` cases registered in package.json (e.g. `test:sb-404-gate`). The data-state check should follow this shape: `scripts/verify-<name>.js`, self-test fixtures under `.claude/skills/dev-build-astro/scripts/fixtures/`, a package.json script, and a verification-gates.json entry.

---

## 12. Buffalo walk availability

**In this repo: no walk source code.** Zero matches anywhere in the worktree for a `SectionNote.astro` file, `thin_form`, or `data-thin-form`. What exists in-repo:

- `.claude/skills/dev-build-astro/test/buffalo-snapshot/` - checked-in deliverables snapshot (writing pages, compositions, `_component-map.json`, site-media-map, meta-lookup, members lists, expected-outcomes). README documents the source: repo `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, HEAD `6159d9942a53b51d57d6d82d58e14d5312ae4f24` copied 2026-11-24; one page copied at `ceaa72a8823b1d6e917516df82808781cb530fe0` - the design cites walk HEAD `ceaa72a88`, consistent.
- The snapshot `_component-map.json` line 926 already carries `comp-section-note`: `{status: "matched", source: "content", category: "layout", consumes_shape: ["section-intro"], markdownFields: ["body"], astroComponent: "layout/SectionNote.astro"}`, notes field quoting the walk selection rule verbatim ("Replaces every section whose card list is empty ... a collection section ... with 0 or 1 item renders as this, whatever its stem, except one FAQ question ... Consecutive notes drop their top padding into one stack."). No thin_form field on any entry. A fixture build can reference comp-section-note as the thin form target without inventing it.
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/buffalo-cut/` - composition-maps plus dist snapshot for finished-site review. Its `templates/service-location.json` rationales quote the thin-state rule about 10 times. Its `dist/` HTML has no `data-state` attributes at all (grep: no matches) - expected, the walk writes none.
- `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md` - the canonical-section library entry. Its Verifiers cite "the `_component-notes.md` thin-state rule" that does not exist in the framework; its `## Migration Note` prescribes the per-member swap the design rejects as Q3c - the leaf removes that line. `comp-section-text-units.md` line 64 cites the same missing rule.
- `test-verify/test/site-capture-reuse.test.ts` and `site-capture-by-unit.test.ts` - the separate thin-state-in-capture lane. `_shared/libraries/page-measure.mjs` line 705 already reads data-state in EXPR_STRUCTURE: per section `{ section, layout_shape, ...(s.getAttribute('data-state') ? { state: s.getAttribute('data-state') } : {}) }`. The capture side already landed; this leaf is the writer.

**The walk itself is on disk externally** at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`. Verified external facts:

- `website/src/components/layout/SectionNote.astro` exists. Logic: `text = proseBody(body, blocks, [heading])`; `long = paragraphGroups(text).length > 1`; long copy renders `<SectionSplitProse>` instead; otherwise a compact tinted card in `<section data-section="note" data-surface={background || 'canvas'} id={sectionId} class="bg-surface-canvas py-10 lg:py-14 [[data-section=note]+&]:pt-0" style={surfaceStyle(background)}>` with H2 left and markdown body right in one card grid. **No data-state and no data-thin-form anywhere in the walk** - both are framework additions. The adjacency utility is already inline on the root: `[[data-section=note]+&]:pt-0` (a note preceded by a note drops its top padding), matching design Correction 5 "as the walk's SectionNote.astro already does for its padding".
- Walk thin branches, all read: `SectionProcessSteps.astro` line 46 - `thin = Math.max(rows.length, textUnits.length, markdownItemCount(detail)) <= 1`, thin renders `<SectionNote sectionId heading body={noteBody} background>` INSTEAD of its own root (the component's own data-section disappears in the thin state; the framework flips this to own-root plus data-state). `SectionFaq.astro` - `questions.length <= 1` renders SectionNote with the one question woven into noteBody as a heading-over-answer block. `SectionServicesGrid.astro` - `memberCount = cards.length + tileGroups items`, `<= 1` renders SectionNote. `SectionTestimonials.astro` - 0 or 1 review renders SectionNote with the one review as a quote in its body. `SectionTrustSignals.astro` - the component-specific thin form keeping intro plus credential logo row; the design's own-ID thin_form case.
- `website/src/styles/variant.css` lines 419-426 - the walk's global stacking CSS: `[data-section="note"]:has(+ [data-section="note"]), [data-section="note"] + [data-section="note"]` forces `background-color: var(--surface-canvas) !important` and remaps the four `--role-*` vars, so consecutive notes read as one stack on the canvas surface whatever backgrounds the composition gave them. The framework port does NOT take this file: Correction 5 - "Stacking is adjacency utilities in the kit note card pattern ... no global CSS file and no install step", selected by `data-thin-form` instead of `data-section="note"` (Correction 3).
- `.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/_component-notes.md` line 113 - the original thin-state rule text: "a collection section (cards, steps, tiles, quotes, FAQ items) with 0 or 1 item never renders as a collection with one member. It renders its thin state: `section-note` by default, whatever its stem, or for one FAQ question a heading plus the answer. Section templates stay shared. Consecutive notes close into one stack."
- `website/dist` grep: `data-state` appears 134 times, all `="closed"` from MobileNav - confirming the walk writes no thin data-state.

**No port of SectionNote exists anywhere in this repo** - no file, no pattern, no partial implementation.

---

## 13. Playwright availability

- package.json devDependencies: `"@playwright/test": "1.63.0"` exact pin. Resolvable from the repo root; verify-first-paint.js imports it dynamically (`await import('@playwright/test')`) and fails closed when unresolvable.
- Playwright configs in repo (no root-level config): `.claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts`, `.claude/skills/dev-build-emdash/test/playwright.config.ts`, `.claude/workflow/scripts/e2e/playwright.config.ts`. Consumer template: `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`.
- Browser infrastructure: `.claude/skills/_shared/libraries/browser-owner/index.mjs` (`ensureBrowserOwner()`, `launchTestBrowser(chromium, { channel: 'chromium', headless: true })`, reaper.mjs) and `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic(distRoot, transform)` returns `{ port, close }`; directory to index.html, missing to 404.html, compression, range support).
- The declared-surfaces config pattern: workers 1, single chromium project, trace on diagnostic rerun, launchOptions env merge with `launchOptionsEnv()`.

---

## Cross-cutting facts for planning

1. `thin_form` does not exist anywhere in the repo yet - every mention is forward-looking design text. No collision risk.
2. `data-state` reading already exists in `_shared/libraries/page-measure.mjs` EXPR_STRUCTURE line 705 - capture consumer landed; this leaf is the writer.
3. Collection-prop detection: `_shared/schemas/section-shape-contract.ts` `PropSpec = PropKind | CollectionSpec`; `derive.ts` lines 99-100 already read the object form exactly as the design states.
4. Kit `section-content.ts` has zero imports - it copies into fixture projects with no dependency closure.
5. Fixtures passing today through collection coverage include `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shown-prose-member` (exists, confirmed) - the design requires it keep passing by gaining a fixture component map declaring `thin_form`, never by deletion or a flipped expectation.
6. `verify-mockup-fidelity.js` already treats multiple same-key `data-section` specimens in one comp-wrapper as alternative states (#641), but duplicate keys across different component files are a hard error - thin specimens must share the comp-wrapper and the built component must live in one file.
7. Buffalo fixture map `comp-section-note` already exists with `consumes_shape: ["section-intro"]` - referenceable as the thin form target in fixtures.
8. `page-measure.mjs` treats an empty data-state as absent per design correction B TS4 - the capture lane, already aligned.
