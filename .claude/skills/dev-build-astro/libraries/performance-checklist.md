# Performance Optimization Checklist

## Core Web Vitals Targets

| Metric | Good | Needs Work | Poor |
|--------|------|------------|------|
| **LCP** (Largest Contentful Paint) | <2.5s | 2.5-4s | >4s |
| **INP** (Interaction to Next Paint) | <200ms | 200-500ms | >500ms |
| **CLS** (Cumulative Layout Shift) | <0.1 | 0.1-0.25 | >0.25 |

**Note:** FID is deprecated as of March 2024. INP is now the primary interactivity metric.

## LCP Optimization

### Critical Assets

```astro
---
import { Image } from 'astro:assets';
import heroImage from '../assets/hero.jpg';
---

<!-- Preload LCP image -->
<link rel="preload" as="image" href={heroImage.src} slot="head" />

<!-- Use priority loading for hero -->
<Image
  src={heroImage}
  alt="Hero"
  width={1200}
  height={600}
  loading="eager"
  fetchpriority="high"
/>
```

### OptimizedImage Component (Recommended)

Instead of using raw `<Image>` or `<img>`, use the OptimizedImage wrapper:

```astro
---
import OptimizedImage from '../components/shared/OptimizedImage.astro';
import heroImage from '../assets/hero.jpg';
import teamPhoto from '../assets/team.jpg';
---

<!-- LCP image: priority loading -->
<OptimizedImage
  src={heroImage}
  alt="Hero banner"
  priority
  sizes="100vw"
/>

<!-- Below-fold image: lazy loading (default) -->
<OptimizedImage
  src={teamPhoto}
  alt="Our team"
  sizes="(max-width: 768px) 100vw, 50vw"
/>
```

**Benefits:**
- Prevents accidental raw `<img>` usage
- Enforces ImageMetadata (dimensions always known)
- Default lazy loading prevents priority conflicts
- Single `priority` prop for LCP images

**`sizes` for `object-fit: cover` images:**

`sizes` is the painted CSS width of the image at each breakpoint. For a cover image that width is not the box width: the source must also cover the box height, so the painted width is `max(box width, box height × image width / image height)`. Take the box height from the real layout constraint (the height the layout actually gives the box, not a copied `min-height`) and the aspect ratio from the active source.

Worked example: a 3:2 photo covering a cell `335px` wide and `clamp(680px, 52vw, 900px)` tall reuses the cell's own height expression:

```astro
<OptimizedImage
  src={photo}
  alt="Team photo"
  sizes="(max-width: 768px) 100vw, max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))"
/>
```

- Never multiply `sizes` by device pixel ratio; the srcset already carries resolution variants.
- Contained (non-cover) images keep a plain box-width `sizes`.
- `sizes` above 1920 is ineffective: photo intake resizes every source to a maximum width of 1920px, so no larger candidate exists.
- The one exception: OptimizedImage `phoneSrc` emits a `<source media="(max-width: 767px)">` carrying a single phone-width candidate with no `sizes`; the `img` `sizes` still describes its painted width.

### Precise LCP Preloading (Head Slot Pattern)

String-based preloads (`preloadImage="/hero.jpg"`) are dangerous:
- Can preload wrong URL (original vs optimized/hashed)
- Can cause double downloads
- Can fail silently when path doesn't exist

**Use this pattern instead:**

```astro
---
// In page file (e.g., src/pages/index.astro)
import { getImage } from 'astro:assets';
import BaseLayout from '../layouts/BaseLayout.astro';
import HeroSection from '../components/sections/HeroSection.astro';
import heroSrc from '../assets/hero.jpg';

// Generate optimized image data
const heroImage = await getImage({
  src: heroSrc,
  width: 1200,
  format: 'webp',
});
---

<BaseLayout title="Home">
  <!-- Inject precise preload into head -->
  <link
    rel="preload"
    as="image"
    href={heroImage.src}
    imagesrcset={heroImage.srcSet.attribute}
    imagesizes="100vw"
    slot="head"
  />

  <!-- Hero uses the same source -->
  <HeroSection heroImage={heroSrc} />
</BaseLayout>
```

**Key points:**
1. Use `getImage()` to get the exact optimized URL
2. Include `imagesrcset` and `imagesizes` for responsive images
3. Pass the same source to the component that renders the image
4. The preload URL matches the actual `<Image>` output

