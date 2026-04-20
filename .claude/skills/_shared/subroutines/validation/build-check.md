---
name: validation/build-check
type: shared
version: "1.0.0"
description: |
  Verifies the five landing-page release gates: build success, page render,
  no 404s, asset loading, and redirect behavior.
---

# Build Check

## Purpose

Confirm the landing package clears the five required release checks: build
succeeds, pages render, no 404s, assets load, and redirects work.

## Process

### Step 1: Check Browser Automation Availability

See `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.

1. Invoke subroutine: `connectors/browser-automation`
   - `operation: list_tabs`
2. If it succeeds and reports at least one attachable tab, continue with
   **Browser Mode** in Step 2a.
3. If it fails with `chrome_not_found`, `connection_refused`, or the global
   `browser-core` install is unavailable, switch to **Fallback Mode** in Step
   2b and record
   `WARNING: Browser automation unavailable. Using fallback mode (static evidence).`

### Step 2a: Browser Mode

Use the shared connector to open or reuse a preview tab, `navigate` to each
expected page on the Cloudflare Pages preview URL (`/`, `/disclaimer`,
`/privacy`, and any declared variants), and use `network`, `html`, or
`snapshot` as needed to confirm each resolves successfully, assets do not 404,
and redirects resolve without loops. Do not expand this check to console
errors, favicon, or meta tags.

### Step 2b: Fallback Mode

Run the build command and inspect its exit code, confirm the expected HTML
outputs exist, scan for broken asset references, and inspect redirect
configuration when present. Mark live rendering conclusions as advisory because
static evidence cannot verify deployed navigation.

### Step 3: Report Results

Report the mode used, the evidence type inspected, and the result of each of
the five required checks only.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-build-check.md`
with the verdict, mode used, evidence type, per-route results, asset findings,
redirect findings, and remediation notes.

## Return Values

- **PASS** - all five required checks pass
- **WARN** - fallback evidence is advisory or only minor non-blocking
  uncertainty remains
- **FAIL** - the build fails, required pages do not render, 404s occur, assets
  break, or redirects fail
- **SKIP** - no preview target and no build output are available

## Usage from Skills

```markdown
Invoke subroutine: validation/build-check
- preview_url: [Cloudflare Pages preview URL]
- variant_manifest: `/.spec/workspaces/[workspace]/deliverables/development/[project]/variant-manifest.json`
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-build-check.md`
```

## Notes

Keep this subroutine scoped to the five approved checks. Any broader release
audit belongs in a future issue.

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
