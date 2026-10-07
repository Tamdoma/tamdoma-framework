---
created: 2026-10-08
skill: design-create-design-system
status: draft
project: northlight-painting-co-website
theme-mode: light
---

# Design System: "Harbor Light"

**Project:** Northlight Painting Co Website
**Business Type:** painting contractor
**Framework:** Tailwind CSS
**Emotional Goal:** Professional, warm, and dependable

---

## 1.0 Design Language

### 1.1 Vision
A calm, legible brand system that presents Northlight Painting Co as a dependable residential and commercial painter across four clearly distinct page surfaces.

### 1.2 Design Principles

| # | Principle | Description |
|---|-----------|-------------|
| 1 | Clarity over cleverness | Content and calls to action read first. Color supports hierarchy and never competes with it. |
| 2 | Consistency builds trust | Every section uses one declared background and that background's foreground role map. No ad-hoc text colors. |
| 3 | Accessibility is non-negotiable | Every background × foreground role pair reaches at least 4.5:1, verified and stamped in `tokens.yaml`. |
| 4 | Every surface earns its place | Exactly four backgrounds exist, each with a defined job: page (canvas), card (paper), contrast section (ink), banner (hero). |

**Visual archetype:** Trusted craftsman. Deep harbor blue for authority, forest green for durability, amber for warmth and action.

---

## 2.0 Color System

`theme-mode` equals `meta.theme_mode` in `tokens.yaml` (`light`). Only the light token block is emitted.

### 2.1 Tailwind Neutral Scale
**Selected Scale:** Slate
**Rationale:** Specified in the brief. Its cool blue-grey cast sits naturally beside the harbor-blue primary.

### 2.2 Brand Colors

Client colors sit at 500. Tints mix toward white, shades toward black.

| Token | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|-------|----|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|
| Primary | #F4F7F9 | #E4EBF1 | #C7D6E3 | #A1BAD0 | #668FB2 | #1E5B8E | #1A4D79 | #154063 | #11324E | #0C2439 | #081724 |
| Secondary | #F5F8F7 | #E8EFEC | #CFDED7 | #AEC7BC | #7BA592 | #3D7A5F | #346851 | #2B5543 | #224334 | #183126 | #0F1F18 |
| Accent | #FDF8F3 | #FAEFE1 | #F6DDC1 | #EFC696 | #E5A356 | #D97706 | #B86505 | #985304 | #774103 | #573002 | #361E02 |

Brand semantic tokens:

| Token | Value | Usage |
|-------|-------|-------|
| `brand.accent` | #985304 (accent-700) | Link role on canvas and paper |
| `brand.accentHover` | #774103 (accent-800) | Link and accent hover |
| `brand.onAccent` | #FFFFFF | Text on filled accent buttons (5.88:1 on accent-700) |
| `brand.accentOnDark` | #F6DDC1 (accent-200) | Link role on ink and hero |

The raw client accent #D97706 reaches only 3.2:1 on near-white, so it is not used for text.

### 2.3 Surface Colors

Four declared backgrounds, each emitted as `bg-surface-<name>`.

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `surface-canvas` | #F8FAFC (slate-50) | n/a | Default page surface |
| `surface-paper` | #FAEFE1 (accent-100) | n/a | Warm tinted card surface |
| `surface-ink` | #0F172A (slate-900) | n/a | Deep dark contrast sections |
| `surface-hero` | #1E5B8E (primary-500) | n/a | Saturated brand banner sections |

### 2.4 Typography Colors

Light backgrounds (canvas, paper) draw from `text`. Dark backgrounds (ink, hero) draw from `text_on_dark`. Contrast shown against canvas and ink respectively.

| Token | Light Mode | Dark Mode | Contrast | Usage |
|-------|------------|-----------|----------|-------|
| `text.primary` | #0F172A | n/a | 17.06:1 | Body and headings on light backgrounds |
| `text.secondary` | #334155 | n/a | 9.90:1 | Descriptions |
| `text.muted` | #475569 | n/a | 7.24:1 | Placeholders, hints |
| `text.inverse` | #020617 | n/a | 19.28:1 | Inverse role source on light backgrounds |
| `text_on_dark.primary` | #F8FAFC | n/a | 17.06:1 | Body and headings on dark backgrounds |
| `text_on_dark.secondary` | #E2E8F0 | n/a | 14.48:1 | Descriptions |
| `text_on_dark.muted` | #CBD5E1 | n/a | 12.02:1 | Placeholders, hints |
| `text_on_dark.inverse` | #FFFFFF | n/a | 17.85:1 | Inverse role source on dark backgrounds |

### 2.5 Semantic Colors

| Token | Light | DEFAULT | Dark | Usage |
|-------|-------|---------|------|-------|
| `success` | #DCFCE7 | #15803D | #166534 | Confirmations |
| `warning` | #FEF3C7 | #B45309 | #92400E | Cautions |
| `error` | #FEE2E2 | #DC2626 | #991B1B | Errors, destructive |
| `info` | #DBEAFE | #2563EB | #1E40AF | Informational |

