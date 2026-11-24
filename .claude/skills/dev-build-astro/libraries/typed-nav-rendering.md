# Typed Nav Rendering

This library is the render-time contract for `navigation-spec-v1` after `dev-build-astro/subroutines/phases/content-extraction.md` writes `src/data/shared/navigation.json`.

## Dispatch Table

| item.type | Required render shape |
|---|---|
| `link` | One top-level anchor with the source `label` and `href`. |
| `cta` | One top-level anchor styled as the primary nav action with the source `label` and `href`. |
| `dropdown` | A trigger plus one server-rendered panel whose root has `data-nav-panel-type="dropdown"`. The panel renders every `groups[]` entry, including `header`, `headerClickable`, optional `headerHref`, and `items[]`. |
| `mega-menu` | A trigger plus one server-rendered panel whose root has `data-nav-panel-type="mega-menu"`. The panel renders every `categories[]` entry, including `label`, `featured`, and `items[]`. |

## Strategy A vs Strategy B

Strategy A and Strategy B are equal peers. The typed header dispatches on `item.type` first, then checks the optional `components` prop for `comp-dropdown-*` or `comp-mega-menu-*` entries derived from the item label.

- Strategy A: when the matching component exists in `components`, mount that component for the panel body.
- Strategy B: when no matching component exists, render the typed `groups[]` or `categories[]` markup inline.

Both strategies must emit the same panel marker on the panel root. Missing or invalid typed input remains owned by the existing `NAV_COVERAGE_FAILED` and `NAV_PARITY_DRIFT` gates; the renderer must not flatten typed items.

## Marker Grammar

Every rendered dropdown panel root has:

```html
data-nav-panel-type="dropdown"
```

Every rendered mega-menu panel root has:

```html
data-nav-panel-type="mega-menu"
```

The panel root also carries `data-nav-panel-label="<top-level label>"` so `verify/nav-render-coverage` can cite the source item when a marker or sampled nested value is missing.

## Panel Idiom

Panels are static Astro HTML styled with design-system tokens:

- Position the panel absolutely below the top row, either container-bound or full-width according to the approved component library.
- Use surface, border, text, and text-muted color tokens from the active design system.
- Use spacing tokens for panel padding and group/category gaps.
- Use `--motion-duration-fast` and `--motion-ease-out` from `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` for panel opacity/translate transitions.
- Include `@media (prefers-reduced-motion: reduce)` and set duration to `motion_accessibility.reduced_motion.duration` with transforms disabled.

The layout-level motion mount remains governed by `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`; panel hover/focus transitions do not create their own reveal observer.

## Accessibility Contract

- Desktop panels open with CSS `:hover` and `:focus-within`.
- Triggers carry `aria-expanded`, `aria-controls`, and a stable panel id.
- An inline `<script>` initializes on `DOMContentLoaded`, re-runs on `pageshow` when `event.persisted` is true, re-queries the current DOM, updates `aria-expanded`, closes panels on `Escape`, and returns focus to the trigger.
- The script uses native DOM behavior only. Do not use a Svelte island for desktop panel open/close; `.claude/skills/dev-build-astro/libraries/islands-patterns.md` keeps navigation dropdowns and mega-menus static.
- Tab order follows the visible top-level trigger, then nested links inside the open panel.

## Mobile Contract

`typed-mobile-nav-template.astro` renders the same data source as one drawer: a `.menu-btn` toggle (`aria-expanded`, `aria-controls="mobile-nav-panel"`, `aria-haspopup="dialog"`) opens `#mobile-nav-panel` (`role="dialog"`, `aria-modal="true"`) sliding in from the right over a `data-nav-backdrop`. The kit inline script closes on Escape, backdrop click, `data-nav-close`, and panel links; it traps Tab inside the panel, returns focus to the toggle, locks body scroll while open, and honors reduced motion. Nested dropdown groups and mega-menu categories render as nested `<details>` bodies carrying `data-nav-panel-type`/`data-nav-panel-label` markers. When `mobile.items` is `"inherit"`, mobile rendering uses `desktop.items`; there is no `mobile.strategy` field and no separate mobile-only data source.

## Footer Contract

A footer `columns[].links[]` entry with a route `href` renders as an anchor. An entry with `href: null` and a listed `action` renders `<button type="button" data-consent-open>` carrying the entry `label`; the consent wiring in `subroutines/analytics/consent-lifecycle.md` owns its behavior.

## Layout Mount Recipe

`typed-header-template.astro` renders the desktop navigation inside the generated `Header.astro`. The base layout pattern owns the wrappers and mounts both navigation components:

```astro
<header class="site-header">
  <nav class="site-nav max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <Header />
    <MobileNav />
  </nav>
</header>
```

Generated `Header.astro` imports `src/data/shared/navigation.json`, statically imports any matching standalone nav components, builds the component map, and passes both into the canonical template:

```astro
---
import TypedHeader from '../kit/typed-header-template.astro';
import navigation from '../data/shared/navigation.json';
import ServicesDropdown from './ServicesDropdown.astro';
import SolutionsMegaMenu from './SolutionsMegaMenu.astro';

const components = {
  'comp-dropdown-services': ServicesDropdown,
  'comp-mega-menu-solutions': SolutionsMegaMenu,
};
---

<TypedHeader nav={navigation} components={components} />
```

## Manual Smoke Recipe

1. Use a website blueprint fixture whose `_navigation-spec.json` declares one `type: "dropdown"` item and one `type: "mega-menu"` item.
2. Run the build and inspect `dist/`.
3. Confirm every typed top-level item has a rendered panel with the documented `data-nav-panel-type` marker.
4. Confirm each typed panel includes at least one nested label and one nested href from the source spec.
5. Run `verify/nav-render-coverage`; it must PASS.
6. Remove one sampled nested label or href from the rendered panel and rerun `verify/nav-render-coverage`; it must FAIL with the affected item cited.
7. Restore the sample and rerun; it must PASS.
8. Confirm a flat-fallback consumer with `allow_flat_navigation_fallback: true` and no `_navigation-spec.json` receives a vacuous PASS.
