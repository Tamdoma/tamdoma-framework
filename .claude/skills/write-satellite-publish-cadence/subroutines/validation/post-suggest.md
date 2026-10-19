# Post Suggest

Self-check the assembled proposal against `data/drip-proposal.schema.json` before the write. The engine refuses a bad file as `PROPOSAL_INVALID` and writes nothing, so this is the last cheap place to catch it.

- Run header carries `network_id`, `generated_at`, `producer{skill, skill_version, model_used}`, and `input_binding{config_hash, ledger_updated_at}`.
- `sites[]` covers every engine-processed site exactly once, with `output_mode` `full` or `typed_empty` matching the context classification, and `persona_id` plus `persona_schema_version` matching disk.
- `typed_empty` entries carry `paused_reason` or `halt_evidence` and empty class arrays.
- Every URL-bearing entry carries `source_url` and `rationale` or `authority_rationale`.
- Each `new_article.dilutor_fit` count falls within the context's network-level `dilutor_count_range.min` and `.max`, inclusive. Each `dilutor_refresh.candidates` list carries at least one entry.
- No sibling domain, no banned domain, no self-target, no self-replacement.
- Each class count is at or below its configured maximum.

Hard-fail before the write. Under-production is valid.
