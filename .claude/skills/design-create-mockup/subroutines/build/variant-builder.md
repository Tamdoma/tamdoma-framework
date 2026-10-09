---
name: variant-builder
parent_skill: design-create-mockup
inputs:
  required:
  - key: unit_id
    type: string
    description: 'The one unit this worker builds (for example: variant-01)'
  - key: path
    type: path
    description: 'Declared output name relative to output_dir: variant-NN-[slug].html'
  - key: output_path
    type: path
    description: 'Write target for the variant HTML file'
  - key: spec_path
    type: path
    description: 'This unit''s brief, already injected as "## Unit brief:"; never re-read'
  - key: tokens_path
    type: path
    description: 'Path to tokens.yaml'
  - key: content_files
    type: array
    description: 'Repo-relative content files to read'
  optional:
  - key: ia_path
    type: path
    description: 'Path to the IA deliverable; may be null'
  - key: asset_paths
    type: array
    description: 'Staged shared assets under output_dir/assets/; read on demand'
  - key: reference_path
    type: string
    description: 'Re-skin reference (path or URL); read on demand; null unless reskin binds'
  - key: reference_site_path
    type: path
    description: 'Planner-side reference site source; resolved into this unit''s single reference_path before dispatch'
  - key: reference_url
    type: string
    description: 'Planner-side reference site source; resolved into this unit''s single reference_path before dispatch'
  one_of:
  - mode: at_most_one
    keys:
    - reference_site_path
    - reference_url
    description: 'Provide exactly one reference site source: reference_site_path OR reference_url'
---

# Subroutine: build/variant-builder

## Purpose

Build ONE complete variant HTML file from this unit's injected brief. Each worker holds exactly one unit and sees only its own brief, so no variant's direction leaks into another's.

## When to Use

Injected into a `design-variant-batch` worker that carries one `work.items` entry of `unit_type: variant`. The same subroutine governs repair units, where `path` names the existing file to fix.

---

> **Isolation rule:** Read only the paths named by this unit's `work.items` entry plus the on-demand reads the worker allows. Never read another unit's brief or output, the manifest, or the prep-written batch files.

---

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `unit_id` | string | Yes | The one unit this worker builds |
| `path` | path | Yes | Declared output name: `variant-NN-[slug].html` |
| `output_path` | path | Yes | Write target for the variant HTML |
| `spec_path` | path | Yes | This unit's brief, injected as `## Unit brief:`; never re-read |
| `tokens_path` | path | Yes | Read on turn 1 |
| `content_files` | array | Yes | Read every entry on turn 1 |
| `ia_path` | path | No | Read on turn 1 when non-null |
| `asset_paths` | array | No | Staged shared assets; read on demand |
| `reference_path` | string | No | Re-skin reference; read on demand; null unless reskin binds |

## Output Contract

Every variant file satisfies the functional contract in `kit/contracts.md`:

- One self-contained `variant-NN-[slug].html`; shared binaries live in the sibling `assets/` folder.
- Lens-safe references: every `href`, `src`, `srcset`, `action`, `poster`, `data`, `cite`, `formaction`, and `ping` value is relative, protocol-relative, or scheme-qualified — never root-absolute. `<base>` is purely relative or absent.
- `assets/` files use only extensions from `LENS_MOCKUP_CONTENT_TYPES` (`integrations/lens/mockup-types.ts`, Lens revision recorded there), each under 25 MiB (26,214,400 bytes).
- Every `<header>`, `<section>`, and `<footer>` carries a `data-section` attribute.
- All motion CSS and JS is inline. A capability check picks the native path, with a JS path otherwise. Under `prefers-reduced-motion: reduce` and with JS off, all content stays visible: nothing is hidden unless JS has run.
- No custom cursor, no scroll lock, no preloader overlay — nothing that blocks the Lens annotation widget.
- A font delivery note sits in `<head>` (Step 3).

## Process

### Step 1: Read the Unit's Facts

The unit's brief is already injected as `## Unit brief: <unit_id>`. Read the paths named by `batch.reads.create` for this unit: `tokens_path`, every entry of `content_files`, and `ia_path` when non-null.

On demand, read this unit's own `asset_paths` entries, its own `reference_path`, and `.claude/skills/design-create-mockup/libraries/motion-reference.md` when the brief's motion direction calls for a technique you want a concrete starting point for.

### Step 2: Map Reference Sections (re-skin only)

