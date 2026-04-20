# HTML Artifact Fidelity

## Authority Model

When a handoff provides `fidelity_sources`, treat each listed HTML artifact as authoritative source material for the surface you are building. `fidelity_sources` may be a flat path array (component-build scope) or structured entries with `{path, authority, surface}` (page-assembly scope). Typical sources are chosen mockup HTML, variant HTML, and `_component-library.html`. When structured entries are present, resolve the source path from each entry's `path` field. If both a page mockup and a component library exist, the component library is authoritative for component-internal markup; the page mockup remains authoritative for page-level composition outside the component boundary.

## What Must Be Copied

- CSS class strings exactly as written
- `<style>` block rules exactly as written
- Element attributes that carry identity or behavior, including `id`, `class`, and `data-*`
- Structural nesting, wrapper elements, and element order
- Inline HTML markup inside content (`<em class="...">`, `<span class="...">`, etc.)

## What May Vary

- Text content may be parameterized into props or structured data
- Framework syntax may wrap copied markup, but the HTML structure and styling surfaces stay unchanged
- Normalization rules documented in the component contracts (`contracts.md`) still apply, such as hoisting section-edge padding to the `<section>` wrapper

## Procedures

### 1. Choose the authority before editing

Read every path in `fidelity_sources` before you build, resolving structured entries to their `path` field when applicable. Decide which file is authoritative for the specific surface, then keep that source open while extracting or implementing. Do not merge styling decisions from memory.

### 2. Transplant `<style>` blocks verbatim

Copy CSS rules from the authoritative artifact exactly. Preserve selectors, variable names, gradient definitions, background patterns, and ordering. If only part of the artifact is needed, copy the exact relevant rules instead of rewriting them in a new style block or stylesheet.

### 3. Parameterize text without moving styling

Replace text nodes with props or data fields, but leave class strings, wrapper elements, and sibling order in place. If a class lives on an inner wrapper in the source, it stays on that inner wrapper unless `contracts.md` explicitly requires the section-padding normalization exception.

### 4. Preserve inline markup in content data

When content includes styled inline HTML, keep the markup in the extracted value. Do not flatten `<em>`, `<strong>`, or `<span>` tags into plain text just because the surrounding content becomes data-driven.

### 5. Keep multiple sources disambiguated

When `fidelity_sources` lists more than one artifact, map each output surface to one source of truth before implementation. Structured entries with `authority: "canonical"` already designate that source of truth. Do not mix classes from the mockup with structure from the component library unless the two already match and you are copying both verbatim.

## Forbidden Patterns

### 1. Class migration between elements

Bad:

```html
<section class="bg-sand">
  <div class="mx-auto max-w-6xl px-6 py-20">
```

Good:

```html
<section class="bg-sand px-6 py-20">
  <div class="mx-auto max-w-6xl">
```

Do not move classes to a different element because it feels cleaner. Only the `contracts.md` section-padding normalization exception may hoist section-edge padding to `<section>`.

### 2. Gradient or background re-implementation from memory

Bad:

```css
.hero-shell {
  background: linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%);
}
```

Good:

```css
.hero-shell {
  background: linear-gradient(180deg, #1d4ed8 0%, #0f172a 72%, #020617 100%);
}
```

Do not approximate angles, color stops, textures, or pattern layers. Copy the source rule.

### 3. Attribute stripping during extraction

Bad:

```html
<section class="hero-shell">
```

Good:

```html
<section id="hero" class="hero-shell" data-section="hero">
```

Do not drop `id` or `data-*` attributes when turning markup into components or extracted content.

### 4. Tailwind-to-`<style>` restyling

Bad:

```astro
<section class="hero-shell">
  <div class="content"><slot /></div>
</section>

<style>
  .hero-shell { padding: 6rem 1.5rem; }
  .content { max-width: 72rem; margin: 0 auto; }
</style>
```

Good:

```astro
<section class="hero-shell px-6 py-24">
  <div class="mx-auto max-w-6xl"><slot /></div>
</section>
```

Do not replace source utility classes with new scoped CSS just because the result looks similar.

## Known Gaps

- The sanitizer `class`-attribute allowlist in content extraction is a known limitation awaiting a follow-up fix. Preserve inline markup in the authored data anyway; the governance rule is still correct even when tooling lags.
- `fidelity_sources` is a handoff signal, not runtime enforcement. Treat it as a source-of-truth list and follow it explicitly. For page-assembly scope, structured entries carry the authority metadata consumed by the mockup fidelity gate.
