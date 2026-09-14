---
name: banned-word-system-prompt
parent_skill: write-satellite-content
inputs:
  required:
  - key: persona_path
    type: path
    description: Path to 01-persona/persona.json.
  - key: sitemap_path
    type: path
    description: Path to the per-site sitemap.json.
  - key: link_plan_path
    type: path
    description: Path to 04-content/link-plan.json.
  - key: dilutors_path
    type: path
    description: Path to 04-content/dilutors.json.
  - key: layout_plan_path
    type: path
    description: Path to the design-system layout plan.
  - key: output_dir
    type: path
    path_class: workspace-artifact-root
    description: Path to the active site's 04-content directory.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: banned_token_path
    type: path
    description: Path to the site or audit banned-token list.
  - key: universal_voice_bans_path
    type: path
    description: Path to universal voice bans.
  optional:
  - key: mode
    type: enum
    values:
    - per-site
    - dry-run-feasibility
    description: Defaults to per-site.
  - key: drift_acceptances
    type: array
    description: Structured per-axis drift acceptance records.
  - key: llm_provider
    type: enum
    values:
    - anthropic
    - replay
    description: Defaults to anthropic for production and replay for tests.
---

# Banned-Word System Prompt

## Purpose

Convert handoff-provided banned-token files into a deterministic system-prompt fragment.

## Procedure

1. Read `banned_token_path`.
2. Read `universal_voice_bans_path`.
3. If either path is missing or unreadable, halt with `BANNED_WORD_LIST_NOT_FOUND`.
4. Union and sort tokens.
5. Emit the fragment used by the provider call.

## Output

Return the sorted token list and system-prompt fragment.