### When NOT to Preload

If you can't guarantee the correct URL, skip the preload:

```astro
<!-- Instead of a potentially wrong preload, just use priority -->
<OptimizedImage
  src={heroImage}
  alt="Hero"
  priority  <!-- Sets fetchpriority="high" -->
  sizes="100vw"
/>
```

This is safer than preloading the wrong URL, which wastes bandwidth and delays LCP.

### Preload Checklist

- [ ] Use `getImage()` to generate preload data
- [ ] Include `imagesrcset` for responsive images
- [ ] Include `imagesizes` matching the `<Image>` sizes
- [ ] Verify preload URL matches rendered image URL in DevTools
- [ ] If uncertain, use `fetchpriority="high"` instead of preloading

### Checklist

- [ ] Hero/LCP image uses `loading="eager"` and `fetchpriority="high"`
- [ ] Preload LCP image in `<head>`
- [ ] Use modern formats (WebP, AVIF) with fallbacks
- [ ] Inline critical CSS (Astro does this automatically)
- [ ] Minimize render-blocking resources
- [ ] Remove unused CSS/JS from initial load

### Measure LCP

```javascript
// Add to page for debugging
new PerformanceObserver((entryList) => {
  for (const entry of entryList.getEntries()) {
    console.log('LCP:', entry.startTime, entry.element);
  }
}).observe({ type: 'largest-contentful-paint', buffered: true });
```

## LCP Contract (MANDATORY)

Every route must define an explicit LCP contract to prevent Lighthouse regressions.

### Rule 1: One LCP Candidate Per Route

Identify exactly ONE element as the LCP candidate:
- Usually the hero image OR the hero headline block
- Avoid multiple large above-the-fold candidates competing

```astro
<!-- Document your LCP choice -->
<!-- LCP: hero-image (this is intentional) -->
<OptimizedImage
  src={heroImage}
  alt="Hero"
  priority
  data-lcp="true"
/>
```

### Rule 2: Never Hide LCP With Opacity/Visibility

**PROHIBITED on LCP elements:**
- `opacity: 0` initial state
- `visibility: hidden`
- Long `animation-delay` on reveal animations
- CSS classes like `opacity-start`, `animate-fade-in-delay-*`

**ALLOWED on LCP elements:**
- Transform-only animations (scale, translate, rotate)
- Opacity always at `1` during animation
- Immediate visibility

```css
/* BAD: LCP hidden until animation completes */
@keyframes fade-in {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* GOOD: LCP visible immediately, motion via transform only */
@keyframes slide-up {
  from { transform: translateY(20px); }
  to { transform: translateY(0); }
}
.hero-animate {
  opacity: 1; /* Always visible */
  animation: slide-up 0.6s ease-out;
}
```

### Rule 3: LCP Byte Budget

| Asset Type | Target | Maximum |
|------------|--------|---------|
| Hero image (mobile, Slow 4G) | ≤100KB | 150KB |
| Hero image (desktop) | ≤200KB | 300KB |
| Variable fonts (if LCP is text) | ≤50KB | 80KB |

**Tips:**
- Use AVIF/WebP with aggressive compression
- Resize to actual display dimensions
- Prefer non-variable fonts unless you need variable axes

### Rule 4: Priority Attributes

Only ONE element per page gets priority treatment:

```astro
<!-- Only the LCP image gets these -->
<OptimizedImage
  src={heroImage}
  alt="Hero"
  priority           <!-- Sets loading="eager" + fetchpriority="high" -->
  sizes="100vw"
/>

<!-- All other images use defaults (lazy loading) -->
<OptimizedImage src={otherImage} alt="..." />
```

**PROHIBITED:**
- Multiple `fetchpriority="high"` images on same route
- Multiple `loading="eager"` images (dilutes effect)

### Rule 5: No Animation Delays on Above-the-Fold Content

```astro
<!-- PROHIBITED: Delayed animation on LCP element -->
<div class="animate-unfold-delay-300">  <!-- 300ms delay! -->
  <h1>Hero Headline</h1>  <!-- This is LCP -->
</div>

<!-- ALLOWED: Immediate animation or no animation -->
<div class="animate-slide-up">  <!-- No delay, opacity=1 -->
  <h1>Hero Headline</h1>
</div>
```

