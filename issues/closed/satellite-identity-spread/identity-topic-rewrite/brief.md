# Brief: identity-topic-rewrite

## What

All 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` are rewritten at topic level as reader questions and evidence habits that hold for plumbing, a medical spa and family law, and that still differ from each other in reader purpose. Ids, schema, record count and seeded selection are unchanged. Deployed personas are not touched: this leaf consumes deployed-persona-keep's guarantee that updates stage each snapshot-covered site's recorded persona.

## Why

#325: after #284's fix every `topic_focus` and `research_method` still assumes physical work or products (estimates, tool lists, materials, warranties, spec sheets, emissions, workmanship), and `content-prep` copies the record into every brief (`prepare-briefs.ts` `briefJson`). A med spa network got 226 briefs framed around tools and warranties. #284's proof judged one non-trade replay and passed this pool.

## Done-criteria

1. Review of every record against plumbing, medical spa and family law finds each `site_reason`, `topic_focus` and `research_method` usable in all three without inventing products, repairs, materials or paperwork the niche lacks, and finds no two records with the same reader purpose. The implementation report records the same judgment run on the base-commit pool, naming the records that fail it.
2. The same seed and config select the same identity ids as on the base commit, and the record count and schema are unchanged.
3. A persona generated for a medical spa niche carries a rewritten record verbatim into a content-prep brief.
