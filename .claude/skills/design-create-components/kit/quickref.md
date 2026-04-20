# Quick Reference â€” design-create-components

## One-Liner
Extracts authoritative component library from chosen mockup variant for developer handoff.

## Inputs (from handoff)
| Key | Type | Required |
|-----|------|----------|
| `chosen_variant_path` | path | Yes |
| `design_system_path` | path | Yes |
| `content` | object | Yes |
| `pages` | array | Yes |
| `output_path` | path | Yes |
| `brand_assets_path` | path | No |

## Output
```
[output_path]/
â”œâ”€â”€ _component-library.html    # Isolated comp-* components (authoritative)
â”œâ”€â”€ _component-map.json        # comp-* â†’ Astro mapping
â””â”€â”€ _component-notes.md        # Decisions, taxonomy, handoff
```

## Process (4 phases)
1. **Section Extraction** â€” Parse variant HTML + cross-reference IA for two-source section inventory
2. **Gap Analysis** â€” Cross-reference sections vs all pages, categorize, prioritize; content-only sections get `source: content`
3. **Component Construction** â€” Build library HTML, map JSON; `source: content` components use content shape for structure + variant for aesthetic
4. **Visual Validation** â€” Browser-based screenshot validation (optional)

## Key Rules
- `comp-section-{root}`, `comp-block-{root}`, `comp-{root}` IDs â†’ `data-section="{root}"` in Astro (strip prefix in specificity order)
- 10 taxonomy categories: atoms, content-blocks, form-elements, cards, heroes-banners, navigation, feedback, data-display, layout, overlays
- Component library is **authoritative** â€” when page mockup disagrees, library wins
- Real content only â€” never lorem ipsum
- Content Specimen section required in library HTML
- **Dual-variant independence:** Image-eligible components produce two STRUCTURALLY DIFFERENT variants: base (typography/pattern/color â€” no image wells) and image (photo-integral layout). Same layout with image swapped for gradient = VIOLATION.
- **Content gap analysis:** Content-only sections (no variant equivalent) enter the gap table with `needs-creation` + `source: content`. The content shape provides structural intent; the variant provides aesthetic language. Missing content coverage at completion = **HALT**.
- **Content area specs:** Section-level components that render writer markdown include `contentArea` in the map with `proseClasses` and optional `overflow` subsection classes (`wrapperClasses`, `containerClasses`, `contentClasses`). `prose` classes require the pinned preview CDN `https://cdn.tailwindcss.com/3.4.17?plugins=typography`. Dev skill applies these verbatim â€” no dev-side design judgment for content rendering.
- **Page composition specs:** Component map includes `pageComposition` per template type â€” ordered section list with backgrounds, decorations, SVG symbols, global page styling. **Legacy:** for website blueprint flows, the authoritative page-assembly source is `composition_maps_path` from `design-create-compositions`. The `pageComposition` key is retained for standalone/direct-mode compatibility.

## Return Format
```
DONE
Log: [handoff.outputs.log_path]
```