### LCP-Safe Animation Pattern

Use this pattern for above-the-fold animations that don't hurt LCP:

```css
/* Define in global.css */
@keyframes lcp-safe-entrance {
  from {
    opacity: 1;  /* KEY: Always visible */
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.lcp-safe-animate {
  animation: lcp-safe-entrance 0.5s ease-out;
}
```

### Below-the-Fold: Opacity OK

Opacity animations are fine for content below the fold:

```astro
<!-- Below fold: can use fade-in -->
<section class="scroll-reveal opacity-0 translate-y-4">
  <h2>Features</h2>
</section>

<script>
  // IntersectionObserver reveals when scrolled into view
  // This doesn't affect LCP because it's below the fold
</script>
```

### LCP Contract Checklist

- [ ] LCP candidate explicitly identified per route
- [ ] Only ONE element has `priority` / `fetchpriority="high"`
- [ ] LCP element never starts with `opacity: 0`
- [ ] No animation delays on above-fold content
- [ ] Hero image within byte budget (≤150KB mobile)
- [ ] Transform-only animations for above-fold motion

## CLS Optimization

### Image Dimensions

```astro
---
import { Image } from 'astro:assets';
import photo from '../assets/photo.jpg';
---

<!-- GOOD: Astro Image handles dimensions -->
<Image src={photo} alt="Photo" width={800} height={600} />

<!-- For remote images, use the OptimizedImage remote form: explicit
     dimensions required, Shopify CDN URLs get width-sized srcset -->
<OptimizedImage
  src="https://cdn.shopify.com/shop/files/product.jpg?v=1"
  alt="Product"
  width={800}
  height={800}
  sizes="(max-width: 768px) 100vw, 50vw"
/>

<!-- Other remote hosts keep the URL unchanged, still with dimensions -->
<OptimizedImage
  src="https://example.com/image.jpg"
  alt="Remote"
  width={800}
  height={600}
/>
```

### Reserve Space for Dynamic Content

```css
/* Reserve space for ads/embeds */
.ad-container {
  min-height: 250px;
  aspect-ratio: 300 / 250;
}

/* Reserve space for async-loaded content */
.skeleton {
  min-height: 200px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
```

### Font Loading

```astro
<!-- Preload critical fonts -->
<link
  rel="preload"
  href="/fonts/inter-var.woff2"
  as="font"
  type="font/woff2"
  crossorigin
/>

<style>
  @font-face {
    font-family: 'Inter';
    src: url('/fonts/inter-var.woff2') format('woff2');
    font-display: swap; /* Prevents invisible text */
    font-weight: 100 900;
  }
</style>
```

### Checklist

- [ ] All `<img>` tags have width and height attributes
- [ ] Video/iframe embeds have aspect-ratio or fixed dimensions
- [ ] Fonts use `font-display: swap`
- [ ] Critical fonts are preloaded
- [ ] No content inserted above existing content
- [ ] Animations use transform/opacity (not layout properties)
- [ ] Reserved space for ads, embeds, dynamic content

## INP Optimization

### Minimize JavaScript (Svelte Only)

```astro
<!-- Use islands sparingly - Svelte ONLY -->
<StaticHeader />  <!-- No JS needed (Astro component) -->
<StaticContent />  <!-- No JS needed (Astro component) -->

<!-- Only interactive parts need JS (Svelte islands) -->
<ContactForm client:visible />  <!-- 2KB Svelte bundle -->
```

**Remember:** All islands use Svelte exclusively (2KB bundle vs 40KB React).

### Defer Non-Critical Scripts

```astro
<!-- Critical: Load immediately (rare) -->
<script>
  // Only truly critical code
</script>

<!-- Non-critical: Defer or load on interaction -->
<script defer src="/scripts/analytics.js"></script>
```

### Break Up Long Tasks

```javascript
// BAD: Long blocking task
function processLargeArray(items) {
  items.forEach(item => heavyProcess(item));
}

// GOOD: Yield to main thread
async function processLargeArray(items) {
  for (const item of items) {
    heavyProcess(item);
    // Yield every 50ms
    if (performance.now() - start > 50) {
      await new Promise(r => setTimeout(r, 0));
      start = performance.now();
    }
  }
}
```

