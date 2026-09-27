---
name: finalize
parent_skill: write-satellite-content
inputs:
  required:
  - key: mode
    type: enum
    values:
    - per-site
    - dry-run-feasibility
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
  - key: banned_token_path
    type: path
    description: Path to the site or audit banned-token list.
  - key: universal_voice_bans_path
    type: path
    description: Path to universal voice bans.
  - key: network_id
    type: string
    description: Satellite network id, for example net-2026-09.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
---

# Finalize Phase

## Purpose

Sync the prep manifest against written pages, then write each affected site's `weave-manifest.json`, `refusals.json` and `refusals-explained.md` from page evidence, apply valid dilutor choices to `link-plan.json` and `dilutors.json`, and record idea outcomes.

## Procedure

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>
```

The script is the single sequential writer of the shared plan files during an update cycle and writes nothing for sites with no page evidence. Any non-zero exit or `HALT` line stops the phase; report the printed code verbatim.
