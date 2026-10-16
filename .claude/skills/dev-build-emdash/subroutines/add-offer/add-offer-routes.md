---
name: add-offer-routes
parent_skill: dev-build-emdash
version: "1.0.0"
description: Write the entry ID and commit the offer routes before the join deploy.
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
    - key: composition_maps
      type: path
      description: Directory of the walk's composition maps (custom/<offer>.json names the block renderers).
outputs:
  - key: receipt_path
    type: path
---

# Add Offer Routes

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/add-offer.ts routes --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <site_url> --evidence-dir <evidence_dir> --composition-maps <composition_maps>
```

The run reads the kit block map plus `<composition_maps>/block-map.project.json` when present, so project roles resolve to their registry entries. An invalid project rows file halts with `BLOCK_MAP_INVALID`.

The run writes `add-offer-receipt.json` in the evidence dir and resumes from its last verified step. Resume codes: `RECEIPT_DRIFT`, `ENTRY_ID_CONFLICT`.

Join prep (phase 4) and bring_up (phase 5) are the `dev-cf-workers-deploy` actions and follow it. They run after this route and are not part of it. Halt on non-zero with its code and detail. Never print env values, tokens, or header values; names only in errors.

`EMDASH_TOKEN` supplies this run's admin token. A different `EMDASH_TOKEN` already exported in the shell wins over the client env file; unset it for this run (`env -u EMDASH_TOKEN`) when the env file holds the right token.
