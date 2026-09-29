---
version: "1.0.0"
skill: dev-build-astro
bindings:
  - path: libraries/astro-syntax-quickref.md
  - path: libraries/content-collections-guide.md
  - path: libraries/content-separation-patterns.md
  - path: libraries/csp-security-guide.md
  - path: libraries/islands-patterns.md
  - path: libraries/middleware-auth-patterns.md
  - path: libraries/mockup-to-components-guide.md
  - path: libraries/performance-checklist.md
  - path: libraries/seo-structured-data.md
  - path: libraries/tailwind-integration.md
  - path: libraries/testing-setup.md
  - path: libraries/view-transitions-guide.md
---

# dev-build-astro Quick Reference

Default-loaded context for `dev-build-astro`.

## Critical Rules (Always Apply)

### Text Rendering
- `{prop}` = HTML-escaped plain text. ONLY for titles, labels, button text
- `set:html={mdInline(prop)}` = inline markdown (inside `<p>`/`<span>`)
- `set:html={md(prop)}` = block markdown (inside `<div>`, NEVER inside `<p>`)
- Props named body, text, description, answer, content, paragraphs → always `set:html`

### Islands
- `client:visible` FAILS on zero-height elements (behavior-only islands)
- Prefer native `<details>/<summary>` over Svelte for accordions
- Only use Svelte islands when the component renders unique visible content

### Tailwind Preflight
- `<ul>`/`<ol>` rendered via `md()` lose bullets (preflight resets `list-style`)
- Every `md()` container needs scoped `:global()` list/link styles or `prose` class

### CSS Cascade Layers
- All global element selectors must be inside `@layer base` — unlayered styles silently defeat Tailwind utilities
- See `libraries/tailwind-integration.md` § CSS Cascade Layer Discipline for full rule

### Data Completeness
- Every JSON data field MUST be rendered. No silent omissions
- All prose fields must use `set:html` — never bare `{prop}`

### JavaScript Asset URLs
- Copy `kit/pattern-asset-base.js` to `src/scripts/asset-base.js`
- Route every JavaScript-emitted local asset URL through `assetUrl()` with a path that has no leading slash
- Never derive the mockup prefix inside a component; `dev-build-astro` owns the carrier, transform, and verification contract end to end
- Copy `kit/pattern-page-url.ts` to `src/scripts/page-url.ts` byte-unchanged; layouts derive canonical, og:url, and twitter:url from `pageUrl` only

## When To Load Full Libraries

Load the relevant `libraries/*` file only when deeper reference is needed beyond this quickref.
