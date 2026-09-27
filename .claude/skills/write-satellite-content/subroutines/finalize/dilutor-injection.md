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
---

# Dilutor Injection

## Purpose

Replace dilutor placeholders and record local placed dilutor URLs. Injection is script-backed: `assemble-page.ts` replaces `[[DILUTOR_PLACEHOLDER_<N>]]` tokens with the brief's `dilutors[]` links, never the session.

## Procedure

1. The session emits exactly `dilutors[]` `[[DILUTOR_PLACEHOLDER_<N>]]` tokens in the body; assembly replaces them in order.
2. A count outside the allowed range or mismatching the payload is the finding `dilutor_count_mismatch`; the session fixes the placeholders and reruns.
3. Planned URL collisions against the network ledger snapshot halt pre-injection planning, not assembly: `DILUTOR_URL_COLLISION` stays a dry-run and preflight check.
4. Finalize records the placed dilutor links in the manifest `links[]` entries it derives from evidence and plan files; swap repairs rewrite `replace_url` links to the chosen `dilutor_url` directly in the published body.

## Constraint

Do not mutate the network ledger.
