# Contract Definitions

Schemas and validation criteria for design-create-mockup handoff artifacts.

## Variant Notes Schema

`_variant-notes.md` must include a comparison table with these columns:

| Column | Required | Description |
|--------|----------|-------------|
| Variant | Yes | Variant number (01-03) |
| Brief | Yes | Path to the variant's brief (`brief_path` from assignments) |
| Section order | Yes | The variant's `section_ids[]` in page order |
| Type | Yes | Type hierarchy and scale approach from the brief |
| Colour | Yes | Colour usage approach from the brief |
| Imagery | Yes | Image treatment and placement approach from the brief |
| Motion | Yes | What moves, why, and the driver from the brief |
| Rationale | Yes | Why this brief for this business type and client direction |

## Required Token Categories

Every agent that loads `tokens.yaml` (prep for analysis, build for injection) must handle ALL of these categories:

| Category | Token Keys |
|----------|-----------|
| Brand colors | primary, secondary, accent — full 50-950 scales |
| Neutral scale | full 50-950 |
| Semantic colors | success, warning, error, info — light/DEFAULT/dark |
| Surface colors | Every name declared under `semantic.colors.<scheme>.surface`, with its own `surface_foreground` roles |
| Typography colors | primary, secondary, muted, inverse |
| Border colors | default, subtle |
| Font families | heading, body, mono |
| Client fonts | `primitive.typography.client_fonts` — supplied families, roles, and delivery details |
| Accessibility | contrast, focus, touch target, reduced motion |

Inject every received token into the Tailwind config. Do not hardcode a subset. Emit one `bg-surface-<name>` utility for each declared background, binding its five foreground roles from `surface_foreground`; `text-role-*` reads the nearest background's role variables. Choose the body background from the approved design's declared names. Conventional base/card/elevated names are accepted only when declared.

## Variant HTML Requirements

Each variant HTML file must:
- Include ALL tokens from tokens.yaml in Tailwind config
- Include `data-section` attributes on every `<header>`, `<section>`, and `<footer>`
- Use only relative, protocol-relative, or scheme-qualified references — never root-absolute (Lens-safe)
- Reference shared binaries from the sibling `assets/` folder; allowed extensions are exactly the keys of `LENS_MOCKUP_CONTENT_TYPES` in `integrations/lens/mockup-types.ts` (Lens revision recorded there), each under 25 MiB (26,214,400 bytes)
- Admitted staged video members are `.mp4`/`.webm`/`.vtt` under `assets/videos/` bound by `provenance.json` `video_groups[]` — same 25 MiB per-file bound, never via `images[]`; markup follows `kit/video-playback.md`
- Carry no custom cursor, scroll lock, or preloader overlay
- Keep all motion CSS and JS inline; a capability check picks the native path with a JS path otherwise
- Leave all content visible with JS off and under `prefers-reduced-motion: reduce` — nothing hidden unless JS ran
- Embed the font delivery note `<script type="application/json" id="font-delivery">` in `<head>`; every `font-family` used is declared in it
- Include responsive breakpoints (375px, 768px, 1024px, 1440px)
- Use real content from `content` object (never lorem ipsum)

## Reference Section Mapping

Every handoff carries at most one reference site source (`reference_site_path` or `reference_url`, enforced by `one_of` mode `at_most_one`). The reference binds only when the handoff sets `reskin: true`; otherwise it is inspiration only, or absent.

