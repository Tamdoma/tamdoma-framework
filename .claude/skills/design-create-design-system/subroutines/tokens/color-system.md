# Subroutine: tokens/color-system

## Purpose

Define complete color palette with surfaces, typography, brand, and semantic colors. Verify WCAG AA contrast compliance.

## When to Use

Invoke during Step 3 of design-create-design-system.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `brand_colors` | object | Yes | Primary, secondary, accent colors |
| `theme_mode` | string | Yes | dark, light, both |

## Process

### Color Categories

**1. Brand Colors (50-950 scales):**
- Primary + full scale
- Secondary + full scale
- Accent + full scale

**2. Neutral Scale:**
- Aligned with Tailwind (slate, zinc, stone, gray, or neutral)
- Full 50-950 scale

**3. Surface Colors:**
- Named backgrounds, one per surface the approved design uses (any count)
- Each declared background carries a full foreground role map (body, heading, muted, link, inverse)

**4. Typography Colors:**
- Primary (main text)
- Secondary (muted text)
- Muted (disabled/placeholder)
- Inverse (on dark backgrounds)

**5. Semantic Colors:**
- Success (green family) — light, DEFAULT, dark
- Warning (amber family) — light, DEFAULT, dark
- Error (red family) — light, DEFAULT, dark
- Info (blue family) — light, DEFAULT, dark

**6. Border Colors:**
- Default
- Subtle

**7. Brand Semantic Tokens:**
- Accent (foreground source for the link role; must reach AA on every background that maps it)
- AccentHover
- OnAccent (text color on accent backgrounds)

### WCAG Contrast Verification

All text colors must pass:
- Body text: 4.5:1 contrast ratio (AA)
- Large text (at least 18pt normal or 14pt at weight 700+): 3:1 contrast ratio
- Link and button text: the text thresholds (4.5:1, or 3:1 only at 18pt+/14pt bold)
- Non-text UI indicators (focus rings, icons): 3:1 contrast ratio

Validate the complete role map for each emitted scheme: every declared background maps the five foreground roles `body`, `heading`, `muted`, `link`, and `inverse`. Write those references under `semantic.colors.<scheme>.surface_foreground` keyed by the declared background names; missing schemes, backgrounds, roles, or token references are invalid. Validate every color reference at token time. Measure only pairs the design renders, using their actual font sizes and weights, in development-render-verify; token pairs are not held to universal 4.5:1 before rendering. Image and gradient surfaces require numeric pixel evidence or a solid backing layer before they can pass.

## Output

Returns complete color token structure for both tokens.yaml and design-system.md.

## Validation

- [ ] Brand colors have full 50-950 scales
- [ ] Neutral scale aligned with chosen Tailwind scale
- [ ] Every declared background has a full surface_foreground role map
- [ ] Typography includes primary, secondary, muted, inverse
- [ ] Semantic colors include success, warning, error, info (each with light/DEFAULT/dark)
- [ ] All text colors meet WCAG AA (4.5:1 body, 3:1 large)
- [ ] If dark mode: both theme color mappings complete