When `reference_path` is non-null the reference binds: apply `kit/contracts.md` → "Reference Section Mapping" before writing HTML, and record each unmapped reference section as an `UNMAPPED_REFERENCE_SECTION: [name]` finding. When `reference_path` is null, skip this step.

### Step 3: Resolve Fonts and Write the Delivery Note

- Client families from `primitive.typography.client_fonts` are fixed; copy them into the note with `chosen_by: client`.
- A variant-chosen font may use `google`, `system`, or a licensed local file or hosted kit only when the brief lists it as available; record `chosen_by: variant`.
- Never stage binaries: local font files are referenced from `assets/` exactly as `asset_paths` lists them; `files[].path` is relative to `assets_root`. The worker never writes a binary file.
- A needed font that is not available is written with `access.status: missing` and its `owner`. The run stops at the font check: the assembler's font-delivery gate halts on the recorded missing input. Never substitute silently.

Embed the note in the variant `<head>`:

```html
<script type="application/json" id="font-delivery">{"assets_root":"assets","fonts":[...]}</script>
```

Each `fonts[]` entry:

```
{family, roles, faces[{weight_min, weight_max, style}],
 variable_axes[{tag, min, max}], language_coverage[],
 source: local|provider-embed|google|system,
 files[{path, weight_min, weight_max, style}],
 embed_url|null, license_evidence,
 access:{status: granted|missing|not-needed, evidence, owner: client|operator},
 chosen_by: client|variant}
```

Every `font-family` name used in the file must be declared in the note; undeclared families fail the font check as `FONT_NOTE_STALE`.

### Step 4: Build the HTML

1. **Tokens:** Inject every token from `tokens_path` into the Tailwind config — never a subset.
2. **Content:** Use the copy in `content_files` verbatim — never lorem ipsum, never paraphrase.
3. **Navigation:** From `ia_path` when present, else derive from the content pages.
4. **Sections:** Follow the brief's section order; every `<header>`, `<section>`, `<footer>` gets a `data-section` attribute.
5. **Assets:** Reference staged files from `asset_paths` relatively (for example `assets/logo.svg`, `assets/photos/hero.jpg`). Every `<img src>` resolves inside the delivery folder; the staged paths in `asset_paths` and `media_context` are the only photo sources. Never external stock or placeholder URLs; never write a binary file.
   **Video:** When `media_context` is present and `assets/provenance.json` (`media_context.provenance_path`) carries a `video_groups[]` use the design assigns to this page's section, emit the `kit/video-playback.md` markup for its role — background video emits the contract's markup plus its reference controller verbatim (adapt only the toggle's markup, styling, and accessible-name text; the reference controller already syncs aria-pressed and the label span); every video reference resolves inside the delivery folder.
6. **Motion:** Inline `<style>` and `<script>` only. Choose the native path by capability (for example `CSS.supports('animation-timeline: view()')`) with a JS path otherwise. At most one JS animation engine per page, and only when the design needs what the platform cannot do; a CDN-loaded engine keeps its reveal guard (fallback defined before the CDN tags, `onerror` on each tag, `typeof` check plus timeout and try/catch at init). Nothing hides content unless JS has run; `prefers-reduced-motion: reduce` leaves every element in its final visible state.
7. **Responsive and accessible:** breakpoints at 375px, 768px, 1024px, 1440px; touch targets at least 44px; visible focus styles.

### Step 5: Content Census (advisory)

For each content section, count source paragraphs and rendered text blocks per `data-section`. When a source section is split across several `data-section` elements, aggregate the counts across the split group (names starting with the source section name plus a hyphen). If a section renders fewer blocks than its source, adjust before returning and log `CONTENT_CENSUS_ADVISORY: [section] has [N] source paragraphs but only [M] rendered`. Authoritative enforcement is `test-verify/verify/mockup-content-coverage`.

### Step 6: Write Output

Write the completed HTML to `output_path`. Write the per-unit log to `outputs.log_path` with the unit id, the brief's committed choices applied, fonts declared in the delivery note, motion approach, and any census or unmapped-reference findings.

## Output

| File | Location | Description |
|------|----------|-------------|
| `variant-NN-[slug].html` | `output_path` | Complete variant HTML mockup |
| Per-unit log | `outputs.log_path` | Build decisions and findings |

## Validation

Run the **Per-Variant Validation Checklist** from `kit/contracts.md` as a self-check before returning. All checklist items must pass.

## Return

```
DONE
Log: [outputs.log_path]
```
