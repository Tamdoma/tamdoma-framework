---
version: "3.0.0"
skill: design-create-mockup
bindings:
  - path: libraries/motion-reference.md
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
| `client_direction` | string | Yes |
| `reskin` | boolean | No |
| `reference_site_path` | path | At most one of path/url |
| `reference_url` | string | At most one of path/url |

`media_path` is the declared photo pool root: prep stages it into `[output_path]/assets/` via `mockup-bundle.ts stage`; workers reference staged `assets/…` paths only and never write binaries.

## Output
```
[output_path]/
├── variant-01-[style].html ... variant-N-[style].html
├── assets/                  # Staged logo, fonts, photos/ + provenance.json (when media_path set)
├── _variant-notes.md        # Comparison table
└── _mockup-notes.md         # Design source, trends, deployment
```

## Process
1. **Load Tokens** — Read ALL tokens from design_system_path, extract business_type
2. **Industry Frame** — WebSearch what visitors of this industry expect; record frame + sources
3. **Write Briefs** — One design brief per variant inside the industry frame
4. **Build Variants** — N diverse homepage HTMLs, each built from its own brief
5. **Document** — Variant notes + mockup notes

## Variant Briefs
- The planner writes N briefs (the operator's ask, default 3), one per variant, inside the researched industry frame
- Each brief commits to a different section order, type, colour, imagery and motion
- Every brief keeps the hard requirements and reads the softer client direction its own way

## Key Rules
- ALL tokens injected into Tailwind config (not just colors)
- Each variant builds from its own brief inside the industry frame
- Real content only — never lorem ipsum
- Reduced-motion CSS required
- NO component library output (that's design-create-components)

## When To Load Full Libraries
Load `libraries/motion-reference.md` on demand only, when a brief's motion direction calls for a technique you want a concrete starting point for. It is never default-loaded.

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
