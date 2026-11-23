---
name: phases/content-rendering-helpers
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Content rendering helpers: src/utils/inner-content-styles.ts
  contentAreaClasses, markdown-guard.ts inlineMarkdown, and markdown.ts
  md()/mdInline() helpers with the set:html hard rules.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where to build the Astro project under the active workspace artifact root"
outputs:
  - key: helper_files
    type: array
    description: "src/utils/inner-content-styles.ts, src/utils/markdown-guard.ts and src/utils/markdown.ts"
---

# Subroutine: phases/content-rendering-helpers

## Purpose

Provide the md() + contentAreaClasses rendering pattern and helper files.

## When to Use

Invoke on the component-build route before phases/component-build builds markdown-bearing components.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |

## Process

#### Content Rendering Pattern: `md()` + `contentAreaClasses`

Mode A (composition maps present) uses structured section-ID entries with `blocks[]` and typed props. Mode B (no composition maps) may store raw markdown in `rawSections`. In both modes, markdown-bearing values render via `md()` + `set:html` with `contentAreaClasses`; no intermediate rendering abstraction.

**Required: Create `src/utils/inner-content-styles.ts`:**

```typescript
// src/utils/inner-content-styles.ts
// Tailwind child selectors that counteract Preflight CSS reset on ALL elements md() can produce.
// MUST be applied to every <div set:html={md(...)}> container.

export const contentAreaClasses = [
  // Paragraphs
  '[&>p]:mb-4 [&>p:last-child]:mb-0',
  // Headings
  '[&>h3]:text-xl [&>h3]:font-semibold [&>h3]:mt-6 [&>h3]:mb-3 [&>h3]:text-role-heading',
  '[&>h4]:text-lg [&>h4]:font-semibold [&>h4]:mt-4 [&>h4]:mb-2 [&>h4]:text-role-heading',
  // Lists
  '[&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4',
  '[&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4',
  '[&_li]:mb-2',
  // Blockquote
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-4',
  // Table
  '[&>table]:w-full [&>table]:mb-4 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-surface-card [&_th]:text-role-body [&_td]:border [&_td]:px-3 [&_td]:py-2',
  // Horizontal rule
  '[&>hr]:my-6 [&>hr]:border-border',
  // Links
  '[&_a]:underline [&_a]:text-role-link',
  // Strong
  '[&_strong]:font-semibold',
].join(' ');

// Compact variant for FAQ answers and other tight contexts
export const contentAreaClassesTight = [
  '[&>p]:mb-3 [&>p:last-child]:mb-0',
  '[&>h3]:text-lg [&>h3]:font-semibold [&>h3]:mt-4 [&>h3]:mb-2',
  '[&>h4]:text-base [&>h4]:font-semibold [&>h4]:mt-3 [&>h4]:mb-1',
  '[&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3',
  '[&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3',
  '[&_li]:mb-1',
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-3 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-3',
  '[&>table]:w-full [&>table]:mb-3 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1',
  '[&>hr]:my-4 [&>hr]:border-border',
  '[&_a]:underline [&_a]:text-role-link',
  '[&_strong]:font-semibold',
].join(' ');
```

**Required: Copy `kit/pattern-markdown-guard.ts` byte-unchanged to `src/utils/markdown-guard.ts`.** Do not adapt it; the architecture check enforces exact kit parity.

**Required: Add `mdInline()` to `src/utils/markdown.ts`:**

```typescript
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { inlineMarkdown } from './markdown-guard';

/** Block-level markdown -> sanitized HTML. Produces <p>, <ul>, <h3>, etc. */
export function md(input: string): string {
  const raw = marked.parse(input, { async: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}

/** Inline markdown -> sanitized HTML. No wrapping <p>. Use inside <li>, <span>, <td>. */
export function mdInline(input: string): string {
  const raw = inlineMarkdown(input);
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}
```

**Hard rules:**
1. Every `set:html` receiving a `Markdown`-typed value renders through `md()` for block contexts or `mdInline()` for inline contexts. No exceptions.
2. Every `<div set:html={md(...)}>` MUST include either the component's `contentArea.proseClasses` from the map OR `contentAreaClasses` as fallback (Tailwind Preflight Antidote). When the component map entry has a `contentArea` field, use its `proseClasses` value. When absent, import and spread `contentAreaClasses`. Never hand-write child selectors inline.
3. NEVER use `<p set:html={md(...)}>` -- `md()` produces `<p>` tags, creating invalid nested `<p><p>...</p></p>`. Always use `<div>`.
4. Use `mdInline()` for inline contexts (`<li>`, `<span>`, `<td>`, inside existing `<p>`) where wrapping `<p>` tags are unwanted.

**Usage -- rendering a section with map-specified prose classes:**
```astro
---
import { md } from '../utils/markdown';

const { service } = Astro.props;
// proseClasses from component map's contentArea.proseClasses
const proseClasses = "prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link";
---

{service.rawSections['Service Intro'] && (
  <section>
    <h2>{service.serviceIntro.heading}</h2>
    <div class={proseClasses}
         set:html={md(service.rawSections['Service Intro'])} />
  </section>
)}
```

**Usage -- fallback when no `contentArea` in map:**
```astro
---
import { contentAreaClasses } from '../utils/inner-content-styles';
import { md } from '../utils/markdown';

const { service } = Astro.props;
---

{service.rawSections['Service Intro'] && (
  <section>
    <h2>{service.serviceIntro.heading}</h2>
    <div class={`max-w-3xl w-full ${contentAreaClasses}`}
         set:html={md(service.rawSections['Service Intro'])} />
  </section>
)}
```

**Usage -- FAQ answers (compact spacing):**
```astro
---
import { contentAreaClassesTight } from '../utils/inner-content-styles';
import { md } from '../utils/markdown';
---

<div class={contentAreaClassesTight} set:html={md(faq.answer)} />
```

**Usage -- list items (inline markdown, no wrapping `<p>`):**
```astro
<ul class="list-disc pl-6">
  {items.map(item => <li set:html={mdInline(item)} />)}
</ul>
```

