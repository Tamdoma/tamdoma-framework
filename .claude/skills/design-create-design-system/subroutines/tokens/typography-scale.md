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

**Only exception:** When `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, emit the operator tooling system-font stack:

```yaml
typography:
  font_family:
    heading: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    body: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
  google_fonts_url: null
```

Do not include a Google Fonts `@import` for this operator-tooling exception.

**REJECTED Fonts (System Fonts):**
- system-ui
- -apple-system
- BlinkMacSystemFont
- Segoe UI
- sans-serif (as primary)

This rejection still applies to every non-operator-tooling mode.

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

Skip this import only for `typography_class: "system-fonts-operator-tooling"`.

## Output

Returns typography token structure with Google Fonts import URL, except the operator-tooling system-font mode which returns `google_fonts_url: null`.

## Validation

- [ ] Primary font is Google Font (NOT system font) unless `typography_class: "system-fonts-operator-tooling"`
- [ ] Secondary font is Google Font unless `typography_class: "system-fonts-operator-tooling"`
- [ ] Google Fonts import URL included unless `typography_class: "system-fonts-operator-tooling"`
- [ ] Mono font specified (Google Font preferred)
