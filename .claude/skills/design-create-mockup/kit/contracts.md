# Contract Definitions

Schemas and validation criteria for design-create-mockup handoff artifacts.

## Variant Notes Schema

`_variant-notes.md` must include a comparison table with these columns:

| Column | Required | Description |
|--------|----------|-------------|
| Variant | Yes | Variant number (01-03) |
| DNA Style | Yes | Named style from Design DNA (e.g., "Neo-Brutalism") |
| Layout | Yes | DNA Dimension 1 choice |
| Depth | Yes | DNA Dimension 2 choice |
| Color | Yes | DNA Dimension 3 choice |
| Tone | Yes | DNA Dimension 4 choice |
| Typography | Yes | DNA Dimension 8 choice |
| Fit Category | Yes | `industry-recommended`, `adjacent`, or `unconventional` |
| Rationale | Yes | Why this combination for this business type |

## Variant Distribution Contract

| Category | Count | Criteria |
|----------|-------|----------|
| Industry-recommended | 1 | High fit score from DNA Industry Fit Guide |
| Adjacent/unexpected | 1 | Moderate fit, creative risk |
| Unconventional | 1 | Low fit but bold — the "what if?" option |

**Diversity constraint:** No two variants may share the same Layout + Depth + Typography combination.

## Required Token Categories

Every agent that loads `tokens.yaml` (prep for analysis, build for injection) must handle ALL of these categories:

| Category | Token Keys |
|----------|-----------|
| Brand colors | primary, secondary, accent — full 50-950 scales |
| Neutral scale | full 50-950 |
| Semantic colors | success, warning, error, info — light/DEFAULT/dark |
| Surface colors | base, card, elevated |
| Typography colors | primary, secondary, muted, inverse |
| Border colors | default, subtle |
| Font families | heading, body, mono |
| Google Fonts URL | single URL for all font imports |
| Accessibility | contrast, focus, touch target, reduced motion |

Inject every received token into the Tailwind config. Do not hardcode a subset.

## Variant HTML Requirements

Each variant HTML file must:
- Include ALL tokens from tokens.yaml in Tailwind config
- Include `data-section` attributes on all top-level sections
- Include Google Fonts import from tokens
- Include reduced-motion CSS
- Include responsive breakpoints (375px, 768px, 1024px, 1440px)
- Use real content from `content` object (never lorem ipsum)

## Reference Section Mapping

Every handoff carries exactly one reference site source (`reference_site_path` or `reference_url`, enforced by `one_of`).

- **Source resolution:** `reference_site_path` resolves to the built site — `src/components` plus `dist` or rendered output. `reference_url` resolves to the fetched live page. Never use a static mockup when a built site exists.
- Enumerate the reference site's sections in document order.
- Map every reference section to a mockup `data-section` before writing HTML.
- Preserve reference section order and spacing treatment one-to-one.
- Record each unmapped reference section as `UNMAPPED_REFERENCE_SECTION: [name]` in the execution log and the notes file (`_mockup-notes.md` / `_page-mockup-notes.md`).

## Per-Variant Validation Checklist

Canonical checklist used by `build/variant-builder` (self-check) and `finalize/variant-assembler` (verification). Referenced from `subroutines/build/variant-builder.md` and `subroutines/finalize/variant-assembler.md`.

- [ ] ALL tokens from tokens.yaml injected into Tailwind config (not just colors)
- [ ] Bold aesthetic direction committed to (not generic)
- [ ] Creative decisions documented (spacing, shadows, radius, animations)
- [ ] Responsive layout (test at 375px, 768px, 1024px, 1440px)
- [ ] Animations (per tier): hero fade-in, scroll reveals, hover states
- [ ] CDN resilience (Tier 2/3 only): executable `typeof` guard, `revealAllAnimatedElements` fallback definition, 3s timeout, `clearTimeout` on successful init, `onerror` on CDN script tags, try/catch — per CDN Resilience Contract in `animation-strategy.md`. Commented-out snippets do NOT satisfy this check.
- [ ] Real content used (no lorem ipsum)
- [ ] Copy is verbatim from `content` (no paraphrasing)
- [ ] Paragraph census (advisory): for early detection only, count source paragraphs and rendered text blocks per `data-section`, including split groups whose `data-section` names start with the source section name plus a hyphen. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] No visual section is overloaded (dense content split into sub-sections with shared background banding; one focal point per section)
- [ ] Every `<header>`, `<section>`, `<footer>` has `data-section` attribute
- [ ] Google Fonts import from tokens
- [ ] Reduced-motion CSS from accessibility tokens
- [ ] Mobile navigation (hamburger) works
- [ ] Touch targets minimum 44px
- [ ] Content-first layout when `asset_map` present: sections reference their mapped assets, `prominence: "primary"` assets have dominant placement, portrait assets in portrait containers, proof screenshots shown as authentic images
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

