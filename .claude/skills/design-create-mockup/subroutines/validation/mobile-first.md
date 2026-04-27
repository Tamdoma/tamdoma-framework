# Subroutine: validation/mobile-first

## Purpose

Check mobile readability, touch-target quality, scroll behavior, and CTA
reachability before a mockup is approved.

## When to Use

Invoke during mockup validation after a Cloudflare Pages preview is available.
This check complements `visual-validation.md` by focusing on mobile conversion
usability rather than overall design fidelity.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `preview_url` | string | Yes | Cloudflare Pages preview URL for the route under review. |
| `token_guidance` | file | No | `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml` for spacing and typography expectations. |
| `copy_source` | file | No | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md` for CTA placement intent. |

## Process

### Step 1: Check Browser Automation Availability

See `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.

1. Invoke subroutine target `connectors/browser-automation`
   - `operation: list_tabs`
2. If it succeeds and reports at least one attachable tab, continue with
   **Browser Mode** in Step 2a.
3. If it fails with `chrome_not_found`, `connection_refused`, or the global
   `browser-core` install is unavailable, switch to **Fallback Mode** in Step
   2b and record
   `WARNING: Browser automation unavailable. Using fallback mode (static evidence).`

### Step 2a: Browser Mode

Use the shared connector to open or reuse a preview tab, `navigate` to
`preview_url`, and inspect the mobile view at `375px`. Check that tap targets
are at least `44px`, text is readable without zoom, no horizontal scrolling
appears, and the primary CTA remains thumb-reachable in the natural reading
flow.

### Step 2b: Fallback Mode

Inspect responsive breakpoints, `min-height`, `min-width`, `overflow-x`, and
mobile media-query rules in the source. Report the result as advisory whenever
rendered spacing, reachability, or overflow cannot be confirmed from static
evidence.

### Step 3: Report Results

Report the mode used, the evidence type inspected, each mobile usability check,
and the fix required for any failure or warning.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/validation/mobile-first.md`
with the mobile verdict, mode used, evidence type, per-check findings, and
required fixes.

## Validation

- [ ] Uses the same availability check and dual-mode structure as `above-the-fold.md`
- [ ] Checks touch target size, readability, overflow, and CTA reachability
- [ ] Reports mode used and evidence type
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/validation/mobile-first.md`

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
