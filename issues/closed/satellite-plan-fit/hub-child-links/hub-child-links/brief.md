# Brief: hub-child-links

## What
Briefs for topic_hub and topic_cluster pages carry their children's slugs, titles and URLs from the sitemap's `parent_url_path` relation. Both templates link every child. verify-network adds `hub_child_link_missing` (links kind), comparing body links with the sitemap's children. A hub with no children is valid. An update that adds a child flags its parent hub (A,B).

## Why
Hub briefs carry no child list (`prepare-briefs.ts:834-870`) and verify has no hub check (`verify-network.ts:107-129`), so hubs ship without links to their pages (#294).

## Done-criteria
1. On the plumbing fixture, each hub brief lists exactly its sitemap children.
2. A hub body missing a child link fails naming hub and child. A hub linking every child passes, and a zero-child hub passes.
3. After an update adds a child, the parent hub's existing body fails with that finding, and its repair brief carries the current full child list from the sitemap, derived the same way as prep. The repaired body passes. Both hub kinds are covered.
4. One full replay on the plumbing fixture writes topic_hub and topic_cluster pages that link every child, and verify passes. Recorded with revision, date and capture command.