## Variant Metadata

Each variant's metadata (in `_variant-notes.md`) must include:
- `variant_style`: The named DNA style or custom combination
- `variant_dna_dimensions`: All 9 dimension choices
- These enable traceability for QA audit

## Page Mockup Validation Checklist

Canonical checklist used by `build/page-builder` (self-check) and `finalize/page-assembler` (verification).

- [ ] Every `comp-*` class in the page HTML exists in the component library
- [ ] Composition coverage: every entry in `section_component_map` has its `comp-*` class present in the page HTML (when `section_component_map` exists)
- [ ] Section order matches composition JSON exactly (no reordering, omission, or insertion)
- [ ] No lorem ipsum or placeholder text (`Lorem ipsum|dolor sit amet|[TODO]|[PLACEHOLDER]|[TBD]`)
- [ ] Locked aesthetic applied: animation tier matches `_page-assignments.yaml`
- [ ] CDN resilience (Tier 2/3 only): executable `typeof` guard, `revealAllAnimatedElements` fallback definition, 3s timeout, `clearTimeout` on successful init, `onerror` on CDN script tags, try/catch — per CDN Resilience Contract in `animation-strategy.md`. Commented-out snippets do NOT satisfy this check.
- [ ] Locked aesthetic applied: spacing rhythm matches assignments
- [ ] Locked aesthetic applied: shadow approach matches assignments
- [ ] Locked aesthetic applied: border radius matches assignments
- [ ] ALL tokens from tokens.yaml injected into Tailwind config
- [ ] Responsive layout (375px, 768px, 1024px, 1440px or Tailwind sm:/md:/lg:/xl:)
- [ ] `prefers-reduced-motion` media query present
- [ ] Every `<header>`, `<section>`, `<footer>` has `data-section` attribute
- [ ] Fonts loaded from `_font-delivery.json`
- [ ] Real content from writer deliverables (verbatim, not paraphrased)
- [ ] Paragraph census (advisory): for early detection only, aggregate rendered paragraph count >= source paragraph count, including split groups whose `data-section` names start with the source section name plus a hyphen. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] Photo path correctness (when `media_context` present): every `<img src>` uses a correct relative path that resolves from the HTML file's directory to a file under `media_path`; no external stock/placeholder URLs (`unsplash.com`, `pexels.com`, `placeholder.com`, etc.); no over-traversal past the common prefix shared by `output_path` and `media_path`
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

## Page Assignments Schema

`_page-assignments.yaml` structure written by `prep/page-planner`:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `meta.project` | string | Yes | Project name |
| `meta.created` | string | Yes | ISO date |
| `meta.total_pages` | number | Yes | Expected page count |
| `meta.locked_aesthetic_source` | string | Yes | Path to chosen variant (aesthetic source) |
| `locked_aesthetic.animation_tier` | number | Yes | 1, 2, or 3 |
| `locked_aesthetic.animation_library` | string | Yes | tailwind, gsap, or motion |
| `locked_aesthetic.spacing_rhythm` | object | Yes | section_padding, inner_spacing |
| `locked_aesthetic.shadow_approach` | string | Yes | none, subtle, or dramatic |
| `locked_aesthetic.border_radius` | string | Yes | sharp, rounded, or pill |
| `locked_aesthetic.background_banding` | string | Yes | Description of alternating pattern |
| `locked_aesthetic.typography_scale` | object | Yes | display, h1, h2, body sizes |
| `available_components[]` | array | Yes | All `comp-*` classes from component library |
| `shared_context` | object | Yes | Paths to tokens, components, content, composition maps, IA |
| `pages[]` | array | Yes | Per-page entries with page_type, composition_path, content_file, section_component_map |
| `pages[].section_component_map` | object | Conditional | Deterministic composition-section → `comp-*` mapping. Required when `composition_path` is present. Keys are composition section names, values are `comp-*` class names. Used by page-builder (Step 4.1) and page-assembler (Step 7.1) for coverage verification. |

## Page Mockup Notes Schema

`_page-mockup-notes.md` must include:
1. **Page Inventory** — table with Page Type | File | Component Count | Sections | Template Rep columns
2. **Locked Aesthetic** — extracted values from chosen variant
3. **Component Library Coverage** — total available, used, unused
4. **Handoff Notes** — how dev agent should use page mockups vs component library

## Mockup Notes Schema

`_mockup-notes.md` must include these sections:
1. **Design Source** — tokens.yaml path, confirmation all tokens consumed
2. **Trends Applied** — table with Trend | Source | How Applied columns
3. **Deployment** — Cloudflare Pages instructions + local preview
4. **Handoff Notes** — Instructions for variant selection
5. **Animation Tier** — Per-variant: `animation_tier: 1|2|3` and `tier_reason:` (required when Tier 2 or 3 is used; omit `tier_reason` for Tier 1)
