---
name: phases/whole-skill-crawl
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Execute remote SEO Spider crawl and verify crawl artifacts.
inputs:
  required: []
outputs:
  - key: crawl_dir
    type: path
    description: "Timestamped crawl artifact directory."
  - key: log_path
    type: path
    description: "Execution log written to handoff output path."
---

# Subroutine: phases/whole-skill-crawl

## Purpose

Run the remote SEO Spider crawl path after SKILL.md startup has loaded and validated the handoff.

## Inline Leaf Execution Contract

When this phase selects sibling leaf procedures, read each selected leaf subroutine inline and execute its procedure within this phase:

- Read `subroutines/<partition>/<name>.md`.
- Run the selected leaf steps in order.
- Write outputs to the same `handoff.outputs.log_path`.
- Do not spawn `Agent` against sibling subroutines.
## Crawl Process

### C1. Run the Remote Crawl

Run `bun run integration seo-spider pull --url <target> --config technical-audit-v1` for the provided `target_url`.

### C2. Verify Crawl Outputs

When the C1 pull result is `ok: false`, stop and report its `crawl.failure_reason` and the manifest path `crawl.manifestPath` instead of proceeding. The pull result carries the derived crawl outcome; this step adds no crawl rule of its own.

When the result is ok, confirm that:
- `seo/<site-slug>/latest.json` exists
- `seo/<site-slug>/crawls/<timestamp>/manifest.json` exists
- raw export files exist under `seo/<site-slug>/crawls/<timestamp>/raw/`

If the crawl fails, stop and report the concrete failure instead of pretending the crawl succeeded.

### C2a. Extract Schema Values

When `seo/<site-slug>/crawls/<timestamp>/manifest.json` says `structured_data_extraction` is `enabled`, run:

```
bun .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts seo/<site-slug>/crawls/<timestamp>
```

It writes `schema-values.json` at the crawl root. A `not_captured` manifest skips this step entirely.

### C3. Collect Page Speed

Run `bun run integration pagespeed collect --site <site-slug> --run <run-id>` with `<site-slug>` and `<run-id>` taken from the C1 pull result (`site.slug`, `crawl.runId`).

Report the measured and expected slot counts from the collect output. `quota_exhausted` slots do not fail the audit; the same command fills them on a later run.

### C4. Establish the Analysis Deliverable Directory

Run `bun .claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts --site-slug <site-slug>` with the normalized slug returned by the C1 pull result.