When `reskin: true` and a reference binds:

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
- [ ] Motion is inline CSS/JS; a capability check picks the native path with a JS path otherwise; at most one JS engine, and a CDN-loaded engine keeps its reveal guard (fallback defined before the CDN tags, `onerror` on each tag, `typeof` check plus timeout and try/catch at init)
- [ ] Content visible with JS off and under `prefers-reduced-motion: reduce` — nothing hidden unless JS ran
- [ ] Lens-safe references: relative, protocol-relative, or scheme-qualified only; no root-absolute refs; no custom cursor, scroll lock, or preloader
- [ ] `assets/` files use only extensions from `LENS_MOCKUP_CONTENT_TYPES` (`integrations/lens/mockup-types.ts`) and stay under 25 MiB (26,214,400 bytes); the builder staged no binaries
- [ ] Content-first asset use (when the brief stages assets): sections reference their staged `asset_paths`, `prominence: "primary"` assets have dominant placement, portrait assets in portrait containers, proof screenshots shown as authentic images
- [ ] Video playback (when `provenance.json` carries `video_groups[]`): each `<video>` carries `data-video-role` + `data-use-id`; `background` emits no eager `src` and carries `muted playsinline loop` plus `poster`; `content`/`uncertain` carries `controls preload="metadata"`, one `<track kind="captions">` per caption, no `autoplay`; every `src`/`data-src`/`poster`/`<track src>` resolves from the HTML file's directory to a `video_groups[]` `delivered_path` under `assets/videos/`; no video via `<img>`/`images[]` (see `kit/video-playback.md`)
- [ ] Font delivery note in `<head>`; every `font-family` used is declared; variant-chosen fonts only from `google`, `system`, or licensed local/hosted-kit sources the brief lists as available; needed-but-unavailable fonts recorded `access.status: missing` with owner
- [ ] Real content used (no lorem ipsum)
- [ ] Copy is verbatim from `content` (no paraphrasing)
- [ ] Paragraph census (advisory): for early detection only, count source paragraphs and rendered text blocks per `data-section`, including split groups whose `data-section` names start with the source section name plus a hyphen. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] No visual section is overloaded (dense content split into sub-sections with shared background banding; one focal point per section)
- [ ] Every `<header>`, `<section>`, `<footer>` has `data-section` attribute
- [ ] Mobile navigation (hamburger) works
- [ ] Touch targets minimum 44px
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

## Variant Metadata

Each variant's metadata (in `_variant-notes.md`) must include:
- `brief_path`: Path to the variant's brief
- `section_ids`: The variant's section ids in page order
- `requirement_ids`: Every declared hard requirement id
- These enable traceability for QA audit

## Page Mockup Validation Checklist

Canonical checklist used by `build/page-builder` (self-check) and `finalize/page-assembler` (verification).

- [ ] Every `comp-*` class in the page HTML exists in the component library
- [ ] Composition coverage: every entry in `section_component_map` has its `comp-*` class present in the page HTML (when `section_component_map` exists)
- [ ] Section order matches composition JSON exactly (no reordering, omission, or insertion)
- [ ] No lorem ipsum or placeholder text (`Lorem ipsum|dolor sit amet|[TODO]|[PLACEHOLDER]|[TBD]`)
- [ ] Locked aesthetic applied: animation tier matches `_page-assignments.yaml`
- [ ] Motion reuse: the page reuses the chosen variant's own motion code; when that code loads an engine from a CDN, its resilience guard is preserved verbatim (`typeof` guard, reveal fallback, timeout, `onerror`, try/catch). Commented-out snippets do NOT satisfy this check.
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
- [ ] Photo path correctness (when `media_context` present): every `<img src>` uses a relative path that resolves from the HTML file's directory to a staged file inside the delivery folder (`assets/…`), matching a `delivered_path` in `assets/provenance.json` when the target is a photo; no external stock/placeholder URLs (`unsplash.com`, `pexels.com`, `placeholder.com`, etc.)
- [ ] Video playback (when `media_context` present): same `kit/video-playback.md` rules as the Per-Variant checklist — role attributes, no eager `src` on `background`, `controls` + caption `<track>` on `content`/`uncertain`, every video reference resolving to a `video_groups[]` `delivered_path` inside the delivery folder, no video via `<img>`/`images[]`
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
| `media_context` | object | Conditional | Staged photo bundle context: `media_path` names the staged bundle root (`assets/`), `provenance_path` names `assets/provenance.json`. Required when `media_path` was provided. |
| `asset_paths` | array | Conditional | Staged delivery files (logo, fonts, `assets/photos/…` `delivered_path`s). Required when `media_path` was provided. |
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
2. **Research Findings** — table with Finding | Source | How Applied columns
3. **Deployment** — Cloudflare Pages instructions + local preview
4. **Handoff Notes** — Instructions for variant selection
5. **Animation Tier** — Per-variant: `animation_tier: 1|2|3` and `tier_reason:` (required when Tier 2 or 3 is used; omit `tier_reason` for Tier 1)
