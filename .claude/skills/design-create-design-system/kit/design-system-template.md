---
created: [YYYY-MM-DD]
skill: design-create-design-system
status: draft
project: [project-name]
theme-mode: [dark|light|both]
logo: [LOGO_FILE_PATH_OR_"text logo"]  # spec-rooted path to the declared logo asset, or the literal "text logo" flag; the site-media publisher reads this key as the brand-lane declaration
---

# Design System: "[CREATIVE_SYSTEM_NAME]"

**Project:** [PROJECT_NAME]
**Business Type:** [BUSINESS_TYPE]
**Framework:** Tailwind CSS
**Emotional Goal:** [EMOTIONAL_GOAL] (e.g., "Professional & Trustworthy", "Bold & Energetic")

---

## 1.0 Design Language

### 1.1 Vision
[One sentence describing the overarching purpose of this design system]

### 1.2 Design Principles

| # | Principle | Description |
|---|-----------|-------------|
| 1 | [PRINCIPLE_1] | [Brief explanation of what this means in practice] |
| 2 | [PRINCIPLE_2] | [Brief explanation] |
| 3 | [PRINCIPLE_3] | [Brief explanation] |
| 4 | [PRINCIPLE_4] | [Brief explanation] |
| 5 | [PRINCIPLE_5] | [Brief explanation] |

---

## 2.0 Color System

`theme-mode` must equal `meta.theme_mode` in `tokens.yaml`. `light` emits only the light token block, `dark` renders the dark token block as the base with no duplicate media pass, and `both` emits the light base plus an explicit `@media (prefers-color-scheme: dark)` override.

### 2.1 Tailwind Neutral Scale
**Selected Scale:** [TAILWIND_NEUTRAL] (Slate | Zinc | Stone | Gray | Neutral)
**Rationale:** [WHY_THIS_SCALE]

### 2.2 Brand Colors

| Token | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|-------|----|----|-----|-----|-----|-----|-----|-----|-----|-----|-----|
| Primary | [HEX] | ... | ... | ... | ... | [MAIN] | ... | ... | ... | ... | [HEX] |
| Secondary | [HEX] | ... | ... | ... | ... | [MAIN] | ... | ... | ... | ... | [HEX] |
| Accent | [HEX] | ... | ... | ... | ... | [MAIN] | ... | ... | ... | ... | [HEX] |

### 2.3 Surface Colors

One row per named background the design declares; each is emitted as `bg-surface-<name>`.

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `surface-<name>` | [HEX] | [HEX] | [USAGE] |

### 2.4 Typography Colors

| Token | Light Mode | Dark Mode | Contrast | Usage |
|-------|------------|-----------|----------|-------|
| `text.primary` | [HEX] | [HEX] | [RATIO]:1 | Headings, body |
| `text.secondary` | [HEX] | [HEX] | [RATIO]:1 | Descriptions |
| `text.muted` | [HEX] | [HEX] | [RATIO]:1 | Placeholders, hints |
| `text.inverse` | [HEX] | [HEX] | [RATIO]:1 | Inverse foreground role source |

### 2.5 Semantic Colors

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `success` | [HEX] | [HEX] | Confirmations |
| `warning` | [HEX] | [HEX] | Cautions |
| `error` | [HEX] | [HEX] | Errors, destructive |
| `info` | [HEX] | [HEX] | Informational |

### 2.6 Border Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `border-default` | [HEX] | [HEX] | Standard borders |
| `border-subtle` | [HEX] | [HEX] | Dividers, separators |

---

## 3.0 Typography System

### 3.1 Font Stack

| Role | Family | Source | Weights |
|------|--------|--------|---------|
| Headings | [FONT_HEADING] | [FONT_SOURCE] | [WEIGHTS] |
| Body | [FONT_BODY] | [FONT_SOURCE] | [WEIGHTS] |
| Mono | [FONT_MONO] | [FONT_SOURCE] | [WEIGHTS] |

### 3.2 Font Import

```css
[FONT_IMPORT_OR_OMIT]
```

Emit `@import url('[EMBED_URL]');` only when a recorded client font has a non-null `embed_url`. Omit the import for `local` files and for the operator-tooling system mode (`source: system`, `embed_url: null`).

---

## 4.0 Accessibility Requirements

### 4.1 Color Contrast Matrix

Record only background/text pairs the design uses in this contrast table, including the intended text size and weight. Every declared background still maps all five foreground roles (`body`, `heading`, `muted`, `link`, `inverse`) through `semantic.colors.<scheme>.surface_foreground`; completeness and reference resolution do not impose a universal token-time contrast threshold.

| Scheme | Surface | Foreground role | Token reference | Ratio | WCAG Level |
|--------|---------|-----------------|-----------------|-------|------------|
| [light/dark] | [declared-name] | [body/heading/muted/link/inverse] | [TOKEN_PATH] | [RATIO]:1 | [AA/AAA] |

Normal text must reach 4.5:1. Large text is only text at least 18pt at normal weight or at least 14pt at weight 700 or greater, and must reach 3:1. A section wrapper derives its foreground role from its single `bg-surface-<name>` class; descendants may select only roles allowed by that background's map.

Image, gradient, translucent, or otherwise non-deterministic surfaces require a scrim that produces one deterministic composite background. Prove contrast against the worst-case composite; do not certify an average image color.

`tokens.yaml` must carry a current `accessibility.contrast_verified` stamp written by `verify-token-contrast.ts --stamp`; the token-contrast gate rejects stale or missing stamps.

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

- **Completed:** [What was done in this design system]
- **Decisions:** [Key choices made and rationale]
- **For Mockup Skill:** Business type is `[BUSINESS_TYPE]` — use Design DNA industry fit guide for variant generation. All creative decisions (spacing, shadows, border radius, animations, layout) are made per-variant.
- **Open:** [Questions or items needing client input]
