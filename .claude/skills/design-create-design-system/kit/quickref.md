---
version: "3.0.0"
skill: design-create-design-system
bindings:
  - path: libraries/tailwind-colors.md
  - path: libraries/wcag-contrast.md
---

# design-create-design-system Quick Reference

Brand identity tokens only. No spacing, shadows, component specs, or DNA dimensions — those are creative decisions made by the mockup skill per-variant.

## Inputs (from handoff)
| Key | Type | Required |
|-----|------|----------|
| `output_path` | path | Yes |
| `business_name` | string | Yes |
| `business_type` | string | Yes |
| `brand_colors` | object | Yes |
| `logo` | string | Yes |
| `brief_path` | path | One of |
| `discovery_answers` | object | One of |
| `media_path` | path | No |

## Output
```
[output_path]/
├── design-system.md    # Brand identity + colors + typography + accessibility
└── tokens.yaml         # Slim: meta, colors, typography, accessibility
```

## Process (6 steps)
1. **Input Validation** — HALT if brand colors missing (no smart defaults)
2. **Establish Brand Identity** — Vision, principles, archetype
3. **Define Color System** — Brand scales, neutrals, semantic, surfaces, WCAG check
4. **Establish Typography** — Record client fonts from any source into `client_fonts`; `font_family` roles only for client-supplied roles; system entry when `discovery_answers.typography_class: "system-fonts-operator-tooling"`
4.5. **Photo Treatment Tokens** — Only client-supplied image rules, each naming its source; no block when the client supplies none
5. **Generate Dual Output** — design-system.md + tokens.yaml

## Key Rules
- HALT on missing brand colors (never use smart defaults)
- Client fonts are facts from any source (`local`, `provider-embed`, `google`, `system`); no rejected families. Operator tooling uses the `source: system` entry with `access.status: not-needed`
- WCAG AA contrast: 4.5:1 body, 3:1 large text (at least 18px normal or 14px at weight 700+), verified across every reachable scheme × declared background × foreground role
- `meta.theme_mode` is exactly `light`, `dark`, or `both`; each emitted scheme defines `surface` and `surface_foreground` maps keyed by the design's declared background names
- `tokens.yaml` must carry a current `accessibility.contrast_verified` stamp from `verify-token-contrast.ts --stamp`; the token-contrast gate rejects stale or missing stamps
- Include `business_type` in tokens.yaml metadata (mockup skill uses it for industry research)
- NO spacing, shadows, z-index, blur, animations, component specs in tokens

## When To Load Full Libraries
Load `libraries/*` only when deeper reference needed beyond this quickref.
