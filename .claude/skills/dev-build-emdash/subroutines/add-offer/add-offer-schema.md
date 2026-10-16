---
name: add-offer-schema
parent_skill: dev-build-emdash
version: "1.0.0"
description: Create the offer schema, media, and draft entry on the hub.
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
    - key: deploy_evidence_dir
      type: path
      description: Directory the join prep wrote hub-check.json to, the dirname of the deployment-prep handoff log_path.
    - key: composition_maps
      type: path
      description: Directory of the walk's composition maps (custom/<offer>.json holds the offer's sections).
outputs:
  - key: receipt_path
    type: path
---

# Add Offer Schema

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/add-offer.ts schema --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <site_url> --evidence-dir <evidence_dir> --deploy-evidence-dir <deploy_evidence_dir> --composition-maps <composition_maps>
```

The run reads the kit block map plus `<composition_maps>/block-map.project.json` when present; project roles the offer composition names resolve to their project rows. An invalid project rows file halts with `BLOCK_MAP_INVALID`.

The run writes `add-offer-receipt.json` in the evidence dir and resumes from its last verified step. Resume codes: `RECEIPT_DRIFT`, `ENTRY_ID_CONFLICT`. Halt on non-zero with its code and detail. Never print env values, tokens, or header values; names only in errors.

`EMDASH_TOKEN` supplies this run's admin token. A different `EMDASH_TOKEN` already exported in the shell wins over the client env file; unset it for this run (`env -u EMDASH_TOKEN`) when the env file holds the right token.
