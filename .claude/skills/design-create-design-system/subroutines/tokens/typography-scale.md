# Subroutine: tokens/typography-scale

## Purpose

Establish font families with Google Fonts enforcement.

## When to Use

Invoke during Step 4 of design-create-design-system.

## Process

### CRITICAL: Google Fonts Only

**Allowed Fonts (Google Fonts):**
- Any font from fonts.google.com
- Examples: Playfair Display, Manrope, Lato, Source Sans Pro, Poppins, Montserrat, Merriweather, Nunito, Raleway, Work Sans, DM Sans, Plus Jakarta Sans

**REJECTED Fonts (System Fonts):**
- system-ui
- -apple-system
- BlinkMacSystemFont
- Segoe UI
- sans-serif (as primary)

### Font Families

```yaml
typography:
  font_family:
    heading: ""  # Google Font (e.g., "Playfair Display")
    body: ""     # Google Font (e.g., "Lato")
    mono: ""     # Google Font (e.g., "JetBrains Mono")
  google_fonts_url: ""  # Full import URL
```

### Google Fonts Import

Include import URL in output:
```css
@import url('https://fonts.googleapis.com/css2?family=FontName:wght@weights&display=swap');
```

## Output

Returns typography token structure with Google Fonts import URL.

## Validation

- [ ] Primary font is Google Font (NOT system font)
- [ ] Secondary font is Google Font
- [ ] Google Fonts import URL included
- [ ] Mono font specified (Google Font preferred)
