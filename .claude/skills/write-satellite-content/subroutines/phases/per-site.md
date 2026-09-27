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
---

# Per-Site Phase

## Purpose

Run the legacy weave for one site through the zero-API loop: scripts do the deterministic work and this session writes bodies and judges anchors. No model calls.

## Procedure

1. Execute `validation/preflight`.
2. Prep once per network, not per site. Read `network_id` from the config at `network_config_path` and run:

```bash
bun .claude/skills/write-satellite-content/scripts/prepare-briefs.ts <network_id>
```

   The script runs the pool smell gate, writes a brief per page under `<site>/04-content/briefs/<slug>.json`, writes the cumulative manifest and batch assignments, and emits the batch handoffs. Prep is deterministic and safe when a sibling site weaves concurrently; a prep halt stops the phase. The batch handoffs it emits can also dispatch `write-satellite-batch` workers — when this session weaves the site itself it performs the units directly.
3. For each sitemap page in source order, read its brief and write the body per its canonical page_kind subroutine — `[[BODY_LINK_HOST]]` when the client link is body-positioned, `[[DILUTOR_PLACEHOLDER_<N>]]` per dilutor, only `proper_noun_allowlist` names, no `banned_tokens` wording. Write the body to `<site>/04-content/bodies/<slug>.body.md` and the evidence draft to `<site>/04-content/evidence/<slug>.json`: `meta_description`, `applied_ideas`, `session_id`, `tool_use_id`, one anchor judgment per link of the assembled body (per `validation/anchor-text-probe`), and the final body's `anchor_judgments_body_sha256`.
4. Assemble each page:

```bash
bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <brief_path> <body_path>
```

   Assembly injects links, writes front matter and final evidence, and reports findings as `ASSEMBLY_FINDING <kind> <slug> paragraph-<N> <detail>`. Rewrite flagged paragraphs or the evidence draft in-session (the banned-token scan's rewrite step) and rerun until `ASSEMBLY_OK`. A genuinely unfixable link placement becomes a refusal entry in the evidence draft per the repair subroutine's refusal rule; assembly then omits the link.
5. Finalize once per network after the site's pages assemble clean:

```bash
bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>
```

   Finalize syncs batch statuses and writes `weave-manifest.json`, `refusals.json` and `refusals-explained.md` for every site with page evidence — the same files this route used to write — through temp files and renames.
6. Execute `validation/post-weave`.

## Halt

On any halt code, record the halt line, then invoke the narrow halt handler for the active site's `04-content/`.
