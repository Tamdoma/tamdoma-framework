# Theme mode

## Question

Q6. May a design be dark-only, or light and dark, with the token schema requiring exactly what the chosen mode names?

### Carries

- K12; seeds #410, #411.

## Findings

- Primary, inspected 2026-10-26: the main-site design system already allows `meta.theme_mode` of `light`, `dark` or `both`. `dark` makes the dark colours the base, and `both` adds a dark override for visitors whose device is set to dark mode (`design-create-design-system/kit/design-system-template.md:38`, `kit/quickref.md:44`). Satellite tokens read the same field (`scripts/generate-satellite-tokens.ts:268`). (A)

## Taken

Operator, 2026-10-26: "1a"

Each design chooses `light`, `dark` or `both`. The shared validator requires exactly the schemes that mode names, and contrast is checked in every emitted scheme.
