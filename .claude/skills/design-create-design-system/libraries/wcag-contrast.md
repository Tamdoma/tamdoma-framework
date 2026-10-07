# WCAG Contrast Requirements

Quick reference for accessibility color contrast requirements.

## Minimum Contrast Ratios

| Content Type | WCAG AA | WCAG AAA |
|--------------|---------|----------|
| Body text (< 18px) | **4.5:1** | 7:1 |
| Large text (≥ 18px or 14px bold) | **3:1** | 4.5:1 |
| UI components & graphics | **3:1** | — |
| Non-essential decorative | No requirement | — |

## What Counts as "Large Text"?

- **18px (1.125rem)** or larger at normal weight
- **14px (0.875rem)** or larger at **bold** weight (700+)

## Common Contrast Combinations

### On White (#FFFFFF)

| Color | Hex | Ratio | Body Text | Large Text |
|-------|-----|-------|-----------|------------|
| Black | #000000 | 21:1 | ✅ AAA | ✅ AAA |
| Gray 900 | #171717 | 17.9:1 | ✅ AAA | ✅ AAA |
| Gray 800 | #262626 | 15.1:1 | ✅ AAA | ✅ AAA |
| Gray 700 | #404040 | 10.4:1 | ✅ AAA | ✅ AAA |
| Gray 600 | #525252 | 7.8:1 | ✅ AAA | ✅ AAA |
| Gray 500 | #737373 | 4.7:1 | ✅ AA | ✅ AAA |
| Gray 400 | #a3a3a3 | 2.5:1 | ❌ Fail | ❌ Fail |
| Blue 600 | #2563eb | 5.2:1 | ✅ AA | ✅ AAA |
| Blue 500 | #3b82f6 | 3.7:1 | ❌ Fail | ✅ AA |
| Green 600 | #16a34a | 3.3:1 | ❌ Fail | ✅ AA |
| Red 600 | #dc2626 | 4.8:1 | ✅ AA | ✅ AAA |

### On Black (#000000)

| Color | Hex | Ratio | Body Text | Large Text |
|-------|-----|-------|-----------|------------|
| White | #FFFFFF | 21:1 | ✅ AAA | ✅ AAA |
| Gray 50 | #fafafa | 20.1:1 | ✅ AAA | ✅ AAA |
| Gray 100 | #f5f5f5 | 19.3:1 | ✅ AAA | ✅ AAA |
| Gray 200 | #e5e5e5 | 16.7:1 | ✅ AAA | ✅ AAA |
| Gray 300 | #d4d4d4 | 14.2:1 | ✅ AAA | ✅ AAA |
| Gray 400 | #a3a3a3 | 8.3:1 | ✅ AAA | ✅ AAA |
| Gray 500 | #737373 | 4.4:1 | ❌ Fail | ✅ AA |
| Gray 600 | #525252 | 2.7:1 | ❌ Fail | ❌ Fail |

### On Dark Surfaces

| Background | Text Color | Hex | Ratio | Status |
|------------|------------|-----|-------|--------|
| Zinc 900 (#18181b) | White | #FFFFFF | 17.7:1 | ✅ AAA |
| Zinc 900 (#18181b) | Zinc 400 | #a1a1aa | 6.9:1 | ✅ AA |
| Zinc 900 (#18181b) | Zinc 500 | #71717a | 3.7:1 | ⚠️ Large only |
| Zinc 950 (#09090b) | White | #FFFFFF | 19.9:1 | ✅ AAA |
| Zinc 950 (#09090b) | Zinc 400 | #a1a1aa | 7.8:1 | ✅ AAA |

## Brand Color Accessibility

When using brand colors for text:

| Usage | Minimum Ratio | Notes |
|-------|---------------|-------|
| Body text | 4.5:1 | Verify the selected shade against its background |
| Large headings | 3:1 | Verify the selected shade against its background |
| Links | 4.5:1 | Must also have underline OR 3:1 vs surrounding text |
| Buttons (text on color) | 4.5:1 | White text on dark color, dark text on light color |
| Focus rings | 3:1 | Against adjacent colors |
| Icons | 3:1 | Non-decorative icons |

## Focus States

Focus indicators must have:
- **3:1** contrast against adjacent colors
- **3:1** contrast against the focused component
- Visible in both light and dark modes

Recommended: Use `ring-2` with brand primary color that has sufficient contrast.

## Testing Tools

### Online
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Coolors Contrast Checker](https://coolors.co/contrast-checker)
- [Contrast Ratio](https://contrast-ratio.com/)

### Browser Extensions
- axe DevTools
- WAVE Evaluation Tool
- Accessibility Insights

### Design Tools
- Figma: Stark plugin, A11y - Color Contrast Checker
- Sketch: Stark plugin

## Quick Formulas

### Safe Text Colors on Light Backgrounds
Use **neutral-600 or darker** for body text to guarantee AA compliance.

### Safe Text Colors on Dark Backgrounds
Use **neutral-400 or lighter** for body text to guarantee AA compliance.

### Brand Colors for Text
- Light mode: Verify the selected shade against its background for the text's required contrast ratio. On white, `-600` is not always AA — `blue-600` and `red-600` pass; `green`, `amber`, `cyan`, `teal`, and `emerald` need `-700` or darker
- Dark mode: Use **-400** or lighter shade

### Placeholder Text
Placeholder text often fails contrast when it bypasses the surface map.
- Use `placeholder:text-role-muted` within a declared `bg-surface-<name>` + `text-role-body` carrier.
- Verify the mapped muted role against every declared scheme; placeholders remain supplementary, not primary information.

## Color Blindness Considerations

Don't rely on color alone to convey meaning:

| Instead of | Do this |
|------------|---------|
| Red = error, green = success | Add icons: ✗ and ✓ |
| Color-coded charts | Add patterns or labels |
| "Click the blue button" | "Click the Submit button" |
| Status shown only by color | Add text labels |

### Colorblind-Safe Palette (Data Viz)
```
Blue:   #0077BB
Cyan:   #33BBEE
Teal:   #009988
Orange: #EE7733
Red:    #CC3311
Magenta:#EE3377
Grey:   #BBBBBB
```
Source: Paul Tol's colorblind-friendly palettes
