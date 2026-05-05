# Content-Weaver Slots

The slot vocabulary is closed. Every `$ref` marker emitted by this skill must use one of these values character-for-character, and `schema.schema.json` must carry the same enum.

- `content-weaver:page_description` - page-level summary text.
- `content-weaver:service_description` - service page body summary.
- `content-weaver:service_city_description` - localized service-city body summary.
- `content-weaver:about_body` - about page body content.
- `content-weaver:contact_body` - contact page body content.
- `content-weaver:article_body` - informational article body content.
- `content-weaver:blog_post_body` - fake-business blog post body content.
- `content-weaver:faq_pairs` - page FAQ question and answer pairs.
- `content-weaver:aggregate_rating_value` - aggregate rating value.
- `content-weaver:aggregate_rating_count` - aggregate rating count.
- `content-weaver:topn_list_items` - ranked provider list items.
- `content-weaver:comparison_table` - comparison table rows.
- `content-weaver:topic_hub_articles` - topic hub article list.
- `content-weaver:review_body` - provider review body content.
- `content-weaver:review_rating_value` - provider review rating value.
