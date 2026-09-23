---
name: finalize/variant-assembler
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Assemble deliverable notes, validate all variant outputs, and write the execution log
  after all parallel build agents complete. Creates _variant-notes.md, _mockup-notes.md,
  and optionally _photo-treatments.yaml.
inputs:
  required:
    - key: assignments_path
      type: path
      description: "Path to _variant-assignments.yaml written by prep agent"
    - key: output_path
      type: path
      description: "Directory containing all variant HTML files"
    - key: master_handoff_path
      type: path
      description: "Path to master handoff JSON (for content_path and validation references)"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml (for validation)"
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
      description: "Accept at most one reference site source: reference_site_path OR reference_url (or none)"
outputs:
  - key: variant_notes
    type: path
    description: "_variant-notes.md — comparison table: variant x brief x rationale"
  - key: mockup_notes
    type: path
    description: "_mockup-notes.md — design source, research findings, deployment notes"
  - key: photo_treatments
    type: path
    description: "_photo-treatments.yaml — per-section photo treatment decisions (when media_path present)"
  - key: execution_log
    type: path
    description: "Full execution summary with validation results, written to outputs.log_path"
---

# Subroutine: finalize/variant-assembler

## Purpose

Assemble deliverable notes, validate all variant outputs, and write the execution log after all parallel build agents complete. Creates `_variant-notes.md` (comparison table) and `_mockup-notes.md` (design source, research findings, deployment) per the schemas in `kit/contracts.md`.

## When to Use

Invoke as the final phase of the three-phase parallel flow, after ALL build agents have returned `DONE`. The orchestrator spawns one finalize agent that reads the assignments and validates all produced HTML files.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `assignments_path` | string | Yes | Path to `_variant-assignments.yaml` written by prep agent |
| `output_path` | string | Yes | Directory containing all variant HTML files |
| `master_handoff_path` | string | Yes | Path to master handoff JSON (for content_path + validation references) |
| `design_system_path` | string | Yes | Path to design system with `tokens.yaml` (for validation) |

## Process

### Step 1: Read Variant Assignments

Read `_variant-assignments.yaml` from `assignments_path`. Extract:
- `meta.total_variants` -- expected variant count
- `meta.business_type` -- for notes documentation
- `client_direction` -- the operator direction the briefs were written from
- `hard_requirements[]` -- declared requirement ids and text
- `industry_frame` -- summary and sources, for the execution log
- `research[]` -- findings and sources, for inclusion in `_mockup-notes.md` (present only when gap research ran)
- All variant entries with `brief_path`, `section_ids[]`, and `requirement_ids[]`

### Step 2: Verify Variant File Count

Glob `output_path/variant-*.html` and confirm:
- File count matches `meta.total_variants`
- Each expected variant number (01 through N) has a corresponding file
- Filenames follow the `variant-NN-[style-name].html` pattern

If any variant is missing, document the gap in the execution log.

### Step 3: Read Variant Metadata (Header Only)

Read the **first 20 lines** of each variant HTML file to extract metadata:
- Title tag (contains variant number and style name)
- Google Fonts URL
- Animation library CDN (Tier 1/2/3)

This initial read is for notes assembly (Steps 4-5) only. **Do NOT read full HTML into context here** -- that would recreate the context pollution problem. Step 6 uses targeted Grep searches for validation instead.

### Step 4: Write Variant Notes

Write `_variant-notes.md` to `output_path` following the schema in `kit/contracts.md`:

```markdown
## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 | [brief_path] | [section_ids in page order] | [type approach] | [colour approach] | [imagery approach] | [motion approach] | [rationale] |
| 02 | [brief_path] | [section_ids in page order] | [type approach] | [colour approach] | [imagery approach] | [motion approach] | [rationale] |
...
```

