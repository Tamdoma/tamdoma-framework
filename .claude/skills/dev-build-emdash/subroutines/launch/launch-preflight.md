---
name: launch-preflight
parent_skill: dev-build-emdash
version: "1.0.0"
description: Check registry keys, brand files, the import guard, and the convert fit check before conversion.
inputs:
  required:
    - key: project_path
      type: path
      description: Verified static Astro project root to convert.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with account_label for registry lookup.
    - key: registry_path
      type: path
      description: Deploy accounts registry with the emdash block.
    - key: composition_maps_path
      type: path
      description: Composition maps directory the fit check reads for section roles.
outputs:
  - key: preflight_path
    type: path
---

# Launch Preflight

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run the preflight from `scripts/launch-core.ts`:

```bash
bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --preflight --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir> --composition-maps <composition_maps_path>
```

The run also performs the read-only convert fit check. Any finding refuses the run with one `LAUNCH_PREFLIGHT_FAILED` error listing every finding as `code path: detail — fix:`, before the deploy config or the evidence dir is touched. The per-code fix table is in `subroutines/convert.md`'s Finding codes section.

Halt on non-zero with its code and detail. The run writes `preflight.json` in the evidence dir only; the deploy config is untouched, and `preflight.json` reports that unchanged config's runtime and review mode. Never print env values, tokens, or header values; names only in errors.
