---
name: finalize/page-assembler
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Validate all page mockup outputs, check component class fidelity against the component
  library, and write deliverable notes and execution log. Mirrors the variant-assembler
  pattern but with composition-specific validation.
inputs:
  required:
    - key: assignments_path
      type: path
      description: "Path to _page-assignments.yaml written by prep agent"
    - key: output_path
      type: path
      description: "Directory containing all page HTML files"
    - key: master_handoff_path
      type: path
      description: "Path to master handoff JSON"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
  optional:
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
  one_of:
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "Provide exactly one reference site source: reference_site_path OR reference_url"
outputs:
  - key: page_mockup_notes
    type: path
    description: "_page-mockup-notes.md — page inventory, locked aesthetic summary, component coverage"
  - key: execution_log
    type: path
    description: "Full execution summary with validation results, written to outputs.log_path"
---

# Subroutine: finalize/page-assembler

## Purpose

Validate all page mockup outputs, check component class fidelity against the component library, and write deliverable notes and execution log. Mirrors the variant-assembler pattern but with composition-specific validation (component fidelity, composition compliance, no placeholder content).

## When to Use

Invoke as the final phase of the page-mockup three-phase parallel flow, after ALL page-builder agents have returned `DONE`. The orchestrator spawns one finalize agent that reads the assignments and validates all produced HTML files.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `assignments_path` | string | Yes | Path to `_page-assignments.yaml` written by prep agent |
| `output_path` | string | Yes | Directory containing all page HTML files |
| `master_handoff_path` | string | Yes | Path to master handoff JSON |
| `design_system_path` | string | Yes | Path to design system with `tokens.yaml` |

## Process

### Step 1: Read Page Assignments

Read `_page-assignments.yaml` from `assignments_path`. Extract:
- `meta.total_pages` — expected page count
- `locked_aesthetic` — for validation reference
- `available_components` — canonical `comp-*` class list for fidelity checking
- All page entries with page_type, composition_path, content_file

### Step 2: Verify Page File Count

Glob `output_path/*.html` and confirm:
- File count matches `meta.total_pages`
- Each expected page type has a corresponding `[page-type].html` file

If any page is missing, document the gap in the execution log.

### Step 3: Component Class Fidelity Check

For each page HTML file, extract all `comp-*` class references using Grep:
- Pattern: `comp-[a-z0-9-]+`
- Cross-check every found class against `available_components` from assignments
- **FAIL** if any `comp-*` class in a page HTML does not exist in the component library

This is the core composition integrity check — it ensures the page-builder used only components from the approved library.

### Step 4: Placeholder Content Check

For each page HTML file, Grep for placeholder content:
- Pattern: `Lorem ipsum|dolor sit amet|\[TODO\]|\[PLACEHOLDER\]|\[TBD\]`
- **FAIL** if any matches found

### Step 5: Validate Locked Aesthetic Consistency

For each page HTML, verify locked aesthetic values are applied consistently:

| Check | Grep Pattern | Pass Criteria |
|-------|-------------|---------------|
| Animation tier | `gsap\|Motion\|@keyframes` | Matches `locked_aesthetic.animation_tier` |
| Token injection | `tailwind.config` | Brand color keys + font families present |
| Responsive | `sm:\|md:\|lg:\|xl:` | At least 3 breakpoint references |
| Reduced-motion | `prefers-reduced-motion` | At least one match |
| Font delivery | `@font-face\|<link` | Loading matches `_font-delivery.json` (`system` source needs no markup) |
| data-section | `data-section=` | All section elements have attribute |
| Paragraph census (advisory) | Count `<p>` per `data-section` vs source content paragraph count for early detection. | Logged for early detection only; authoritative check is `test-verify/verify/mockup-content-coverage`. |
| Photo sources (when `media_context` present) | `<img.*src=` | Image `src` attributes reference staged `assets/…` paths under `media_context.media_path` (the staged bundle root), not external URLs |
| Photo path correctness (when `media_context` present) | `<img.*src=` | For each `<img src>`, resolve the relative path from the HTML file's directory. The resolved target must sit inside the delivery folder (`assets/…`), exist, and match a `delivered_path` in `assets/provenance.json` when the target is a photo. |
| Video path correctness (when `media_context` present) | `<video`/`poster=`/`<track`/`data-src` | For each `<video src>`/`data-src`, `<source src>`, `<track src>` and `poster=`: resolve the path relative to the HTML file, verify the target lands inside the delivery folder (`assets/videos/…`) and exists, and verify it names a `video_groups[]` member `delivered_path` in `assets/provenance.json`. |
| Video role markup (when `media_context` present) | `data-video-role` | Each `<video>` matches `kit/video-playback.md`: `data-video-role` + `data-use-id` present; `background` emits no eager `src` and carries `muted playsinline loop` plus `poster`; `content`/`uncertain` carries `controls preload="metadata"`, one `<track kind="captions">` per group caption, and no `autoplay`. No video appears via `<img>`/`images[]`. |
| No stock URLs | `unsplash\.com\|pexels\.com\|placeholder\.com\|placehold\.co\|picsum\.photos` | Zero matches — no external stock/placeholder image services |
| CDN resilience (Tier 2/3 only) | `revealAllAnimatedElements\|typeof gsap\|typeof Motion\|_cdnFallbackDone\|clearTimeout\|onerror` | **Executable** (non-commented) guard pattern present: (1) `revealAllAnimatedElements` function definition on a non-comment line, (2) `typeof` guard on a non-comment line, (3) `clearTimeout` on a non-comment line, (4) `onerror` attribute on CDN script tags. Commented-out snippets do NOT satisfy this check. |

