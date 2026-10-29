# Design: qa-disjoint-draws

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

1. #462: Reserve question slugs and slugified topic and geo-scope values in the existing draw channel (previewSiteDraws/peerDrawState in site-draws.ts, GenerateInput/buildPages in generate-sitemap.ts), across read-only peers and in config order, the same way page records are reserved. build-pools.ts expectedFiles sums QA need per shared pool file; search-pools-citations.md states the summed need; a pool below the network need halts at the research preflight with need and have, never shrinks or renames. Reason: one channel already feeds plan and preflight; removing reuse removes the fingerprint at its source. Rejected: post-hoc title check or title rewrite (content cannot repair plan-owned titles). Dissent: none.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by. Recorded only: #462 re-plans change QA slugs, which makes #468 matter more once #462 lands; not a code dependency (C).

Ownership here: item 1. Excluded: items 2 (anchor-visible-target), 3 (reader-focused-copy), 4 (copy-repair-limit), 5 (content-prune-replan), 6 (contact-form-profiles).

#### Corrections after leaf review (A, 2026-10-28; slots/leaf-review-B.md, leaf-review-C.md, final-check-B.md, final-check-C.md, final-check-2-B.md, final-check-2-C.md; record slots/final-shape.md)

- Item 1 (C, B): QA identity is `slug` (question_detail), `topic_slug` (topic_cluster), slugify(`geo_scope`) (geo_cluster); appended update pages need no QA exclusion. The preflight also halts when totals suffice but topic groups are too thin after earlier draws, naming site and topic-group need/have; research instructions cover topic-group capacity.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after.
- Group-size-dependent check: tested at real target size with a real-shaped pool (must pass) and with a too-small pool and a too-thin topic mix (must get the preflight refusal), criteria 1, 3 and 4.
- (B,C) Proof setup, not a criterion: the network-plan test pool sizing (writeSizedPools) sizes QA pools for the whole network instead of the largest site, with the reason recorded as an expectation change.
- Smallest real boundary: the existing anatomy, network-plan and provider-discovery suites (test:satellite-anatomy, test:satellite-network-plan, test:provider-discovery) drive generateSitemap, previewSiteDraws and build-pools directly; no new runner. A test reads pool files, never a hand-copied list of their entries.
- No model or outside call.

## Leaf architecture

Owned surfaces: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (GenerateInput gains the QA exclusion input; buildPages filters qaQuestions by slug and qaTopics and qaGeoScopes by slugify(value) before the draw and before assertPoolSize); `.claude/skills/_shared/scripts/site-draws.ts` (peerDrawState collects QA identities from peer sitemap pages of kinds question_detail, topic_cluster, geo_cluster; previewSiteDraws accumulates them in config order and passes them on, beside excludedRecordIds); `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (expectedFiles sums QA need per shared pool path, as page_records already sums); `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`; the network-plan test pool sizing (writeSizedPools).

State changed and its consumers: each local_qa site's available QA pool shrinks by earlier sites' draws. Consumers: buildPages ensureQaJoint and assertPoolSize (QA_TOPIC_POOL_TOO_SMALL, QA_QUESTION_POOL_TOO_SMALL, QA_GEO_SCOPE_POOL_TOO_SMALL), and build-pools.ts draw preflight, which already calls previewSiteDraws and halts POOL_DRAWS_FAILED. Network-plan writes through the same previewSiteDraws.

QA identity on a sitemap page (B, verified A 2026-10-28 in generate-sitemap.ts SitemapPage fields and their validation): question_detail pages by `slug`, topic_cluster pages by `topic_slug`, geo_cluster pages by slugify(`geo_scope`). peerDrawState reads these fields; no new persisted field and no title reconstruction. Update-cycle appended pages need no QA exclusion: new_article ideas are only article or blog_post (ledger.schema.json update_idea, B) and carry `record_id`, already reserved (C).

Group capacity (C): jointSelection keys questions to topics by slugify(group) and halts with a capacity code when no topic combination covers the child need; that halt surfaces through previewSiteDraws in the preflight as POOL_DRAWS_FAILED. Criterion 4 requires its detail to name the site and the topic-group need and have. Open for the plan: the exact wording of that detail.

Exclusions: no post-hoc cross-site title check; titles and slugs are not rewritten; stale 04-content after a re-plan belongs to content-prune-replan.
