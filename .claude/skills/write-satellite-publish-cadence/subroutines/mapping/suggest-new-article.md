# Suggest New Article

Generate quarterly new-article topic ideas from persona, site pages, network niche, and prior suggestions. Each emitted idea includes `subject`, `slug` (authored, not derived), `group`, `page_kind` (`blog_post` or `article`), `model_used`, `prompt_template_version`, `persona_id`, and `persona_schema_version`.

`group` comes from the same-site `03-ia/sitemap.json` `topic_hub` groups, sitemap order. `article` requires nonempty `group`; `blog_post` (parent `/`) requires `group` null.

Prompt template: `kit/prompt-templates/new-article.md`.
