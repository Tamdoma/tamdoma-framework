# Content-Weaver Slots

The slot vocabulary is closed. Every `$ref` marker emitted by this skill must use one of these values character-for-character, and `schema.schema.json` must carry the same enum. The renderer resolves each marker at page-input assembly from the rule below.

| slot | parent property | render rule |
|---|---|---|
| `content-weaver:page_description` | `description` | filled from the page frontmatter `meta_description` |
| `content-weaver:service_description` | `description` | filled from `meta_description` |
| `content-weaver:service_city_description` | `description` | filled from `meta_description` |
| `content-weaver:about_body` | `description` | filled from `meta_description` |
| `content-weaver:contact_body` | `description` | filled from `meta_description` |
| `content-weaver:expert_bio` | `description` | filled from `meta_description` |
| `content-weaver:article_body` | `articleBody` | filled from the page body as plain text |
| `content-weaver:blog_post_body` | `articleBody` | filled from the page body as plain text |
| `content-weaver:answer_body` | `text` | filled from the page body as plain text |
| `content-weaver:topic_hub_articles` | `itemListElement` | filled from the page's sitemap `article` children in sitemap order; an empty member list removes the enclosing node |
| `content-weaver:topic_question_list` | `itemListElement` | filled from the page's sitemap `question_detail` children in sitemap order; an empty member list removes the enclosing node |
| `content-weaver:geo_question_list` | `itemListElement` | filled from the page's sitemap `question_detail` children in sitemap order; an empty member list removes the enclosing node |
| `content-weaver:topn_list_items` | `itemListElement` | filled from the page's own `providers` array order; an empty member list removes the enclosing node |
| `content-weaver:comparison_table` | `itemListElement` | removed at render with the enclosing node |
| `content-weaver:faq_pairs` | `mainEntity` | removed at render with the enclosing node |

Retired slots, named once: aggregate_rating_value, aggregate_rating_count, review_body and question_text left the vocabulary with the renderer slot fill; emitters must not use them.