### 2.6 Border Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `border-default` | #CBD5E1 | n/a | Standard borders |
| `border-subtle` | #E2E8F0 | n/a | Dividers, separators |

---

## 3.0 Typography System

### 3.1 Font Stack

The client supplied no fonts. `client_fonts.fonts` is empty and `font_family` roles stay empty.

| Role | Family | Source | Weights |
|------|--------|--------|---------|
| Headings | none supplied | n/a | n/a |
| Body | none supplied | n/a | n/a |
| Mono | none supplied | n/a | n/a |

### 3.2 Font Import

No import. No recorded font has an `embed_url`.

---

## 4.0 Accessibility Requirements

### 4.1 Color Contrast Matrix

Full cross-product for the light scheme: 4 declared backgrounds × 5 foreground roles, resolved through `semantic.colors.light.surface_foreground`.

| Scheme | Surface | Foreground role | Token reference | Ratio | WCAG Level |
|--------|---------|-----------------|-----------------|-------|------------|
| light | canvas | body | `text.primary` (#0F172A) | 17.06:1 | AAA |
| light | canvas | heading | `text.primary` (#0F172A) | 17.06:1 | AAA |
| light | canvas | muted | `text.muted` (#475569) | 7.24:1 | AAA |
| light | canvas | link | `brand.accent` (#985304) | 5.62:1 | AA |
| light | canvas | inverse | `text.inverse` (#020617) | 19.28:1 | AAA |
| light | paper | body | `text.primary` (#0F172A) | 15.73:1 | AAA |
| light | paper | heading | `text.primary` (#0F172A) | 15.73:1 | AAA |
| light | paper | muted | `text.muted` (#475569) | 6.68:1 | AA |
| light | paper | link | `brand.accent` (#985304) | 5.18:1 | AA |
| light | paper | inverse | `text.inverse` (#020617) | 17.77:1 | AAA |
| light | ink | body | `text_on_dark.primary` (#F8FAFC) | 17.06:1 | AAA |
| light | ink | heading | `text_on_dark.primary` (#F8FAFC) | 17.06:1 | AAA |
| light | ink | muted | `text_on_dark.muted` (#CBD5E1) | 12.02:1 | AAA |
| light | ink | link | `brand.accentOnDark` (#F6DDC1) | 13.63:1 | AAA |
| light | ink | inverse | `text_on_dark.inverse` (#FFFFFF) | 17.85:1 | AAA |
| light | hero | body | `text_on_dark.primary` (#F8FAFC) | 6.82:1 | AA |
| light | hero | heading | `text_on_dark.primary` (#F8FAFC) | 6.82:1 | AA |
| light | hero | muted | `text_on_dark.muted` (#CBD5E1) | 4.81:1 | AA |
| light | hero | link | `brand.accentOnDark` (#F6DDC1) | 5.45:1 | AA |
| light | hero | inverse | `text_on_dark.inverse` (#FFFFFF) | 7.14:1 | AAA |

Normal text must reach 4.5:1. Large text is only text at least 18px at normal weight or at least 14px at weight 700 or greater, and must reach 3:1. A section wrapper derives its foreground role from its single `bg-surface-<name>` class. Descendants may select only roles allowed by that background's map.

All four backgrounds are solid colors. Image, gradient, translucent, or otherwise non-deterministic surfaces require a scrim that produces one deterministic composite background, with contrast proven against the worst-case composite.

`tokens.yaml` carries `accessibility.contrast_verified: sha256:4f9b94646d47da1280b6ac5fd75fd1360eeaa9af2f7c42f24fc5e1c7844db5ee`, written by `verify-token-contrast.ts --stamp`.

### 4.2 Focus Indicators
- All interactive elements must have visible focus
- Focus ring: `2px` width minimum
- Focus offset: `2px` minimum
- Focus color: High contrast against background

### 4.3 Touch Targets
- Minimum size: `44px × 44px`
- Spacing between targets: `8px` minimum

### 4.4 Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 4.5 Motion

Use the framework vocabulary `data-animate` plus optional `data-delay` for revealable elements. Choreography, scroll effects, and tier escalation remain mockup-owned.

---

## Handoff Notes

- **Completed:** Light-only brand system with four declared backgrounds (canvas, paper, ink, hero), each with a full five-role foreground map. Contrast verified and stamped.
- **Decisions:** Client colors anchor each scale at 500. Links use accent-700 on light backgrounds and accent-200 on dark ones because raw #D97706 fails AA for text. Hero uses the client primary directly.
- **For Mockup Skill:** Business type is `painting contractor`. Use the Design DNA industry fit guide for variant generation. All creative decisions (spacing, shadows, border radius, animations, layout) are made per-variant. Use only `bg-surface-{canvas,paper,ink,hero}` with `text-role-*` classes.
- **Open:** Client fonts not supplied. Heading and body families need client input.
