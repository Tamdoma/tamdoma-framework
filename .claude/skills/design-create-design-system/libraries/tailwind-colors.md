# Tailwind CSS Color Reference

Quick reference for Tailwind's default color palettes.

## Neutral Scales

Choose based on brand feel:

| Scale | Feel | Best For |
|-------|------|----------|
| **Slate** | Blue-grey, cool | Tech, SaaS, modern |
| **Zinc** | Pure grey, industrial | Industrial, minimal, editorial |
| **Stone** | Warm grey, organic | Organic, wellness, earthy |
| **Gray** | Balanced neutral | Versatile, corporate |
| **Neutral** | True neutral | Clean, unbiased |

### Slate (Blue-Grey)
```
50:  #f8fafc    600: #475569
100: #f1f5f9    700: #334155
200: #e2e8f0    800: #1e293b
300: #cbd5e1    900: #0f172a
400: #94a3b8    950: #020617
500: #64748b
```

### Zinc (Pure Grey)
```
50:  #fafafa    600: #52525b
100: #f4f4f5    700: #3f3f46
200: #e4e4e7    800: #27272a
300: #d4d4d8    900: #18181b
400: #a1a1aa    950: #09090b
500: #71717a
```

### Stone (Warm Grey)
```
50:  #fafaf9    600: #57534e
100: #f5f5f4    700: #44403c
200: #e7e5e4    800: #292524
300: #d6d3d1    900: #1c1917
400: #a8a29e    950: #0c0a09
500: #78716c
```

## Brand Color Palettes

### Blue (Default Primary, Info)
```
50:  #eff6ff    600: #2563eb
100: #dbeafe    700: #1d4ed8
200: #bfdbfe    800: #1e40af
300: #93c5fd    900: #1e3a8a
400: #60a5fa    950: #172554
500: #3b82f6
```

### Green (Success)
```
50:  #f0fdf4    600: #16a34a
100: #dcfce7    700: #15803d
200: #bbf7d0    800: #166534
300: #86efac    900: #14532d
400: #4ade80    950: #052e16
500: #22c55e
```

### Red (Error)
```
50:  #fef2f2    600: #dc2626
100: #fee2e2    700: #b91c1c
200: #fecaca    800: #991b1b
300: #fca5a5    900: #7f1d1d
400: #f87171    950: #450a0a
500: #ef4444
```

### Yellow/Amber (Warning)
```
50:  #fffbeb    600: #d97706
100: #fef3c7    700: #b45309
200: #fde68a    800: #92400e
300: #fcd34d    900: #78350f
400: #fbbf24    950: #451a03
500: #f59e0b
```
### Cyan/Sky
```
50:  #ecfeff    600: #0891b2
100: #cffafe    700: #0e7490
200: #a5f3fc    800: #155e75
300: #67e8f9    900: #164e63
400: #22d3ee    950: #083344
500: #06b6d4
```

## Usage Patterns

### Light Mode Surfaces (declared-name example)
```
surface-canvas:   neutral-50 or white
surface-raised:   neutral-100 or white
```

### Dark Mode Surfaces (declared-name example)
```
surface-canvas:   neutral-950 or neutral-900
surface-raised:   neutral-900 or neutral-800
```

### Text Roles on Light Surfaces
```
text.primary:   neutral-900 (contrast: ~18:1)
text.secondary: neutral-600 (contrast: ~7:1)
text.muted:     choose a value that passes the configured AA threshold
```

### Text Roles on Dark Surfaces
```
text.primary:   neutral-50 (contrast: ~18:1)
text.secondary: neutral-400 (contrast: ~7:1)
text.muted:     choose a value that passes the configured AA threshold
```

## Semantic Color Recommendations

| Semantic | Light Mode | Dark Mode |
|----------|------------|-----------|
| Success | green-600 | green-400 |
| Warning | amber-600 | amber-400 |
| Error | red-600 | red-400 |
| Info | blue-600 | blue-400 |

## Semantic Brand Tokens (required)

Never use raw brand color scales directly in components. Instead, define semantic tokens that enforce accessibility:

### Required Brand Token Structure

| Token | Purpose | Contrast Requirement |
|-------|---------|---------------------|
| `brand.accent` | Link-role source and decorative accent | ≥4.5:1 on backgrounds whose map resolves `link` to it |
| `brand.tint` | Subtle backgrounds, decorative | No minimum (decorative only) |
| `brand.onAccent` | Text on accent backgrounds | Usually `#FFFFFF` |

### How to Choose `brand.accent`

The accent must reach AA on every declared background whose foreground map resolves `link` to `brand.accent`. Verify the filled-button pair (`onAccent` text on `accent`) separately when the design uses filled accent buttons.

**Safe choices from any brand palette:**
- Use `-600` or darker only where it passes AA on white — `blue-600` and `red-600` pass at -600; `green`, `amber`, `cyan`, `teal`, and `emerald` need `-700` or darker
- Test with [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

### Example: Teal Brand

```css
/* In global.css with Tailwind v4 */
@theme {
  /* Primitive tokens (raw values) */
  --color-brand-50: #f0fdfa;
  --color-brand-100: #ccfbf1;
  --color-brand-200: #99f6e4;
  --color-brand-300: #5eead4;
  --color-brand-400: #2dd4bf;
  --color-brand-500: #14b8a6;
  --color-brand-600: #0d9488;
  --color-brand-700: #0f766e;
  --color-brand-800: #115e59;
  --color-brand-900: #134e4a;

  /* Semantic tokens (USE THESE IN COMPONENTS) */
  --color-brand-accent: var(--color-brand-700);  /* 5.47:1 on white */
  --color-brand-tint: var(--color-brand-100);    /* Subtle backgrounds */
  --color-brand-on-accent: #ffffff;              /* Text on accent */
}
```

### PROHIBITED: Direct Scale Usage

```astro
<!-- BAD: bypassing the declared background and foreground-role carrier -->
<button class="raw-brand-background raw-brand-foreground">Submit</button>
<span class="raw-brand-text">Featured</span>

<!-- GOOD: declared background + role classes; CSS variables select the scheme-specific values -->
<button class="bg-surface-canvas text-role-inverse">Submit</button>
<span class="text-role-link">Featured</span>
```

## Data Visualization

### Categorical (6 distinct colors)
```
1. blue-500    #3b82f6
2. emerald-500 #10b981
3. amber-500   #f59e0b
4. rose-500    #f43f5e
5. violet-500  #8b5cf6
6. cyan-500    #06b6d4
```

### Sequential (single hue gradient)
```
blue-100 → blue-300 → blue-500 → blue-700 → blue-900
```

### Diverging (two-color with neutral midpoint)
```
red-500 ← gray-300 → blue-500
```
