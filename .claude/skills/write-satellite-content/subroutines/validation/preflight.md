---
name: preflight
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
  - key: providers_path
    type: path
    description: Path to `00-network/providers.json`.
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

# Preflight Validation

## Purpose

Validate all inputs before prose generation or dry-run reporting.

## Procedure

1. List every missing required input and halt once with `MISSING_INPUT: <list>`.
2. Parse persona, sitemap, link-plan, dilutors, config, providers dossier, and ledger snapshot. An absent `providers_path` file halts `MISSING_INPUT`; a malformed or invariant-breaking dossier halts `PROVIDERS_SCHEMA_INVALID`.
3. Validate page kinds against the live canonical enum.
4. Halt aliases with `PAGE_KIND_ALIAS_REJECTED`.
5. Halt non-empty `cross_links[]` with `CROSS_LINKS_NOT_SUPPORTED_V1`.
6. Compute input hashes.
7. Compare resume hashes per axis and require structured `drift_acceptances` for accepted changes.

## Output

Return parsed artifacts, canonical page order, input hashes, ledger snapshot, and drift acceptance records.
