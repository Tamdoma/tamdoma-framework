---
name: verify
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
  - key: gate_handoff_path
    type: path
    description: Path to this verify handoff JSON; the script reads its id as gate_handoff_id.
---

# Verify Phase

## Purpose

Recheck every finalized page of the network's affected sites plus update-cycle findings, write one repair brief per flagged unit, and emit the gate-repairs envelope bound to this handoff's id.

## Procedure

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/verify-network.ts <network_id> <gate_handoff_path>
```

The script writes the findings doc and shells to gate-repairs `emit` with route `content-verify`: `repairs: []` on a full pass, one repair entry per flagged page on fail, and no file on halt. Any non-zero exit or `HALT` line stops the phase; report the printed code verbatim.
