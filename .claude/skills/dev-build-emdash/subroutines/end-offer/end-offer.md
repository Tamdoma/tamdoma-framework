---
name: end-offer
parent_skill: dev-build-emdash
version: "1.0.0"
description: End one EmDash offer after the operator confirms its ads are stopped.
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
      description: Slug of the offer to end.
    - key: site_url
      type: string
      description: Hub URL of the launched EmDash site.
    - key: end_target
      type: string
      description: "Where the ended offer goes: on_site:/path, off_site:https://url, or gone."
outputs:
  - key: end_receipt_path
    type: path
---

# End Offer

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Ask the operator to confirm this offer's ads are stopped and which target applies (`on_site:/path`, `off_site:https://url`, or `gone`). Pass `--confirm-ads-stopped` only after a yes.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/end-offer.ts --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <site_url> --evidence-dir <evidence_dir> --target <end_target> --confirm-ads-stopped
```

The run writes `end-offer-receipt.json` and `ended-checks.json` in the evidence dir. Refusal code: `ADS_NOT_CONFIRMED`. Halt on non-zero with its code and detail. Never print env values, tokens, or header values; names only in errors.

`EMDASH_TOKEN` supplies this run's admin token. A different `EMDASH_TOKEN` already exported in the shell wins over the client env file; unset it for this run (`env -u EMDASH_TOKEN`) when the env file holds the right token.
