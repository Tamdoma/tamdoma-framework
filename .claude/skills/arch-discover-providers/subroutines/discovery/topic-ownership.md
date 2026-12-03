# Topic Ownership

## Purpose

Decide once per network which frozen topic records fit each site's theme, write `<output_path>/topic-ownership-judgments.json`, and build the owned pools with `build-pools.ts --ownership`. Each site then draws its topic hubs, articles, top-N lists, comparisons, QA topics and QA questions only from the records it owns. The judgment of meaning is yours. `scripts/build-pools.ts` checks only function (see Script checks) and owns every halt.

Inputs: `network_config_path` and `output_path` (the network's `00-network` directory).

## Procedure

Run every command from the repo root.

1. Stock freeze. Run the plain build without `--ownership`:

```bash
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts \
  --network-config <network_config_path> \
  --observations <output_path>/pool-observations.json \
  --output-dir <output_path>
```

It writes `pools/` plus `citations.json`, skips the draw gate, and prints `ownership binding: <JSON>`. On a planned network (plan recorded, never deployed) pass `--pages plan` on this command and on step 3: the plain build then writes nothing and prints `append`/`keep` lines plus the binding of the frozen stock with the new observation entries appended. Judge that candidate stock (the frozen pools plus the `append` entries), then replan per the runbook's Rework section. Copy that JSON exactly into the judgments file as `binding`. A halt here surfaces verbatim and follows `finalize/build-pools-file`.

After the stock freeze, run [`discovery/about-titles`](about-titles.md) to completion, then step 2.

2. Judgment. Make one pass over the whole network, never one site at a time. Read every config site's `persona_angle` and `target_keywords` together. These two fields define the site's theme. `working_title` and the domain are context only. Then read the frozen stock: `pools/page-records.json` (`record_id`, `page_kind`, `group`, `title`), `pools/qa-topics.json` and `pools/qa-questions.json`. Assign records by these rules:
   - Read each theme broadly. A site's area is its named subjects plus closely related subjects in the same subject or service family, problem area or audience. A record need not repeat any persona or keyword word. A knee, hip and shoulder site may own elbow, ankle and sports-injury joint pages. A PRP and prolotherapy site may own other regenerative injection pages.
   - Keep a record away from a site only when the record is outside that site's own broad subject area. PRP for the knee is outside a spine site's area, so the spine site never owns it.
   - A record inside more than one site's area goes to exactly one of them, never two. The previous rule comes first: never assign a record to a site whose broad area it is outside, not even to keep a group together. Among the sites whose area holds the record, groups break the tie. A child record (`article`, `comparison`, QA question) goes to a site that owns a section of its group (the `topic_hub`, the `topn_list` or the QA topic), and a section goes with the children it needs. A child counts toward a site's fill only when that site owns a section of its group.
   - The first judgment uses no need figures. On a re-judgment after a top-up (step 4), the gate's shortfall line for a site is that site's need, and an overlap record goes to the short site when it fills that shortfall.
   - The broad reading is not a filler rule. A record outside a site's broad area is never assigned to fill a count. Records no site fits stay unowned.
   - When a site's `persona_angle` and `target_keywords` point at different subjects, neither wins automatically. Judge by both, and report the conflict (site, the two readings, the records it affected) in the execution log for an operator decision.

Write `<output_path>/topic-ownership-judgments.json` matching `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json`:

```json
{
  "_schema_version": "1.0.0",
  "binding": { "config_sha256": "…", "page_records_sha256": "…", "qa_topics_sha256": "…", "qa_questions_sha256": "…" },
  "sites": [
    { "site_id": "site-1", "record_ids": ["…"], "qa_topics": ["…"], "qa_question_slugs": ["…"] }
  ]
}
```

`binding` is the printed binding from step 1. `sites` holds one row per config site. `record_ids` are `record_id` values from `page-records.json`, `qa_topics` are QA topic strings from `qa-topics.json`, and `qa_question_slugs` are question slugs from `qa-questions.json`. A site with no pages of a kind gets an empty list for it. Order does not matter, the build normalizes it.

3. Owned build. Run the step 1 command plus `--ownership <output_path>/topic-ownership-judgments.json`. Exit 0 writes `pools/topic-ownership.json` and the step is done.

4. Top-up. On `HALT: POOL_DRAWS_FAILED` naming a site short in a pair, run one top-up for that (site, pair). The pairs are topic hub with article, top-N list with comparison, and QA topic with question. The halt line names the site, page kind, need and count on hand.
   - Make one top-up pass over that site's broad subject area. It may hold several queries. Gather the pair together: sections plus children that name their group. Search the persona and keyword subjects first, then the related subjects of the broad reading in step 2. Follow the existing source, value, group and probe rules of [`discovery/search-pools-citations`](search-pools-citations.md).
   - Append the new sourced entries to `<output_path>/pool-observations.json` at the end of their arrays. Existing entries and their order stay byte-identical.
   - Rerun step 1 (it prints a new binding), re-judge under step 2 using the shortfall line as that site's need, and rerun step 3.
   - Run at most one top-up per (site, pair). The gate reports the first failure per site, so another site or another pair gets its own top-up when the gate first names it.
   - When the gate names the same (site, pair) again after its top-up (section size, child size or group match), stop. Surface the halt verbatim (site, page kind, need, count on hand) and write nothing else.

5. Other halts from step 3 (`TOPIC_OWNERSHIP_MISSING`, `TOPIC_OWNERSHIP_UNREADABLE`, `TOPIC_OWNERSHIP_STALE`, `TOPIC_OWNERSHIP_INVALID`) surface verbatim. Fix the judgments file only for `INVALID` (the named site and id) or `STALE` (rerun step 1 and copy its binding), then rerun step 3.

## Script checks

The build checks function only: every `site_id` is a config site, there is exactly one row per config site, every id exists in the frozen stock, no id is owned twice, no QA topic is owned twice by its emitted slug either, the binding matches the config and stock, and the draw from each site's own rows fills the counts the config seeds. No script checks meaning. Whether a record fits a theme is decided only by this judgment.

## Output

The printed binding, the judgments file path, the step 3 `wrote` lines, any persona and keyword conflict in the execution log, or the verbatim halt.
