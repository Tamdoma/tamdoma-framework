---
name: prep
parent_skill: write-satellite-content
inputs:
  required:
  - key: mode
    type: enum
    values:
    - prep
    - finalize
    - verify
    description: Route selector carried by every handoff.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: providers_path
    type: path
    description: Path to `00-network/providers.json`.
  - key: network_id
    type: string
    description: Satellite network id, for example net-2026-09.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
---

# Prep Phase

## Purpose

Write every page brief for the network, the cumulative `_content-manifest.yaml`, the deterministic `_batch-assignments.yaml`, then emit the batch handoffs that dispatch `write-satellite-batch` workers.

## Procedure

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/prepare-briefs.ts <network_id>
```

The script resolves network roots from `network_id`, runs the pool smell gate first, resolves pending update-cycle ideas, writes briefs under `<site>/04-content/briefs/`, and shells to batch-lane `create`. `prepare-briefs.ts` owns batch sizing: it runs the `batch-lane.ts fit` check and regroups oversize batches before `create`. An empty pending set prints `NO_UNITS` and skips create. Any non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

## Chrome copy

After the script exits clean, write one `<site>/04-content/chrome.json` per affected site. Source each file from the site's `01-persona/persona.json` `editorial_identity` and the section-root `display_title` values in `03-ia/sitemap.json`, following `subroutines/shared/chrome-copy-instruction.md`. Verify halts `VERIFY_CHROME_MISSING` when a site's file is absent.

Before finishing, run `bun .claude/skills/write-satellite-content/scripts/check-chrome-set.ts <network_config_path> <network_root> <network_id>`, the same command the `chrome-copy-complete` completion gate runs. Each `CHROME_SET_INVALID` line names a site, file, field and code. Fix that site's chrome.json and rerun until the command exits 0.
