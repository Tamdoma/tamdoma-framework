# Subroutine: validation/visual-validation

## Purpose

Render each mockup variant HTML in a real browser via Browser Automation,
capture full-page screenshots, and validate the visual output against design
system rules.

## When to Use

Final validation step of the design-create-mockup process. Runs after all
variant HTML files have been generated.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `variant_paths` | string[] | Yes | Paths to variant HTML files (e.g., `variant-1-bold.html`, `variant-2-minimal.html`) |
| `design_system_path` | string | No | Path to design system tokens for validation |
| `output_path` | string | Yes | Where to save screenshots |

## Process

### Step 1: Open Each Variant in Browser

For each variant HTML file:
- Invoke subroutine target `connectors/browser-automation`
  - `operation: list_tabs`
- Confirm Chrome is reachable with remote debugging enabled, then invoke:
  - `operation: open_tab`
  - `url: file:///[absolute-path]/variant-N-*.html`
- Record the returned `targetId`.
- Alternative for exact-size synthetic captures: invoke
  `connectors/browser-automation` with:
  - `operation: capture_creative`
  - `source: [absolute-path]/variant-N-*.html`
  - `output: [output_path]/variant-[N]-full.png`
  - `width: [required width]`
  - `height: [required height]`

### Step 2: Capture Full-Page Screenshots

For each variant:
- Wait for animations to settle (CSS transitions, GSAP, or Motion.js)
- Invoke subroutine target `connectors/browser-automation`
  - `operation: screenshot`
  - `target: [targetId for this variant]`
  - `file: [output_path]/variant-[N]-full.png`
- Save screenshots to `output_path` alongside the HTML files

### Step 3: Check Responsive Breakpoints

For each variant, resize viewport and capture at:
- **375px** (mobile)
- **768px** (tablet)
- **1024px** (desktop)
- **1440px** (wide desktop)

Verify layout adapts correctly at each breakpoint.

### Step 4: Verify Animations

Deterministic hidden-state driver coverage is proven per variant by the assembler-lane motion coverage CLI; browser validation here is supplemental.

Check that animations trigger correctly (CSS transitions, GSAP, or Motion.js):
- Scroll-triggered animations fire on scroll
- Hover states activate on hover
- Transitions are smooth (no jank or layout shift)
- Only one JS animation library loaded per page (no GSAP + Motion.js together)
- (Supplemental) CDN failure simulation: for Tier 2/3 pages, temporarily block
  the CDN script URL and verify all `[data-animate]` elements become visible
  within 3 seconds via the fallback timer. This confirms the CDN Resilience
  Contract guard is working.

### Step 5: Validate Section Attributes

Verify all content sections have `data-section` attributes:
- Every major section element must have a `data-section="..."` attribute
- Section names should be descriptive and unique within the page

### Step 6: Check for Placeholder Content

Scan rendered output for placeholder text:
- No "Lorem ipsum" or "dolor sit amet"
- No `[TODO]`, `[PLACEHOLDER]`, or `[TBD]` markers
- No empty headings or paragraphs
- All images have meaningful alt text (not "image" or "photo")

### Step 7: Visual Validation Against Design Tokens

Compare rendered output against design system rules:

| Check | What to Verify |
|-------|---------------|
| Typography | Correct fonts loaded (design-system client fonts), heading/body distinction |
| Colors | Brand colors match tokens, sufficient contrast |
| Spacing | Consistent use of spacing scale |
| Interactions | Hover states visible, transitions smooth |
| Images | Placeholder images render with correct aspect ratios |
| Layout variety | No same pattern twice in a row within a variant |

### Step 8: Record Impeccable Design Gate Routing

Do not invoke another skill from this subroutine. The blueprint-owned adjacent `test-audit-design-impeccable` phase runs the design audit after the mockup phase and writes the audit artifacts into a run directory `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/` under `/.spec/workspaces/<ws>/deliverables/testing/test-audit-design-impeccable/`:
- `impeccable-audit.json`
- `impeccable-audit.md`

The gate log records the run directory. A consumer resolves the run directory the gate recorded and requires both artifacts there, halting `MISSING_INPUT` otherwise — never scanning for the newest matching directory.

Record the expected adjacent audit phase name in the validation report so reviewers can trace the handoff. The gate loads `.claude/skills/_shared/libraries/impeccable-design-contract/`, applies pass-1 rules to the generated mockup artifacts, and surfaces waivers from `.spec/workspaces/<name>/impeccable-exceptions.md` after findings are produced.

### Step 9: Generate Validation Report

Produce a report summarizing:
- Screenshot paths per variant
- Visual checks passed/failed
- Responsive behavior at each breakpoint
- Any rendering issues detected
- Impeccable audit artifact paths and verdict

## Output

| File | Description |
|------|-------------|
| `variant-[N]-full.png` | Full-page screenshot per variant |
| Validation report | Summary of visual checks (included in execution log) |

## Validation

- [ ] Browser Automation connector is installed and reachable (`list_tabs` succeeds against a live debug Chrome) OR the connector `capture_creative` render path is used
- [ ] All variants rendered and captured
- [ ] Screenshots saved to output_path
- [ ] No broken layouts or rendering artifacts
- [ ] Typography matches design system tokens
- [ ] Color palette matches tokens
- [ ] All sections have `data-section` attributes
- [ ] No placeholder text detected
- [ ] Responsive layouts verified at all breakpoints
- [ ] Adjacent blueprint Impeccable design gate phase recorded; run directory resolved from the gate record for `impeccable-audit.json` / `impeccable-audit.md`, halting `MISSING_INPUT` when either is absent
- [ ] CDN resilience (Tier 2/3 only, supplemental): fallback reveals all animated elements when CDN is unreachable
- [ ] Deterministic motion driver coverage result from variant assembly is referenced in the validation report

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md` for
the canonical `browser-core` operation surface (`list_tabs`, `open_tab`,
`navigate`, `screenshot`, `render_html`, `capture_creative`, ...).