### Checklist

- [ ] Islands use `client:visible` or `client:idle` (not `client:load`)
- [ ] All islands use Svelte (2KB bundle)
- [ ] No JavaScript in `<head>` (except critical inline)
- [ ] Third-party scripts loaded async/defer
- [ ] Event handlers don't perform heavy computation
- [ ] Long tasks broken into smaller chunks
- [ ] Input handlers debounced where appropriate

## View Transitions Optimization (Optional CSS Only)

Generated sites are MPA by default with native full-document loads; client routing is out of scope. For optional cross-document transitions, use the CSS at-rule:

### Enable Cross-Document Transitions (Optional)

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

### Checklist

- [ ] Transitions are CSS-only (no client-router component)
- [ ] Reduced-motion opt-out disables transitions
- [ ] Fallback works when View Transitions API not supported (native load)

## Server Islands (Astro 5.x)

Server Islands defer rendering for personalized content.

### When to Use

```astro
<!-- Personalized content - renders after initial page load -->
<UserGreeting server:defer>
  <p slot="fallback">Loading...</p>
</UserGreeting>

<!-- Database queries - doesn't block page render -->
<RecentOrders server:defer>
  <p slot="fallback">Loading orders...</p>
</RecentOrders>
```

### Checklist

- [ ] Use `server:defer` for user-specific content
- [ ] Always provide `slot="fallback"` for loading state
- [ ] Keep static content in regular Astro components
- [ ] Server Islands work with SSR adapters (Vercel, Cloudflare, Node)

## Build Optimization

### Astro Config

```javascript
// astro.config.mjs
export default defineConfig({
  build: {
    // Inline small CSS files
    inlineStylesheets: 'auto',
    // Asset naming for caching
    assets: 'assets',
  },
  compressHTML: true,
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
    },
  },
});
```

### Check Build Output

```bash
npm run build

# Verify output sizes
du -sh dist/
ls -la dist/_astro/

# Target sizes:
# - HTML files: < 50KB each
# - CSS bundle: < 50KB (with Tailwind purging)
# - JS bundles: < 100KB total (for simple sites)
```

## Network Dependency Chain

Lighthouse reports like "Avoid chaining critical requests" often show:
`document → styles.css → font.woff2`

This happens when:
1. JavaScript module loads before CSS link is discovered
2. CSS loads before font files are discovered
3. Each step waits for the previous

### Fix 1: Inline Small Stylesheets

Set `build.inlineStylesheets` in `astro.config.mjs`:

```javascript
build: {
  inlineStylesheets: 'auto', // Inlines small CSS, breaks the chain
}
```

**Options:**
- `'auto'` (recommended): Inlines stylesheets under a size threshold
- `'always'`: Inlines all stylesheets (good for marketing sites with small CSS)
- `'never'`: External stylesheets only (not recommended for performance)

### Fix 2: Preload Critical Fonts

Fonts chain behind CSS unless explicitly preloaded:

```astro
---
// In BaseLayout.astro frontmatter
// Import font files to get hashed build URLs
import interRegular from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
---

<head>
  <!-- Preload critical fonts (above-the-fold text) -->
  <link
    rel="preload"
    href={interRegular}
    as="font"
    type="font/woff2"
    crossorigin
  />
  <link
    rel="preload"
    href={interBold}
    as="font"
    type="font/woff2"
    crossorigin
  />
</head>
```

**Rules:**
- Only preload 1-2 fonts used for above-the-fold text
- Don't preload every weight/style
- Use `?url` import to get hashed build URLs
- Always include `crossorigin` attribute

### Fix 3: Don't Require JS to Discover CSS

Ensure CSS links are in HTML, not pulled by JavaScript:

```html
<!-- GOOD: CSS link in HTML, discovered immediately -->
<link rel="stylesheet" href="/_assets/styles.abc123.css" />

<!-- BAD: CSS only loaded after JS module executes -->
<script type="module">
  import './styles.css'; // CSS not discovered until JS runs
</script>
```

Astro handles this correctly by default, but custom scripts might break it.

### Fix 4: Inline CSS Shortens the Chain

Pair MPA documents with inlined CSS:

```javascript
// astro.config.mjs
build: {
  inlineStylesheets: 'always', // Eliminates CSS request entirely
}
```