Include for each variant:
- The brief's committed choices: section order, type, colour, imagery, motion
- Key creative decisions (from the variant's brief)
- `brief_path`, `section_ids`, and `requirement_ids` metadata for QA traceability

### Step 5: Write Mockup Notes

Write `_mockup-notes.md` to `output_path` following the schema in `kit/contracts.md`:

1. **Design Source** -- `tokens.yaml` path, confirmation all tokens consumed
2. **Research Findings** -- table with Finding | Source | How Applied columns (from `research[]` in assignments)
3. **Deployment** -- Cloudflare Pages instructions + local preview
4. **Handoff Notes** -- Instructions for client variant selection

### Step 6: Run Per-Variant Validation

For each variant HTML file, use **targeted Grep searches** (not full-file reads) for the legacy checks in the **Per-Variant Validation Checklist** from `kit/contracts.md`. This avoids loading full HTML into agent context while still validating every checklist item. Then run the deterministic motion coverage CLI, which receives the file path and parses the full HTML outside agent context:

```bash
node .claude/skills/_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js <variant-html-path>
```

The CLI must exit 0 for every variant. Record its pass/fail and emitted finding codes with that variant's validation results.

| Check | Grep Pattern | Pass Criteria |
|-------|-------------|---------------|
| Token injection | `tailwind.config` in variant file | Tailwind config block contains brand color keys + font families |
| Bold aesthetic | Title tag from Step 3 metadata | Style name is not generic (not "default", "basic", "standard") |
| Responsive layout | `@media.*375\|@media.*768\|@media.*1024\|@media.*1440\|sm:\|md:\|lg:\|xl:` | At least 3 breakpoint references found |
| Animations | `@keyframes\|gsap\|Motion\|IntersectionObserver` | At least one animation mechanism present; this is a pre-signal only, not driver-coverage proof |
| No placeholder text | `Lorem ipsum\|dolor sit amet\|\[TODO\]\|\[PLACEHOLDER\]\|\[TBD\]` | Zero matches |
| data-section attrs | `<header\|<section\|<footer` without `data-section` | All section elements have `data-section` |
| Google Fonts | `fonts.googleapis.com` | At least one match |
| Reduced-motion | `prefers-reduced-motion` | At least one match |
| Content coverage | `data-section=` | Count of `data-section` attributes >= number of content sections from `content_path` |
| Paragraph census (advisory) | Count `<p>` per `data-section` vs source content paragraph count for early detection. | Logged for early detection only; authoritative check is `test-verify/verify/mockup-content-coverage`. |
| Asset references (when `asset_map` present) | Filenames and YouTube IDs from `asset_map` | Each `prominence: "primary"` asset referenced in variant HTML |
| Photo sources (when `media_path` present) | `<img.*src=` | Image `src` attributes reference local paths (from `media_path`), not external URLs |
| Photo path correctness (when `media_path` present) | `<img.*src=` | For each `<img src>` with a relative path: (1) resolve the path from the HTML file's directory to get an absolute project path, (2) verify the resolved path falls under `media_path` (starts with `media_path` after normalization), (3) verify the path does not re-enter a shared prefix after traversing past it (e.g., `../../../../../../.spec/...` when both paths share `.spec/` is WRONG — this indicates over-traversal). Record resolved paths and pass/fail per image in the execution log. |
| No stock URLs | `unsplash\.com\|pexels\.com\|placeholder\.com\|placehold\.co\|picsum\.photos` | Zero matches — no external stock/placeholder image services |
| No gradient-only heroes (when `media_path` provides hero image) | `data-section="hero"` section content | Hero section contains an `<img>` tag with a local photo source, not only a CSS gradient background |
| CDN resilience (Tier 2/3 only) | `revealAllAnimatedElements\|typeof gsap\|typeof Motion\|_cdnFallbackDone\|clearTimeout\|onerror` | **Executable** (non-commented) guard pattern present: (1) `revealAllAnimatedElements` function definition on a non-comment line, (2) `typeof` guard on a non-comment line, (3) `clearTimeout` on a non-comment line, (4) `onerror` attribute on CDN script tags. Commented-out snippets do NOT satisfy this check. |

For each variant, Grep each legacy pattern against the file, run the motion coverage CLI, and record pass/fail. Document results per variant in the execution log with the specific evidence found (line numbers, match counts, or motion finding codes).

### Step 6.5: Write Photo Treatments (when `media_path` present)

When the master handoff includes `media_path`, extract photo treatment decisions from the chosen variant (or all variants for comparison) and write `_photo-treatments.yaml` to `output_path`:

```yaml
# Photo treatment decisions per section type
sections:
  hero:
    objectFit: "cover"
    overlay: "rgba(0,0,0,0.3)"
    filter: "contrast(1.05)"
    aspectRatio: "16/9"
    cropGravity: "center"
  about:
    objectFit: "cover"
    overlay: "none"
    filter: "none"
    aspectRatio: "4/3"
    cropGravity: "center"
  # ... one entry per photo-bearing section
```

This file flows into component extraction and dev as the canonical photo treatment reference.

### Step 6.6: Font Delivery Gate (BLOCKING)

Run the font-delivery check on the mockups directory (`output_path`, the directory holding the assembled variant HTML files):

```bash
bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir "<mockups_dir>"
```

On nonzero exit, end with the HALT literal matching the script's finding code — `HALT: FONT_INPUT_MISSING` or `HALT: FONT_NOTE_STALE` — plus the full script output. No font is ever swapped silently.

### Step 7: Write Execution Log

Write execution log to `outputs.log_path` with:

- **Summary:** Variant count, business type, design source
- **Deliverables Created:** Paths to all variant HTML files
- **Validation Results:** Per-variant pass/fail checklist summary
- **Decisions:** Brief rationale per variant (from assignments), industry frame applied
- **Handoff Notes:** Instructions for client variant selection

## Output

| File | Location | Description |
|------|----------|-------------|
| `_variant-notes.md` | `output_path` | Comparison table: variant x brief x rationale |
| `_mockup-notes.md` | `output_path` | Design source, research findings, deployment notes |
| `_photo-treatments.yaml` | `output_path` | Per-section photo treatment decisions (when `media_path` present) |
| Execution log | `outputs.log_path` | Full execution summary with validation results |

## Validation

- [ ] `_variant-assignments.yaml` read successfully
- [ ] All expected variant HTML files present (count matches `meta.total_variants`)
- [ ] Filenames follow `variant-NN-[style-name].html` pattern
- [ ] Step 3 reads only first 20 lines for metadata; Step 6 uses targeted Grep for legacy checks and passes each file path to the deterministic motion coverage CLI
- [ ] `_variant-notes.md` written with all required columns per `contracts.md`
- [ ] `_mockup-notes.md` written with all required sections per `contracts.md`
- [ ] Per-Variant Validation checklist run against each variant
- [ ] Motion driver coverage CLI exits 0 for every variant and its result is recorded per variant
- [ ] No placeholder text detected across any variant
- [ ] Section count per variant >= content section count from `content_path` (dense sections split, no content dropped)
- [ ] Content-first asset conformance (when `asset_map` present): `prominence: "primary"` assets referenced, portrait assets in portrait containers, proof screenshots shown as authentic images
- [ ] CDN resilience (Tier 2/3 only): executable `typeof` guard, `revealAllAnimatedElements` fallback definition, 3s timeout, `clearTimeout` on successful init, `onerror` on CDN script tags, try/catch — per CDN Resilience Contract in `animation-strategy.md`. Commented-out snippets do NOT satisfy this check.
- [ ] Execution log written with validation results

## Return

```
DONE
Log: [outputs.log_path]
```
