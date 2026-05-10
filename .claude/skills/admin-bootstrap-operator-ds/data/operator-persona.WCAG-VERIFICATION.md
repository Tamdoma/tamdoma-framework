# Operator Persona WCAG Verification

Verification date: 2026-05-09

The locked body-text pair is `neutral_text` on `neutral_background`. Brand colors are accent and action colors, not body-copy foregrounds on arbitrary brand backgrounds.

| Foreground | Background | Ratio | Result | Intended use |
|---|---:|---:|---|---|
| `#0f172a` neutral_text | `#f8fafc` neutral_background | 17.06:1 | AAA normal text | Default body text |
| `#475569` primary | `#f8fafc` neutral_background | 7.24:1 | AAA normal text | Headings or UI labels |
| `#f8fafc` neutral_background | `#475569` primary | 7.24:1 | AAA normal text | Primary filled controls |
| `#0f172a` neutral_text | `#0891b2` secondary | 4.85:1 | AA normal text | Secondary badges or controls |
| `#0f172a` neutral_text | `#0d9488` accent | 4.77:1 | AA normal text | Accent badges or controls |
| `#ffffff` white | `#475569` primary | 7.58:1 | AAA normal text | High-contrast primary controls |

The body-copy invariant is AAA. Secondary/accent text pairings meet AA when used with neutral_text; white text is reserved for primary, not secondary/accent.
