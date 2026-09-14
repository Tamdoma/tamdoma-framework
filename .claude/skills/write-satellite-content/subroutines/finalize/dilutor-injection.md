---
name: dilutor-injection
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

# Dilutor Injection

## Purpose

Replace dilutor placeholders and record local placed dilutor URLs.

## Procedure

1. Count `[[DILUTOR_PLACEHOLDER_<N>]]` tokens in the page body.
2. Halt with `DILUTOR_COUNT_MISMATCH` when the count falls outside the anatomy range or planned payload.
3. Read the network ledger snapshot supplied at site start.
4. Halt with `DILUTOR_URL_COLLISION` when a planned URL already appears in the ledger.
5. Replace each placeholder with a Markdown link.
6. Record `{ url, page_slug, site_id, iso_timestamp }` in the per-site manifest.

## Constraint

Do not mutate the network ledger.
