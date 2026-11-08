# Prohibited Operations

## Prohibition Enforcement Commands

This subroutine owns the executable prohibition-check commands.

## PROHIBITED Operations (BLOCKING)

Any of these fails the skill. Run verification before each phase completes.

### Prohibition 0: Unmapped Raster URLs in Built Output

Every same-site raster URL the built HTML references — `<img src>`, `<img
srcset>` candidates and `<picture><source srcset>` candidates (png, jpg,
jpeg, webp, avif, gif after stripping query/hash and the build `base`) —
must be a `url` or `candidates[].url` of the published `site-media-map.json`
(bound offer maps included), or a build-emitted webp/avif file with no copy
at the same path under `public/`. SVG and remote URLs are outside the rule.

```html
<!-- PROHIBITED: a raw public/ raster ships unoptimized -->
<img src="/images/hero.png" alt="Hero" />
<img src="/_astro/legacy.png" alt="Legacy" />  <!-- also copied from public/_astro/ -->

<!-- ALLOWED: map-published media and Astro-emitted webp/avif -->
<img src="/media/photos/hero.webp" srcset="/media/photos/hero-640w.webp 640w" alt="Hero" />
<img src="/_astro/hero.<hash>.webp" alt="Hero" />
```

**Why:** the built page is what ships, whatever wrote the `<img>` — a raw
component, a data-file string or the wrapper's plain-string form. The
architecture-compliance gate reads `dist/**/*.html` against the bound
media maps and fails any raster the media pipeline did not publish or the
build did not emit.

Render rasters through Astro's `<Image>` component with imported
ImageMetadata, or the OptimizedImage wrapper.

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
grep -rn "<p.*set:html={md(" src/components/
```

### Prohibition Enforcement Script

Run the strict `verify-astro-architecture.js` command from the Gate 3 Commands block above, before Phase 10 and after Phase 15.

**Exit code 0 = PASS, Exit code 1 = BLOCK (do not proceed)**

