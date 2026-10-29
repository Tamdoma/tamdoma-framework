# Brief: qa-disjoint-draws

## What

No two local_qa sites in one network share a question_detail, topic_cluster or geo_cluster page: question slugs, topic slugs and slugified geo-scope values drawn by one site, or recorded by a read-only peer, are excluded from every later site's draw, the same way page records already are. The research pool preflight sizes each shared QA pool to the network need and halts with need and have when a pool, or a topic group within it, cannot supply every site's draw.

## Why

Tamdoma/tamdoma-framework#462: generateSitemap reads the frozen QA pools whole for every local_qa site, so sibling sites repeat page titles, H1s, slugs and URLs (54 repeated titles across 4 sites in cvva-pbn-2026-q4). Content repair cannot fix them because titles come from the plan.

## Done-criteria

1. A network with two or more local_qa sites whose QA pools can supply every site's draw plans with no question slug, topic slug or slugified geo-scope value appearing on two sites, including against a read-only peer's recorded sitemap. Shown red on the base.
2. The same geo-scope value present in two different geography pool files (e.g. "Cook County" in two sites' geo pools) is drawn by at most one site.
3. With a QA pool large enough for any single site but smaller than the network need, the research preflight (`build-pools.ts --check`) halts naming the pool, the need and the have, before network-plan runs.
4. (C) With question and topic totals large enough for the network but too few questions left in the remaining topic groups once earlier sites have drawn, the research preflight halts before network-plan, naming the site and the topic-group shortfall with need and have.
5. (B,C) The pool-research instructions state the network need for qa_questions, qa_topics and qa_geo_scopes, including that topic groups must carry enough questions for every local_qa site, and tell research to answer the preflight's printed shortfall.
6. Repeated planning with the same inputs produces the same draws (existing determinism kept).