This removes the "document → CSS" dependency because the CSS is embedded in HTML.

### Network Chain Checklist

- [ ] `build.inlineStylesheets: 'auto'` or `'always'` configured
- [ ] Critical fonts (1-2 only) preloaded in `<head>`
- [ ] Font preloads use `?url` import for correct hashed URLs
- [ ] No custom scripts that dynamically import CSS
- [ ] Small CSS inlined to shorten the chain

## Testing Tools

### Lighthouse

```bash
# Run Lighthouse CI
npm install -g @lhci/cli
lhci autorun

# Or use Chrome DevTools > Lighthouse tab
```

### WebPageTest

- URL: https://www.webpagetest.org/
- Test from multiple locations
- Check filmstrip for visual progress
- Verify Core Web Vitals pass

### Chrome DevTools

1. **Performance tab**: Record page load, check for long tasks
2. **Network tab**: Verify asset sizes, check waterfall
3. **Coverage tab**: Find unused CSS/JS
4. **Lighthouse tab**: Full audit

## Quick Wins Checklist

### Images
- [ ] Use `<OptimizedImage>` wrapper component (not raw `<img>`)
- [ ] Import images as modules (ImageMetadata), not string paths
- [ ] LCP/hero image uses `priority` prop
- [ ] Only ONE image per page has `priority={true}`
- [ ] All other images use default lazy loading
- [ ] `sizes` attribute set per "OptimizedImage Component (Recommended)"
- [ ] All images have meaningful `alt` text
- [ ] Serve WebP/AVIF with fallbacks
- [ ] Size images appropriately (not oversized)

### CSS
- [ ] Tailwind purges unused classes
- [ ] Critical CSS inlined
- [ ] No unused CSS in bundle
- [ ] Minimize custom CSS

### JavaScript
- [ ] Minimal islands (static by default)
- [ ] All islands use Svelte (2KB per island)
- [ ] No render-blocking scripts
- [ ] Code splitting for large bundles
- [ ] Tree shaking removes dead code

### Fonts
- [ ] Subset fonts to used characters
- [ ] Use `font-display: swap`
- [ ] Preload critical fonts
- [ ] Consider system fonts for body text

### Caching
- [ ] Static assets have cache headers
- [ ] Use hashed filenames for cache busting
- [ ] Configure CDN caching

### Third-Party Assets

- [ ] No external decorative assets (noise textures, patterns, gradients)
- [ ] All decorative assets self-hosted in `public/` or `src/assets/`
- [ ] External origins documented in "Origins List" (if any allowed)
- [ ] Preconnect added for any allowed external origins

**PROHIBITED External Decorative Assets:**
```css
/* BAD: External dependency for decorative effect */
background-image: url('https://grainy-gradients.vercel.app/noise.svg');

/* GOOD: Self-hosted asset */
background-image: url('/textures/noise.svg');
```

## Performance Budget

| Resource Type | Budget |
|---------------|--------|
| HTML | < 50KB |
| CSS | < 50KB |
| JavaScript | < 100KB |
| Images (other) | < 100KB each |
| Fonts | < 100KB total |
| **Total page weight** | < 1MB |

## Third-Party Origins Policy

External origins add risk and complexity. Default posture: self-host everything.

### PROHIBITED: External Decorative Assets

Never load decorative assets from external origins:

```css
/* PROHIBITED */
background-image: url('https://external-site.com/noise.svg');
background-image: url('https://grainy-gradients.vercel.app/noise.svg');

/* REQUIRED: Self-host */
background-image: url('/textures/noise.svg');
```

**Why self-host?**
- No third-party downtime risk
- Predictable caching (your CDN, your rules)
- No CORS complications
- Faster (no DNS lookup, connection to external origin)
- Privacy (no third-party tracking potential)

### How to Self-Host

1. Download the asset (e.g., noise.svg)
2. Place in `public/textures/` or similar
3. Reference with root-relative path: `/textures/noise.svg`

For assets that need optimization:
1. Place in `src/assets/textures/`
2. Import in component
3. Use Astro's asset handling

### Allowed External Origins (Exceptions)

If an external origin is truly required (analytics, CDN-hosted libraries):

