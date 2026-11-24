# Islands Architecture Patterns

**CRITICAL: This project uses Svelte exclusively for islands.**

## What Are Islands?

Islands architecture means your page is mostly static HTML with isolated "islands" of interactivity. Only the interactive parts load JavaScript.

```
┌──────────────────────────────────────┐
│  Static HTML (no JS)                 │
│  ┌─────────────┐                     │
│  │ Svelte Isle │  ← Only this loads JS (2KB)
│  └─────────────┘                     │
│  More static HTML                    │
│  ┌─────────────┐  ┌─────────────┐    │
│  │ Svelte Isle │  │ Svelte Isle │    │
│  └─────────────┘  └─────────────┘    │
└──────────────────────────────────────┘
```

## When to Use Islands

**Use islands (client-side JS) ONLY for:**

| Use Case | Example |
|----------|---------|
| User interactions | Forms, buttons with state, toggles |
| Real-time updates | Live data, notifications, chat |
| Complex animations | Not achievable with CSS alone |
| Third-party widgets | Maps, video players, chat widgets |
| Client-only APIs | localStorage, geolocation, clipboard |

**Keep as static Astro (no islands):**

| Content Type | Why Static |
|--------------|------------|
| Navigation menus (flat links) | CSS handles hover states — no dropdown structure needed |
| Navigation dropdowns/mega-menus | CSS `:hover`/`:focus-within` for desktop dropdown visibility; the mobile drawer runs on the kit template's inline `<script>`, not a Svelte island. Build explicitly from `comp-dropdown-*` / `comp-mega-menu-*` library definitions. "No JS" means no Svelte islands for desktop hover — it does NOT mean dropdown HTML structure is omitted. Island only if JS-dependent animation beyond the drawer is required |
| Image galleries | CSS lightbox or link to full page |
| Accordions | CSS `:target` or `<details>` element |
| Tabs | CSS-only tabs or separate pages |
| Cards, lists | Pure presentation |

Typed navigation rendering details live in `typed-nav-rendering.md`; this file owns the island boundary only.

## Client Directives

| Directive | Loads When | Use For |
|-----------|------------|---------|
| `client:load` | Immediately on page load | Critical above-fold interactivity |
| `client:idle` | Browser becomes idle | Important but not critical features |
| `client:visible` | Component enters viewport | Below-fold content (recommended default) |
| `client:media="(query)"` | Media query matches | Mobile-only or desktop-only features |
| `client:only="framework"` | Client-side only (no SSR) | SSR-incompatible components |

## Usage Examples

```astro
---
import SearchBar from '../components/islands/SearchBar.svelte';
import Newsletter from '../components/islands/Newsletter.svelte';
import MobileMenu from '../components/islands/MobileMenu.svelte';
import Map from '../components/islands/Map.svelte';
---

<!-- Critical: Search in hero needs to work immediately -->
<SearchBar client:load />

<!-- Important: Newsletter signup, but user can wait -->
<Newsletter client:idle />

<!-- Lazy: Far below fold, load when visible -->
<Map client:visible />

<!-- Conditional: Only load on mobile -->
<MobileMenu client:media="(max-width: 768px)" />

<!-- SSR-incompatible: Uses browser-only APIs -->
<LocalStorageWidget client:only="svelte" />
```

## Framework: Svelte Only

**This skill uses Svelte exclusively for islands. No other frameworks are supported.**

| Framework | Bundle Size | Status |
|-----------|-------------|--------|
| **Svelte** | ~2KB | **REQUIRED** - All islands use Svelte |
| Preact | ~4KB | Not used |
| SolidJS | ~7KB | Not used |
| Vue | ~35KB | Not used |
| React | ~40KB | **REMOVED** - Never use |

### Why Svelte Only

1. **Smallest bundle** - 2KB vs 40KB for React (20x smaller)
2. **No virtual DOM** - Compiles to vanilla JS
3. **Built-in reactivity** - No hooks or state management needed
4. **Astro-native feel** - Template syntax similar to Astro
5. **Consistency** - One framework means simpler mental model

### Server Islands (Astro 7.3.3 baseline)

Server Islands defer component rendering to after page load:

```astro
---
import UserDashboard from '../components/UserDashboard.astro';
---

<!-- Renders on server AFTER initial page load -->
<UserDashboard server:defer>
  <p slot="fallback">Loading dashboard...</p>
</UserDashboard>
```

Use for:
- Personalized content (user-specific data)
- Components that query databases
- Content behind authentication

## Patterns

### Pattern 1: Static Wrapper, Interactive Core

Keep the wrapper static, only hydrate the interactive part:

