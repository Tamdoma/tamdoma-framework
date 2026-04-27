# Subroutine: validation/above-the-fold

## Purpose

Verify that the first viewport communicates who the page is for, what it
promises, and what action to take without distraction.

## When to Use

Invoke during mockup validation after previewable variants exist. This check
complements `visual-validation.md`: that file checks design fidelity, while
this file checks conversion clarity above the fold.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `preview_url` | string | Yes | Cloudflare Pages preview URL for the variant or route under review. |
| `copy_source` | file | Yes | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md` for approved messaging. |
| `variant_notes` | file | No | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page-variants.md` for approved headline and CTA variants. |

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
`preview_url`, and capture the first viewport at `1440px` and `375px`. Confirm
the hero answers who the page is for, what outcome is promised, and what single
action to take. Fail when navigation, competing headlines, or secondary CTAs
weaken the hero.

### Step 2b: Fallback Mode

Inspect the HTML source or template. Identify the hero section, confirm
headline, subheadline, and CTA presence, check for a nav element above the
hero, and verify the hero contains only one CTA. Mark layout or visibility
judgments as advisory because static evidence cannot prove rendered placement.

### Step 3: Report Results

Report the mode used, the evidence type inspected, each above-the-fold check,
and any mismatch with the approved copy source.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/validation/above-the-fold.md`
with:
- mode used: `Browser` or `Fallback`
- evidence type
- hero clarity result
- CTA focus result
- competing-element result
- required fixes

## Validation

- [ ] Uses the browser availability check and dual-mode flow
- [ ] Validates against a Cloudflare Pages preview URL
- [ ] Reports mode used and evidence type
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/validation/above-the-fold.md`

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
