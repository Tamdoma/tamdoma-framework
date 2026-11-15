# Brief: topic-stock-contract

## What

The satellite planner can draw each site's topic pages only from records that site owns, when an ownership record is supplied.

- One ownership record, `00-network/pools/topic-ownership.json`, with one row per config site: `{site_id, record_ids, qa_topics, qa_question_slugs}`. It is bound to the config hash and to the hashes of the three stock files (page records, QA topics, QA questions). One schema and one loader library beside `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`, using the existing loader pattern in `.claude/skills/_shared/libraries/artifact-contract.ts` for `TOPIC_OWNERSHIP_MISSING`, `TOPIC_OWNERSHIP_UNREADABLE` and `TOPIC_OWNERSHIP_INVALID`, plus a new stale outcome for the binding, `TOPIC_OWNERSHIP_STALE` (B,D).
- `generateSitemap` takes the site's owned stock through one explicit input. `buildPages` filters page records, QA topics and QA questions to it before the existing `jointSelection`, keeping pool order. Counts and the seeded draw stay. This covers topic hubs and articles, QA topics and questions, top-N lists and comparisons, and nothing else.
- `build-pools.ts` takes a judgments file as a second input beside `--observations` (`--ownership <path>`), freezes it with the candidate pools into `pools/topic-ownership.json`, and runs the existing parity gate over the owned stock. No new preview, freeze or check command.
- Every pool-size and group-capacity refusal of the prospective draw names the site, the page kind, the need and the count on hand in the line the pool build prints.

When no ownership is supplied, plans are drawn exactly as today. Making the record required for not-live plans belongs to theme-owned-research-plan.

## Why

Report Tamdoma/tamdoma-framework#583: on network `dream-spine-aurora-co-2026-11` the knee and hip site drew spine pages, the PRP site drew elbow and back pages, and the spine site drew PRP pages, because the draw has no theme input. This leaf delivers the script side: a recorded per-site stock that the draw respects. The model judgment that writes the record comes in theme-owned-research-plan.

## Done-criteria

1. On a three-site network with three narrow themes and a supplied ownership record, the real pool build (`build-pools.ts --ownership`) and the shared preview called with that ownership give each site only topic hubs, articles, QA topics, QA questions, top-N lists and comparisons from its own owned set, with the seeded counts and no id on two sites. With ownership bypassed (today's draw over the same stock), the same check fails.
2. The same ownership with its id lists reordered, the same seed and the same `--now` gives a byte-identical preview (B,C,D).
3. A supplied ownership with an unknown id, an id on two sites, two QA topics that emit the same slug on two sites, a missing config site, or a binding to other stock is refused by the pool build with `TOPIC_OWNERSHIP_INVALID` or `TOPIC_OWNERSHIP_STALE`, naming the site and the id where the fault has one, and the stale binding otherwise (D), before any file under `pools/` is written. A valid ownership with surplus unowned records and empty lists for kinds a site lacks passes.
4. When a site's owned stock cannot fill its draw, the pool build refuses with `POOL_DRAWS_FAILED` and the printed line names the site, the page kind, the need and the count on hand, for each of `PAGE_RECORD_POOL_TOO_SMALL`, `PAGE_RECORD_GROUP_CAPACITY`, `QA_TOPIC_POOL_TOO_SMALL`, `QA_QUESTION_POOL_TOO_SMALL` and `QA_TOPIC_GROUP_CAPACITY`.
5. Without a supplied ownership record, successful pool builds, shared previews and plans give the same output as before the leaf. Failed draws keep their refusal codes and gain the site, page kind, need and count on hand of criterion 4 (B).
