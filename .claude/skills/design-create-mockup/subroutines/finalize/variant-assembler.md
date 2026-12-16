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
    description: "_photo-treatments.yaml — per-section photo treatment decisions keyed by provenance delivered_path (when media_path present)"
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

### Step 2: Read the Active Set

Read the active set instead of taking a directory census:

```bash
bun .claude/skills/_shared/scripts/active-set.ts --variants-dir "<output_path>"
```

The reader is the source of truth for which artifacts exist to validate; a directory scan is not the set. With no recorded selection it returns the live set: the declared plan from `_variant-assignments.yaml` minus `retired_designs` (one artifact per live planned variant); with a recorded selection it returns only the selected artifact. Confirm:

- Artifact count matches the live set when no selection is recorded (`meta.total_variants` minus the retired designs); a recorded selection returns exactly one artifact
- Each live variant number has a corresponding artifact
- Planned filenames follow the `variant-NN-[slug].html` pattern

An artifact listed with `missing: true` is a validation failure naming that artifact, recorded in the execution log and carried into Step 6 — never skipped.

### Step 3: Read Variant Metadata (Header Only)

Read the **first 20 lines** of each non-missing artifact in the active set to extract metadata:
- Title tag (contains variant number and style name)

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

For each artifact in the active set, use **targeted Grep searches** (not full-file reads) for the legacy checks in the **Per-Variant Validation Checklist** from `kit/contracts.md`. An artifact with `missing: true` fails validation by name; it is not skipped and no checklist row passes for it. This avoids loading full HTML into agent context while still validating every checklist item. Then run the deterministic motion coverage CLI, which receives the file path and parses the full HTML outside agent context:

```bash
node .claude/skills/_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js <variant-html-path>
```

The CLI must exit 0 for every variant. Record its pass/fail and emitted finding codes with that variant's validation results. Re-run with `--record` and record the printed JSON's artifact path and sha256 in the execution log per variant so the verdict is bound to that revision of the file.

| Check | Grep Pattern | Pass Criteria |
|-------|-------------|---------------|
| Token injection | `tailwind.config` in variant file | Tailwind config block contains brand color keys + font families |
| Responsive layout | `@media.*375\|@media.*768\|@media.*1024\|@media.*1440\|sm:\|md:\|lg:\|xl:` | At least 3 breakpoint references found |
| No placeholder text | `Lorem ipsum\|dolor sit amet\|\[TODO\]\|\[PLACEHOLDER\]\|\[TBD\]` | Zero matches |
| data-section attrs | `<header\|<section\|<footer` without `data-section` | All section elements have `data-section` |
| Reduced-motion | `prefers-reduced-motion` | At least one match |
| Content coverage | `data-section=` | Count of `data-section` attributes >= number of content sections from `content_path` |
| Paragraph census (advisory) | Count `<p>` per `data-section` vs source content paragraph count for early detection. | Logged for early detection only; authoritative check is `test-verify/verify/mockup-content-coverage`. |
| Asset references (when `asset_map` present) | Filenames and YouTube IDs from `asset_map` | Each `prominence: "primary"` asset referenced in variant HTML |
| Photo sources (when `media_path` present) | `<img.*src=` | Image `src` attributes reference staged `assets/…` paths (a `delivered_path` in `assets/provenance.json` or a staged logo/font), not external URLs |
| Photo path correctness (when `media_path` present) | `<img.*src=` | For each `<img src>` with a relative path: (1) resolve the path from the HTML file's directory, (2) verify the resolved target lands inside the delivery folder (`assets/…`) and exists, (3) verify it matches a `delivered_path` in `assets/provenance.json` when the target is a photo. Record resolved paths and pass/fail per image in the execution log. |
| Video path correctness (when `media_path` present) | `<video`/`poster=`/`<track`/`data-src` | For each `<video src>`/`data-src`, `<source src>`, `<track src>` and `poster=`: resolve the path relative to the HTML file, verify the target lands inside the delivery folder (`assets/videos/…`) and exists, and verify it names a `video_groups[]` member `delivered_path` in `assets/provenance.json`. |
| Video role markup (when `media_path` present) | `data-video-role` | Each `<video>` matches `kit/video-playback.md`: `data-video-role` + `data-use-id` present; `background` emits no eager `src` and carries `muted playsinline loop` plus `poster`; `content`/`uncertain` carries `controls preload="metadata"`, one `<track kind="captions">` per group caption, and no `autoplay`. No video appears via `<img>`/`images[]`. |
| No stock URLs | `unsplash\.com\|pexels\.com\|placeholder\.com\|placehold\.co\|picsum\.photos` | Zero matches — no external stock/placeholder image services |
| No gradient-only heroes (when `media_path` provides hero image) | `data-section="hero"` section content | Hero section contains an `<img>` tag with a local photo source, not only a CSS gradient background |

For each variant, Grep each legacy pattern against the file, run the motion coverage CLI, and record pass/fail. Document results per variant in the execution log with the specific evidence found (line numbers, match counts, or motion finding codes).

### Step 6.5: Write Photo Treatments (when `media_path` present)

When the master handoff includes `media_path`, extract photo treatment decisions from the chosen variant (or all variants for comparison) and write `_photo-treatments.yaml` to `output_path`. Photos are named by their staged `delivered_path` (`assets/photos/…`) — never a path under the declared `media_path` pool:

```yaml
# Photo treatment decisions per section type
sections:
  hero:
    deliveredPath: "assets/photos/hero/hero.jpg"
    objectFit: "cover"
    overlay: "rgba(0,0,0,0.3)"
    filter: "contrast(1.05)"
    aspectRatio: "16/9"
    cropGravity: "center"
  about:
    deliveredPath: "assets/photos/about/about.jpg"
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

On nonzero exit, end with the HALT literal matching the script's finding code — `HALT: FONT_INPUT_MISSING`, `HALT: FONT_NOTE_STALE` or `HALT: FONT_VAR_UNRESOLVED` — plus the full script output. No font is ever swapped silently.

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
| `_photo-treatments.yaml` | `output_path` | Per-section photo treatment decisions keyed by staged `delivered_path` (when `media_path` present) |
| Execution log | `outputs.log_path` | Full execution summary with validation results |

## Validation

- [ ] `_variant-assignments.yaml` read successfully
- [ ] Active set read via `active-set.ts` (no directory census); every artifact in the set validated
- [ ] All expected variant HTML files present (count matches `meta.total_variants`, or one artifact under a recorded selection); a `missing: true` artifact fails validation by name
- [ ] Filenames follow `variant-NN-[style-name].html` pattern
- [ ] Step 3 reads only first 20 lines for metadata; Step 6 uses targeted Grep for legacy checks and passes each file path to the deterministic motion coverage CLI
- [ ] `_variant-notes.md` written with all required columns per `contracts.md`
- [ ] `_mockup-notes.md` written with all required sections per `contracts.md`
- [ ] Per-Variant Validation checklist run against each variant
- [ ] Motion driver coverage CLI exits 0 for every variant and its result is recorded per variant
- [ ] No placeholder text detected across any variant
- [ ] Section count per variant >= content section count from `content_path` (dense sections split, no content dropped)
- [ ] Content-first asset conformance (when `asset_map` present): `prominence: "primary"` assets referenced, portrait assets in portrait containers, proof screenshots shown as authentic images
- [ ] Execution log written with validation results

## Return

```
DONE
Log: [outputs.log_path]
```
