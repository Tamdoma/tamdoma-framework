# Seeded Issue

## User Intent Snapshot

An operator generated a satellite network of Astro sites through the framework's design-system + build pipeline, then reviewed the built pages. Multiple sites rendered primary content unreadable: light text on white backgrounds, dark text on dark backgrounds, and link text in the same color family as its section background. The operator expected the generated design systems to guarantee readable contrast on every rendered section, matching the design-system skill's own accessibility contract.

## Observed Symptom

Across the network, generated pages shipped foreground/background pairings around 1.0–1.5:1 contrast (effectively invisible), in two recurring shapes:

- Under an OS `prefers-color-scheme: dark` preference, a design-system `@media (prefers-color-scheme: dark)` block recolored base text/tokens (base `html` color, `--color-text-inverse`, surface tokens) but left section backgrounds at their light-mode values. Result: light base text on hardcoded-white content sections, and dark "inverse" text on dark hero sections — on the same page.
- Independently of color scheme, section-level foreground colors keyed to a light background (the default link color, a heading accent) were rendered inside sections with dark or strongly-colored backgrounds (e.g. citation links inside a dark "sources" band), producing same-family-on-same-family text.

## Expected Behavior

Every foreground color the generated layout can place on a section must contrast with that section's actual rendered background — across all color schemes the design system ships and all section-background variants it emits — at the design system's own stated WCAG AA threshold. A design system that ships a dark color scheme must flip section backgrounds and foregrounds together (or not ship that scheme); a fixed link/heading color must never be emitted onto a section background it does not contrast against.

## Violated Intent

The design-system skill's contract explicitly promises accessible contrast. It ships a "Color Contrast Matrix," an "Accessibility Requirements" section, a WCAG-contrast library, dark-mode token tables with a Contrast column, and a stated rule of "WCAG AA contrast: 4.5:1 body, 3:1 large text." The generated output violates that promise: it emits pairings far below 1.5:1 that the matrix never covered.

## Why This Is Systemic

The failure reproduces from the generator, not from any one site's content. The broken dark-mode block appeared on a majority of sites across independent design systems; the link-on-colored-section case reproduced on every site that placed base-styled prose/citation links inside a dark section. No project-specific content is required. Any future site generated with a dark color scheme, or with a dark section containing base-styled text or links, reproduces the same unreadable output.

## Broken Systemic Contract

The design system's contrast guarantee is scoped to a small, fixed matrix of token pairings (text-primary/secondary on surface-base, text-inverse on brand-primary, brand-accent on surface-base). The rendered layout, however, produces a far larger cross-product: (every foreground token) × (every section-background variant) × (each color scheme). The `@media (prefers-color-scheme: dark)` override widens the gap by flipping foreground tokens independently of section backgrounds. Nothing verifies the actual cross-product, so the matrix gives false assurance while the emitted pages fall to ~1.1:1.

## Scope Of The Problem

- The dark-mode media block recolors `:root`/html tokens (base text, inverse text, surfaces) but section backgrounds set via inline style or non-token classes do not participate, so foreground and background desynchronize under an OS dark preference.
- Section-scoped foreground colors (default anchor color, heading accent) are emitted onto sections whose background is dark or strongly colored, with no contrast check for that specific pairing.
- The design-system contrast matrix enumerates a handful of nominal token pairs and omits both the dark-mode cross-product and the link-on-colored-section case.
- No generation or audit step re-checks contrast against the actually-rendered background per element; contrast is asserted against the matrix, not against what ships.

## Recommended Direction

1. **Make color-scheme switching atomic across foreground and background.** Any color scheme the design system ships must flip section backgrounds together with text tokens — drive section backgrounds from the same theme tokens the media query rewrites — or the design system must not emit a dark scheme it cannot fully satisfy.
2. **Resolve section-scoped foreground contrast against the section it lands on.** Links, headings, and muted text inside a section must derive their color from that section's own background token, not from a global light-background assumption.
3. **Extend the contrast contract from a fixed matrix to the rendered cross-product.** Verify (foreground) × (section background) × (color scheme) at the stated WCAG threshold as a generation/audit gate, so a below-threshold pairing fails the build instead of shipping.

## Acceptance Criteria

- [ ] Under both the default and `prefers-color-scheme: dark`, every text element on every generated page meets the design system's stated WCAG AA contrast against its actual rendered background.
- [ ] A design system that ships a dark color scheme flips section backgrounds and foreground tokens together; no section keeps a light-mode background while its text flips to a dark-mode color (or vice versa).
- [ ] Section-scoped link/heading/muted foregrounds contrast with their own section background; no default/fixed foreground color is emitted onto a section background it does not contrast against.
- [ ] The contrast check covers the rendered cross-product, not a fixed token matrix; a below-threshold pairing fails a generation or audit gate.

## Constraints And Exclusions

- The observed reproduction was remediated locally at the built-artifact level (removing the dark-mode media block network-wide; forcing class-less prose/citation anchors to inherit their section's text color). Those dist patches are one-off remediations and are out of scope for the systemic fix; capture only the forward constraint that the generator/design system must produce contrast-safe output so no post-build patch is needed.
- Do not change per-site brand palettes or the design pool; the fix belongs in how the generator guarantees contrast, not in restyling individual sites.
- Keep the design system's WCAG AA target as the threshold; the defect is coverage and enforcement, not the number itself.

## Sanitized Evidence Summary

- Generated pages rendered text at ~1.0–1.5:1 against their section backgrounds, in two shapes: dark-mode base text over hardcoded-light sections and dark inverse text over dark heroes; and fixed link colors over dark colored sections.
- The dark-mode media block recolored base/token text but not section backgrounds, desynchronizing foreground and background under an OS dark preference.
- The design system's own contract advertises a WCAG AA contrast matrix and dark-mode contrast tokens, but the matrix enumerates only a few token pairings and omits the rendered cross-product, the dark-mode inversion case, and the link-on-colored-section case.

## Grounding Anchors

- `.claude/skills/design-create-design-system/kit/design-system-template.md`
- `.claude/skills/design-create-design-system/kit/quickref.md`
- `.claude/skills/design-create-design-system/libraries/tailwind-colors.md`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`
- `.claude/skills/cast-pbn-status-report/scripts/lib/tokens.ts`

## Doc/Code Tensions

- `design-create-design-system/kit/design-system-template.md` §4.1 "Color Contrast Matrix" enumerates only `text-primary`/`text-secondary` on `surface-base`, `text-inverse` on `brand-primary`, and `brand-accent` on `surface-base`. It does not cover the dark-mode cross-product (e.g. `text-inverse` on a dark surface, or dark-mode `text-primary` on a light section) nor the default link color on a colored/dark section — the exact pairings the rendered pages produced below threshold. The matrix asserts AA coverage the emitted output does not honor.
- `design-create-design-system/kit/quickref.md` states "WCAG AA contrast: 4.5:1 body, 3:1 large text" as a rule, but the generated `@media (prefers-color-scheme: dark)` output ships pairings at ~1.1–1.5:1. The stated rule is not enforced against the rendered result; it describes the token palette, not the emitted section layout.

Grounding: .claude/skills/design-create-design-system/kit/design-system-template.md (confirmed: contrast matrix omits the failing cross-product), .claude/skills/design-create-design-system/kit/quickref.md (confirmed: states AA 4.5:1 rule), .claude/skills/design-create-design-system/libraries/tailwind-colors.md (read), .claude/skills/dev-build-astro/libraries/tailwind-integration.md (confirmed: prefers-color-scheme origin), .claude/skills/cast-pbn-status-report/scripts/lib/tokens.ts (confirmed: prefers-color-scheme origin)
