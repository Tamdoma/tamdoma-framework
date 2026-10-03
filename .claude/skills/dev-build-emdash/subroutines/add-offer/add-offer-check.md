---
name: add-offer-check
parent_skill: dev-build-emdash
version: "1.0.0"
description: Check the hub before any offer write.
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
outputs:
  - key: check_path
    type: path
---

# Add Offer Check

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/add-offer.ts check --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <site_url> --evidence-dir <evidence_dir> --deploy-evidence-dir <deploy_evidence_dir>
```

The run reads `hub-check.json` and `workers-prep.json` from the deploy evidence dir and writes `add-offer-check.json` in the evidence dir. Refusal codes: `HUB_CHECK_NOT_PASSED`, `RUNTIME_NOT_EMDASH`, `SETUP_NOT_COMPLETE`. Halt on non-zero with its code and detail. Never print env values, tokens, or header values; names only in errors.

`EMDASH_TOKEN` supplies this run's admin token. A different `EMDASH_TOKEN` already exported in the shell wins over the client env file; unset it for this run (`env -u EMDASH_TOKEN`) when the env file holds the right token.