```astro
---
// ProductCard.astro - Static wrapper
// product: { id, name, url, image, description, price }
import AddToCart from './islands/AddToCart.svelte';
---

<!-- Card rule: stretched title link over the card, AddToCart stays a sibling control (design-create-components/subroutines/build/component-construction.md) -->
<article class="product-card relative">
  <!-- All static content -->
  <img src={product.image} alt={product.name} width="300" height="200" />
  <h3><a href={product.url} class="after:absolute after:inset-0">{product.name}</a></h3>
  <p>{product.description}</p>
  <span class="price">${product.price}</span>

  <!-- Only this part needs JS (2KB Svelte) -->
  <div class="relative z-10">
    <AddToCart client:visible productId={product.id} />
  </div>
</article>
```

### Pattern 2: Progressive Enhancement

Start with static, enhance when JS loads:

```astro
---
import Carousel from './islands/Carousel.svelte';
const images = await getImages();
---

<!-- Static fallback (works without JS) -->
<div class="image-grid">
  {images.map(img => <img src={img.src} alt={img.alt} />)}
</div>

<!-- Enhanced version (replaces grid when JS loads) -->
<Carousel client:visible images={images} fallbackSelector=".image-grid" />
```

### Pattern 3: Shared State Between Islands

Use Svelte stores for communication between islands:

```typescript
// stores/cart.ts
import { writable } from 'svelte/store';

export const cartItems = writable<CartItem[]>([]);

export function addToCart(item: CartItem) {
  cartItems.update(items => [...items, item]);
}
```

```astro
---
import AddToCart from './islands/AddToCart.svelte';
import CartIcon from './islands/CartIcon.svelte';
---

<!-- Both Svelte islands share the same store -->
<header>
  <CartIcon client:load />
</header>

<main>
  <AddToCart client:visible productId="123" />
</main>
```

**Note:** Svelte stores work natively without additional libraries like nanostores.

### Pattern 4: Lazy Load Heavy Components

Defer loading expensive components:

```astro
---
// Don't import heavy components in frontmatter
// Let client:visible handle the loading
---

<!-- Video player only loads when scrolled to -->
<VideoPlayer client:visible videoId="abc123" />

<!-- 3D viewer only loads when visible -->
<ThreeDViewer client:visible modelUrl="/model.glb" />
```

## Anti-Patterns to Avoid

### Don't: Make everything an island

```astro
<!-- BAD: Static content doesn't need hydration -->
<Header client:load />
<Footer client:load />
<StaticCard client:load data={card} />

<!-- GOOD: Use Astro components for static content -->
<Header />
<Footer />
<StaticCard data={card} />
```

### Don't: Use client:load for everything

```astro
<!-- BAD: Wastes bandwidth, slows initial load -->
<BelowFoldWidget client:load />
<Comments client:load />

<!-- GOOD: Lazy load below-fold islands -->
<BelowFoldWidget client:visible />
<Comments client:visible />
```

### Don't: Use other frameworks (React, Vue, etc.)

```astro
<!-- BAD: React is NOT allowed in this project -->
<ReactComponent client:visible />
<VueComponent client:visible />

<!-- GOOD: Svelte ONLY for all islands -->
<SvelteComponent client:visible />
```

### Don't: Create large islands

```astro
<!-- BAD: Entire page as an island defeats the purpose -->
<EntirePageApp client:load />

<!-- GOOD: Small, focused Svelte islands -->
<StaticPageContent />
<SmallInteractiveWidget client:visible />
```

### Don't: Use behavior-only islands with `client:visible`

A "behavior-only" island renders no visible HTML — it exists solely to add interactivity to surrounding static DOM (e.g., attaching click handlers via `document.querySelectorAll`).

**Problem:** `client:visible` uses Intersection Observer. If the island's root element has zero height (no rendered content), the observer never fires and the island never hydrates. The feature silently disappears.

**Rule:** If a component adds behavior without rendering content, it MUST use `client:load` or `client:idle`, never `client:visible`.

**Better:** Don't use a Svelte island at all. Use native HTML or an inline `<script>` tag instead:

| Behavior | Preferred approach |
|---|---|
| Accordion/toggle | Native `<details>/<summary>` (no JS needed) |
| Scroll effects | Inline `<script>` with Intersection Observer |
| Click handlers on static elements | Inline `<script>` with event delegation |
| Mobile menu (duplicates server nav) | Svelte island OK (renders unique content) |

**Only use Svelte islands when the component renders unique content that must be hydrated.** For behavior attached to already-rendered HTML, prefer native HTML elements or inline scripts.

## Performance Checklist

- [ ] Default to `client:visible` unless immediate interactivity needed
- [ ] Use `client:idle` for non-critical features
- [ ] Reserve `client:load` for above-fold critical features only
- [ ] **ALL islands use Svelte** (2KB bundle - smallest available)
- [ ] Keep islands small and focused
- [ ] Use Svelte stores for shared state (native, no extra bundle)
- [ ] Test with JavaScript disabled - static parts should still work
- [ ] Consider Server Islands for personalized/dynamic content
