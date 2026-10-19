# Suggest New Article

Judge new-article ideas from persona, site pages, and recency. Each idea carries `idea_id`, `subject`, `title`, `slug` (authored, never derived from the title), `page_kind` (`article` or `blog_post`), `group`, `topic_tags`, `rationale`, and `dilutor_fit`.

`group` comes from the same-site `03-ia/sitemap.json` `topic_hub` groups in sitemap order: `article` requires a nonempty group, `blog_post` (parent `/`) requires `group: null`.

`dilutor_fit` carries entries of `{url, title, source_url, rationale}` within the context's network-level `dilutor_count_range.min` and `.max`, inclusive. Every `url` must be a citation URL from the loaded context. The engine refuses an out-of-range fit as `CAP_OVERFLOW`. Appended pages take their dilutors from this list, so it is the recorded fit for the new page.

Titles and slugs must not collide with any readable sitemap in ledger order. The engine refuses `TITLE_COLLISION`; it never drops an idea silently.
