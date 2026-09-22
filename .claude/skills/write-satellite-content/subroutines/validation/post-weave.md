---
name: post-weave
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

# Post-Weave Validation

## Purpose

Validate all output artifacts before the site is considered woven.

## Procedure

1. Confirm every sitemap page has `pages/<slug>.md`.
2. Validate every page front matter against `data/page-frontmatter.schema.json`.
3. Run `assertNoSilentlyDroppedClientLinks` to confirm every `client_link` is present in manifest links or in `refusals.json`.
4. Run `assertClientLinkSourceParity` against the serialized `pages/<slug>.md` bytes, requiring the exact injected client-link form for every non-refused page and no remaining body-link sentinel on any page.
5. For each `provider_review`, `topn_list`, and `comparison` page, run `UNSOURCED_NUMBER`, `UNKNOWN_PROPER_NOUN`, and `METHODOLOGY_NOTE_MISSING` on the written `pages/<slug>.md` bytes before the run completes; record each failure as a refusal and fail the run after the manifest and refusals are written.
6. Validate `weave-manifest.json` and `refusals.json` against schemas.
7. Re-render refusals and halt with `REFUSALS_RENDERING_DRIFT` if bytes differ.
8. Confirm banned tokens are absent from emitted page bodies.
9. Confirm placed dilutor URLs are unique against the site-start ledger snapshot.

## Output

Return a validation report or halt with the first contract violation after collecting the relevant evidence.