1. **Document in origins list:**
   ```markdown
   ## External Origins (project-name)
   | Origin | Purpose | Justification |
   |--------|---------|---------------|
   | fonts.googleapis.com / fonts.gstatic.com | Google Fonts | Only for a google <link> source (prefer Fontsource) |
   | provider kit origin | Provider-embed font kit | Required by the font license |
   | cdn.example.com | Widget SDK | No self-host option available |
   ```

2. **Add preconnect:**
   ```html
   <link rel="preconnect" href="https://cdn.example.com" />
   <link rel="dns-prefetch" href="https://cdn.example.com" />
   ```

3. **Keep the list minimal** - each origin adds latency and risk

## Accessibility: Heading Outline

Lighthouse flags heading order when the DOM skips levels (e.g., `h2 → h4`).

### Heading Outline Rules (MANDATORY)

1. **Each page has exactly one `<h1>`**
   - Usually the main page title or hero headline
   - Site name in header is NOT the h1

2. **Primary sections use `<h2>`**
   - Each major content section starts with h2
   - Hero, Features, About, Contact, etc.

3. **Subsections use `<h3>`**
   - Cards, list items, nested content
   - Must be inside an h2 section

4. **Avoid `<h4>` and deeper**
   - Only use if h3 precedes it in the same logical section
   - Most marketing sites don't need h4+

5. **Footer heading strategy:**
   - Option A: Use `<h2>` for column titles (styled small)
   - Option B: Visually-hidden `<h2>` ("Footer") + `<h3>` columns

### Heading Diagram

```
<h1>Page Title</h1>                    <!-- Only one per page -->
  <h2>Hero Section</h2>                <!-- Primary section -->
  <h2>Features</h2>                    <!-- Primary section -->
    <h3>Feature 1</h3>                 <!-- Subsection -->
    <h3>Feature 2</h3>                 <!-- Subsection -->
  <h2>About</h2>                       <!-- Primary section -->
  <h2>Footer</h2> (or visually-hidden) <!-- Footer section -->
    <h3>Company</h3>                   <!-- Footer column -->
    <h3>Links</h3>                     <!-- Footer column -->
```

### Common Mistakes

```astro
<!-- BAD: Footer jumps from h2 to h4 -->
<footer>
  <h4>Company</h4>  <!-- Skips h3! -->
  <h4>Links</h4>
</footer>

<!-- BAD: Multiple h1s -->
<h1>Site Logo</h1>  <!-- Header -->
<h1>Page Title</h1> <!-- Content - now there are two! -->

<!-- GOOD: Footer uses h2 (styled small) -->
<footer>
  <h2 class="text-sm font-semibold uppercase">Company</h2>
  <h2 class="text-sm font-semibold uppercase">Links</h2>
</footer>

<!-- GOOD: Footer uses visually-hidden h2 + h3 -->
<footer>
  <h2 class="sr-only">Footer Navigation</h2>
  <h3 class="text-sm font-semibold uppercase">Company</h3>
  <h3 class="text-sm font-semibold uppercase">Links</h3>
</footer>
```

### Heading Level Prop Pattern

Components should accept heading level as a prop:

```astro
---
interface Props {
  title: string;
  headingLevel?: 'h2' | 'h3' | 'h4';
}

const { title, headingLevel = 'h2' } = Astro.props;
const Tag = headingLevel;
---

<section>
  <Tag class="section-title">{title}</Tag>
  <slot />
</section>
```

This lets pages control the heading outline.

### Heading Outline Checklist

- [ ] Exactly one `<h1>` per page
- [ ] All primary sections use `<h2>`
- [ ] Subsections use `<h3>` (never skip h2 → h4)
- [ ] Footer uses h2 or visually-hidden h2 + h3 pattern
- [ ] Components accept `headingLevel` prop
- [ ] No hardcoded heading levels in reusable components

## Monitoring

```javascript
// Report Core Web Vitals to analytics (2024+ metrics)
import { onCLS, onLCP, onINP, onTTFB } from 'web-vitals';

function sendToAnalytics({ name, value, id }) {
  // Send to your analytics service
  console.log({ name, value, id });
}

onCLS(sendToAnalytics);   // Layout shifts
onLCP(sendToAnalytics);   // Largest contentful paint
onINP(sendToAnalytics);   // Interaction to next paint (replaced FID)
onTTFB(sendToAnalytics);  // Time to first byte
```
