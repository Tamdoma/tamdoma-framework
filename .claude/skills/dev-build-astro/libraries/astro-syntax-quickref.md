# Astro Component Syntax Quick Reference

## Component Structure

```astro
---
// Frontmatter (runs at build time, server-side only)
import Component from './Component.astro';
import { helper } from '../utils/helpers';

const { prop } = Astro.props;
const data = await fetchData();
---

<!-- Template (HTML output) -->
<div>{prop}</div>
<Component data={data} />

<style>
  /* Scoped by default */
</style>

<script>
  // Client-side JavaScript (runs in browser)
</script>
```

## Props with TypeScript

```astro
---
interface Props {
  required: string;
  optional?: number;
  withDefault?: boolean;
  union: 'a' | 'b' | 'c';
  array: string[];
  object: { name: string; value: number };
}

const {
  required,
  optional = 0,
  withDefault = true,
  union,
  array,
  object
} = Astro.props;
---
```

## Slots

```astro
<!-- Parent component usage -->
<Component>
  <span slot="header">Header content</span>
  <span slot="footer">Footer content</span>
  Default slot content here
</Component>

<!-- Component definition -->
<header>
  <slot name="header" />
</header>
<main>
  <slot />  <!-- Default slot -->
</main>
<footer>
  <slot name="footer">
    <!-- Fallback content if no slot provided -->
    <p>Default footer</p>
  </slot>
</footer>
```

## Dynamic Classes

```astro
---
const isActive = true;
const theme = 'dark';
const extraClasses = 'mt-4 px-2';
---

<!-- class:list for conditional classes -->
<div class:list={[
  'base-class',
  { active: isActive },
  { [`theme-${theme}`]: theme },
  extraClasses
]} />

<!-- Outputs: class="base-class active theme-dark mt-4 px-2" -->
```

## Conditional Rendering

```astro
---
const show = true;
const user = { name: 'John' };
const items = ['a', 'b', 'c'];
---

<!-- Conditional -->
{show && <Component />}
{show ? <A /> : <B />}

<!-- Null check -->
{user && <span>{user.name}</span>}

<!-- Loop -->
{items.map((item, index) => (
  <li key={index}>{item}</li>
))}

<!-- Loop with Fragment -->
{items.map((item) => (
  <>
    <dt>{item.term}</dt>
    <dd>{item.definition}</dd>
  </>
))}
```

## Styles

```astro
<!-- Scoped (default) - only affects this component -->
<style>
  .card { background: white; }
</style>

<!-- Global - affects entire page -->
<style is:global>
  body { margin: 0; }
</style>

<!-- Inline styles -->
<style define:vars={{ color: 'red', size: '1rem' }}>
  .text {
    color: var(--color);
    font-size: var(--size);
  }
</style>
```

## Scripts

```astro
<!-- Bundled and processed (default) -->
<script>
  import { helper } from '../utils';
  console.log(helper());
</script>

<!-- Inline - rendered as-is -->
<script is:inline>
  console.log('Inline script');
</script>

<!-- Module script -->
<script type="module">
  import { something } from './module.js';
</script>
```

## Built-in Components

```astro
---
import { Image } from 'astro:assets';
import heroImage from '../assets/hero.jpg';
---

<!-- Optimized image -->
<Image
  src={heroImage}
  alt="Hero image"
  width={800}
  height={400}
  loading="eager"  <!-- Above fold -->
/>

<!-- Remote image (needs config) -->
<Image
  src="https://example.com/image.jpg"
  alt="Remote image"
  width={400}
  height={300}
/>
```

## Astro Global Object

```astro
---
// Available in frontmatter:
Astro.props       // Component props
Astro.request     // Request object
Astro.url         // Current URL
Astro.site        // Site URL from config
Astro.params      // Dynamic route params
Astro.slots       // Check for slot content

// Check if slot has content
const hasHeader = Astro.slots.has('header');
---
```

## Dynamic Routes

