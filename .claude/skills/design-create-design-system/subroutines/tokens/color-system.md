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
- Base (main background)
- Card (elevated surface)
- Elevated (modals, dropdowns)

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
- Accent (accessible dark shade for text-on-white AND white-on-accent)
- AccentHover
- OnAccent (text color on accent backgrounds)

### WCAG Contrast Verification

All text colors MUST pass:
- Body text: 4.5:1 contrast ratio (AA)
- Large text (at least 18px normal or 14px at weight 700+): 3:1 contrast ratio
- Interactive elements: 3:1 contrast ratio

Verify the complete reachable cross-product for each emitted scheme: every `base`, `card`, and `elevated` surface paired with `body`, `heading`, `muted`, `link`, and `inverse`. Write those references under `semantic.colors.<scheme>.surface_foreground`; missing schemes, surfaces, roles, or token references are invalid. Image and gradient surfaces require a deterministic scrim and worst-case-composite proof.

## Output

Returns complete color token structure for both tokens.yaml and design-system.md.

## Validation

- [ ] Brand colors have full 50-950 scales
- [ ] Neutral scale aligned with chosen Tailwind scale
- [ ] Surfaces include base, card, elevated
- [ ] Typography includes primary, secondary, muted, inverse
- [ ] Semantic colors include success, warning, error, info (each with light/DEFAULT/dark)
- [ ] All text colors meet WCAG AA (4.5:1 body, 3:1 large)
- [ ] Brand accent is accessible for both text-on-white and white-on-accent
- [ ] If dark mode: both theme color mappings complete
