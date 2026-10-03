---
name: add-offer-publish
parent_skill: dev-build-emdash
version: "1.0.0"
description: Compare the preview with the approved build, publish, and prove the served routes.
inputs:
  required:
    - key: project_path
      type: path
      description: EmDash project root of the hub.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: offer_slug
      type: string
      description: Bound offer slug of this walk.
    - key: site_url
      type: string
      description: Hub URL of the launched EmDash site.
    - key: approved_dist
      type: path
      description: Static build holding the offer's approved routes, the approved side of the preview compare.
outputs:
  - key: receipt_path
    type: path
---

# Add Offer Publish

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/add-offer.ts publish --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <site_url> --evidence-dir <evidence_dir> --approved-dist <approved_dist>
```

The run writes `add-offer-receipt.json`, `preview-compare.json`, and `served-checks.json` in the evidence dir and resumes from its last verified step. Resume codes: `RECEIPT_DRIFT`, `ENTRY_ID_CONFLICT`, `PREVIEW_MISMATCH`. Halt on non-zero with its code and detail. Never print env values, tokens, or header values; names only in errors.

`EMDASH_TOKEN` supplies this run's admin token. A different `EMDASH_TOKEN` already exported in the shell wins over the client env file; unset it for this run (`env -u EMDASH_TOKEN`) when the env file holds the right token.
