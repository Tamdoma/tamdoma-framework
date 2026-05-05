# Handoff Fieldmap

Verified on 2026-05-05 during implementation.

| Expected field | Actual generator/template field | Status |
|---|---|---|
| `name` | `name` | MATCH |
| `description` | `description` | MATCH |
| `model` | frontmatter `model` | MATCH |
| `tools` | frontmatter `tools` and `allowed-tools` | MATCH |
| `frontmatter.version` | frontmatter `version` | MATCH |
| `frontmatter._schema_version` | frontmatter `_schema_version` | MATCH |
| `frontmatter.output_type` | frontmatter `output-type` | MATCH |
| `frontmatter.workspace` | frontmatter `workspace` | MATCH |
| `frontmatter.context` | frontmatter `context` | MATCH |
| `frontmatter.disable_model_invocation` | frontmatter `disable-model-invocation` | MATCH |
| `frontmatter.argument_hint` | frontmatter `argument-hint` | MATCH |
| `inputs.required` | `inputs.required[].key` | MATCH |
| `inputs.required_in_production_mode` | `inputs.required_in_production_mode[].key` | MATCH |
| `inputs.optional` | `inputs.optional[].key` | MATCH |
| `outputs` | `outputs[].key` | MATCH |
| `partitions` | `## Subroutines` plus `subroutines/<partition>/<name>.md` | MATCH |

Browser-core command surface:

- self-check: `--self-check`
- navigate: `navigate <target> <url>`
- eval: `eval <target> <expr>`
- network: `network <target>`

Foundation schema field verification after Phase 0a:

- `_schema_version`: `0.2.0`
- `link_payload_config.body_link_rate_per_site`: present
- `link_payload_config.body_link_excluded_kinds`: present
- `anchor_distribution.branded`: present
- `anchor_distribution.partial_match`: present
- `anchor_distribution.naked`: present
- `anchor_distribution.exact_match`: present
- `cross_link_mode`: present
- `body_link_target_unsatisfied_policy`: present
- `dilutor_count_range.min`: present
- `dilutor_count_range.max`: present
- `niche_stopwords_override`: present
- `exact_match_anchor_pool`: present
- `footer_link_rate_per_site`: absent
- `authority_dilutor_count_per_page`: absent