```
src/pages/
├── index.astro           → /
├── about.astro           → /about
├── blog/
│   ├── index.astro       → /blog
│   └── [slug].astro      → /blog/:slug
└── [...slug].astro       → /* (catch-all)
```

```astro
---
// [slug].astro
export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.map((post) => ({
    params: { slug: post.slug },
    props: { post },
  }));
}

const { post } = Astro.props;
---
```

## Content Collections

```astro
---
// Access content collections
import { getCollection, getEntry } from 'astro:content';

// Get all entries
const allPosts = await getCollection('blog');

// Filter entries
const publishedPosts = await getCollection('blog', ({ data }) => {
  return data.draft !== true;
});

// Get single entry
const post = await getEntry('blog', 'my-post');

// Render content (Astro 5.x)
const { Content, headings } = await post.render();
---

<article>
  <h1>{post.data.title}</h1>
  <Content />
</article>
```

## View Transitions (Optional CSS Only)

Generated sites are MPA by default; client routing is out of scope. For optional cross-document transitions, use the CSS at-rule:

```css
@view-transition {
  navigation: auto;
}

@media (prefers-reduced-motion: reduce) {
  @view-transition {
    navigation: none;
  }
}
```

### Transition Directives (Router-Only)

Require the client router, which is out of scope for generated sites.

```astro
<!-- Named transitions for cross-page morphing -->
<h1 transition:name="title">{title}</h1>

<!-- Built-in animations -->
<div transition:animate="fade">Fades in/out</div>
<div transition:animate="slide">Slides in/out</div>
<div transition:animate="initial">Uses browser default</div>
<div transition:animate="none">No animation</div>

<!-- Persist state across navigations -->
<video transition:persist autoplay>
  <!-- Video keeps playing during navigation -->
</video>

<!-- Persist with unique ID -->
<div transition:persist="sidebar">
  <!-- Same element persists across pages -->
</div>
```

### Custom Transitions (Router-Only)

The `fade`/`slide` helpers are non-router imports and may be kept; `transition:animate` directives require the client router, which is out of scope.

```astro
---
import { fade, slide } from 'astro:transitions';
---

<!-- Custom duration -->
<div transition:animate={fade({ duration: '0.5s' })}>
  Custom fade
</div>

<!-- Custom slide direction -->
<div transition:animate={slide({ duration: '0.3s' })}>
  Custom slide
</div>
```

### Lifecycle Events (MPA)

Browsers fire `pageshow` and `pagehide` at `window` only; `DOMContentLoaded` stays on `document`.

```astro
<script>
  function init() {
    console.log('Page ready');
  }

  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      init();
    }
  });
  window.addEventListener('pagehide', () => {
    console.log('Page hidden');
  });
</script>
```

## Text Rendering: `{prop}` vs `set:html`

**Critical decision rule:** Astro's `{expression}` syntax HTML-escapes output. Markdown or HTML in a prop renders as literal characters (`[link](/url/)` appears on screen).

| Prop contains | Rendering | Example |
|---|---|---|
| Plain label/title/headline | `{prop}` | `<h2>{title}</h2>` |
| Inline markdown (bold, links, no paragraphs) | `set:html={mdInline(prop)}` | `<p set:html={mdInline(paragraph)} />` |
| Block markdown (paragraphs, lists, tables) | `set:html={md(prop)}` | `<div set:html={md(body)}></div>` |

**Rules:**
1. Never use `{prop}` for body, text, description, answer, content, or paragraphs props — these may contain markdown
2. Never use `md()` inside a `<p>` tag — `md()` outputs `<p>` tags, creating invalid `<p><p>` nesting
3. `md()` = block rendering (wraps in `<p>`, supports lists/tables). Use inside `<div>`
4. Reserve `mdInline()` for inline copy. Render writer bodies, item content and FAQ answers with `md()` on both template and custom pages.
5. Labels, headlines, button text, link text → `{prop}` (never contain markdown)

**Import:** `import { md, mdInline } from '../utils/markdown';`
