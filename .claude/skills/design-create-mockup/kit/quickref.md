---
version: "3.0.0"
skill: design-create-mockup
bindings:
  - path: libraries/design-dna.md
  - path: libraries/animation-strategy.md
  - path: libraries/gsap-patterns.md
  - path: libraries/motion-patterns.md
---

# design-create-mockup Quick Reference

Generates 3 diverse homepage variant mockups for client choice.

## Inputs (from handoff)
| Key | Type | Required |
|-----|------|----------|
| `pages` | array | Yes |
| `content` | object | Yes |
| `output_path` | path | Yes |
| `design_system_path` | path | Yes |
| `composition_maps_path` | path | No |
| `ia_path` | path | No |
| `brand_assets_path` | path | No |
| `navigation` | object | No |
| `media_path` | path | No |
| `variant_styles` | array | No |
| `reference_site_path` | path | Exactly one of path/url |
| `reference_url` | string | Exactly one of path/url |

## Output
```
[output_path]/
├── variant-01-[style].html ... variant-03-[style].html
├── _variant-notes.md        # Comparison table
└── _mockup-notes.md         # Design source, trends, deployment
```

## Process
1. **Load Tokens** — Read ALL tokens from design_system_path, extract business_type
2. **Research Trends** — WebSearch for industry-specific design trends
3. **DNA Selection** — Industry-first variant selection from Design DNA library
4. **Build Variants** — 3 diverse homepage HTMLs, each with unique aesthetic
5. **Document** — Variant notes + mockup notes

## Variant Distribution
- 1 industry-recommended (high fit)
- 1 adjacent/unexpected (moderate fit)
- 1 unconventional (low fit, bold)

**Diversity constraint:** No two variants share Layout + Depth + Typography combination.

## Key Rules
- ALL tokens injected into Tailwind config (not just colors)
- Design DNA library is the creative engine for variant selection
- Real content only — never lorem ipsum
- Reduced-motion CSS required
- NO component library output (that's design-create-components)

## When To Load Full Libraries
Load `libraries/design-dna.md` at start for variant selection.
Load `libraries/animation-strategy.md` to determine the animation tier for each variant's DNA motion sub-type.
Load `libraries/gsap-patterns.md` when implementing Tier 2 (GSAP) animations.
Load `libraries/motion-patterns.md` when implementing Tier 3 (Motion.js) animations.

---

## Page Mockups Mode (PHASE: page-mockups)

Composes definitive full-page mockups from the approved component library.

### Additional Inputs (page-mockups mode)
| Key | Type | Required |
|-----|------|----------|
| `component_library_path` | path | Yes |
| `chosen_variant_path` | path | Yes |
| `composition_maps_path` | path | Yes |
| `ia_path` | path | Yes |

### Output
```
[output_path]/
├── homepage.html
├── about.html
├── service.html
├── ...                         # One per page type
├── _page-assignments.yaml      # Prep output
└── _page-mockup-notes.md       # Inventory + component coverage
```

### Subroutine Flow
1. **prep/page-planner** — Reads IA, component library, chosen variant. Extracts locked aesthetic. Writes `_page-assignments.yaml`.
2. **build/page-builder × N** — One agent per page type. Composes HTML from locked aesthetic + components + composition map + real content.
3. **finalize/page-assembler** — Validates component fidelity, checks placeholders, writes notes.

### Key Rules (differences from homepage variant mode)
- Aesthetic is **LOCKED** from chosen variant (no creative exploration)
- Component `comp-*` classes used **VERBATIM** (no improvisation)
- Composition section order followed **EXACTLY**
- Real content **mandatory** (no lorem ipsum)
- Output directory: `page-mockups/` (NOT `mockups/`)
