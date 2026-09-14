---
name: per-site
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

# Per-Site Phase

## Purpose

Run the full weave for one active site.

## Procedure

1. Execute `validation/preflight`.
2. Build persona and banned-word prompt fragments. Derive a `proper_noun_allowlist[]` from `persona_path` for approved provider names, aliases, credentials, and affiliations; keep it with each page generation context.
3. Iterate sitemap pages in source order.
4. Generate the page body through the matching canonical page_kind target. In-scope page kinds must use only names, credentials, and affiliations present in `proper_noun_allowlist[]`.
5. Run banned-word paragraph scanning and deterministic rerolls.
6. Inject the client link, then inject dilutor links.
7. Wrap body Markdown with deterministic YAML front matter.
8. Write `pages/<slug>.md`, update manifest state, and continue.
9. Write `weave-manifest.json`, `refusals.json`, and `refusals-explained.md`.
10. Execute `validation/post-weave`.

## Halt

On any halt code, finalize manifest, refusals, and halt log before invoking the narrow halt handler for the active site's `04-content/`.
