---
name: validation/page-speed
type: shared
version: "1.0.0"
description: |
  Measures landing-page performance from a Cloudflare Pages preview when the
  browser-core connector is available and falls back to static asset heuristics when it is not.
---

# Page Speed

## Purpose

Assess whether the primary landing route is fast enough for paid-traffic
conversion and call out heavy assets or render-blocking behavior.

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

Use the shared connector to open or reuse a preview tab, `navigate` to the
Cloudflare Pages preview URL, run `eval` for
`performance.getEntriesByType('navigation')` and
`performance.getEntriesByType('resource')`, and use `network` when needed to
inspect heavy assets. Calculate `loadEventEnd - fetchStart`, flag
render-blocking resources, identify images over `500KB`, identify JavaScript
over `200KB`, and note known heavy libraries such as GSAP or Motion.js.

Thresholds:
- `0-2s` -> `PASS`
- `2-4s` -> `WARN`
- `4s+` -> `FAIL`

### Step 2b: Fallback Mode

Scan build output and asset files for total weight, minification status, large
images, large JavaScript bundles, and known heavy libraries. Mark timing
conclusions as advisory because static evidence cannot measure real load time.

### Step 3: Report Results

Report the mode used, the evidence type inspected, measured or inferred load
profile, heavy resources, and blocking findings.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-page-speed.md`
with the verdict, mode used, evidence type, timing summary, heavy-resource
list, and remediation notes.

## Return Values

- **PASS** - measured load time is under 2 seconds and no blocking resource
  issues are found
- **WARN** - measured load time is 2 to 4 seconds or only advisory static
  evidence is available
- **FAIL** - measured load time exceeds 4 seconds or blocking resource issues
  are severe
- **SKIP** - neither a preview target nor build output is available

## Usage from Skills

```markdown
Invoke subroutine: validation/page-speed
- preview_url: [Cloudflare Pages preview URL]
- build_output: [dist or output directory]
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-page-speed.md`
```

## Notes

Fallback mode should stay honest: it can flag likely problems, but it cannot
claim browser-grade certainty about load time.

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
