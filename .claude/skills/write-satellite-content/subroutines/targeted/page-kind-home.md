# Page Kind: home

## LLM Template

Use `persona_prompt_fragment` as the voice contract and `banned_word_prompt_fragment` as a hard lexical ban. Read `page_kind_anatomy.home` before writing and keep the body within `target_word_count_band`.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.home.required_sections`: `hero`, `services-summary`, `about-snippet`, `cta`, `footer`
- `page_kind_anatomy.home.optional_sections`: `local-proof`
- `body_link_host`: `about-snippet`
- `dilutor_placeholder_count`: use the requested count inside the anatomy range
- `target_word_count_band`
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations from `persona_path`

Write Markdown body only. Do not emit YAML front matter. Use this section order:

1. `hero`: one specific local opening tied to the persona.
2. `services-summary`: summarize the core service set without inflated claims.
3. `about-snippet`: include one natural editorial paragraph. Use named people only when present in `proper_noun_allowlist[]`. Emit `[[BODY_LINK_HOST]]` inside that paragraph only when the planned anchor fits the topic.
4. Optional `local-proof`: use only supplied geography or persona evidence.
5. `cta`: direct but modest next step.
6. `footer`: short footer-ready line; do not place client links here.

Place exactly `dilutor_placeholder_count` tokens as `[[DILUTOR_PLACEHOLDER_1]]`, `[[DILUTOR_PLACEHOLDER_2]]`, and so on in editorial sections, not in YAML or code fences.

## Validation

- Required sections exist in order.
- Sentinel count is 0 or 1.
- Dilutor placeholder count stays inside `page_kind_anatomy.home.dilutor_placeholder_count_range`.
