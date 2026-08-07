---
name: phases/whole-skill-setup
parent_skill: test-audit-technical-seo
version: "1.0.0"
handoff_output_mode: log-only
description: Execute SEO Spider doctor-first setup and preflight readiness.
inputs:
  required:
    - key: handoff
      type: object
      description: "Validated handoff-v1 object with scope=setup."
  optional:
    - key: target_url
      type: string
      description: "Target website URL if already known during preflight."
outputs:
  - key: log_path
    type: path
    description: "Execution log written to handoff output path."
---

# Subroutine: phases/whole-skill-setup

## Purpose

Run the SEO Spider setup path after SKILL.md startup has loaded and validated the handoff.

## Inline Leaf Execution Contract

When this phase selects sibling leaf procedures, read each selected leaf subroutine inline and execute its procedure within this phase:

- Read `subroutines/<partition>/<name>.md`.
- Run the selected leaf steps in order.
- Write outputs to the same `handoff.outputs.log_path`.
- Do not spawn `Agent` against sibling subroutines.
## Setup Process

### S1. Run Doctor First

Run `bun run integration seo-spider doctor`.

### S2. Drive Preflight Forward

If doctor fails:
1. Read the first failing step.
2. Apply any straightforward fix you can perform directly in the repo or over SSH.
3. Re-run doctor immediately.
4. Repeat until doctor passes or you hit a real external blocker.

Only prompt the user when you need something you cannot obtain or change yourself, such as:
- VPS IP or hostname
- Screaming Frog licence key
- Provider dashboard or firewall actions outside the current shell

### S3. Confirm the Target URL

If `target_url` is missing, get it before the crawl phase begins.

### S4. Stop Until Ready

Do not proceed until doctor passes all required checks and the target URL is known.
