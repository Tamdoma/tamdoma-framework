---
name: validation/no-navigation
type: shared
version: "1.0.0"
description: |
  Audits every anchor on the landing page and classifies whether it supports
  the primary CTA path or introduces avoidable navigation leakage.
---

# No Navigation

## Purpose

Audit landing-page links so the page stays on the main conversion path while still allowing legal and in-page utility links.

## Process

### Step 1: Extract All Links

Find every `<a>` element on the rendered page or build artifact and capture its text, href, and location.

### Step 2: Classify Each Link

Use this classification:
- `PASS`: CTA links, legal links (`privacy`, `disclaimer`, `terms`), in-page anchors (`#section`)
- `WARN`: logo links, social links, navigation links, external links

### Step 3: Resolve the Overall Result

Return `PASS` when no warning-class links are present. Return `WARN` when any warning-class links exist. Use `FAIL` only when the page cannot be analyzed or no link inventory can be produced.

## Output

Write `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-no-navigation.md` with a per-link table showing link text, href, category, and overall result.

## Return Values

- **PASS** - only CTA, legal, or in-page anchor links are present
- **WARN** - one or more logo, social, navigation, or external links are present
- **FAIL** - link extraction failed or the target page could not be analyzed
- **SKIP** - no page target was provided

## Usage from Skills

```markdown
Invoke subroutine: validation/no-navigation
- page_target: [preview URL or built file]
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-no-navigation.md`
```

## Notes

This subroutine uses moderate strictness. It warns on non-CTA links instead of hard-failing normal cases like a logo link.
