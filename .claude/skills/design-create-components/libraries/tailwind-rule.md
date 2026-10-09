# Tailwind-Only Rule

This rule applies only when the chosen variant uses Tailwind. When the variant's styling arrives as carried CSS under `_variant-code/`, that carried code is the styling source and this rule does not apply.

All visual properties must be expressed as Tailwind utility classes in HTML `class` attributes. Components must not use `<style>` blocks for properties that Tailwind can express.

**Allowed in `<style>` blocks (only these):**
- `::before` / `::after` pseudo-elements with `content` other than empty string
- `@keyframes` animations
- `:global()` selectors (for styling slotted/external content, JS-toggled states, markdown output)
- Parent-hover-child selectors that cross component boundaries (e.g., dropdown visibility on parent hover)

**Must be Tailwind utilities (NOT in `<style>`):**
- Spacing (padding, margin, gap)
- Typography (font-family, font-size, font-weight, letter-spacing, line-height, text-transform)
- Colors (background, text color, border color)
- Layout (display, flex, grid, position, z-index, overflow)
- Sizing (width, height, max-width, min-height)
- Borders (border-width, border-radius)
- Transitions and transforms (transition, hover transforms)
- Responsive variants (use `md:` prefix)

**Global stylesheet cascade rule (Tailwind v4):** When generating a global stylesheet (`app.css`), all custom global styles must be inside `@layer base/components/utilities`. Unlayered author styles silently defeat Tailwind utilities. See `dev-build-astro/libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline.

**Arbitrary values:** Use `text-[1.375rem]`, `max-w-[780px]`, `p-[2.5rem]` when no standard utility matches.
**Foreground roles:** Use only `text-role-body`, `text-role-heading`, `text-role-muted`, `text-role-link`, or `text-role-inverse`; do not add opacity modifiers that escape the closed role vocabulary.
**Surface tokens:** For text-bearing surfaces use the `bg-surface-<name>` class of a background the design system declares; component-owned sections paint their own surface. Typography tokens such as `font-heading` remain valid.

**Required Tailwind Plugins:** Always load the pinned Tailwind v3 preview script tag `https://cdn.tailwindcss.com/3.4.17?plugins=typography` (preview/prototyping only -- production uses pinned local dependencies). The Content Specimen section is always present and requires `prose` styling. All `contentArea.proseClasses` specifications also depend on this plugin.

The blocking Styling Gate is owned by `subroutines/build/component-construction.md`; this library defines the rule vocabulary only.