### Step 6: Write Page Mockup Notes

Write `_page-mockup-notes.md` to `output_path`:

```markdown
## Page Mockup Inventory

| Page Type | File | Component Count | Sections | Template Rep |
|-----------|------|-----------------|----------|--------------|
| homepage | homepage.html | [N] comp-* classes | [N] sections | No |
| about | about.html | [N] comp-* classes | [N] sections | No |
| service | service.html | [N] comp-* classes | [N] sections | Yes |
...

## Locked Aesthetic (from [chosen_variant_path])

- Animation tier: [tier]
- Spacing rhythm: [values]
- Shadow approach: [value]
- Border radius: [value]
- Background banding: [description]

## Component Library Coverage

- Total available components: [N]
- Components used across all pages: [N]
- Unused components: [list]

## Image Variant Decisions (when `media_context` present)

| Page | Section | Variant Used | Rationale |
|------|---------|-------------|-----------|
| homepage | hero | comp-hero-home-image | Hero photo available, fits brand message |
| about | story | comp-section-about-story | No suitable about photo, base variant preferred |
| ... | ... | ... | ... |

## Handoff Notes

Page mockups are the authoritative visual reference for full-page composition.
The component library remains authoritative for individual component internals.
Development should use page mockups for section ordering, inter-component spacing,
and background sequencing. Fall back to composition maps + component library when no
page mockup exists for a given page type.
```

### Step 6.5: Mockup Coverage Gate (BLOCKING)

Run the sentence-coverage gate against the full handoff before writing the execution log:

```bash
bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <master_handoff_path>
```

- Exit 0: continue. Stdout prints `COVERAGE pass matched=N missing=0 invented=N`.
- Exit 1: **FAIL** as `FAIL: MOCKUP_COVERAGE` — list the missing writer sentences from the stdout line and `<deliverable_dir>/_coverage-report.json`.
- Exit 2: **HALT** as `HALT: <code>` using the code printed on stderr (for example `HALT: PAIRING_UNMATCHED_FILE`).

### Step 7: Write Execution Log

Write execution log to `outputs.log_path` with:
- **Summary:** Page count, component fidelity results, locked aesthetic source
- **Deliverables Created:** Paths to all page HTML files + notes file
- **Validation Results:** Per-page component fidelity, placeholder check, aesthetic consistency
- **Decisions:** Page type selection rationale (from assignments)
- **Handoff Notes:** How dev agent should use page mockups

## Output

| File | Location | Description |
|------|----------|-------------|
| `_page-mockup-notes.md` | `output_path` | Page inventory, locked aesthetic summary, component coverage |
| Execution log | `outputs.log_path` | Full execution summary with validation results |

### Step 7.1: Composition Coverage Validation (defense-in-depth)

For each page that has a `section_component_map` in its assignment entry:
1. Read the `section_component_map` for this page type
2. For each mapping entry, verify the mapped `comp-*` class is actually used in that page's HTML
3. If any mapped component is not present in the page HTML: **FAIL** with an explicit error listing the missing sections and their expected `comp-*` classes

This uses the deterministic mapping from page-planner — no fuzzy matching. It is a secondary defense — the primary coverage gate runs at `design-create-components` completion.

## Validation

- [ ] `_page-assignments.yaml` read successfully
- [ ] All expected page HTML files present (count matches `meta.total_pages`)
- [ ] Component class fidelity: every `comp-*` class in every page exists in the component library
- [ ] Composition coverage: every section specified in each page's composition JSON has a corresponding `comp-*` class used in that page's HTML (when composition_path present)
- [ ] Zero placeholder content across all pages
- [ ] Locked aesthetic consistently applied across all pages
- [ ] `_page-mockup-notes.md` written with inventory table and component coverage
- [ ] Execution log written with per-page validation results
- [ ] Photo path correctness (when `media_context` present): every `<img src>` resolves from the HTML directory to a file inside the delivery folder (`assets/…`) matching a provenance `delivered_path`; no external stock/placeholder URLs
- [ ] Video path correctness and role markup (when `media_context` present): every `<video src>`/`data-src`, `<source src>`, `<track src>` and `poster=` resolves from the HTML directory to a file inside the delivery folder (`assets/videos/…`) naming a `video_groups[]` member `delivered_path`; role markup matches `kit/video-playback.md` and no video appears via `<img>`/`images[]`
- [ ] Paragraph census (advisory): for early detection only, aggregate rendered paragraph count >= source paragraph count. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] Mockup coverage gate passed: `run-coverage.ts --handoff <master_handoff_path>` exited 0 (Step 6.5)
- [ ] Motion reuse: pages reuse the chosen variant's own motion code; when that code loads an engine from a CDN, its resilience guard is preserved verbatim (`typeof` guard, reveal fallback, timeout, `onerror`, try/catch). Commented-out snippets do NOT satisfy this check.

## Return

```
DONE
Log: [outputs.log_path]
```
