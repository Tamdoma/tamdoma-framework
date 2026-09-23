---
name: visual-validation
parent_skill: design-create-components
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write component library deliverables
  - key: chosen_variant_path
    type: path
    description: Path to the selected variant HTML file
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: pages
    type: array
    description: All page types to build components for
  - key: component_library_path
    type: path
    description: Path to component library HTML.
  optional:
  - key: business_scope
    type: string
    description: Project business scope. PLB and SAB trigger the Local-Business Coverage Contract when paired with supported industry and pageType inputs.
  - key: industry
    type: string
    description: Project industry. plumbing, hvac, electrical, and roofing trigger the Local-Business Coverage Contract when paired with supported scope and pageType inputs.
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: media_path
    type: path
    description: Path to user-provided photos directory (hero images, team portraits, location shots).
  - key: ia_path
    type: path
    description: Path to IA deliverable. When present, navigation hierarchy must be represented.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory.
---

# Subroutine: validation/visual-validation

## Purpose

Render the `_component-library.html` in a real browser via Browser Automation,
capture full-page screenshots, and validate the visual output against design
system rules.

## When to Use

Phase 4 of the design-create-components 4-phase process. Runs after
component-construction as the final validation step.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `component_library_path` | string | Yes | Path to `_component-library.html` |
| `design_system_path` | string | No | Path to design system tokens for validation |
| `output_path` | string | Yes | Where to save screenshots |
| `media_path` | string | No | Path to user-provided photos directory. When present, image validation checks for real photos instead of placeholders. |

## Process

### Step 1: Launch Browser Automation

Open the component library in a live Chrome tab through the shared connector:
- Invoke subroutine target `connectors/browser-automation`
  - `operation: list_tabs`
- Confirm a debug Chrome is reachable, then invoke the same connector with:
  - `operation: open_tab`
  - `url: file:///[absolute-path]/_component-library.html`
- Record the returned `targetId`; Step 2 uses that tab for screenshots.

**Repo-relative image note:** Chrome serves `file://` URLs from the filesystem
directly, so repo-relative image `src` paths (e.g.,
`/.spec/shared/business/media/photos/...`) resolve against the drive root, not
the project root, and will usually 404 in automated screenshots. This is
expected - the automated step validates layout, styling, and structure. Full
image validation with correctly resolved paths happens via the checkpoint
preview server, where the user reviews in their own browser.

### Step 2: Capture Screenshots

**Component Library:**
- Wait for animations to settle (CSS transitions, GSAP, or Motion.js)
- Invoke subroutine target `connectors/browser-automation`
  - `operation: screenshot`
  - `target: [targetId from Step 1]`
  - `file: [output_path]/components-full.png`

Save screenshots to `output_path` alongside the HTML files.

### Step 3: Visual Validation

Compare rendered output against design system rules:

| Check | What to Verify |
|-------|---------------|
| Typography | Correct fonts loaded (design-system client fonts), heading/body distinction |
| Colors | Brand colors match tokens, sufficient contrast |
| Spacing | Consistent use of spacing scale |
| Section Padding | Section `<section>` elements own edge `py-*`/`px-*`; child components carry only internal spacing. Top/bottom padding is symmetric (or intentionally asymmetric per design). Flag sections where padding comes from child components rather than the section wrapper. |
| Responsive | Check at 375px, 768px, 1024px, 1440px widths |
| Interactions | Hover states visible, transitions smooth |
| Images | When `media_path` was provided: real photos appear in expected sections (visual check from screenshots - images may show as broken because `file://` pages resolve root-relative paths against the drive root; see Step 1; verify composition and placement, not HTTP status). When `media_path` is absent: placeholder images render with correct aspect ratios. |
| Layout variety | No same pattern twice in a row on homepage |

### Step 4: Generate Validation Report

Produce a report summarizing:
- Screenshot paths
- Visual checks passed/failed
- Any rendering issues detected
- Responsive behavior at each breakpoint
- Impeccable audit artifact paths and verdict

## Output

| File | Description |
|------|-------------|
| `components-full.png` | Full-page component library screenshot |
| Validation report | Summary of visual checks (included in execution log) |

### Step 5: Tailwind Utility Gate Evidence

Confirm the blocking Tailwind Utility Gate owned by `subroutines/build/component-construction.md` passed before browser validation. Record the gate result in the validation report.

### Step 6: Record Impeccable Design Gate Routing

Do not invoke another skill from this subroutine. The blueprint-owned adjacent `test-audit-design-impeccable` phase runs the design audit after the component phase and writes the audit artifacts into a run directory `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/` under `/.spec/workspaces/<ws>/deliverables/testing/test-audit-design-impeccable/`:
- `impeccable-audit.json`
- `impeccable-audit.md`

The gate log records the run directory. A consumer resolves the run directory the gate recorded and requires both artifacts there, halting `MISSING_INPUT` otherwise — never scanning for the newest matching directory.

Record the expected adjacent audit phase name in the validation report so reviewers can trace the handoff. The gate loads `.claude/skills/_shared/libraries/impeccable-design-contract/`, applies pass-1 rules to the component library, and surfaces waivers from `.spec/workspaces/<name>/impeccable-exceptions.md` after findings are produced.

### Step 7: Typography Plugin Gate (BLOCKING)

Scan the `_component-library.html` source for `prose` class usage and verify
plugin wiring:

1. Search for elements whose `class` attribute contains `prose` (word
   boundary: `\bprose\b`).
2. If any `prose` usage is found, verify the CDN `<script>` tag matches the
   pinned preview contract:
   `<script src="https://cdn.tailwindcss.com/3.4.17?plugins=typography">`.
3. If `prose` classes are present but the CDN script does not match that pinned
   URL:
   `HALT: TYPOGRAPHY_PLUGIN_MISSING - component library uses prose classes but the pinned Tailwind v3.4.17 preview CDN with typography plugin is missing. Use https://cdn.tailwindcss.com/3.4.17?plugins=typography.`

## Validation

- [ ] Browser Automation connector is installed and reachable (`list_tabs` succeeds against a live debug Chrome)
- [ ] Component library rendered and captured
- [ ] Screenshots saved to output_path
- [ ] No broken layouts or rendering artifacts
- [ ] Typography matches design system tokens
- [ ] Color palette matches tokens
- [ ] Tailwind utility gate passed (non-zero utility class count across components)
- [ ] Adjacent blueprint Impeccable design gate phase recorded; run directory resolved from the gate record for `impeccable-audit.json` / `impeccable-audit.md`, halting `MISSING_INPUT` when either is absent
- [ ] Typography plugin gate passed (prose classes require the pinned `https://cdn.tailwindcss.com/3.4.17?plugins=typography` preview CDN)

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md` for
the canonical `browser-core` operation surface (`list_tabs`, `open_tab`,
`navigate`, `screenshot`, `render_html`, `capture_creative`, ...).
