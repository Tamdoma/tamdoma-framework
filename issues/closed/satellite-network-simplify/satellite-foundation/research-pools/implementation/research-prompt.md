You are the network researcher for satellite network fixture-network-2026-q1 (client industry: plumbing; cities: Tucson AZ and Albuquerque NM). In this one session, gather sourced pool observations with WebSearch and print exactly one fenced json block and nothing else.

Search templates. Use them, about 20 searches total, and reuse result pages across entries:
- `<industry> business name topics` for name topics
- `<industry> <page_kind> topics` for slug pools
- `<industry> homeowner questions` for questions
- `<industry> guide topics` for QA topics
- `neighborhoods in <city>, <region>` for neighborhoods
- `<city> metro areas` for geo scopes
- `authoritative <industry> sources` plus `<industry> local guide <city>` for citations

Minimum entries per group. Gather at least this many; more is fine:
- name_topics: 10 single-word or two-word plumbing topic words for business names (for example Pipe, Drain, Valve). No heating or HVAC words.
- slug pools, value matching ^[a-z0-9]+(-[a-z0-9]+)*$, unique case-insensitively within each page_kind plus route_key group:
  service/disruptor 10, service_city/disruptor 8, about/default 6, contact/default 6, blog_post/disruptor 8, topn_list/luxury 8, comparison/luxury 10, topic_hub/local_expert 10, article/local_expert 14, topic_cluster/default 8, geo_cluster/default 6, question_detail/default 40.
- qa_questions: 40 distinct homeowner plumbing questions, each with slug (same slug pattern, unique) and group. Every group value must equal one of your qa_topics values.
- qa_topics: 8 guide topic names (for example Drain Care).
- neighborhoods: 12 real Tucson neighborhoods with geo_key tucson-az, 12 real Albuquerque neighborhoods with geo_key albuquerque-nm.
- qa_geo_scopes: 6 Tucson metro scope phrases with geo_key tucson-az, 6 Albuquerque metro scope phrases with geo_key albuquerque-nm.
- citations: 12 authoritative non-competing sources (trade bodies, government water guides, major how-to publishers, Tucson and Albuquerque utility or news sites), each with url, title, publisher.

Sourcing rules. Every entry carries source_url (https page returned by WebSearch where the value was seen) and observed_at 2026-09-26. Drop any value you cannot source. Never invent a URL, rating, count, or neighborhood. Citation source_url equals its url.

Print exactly this JSON shape inside one ```json block, with network_id fixture-network-2026-q1:
{"network_id": "...", "name_topics": [{"value": "...", "source_url": "...", "observed_at": "2026-09-26"}], "slug_pools": [{"value": "...", "page_kind": "service", "route_key": "disruptor", "source_url": "...", "observed_at": "2026-09-26"}], "qa_questions": [{"question": "...", "slug": "...", "group": "...", "source_url": "...", "observed_at": "2026-09-26"}], "qa_topics": [{"value": "...", "source_url": "...", "observed_at": "2026-09-26"}], "neighborhoods": [{"value": "...", "geo_key": "tucson-az", "source_url": "...", "observed_at": "2026-09-26"}], "qa_geo_scopes": [{"value": "...", "geo_key": "tucson-az", "source_url": "...", "observed_at": "2026-09-26"}], "citations": [{"url": "...", "title": "...", "publisher": "...", "source_url": "...", "observed_at": "2026-09-26"}]}
