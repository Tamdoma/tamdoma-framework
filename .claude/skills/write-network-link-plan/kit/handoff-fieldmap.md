# Handoff Fieldmap

Verified on 2026-05-05.

| Expected field | Actual generator/template field | Status |
|---|---|---|
| `name` | `name` | MATCH |
| `description` | `description` | MATCH |
| `model` | frontmatter `model` | MATCH |
| `tools` | frontmatter `tools` / `allowed-tools` | MATCH |
| `output_type` | `output-type` | MATCH |
| `workspace` | `workspace` | MATCH |
| `context` | `context` | MATCH |
| `disable_model_invocation` | `disable-model-invocation` | MATCH |
| `argument_hint` | `argument-hint` | MATCH |
| `inputs.required` | `inputs.required[].key` | MATCH |
| `inputs.required_in_production_mode` | `inputs.required_in_production_mode[].key` | MATCH |
| `inputs.optional` | `inputs.optional[].key` | MATCH |
| `outputs` | `outputs[].key` | MATCH |
| `partitions` | `## Subroutines` plus `subroutines/<partition>/<name>.md` | MATCH |

Browser-core verified command surface from `~/.codex/skills/browser-core/SKILL.md`:

- self-check: `--self-check`
- navigate: `navigate <target> <url>`
- eval: `eval <target> <expr>`
- network: `network <target>`

Foundation schema post-edit verification:

- `_schema_version`: `0.2.0`
- `link_payload_config.body_link_rate_per_site`: present
- `link_payload_config.body_link_excluded_kinds`: present
- `link_payload_config.qa_client_cta_density`: present for `local_qa`
- `sitemap.site_type`: source of per-site type; optional handoff `site_type` mirrors it; `local_qa` activates exact-count QA CTA planning
- `anchor_distribution.branded|partial_match|naked|exact_match`: present
- `cross_link_mode`: present
- `body_link_target_unsatisfied_policy`: present
- `dilutor_count_range.min|max`: present
- `niche_stopwords_override`: present
- `exact_match_anchor_pool`: present
- `footer_link_rate_per_site`: absent
- `authority_dilutor_count_per_page`: absent
