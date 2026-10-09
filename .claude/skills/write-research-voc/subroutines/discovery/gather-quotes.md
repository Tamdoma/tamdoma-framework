# Gather Quotes

## Purpose

Gather verbatim customer quotes for the current scope and write them as a draft research file next to the execution log. This subroutine gathers evidence only. It does not save to the business folder.

## Procedure

1. Take the current scope (`offer`, `audience`, `market`, `sources`) from the skill Process step 2.
2. Search each source type in the scope:
   - client reviews
   - competitor reviews, especially mixed ones, for unmet needs and switching triggers
   - forums, Reddit and niche communities
   - Q&A and People-Also-Ask
   - market listings
   Local-only sources (local business listings and their reviews, neighborhood and city communities) apply only when the market is a place.
3. For outside reads, follow the orchestrator Browser Access rules (`.claude/workflow/orchestrator.md` Browser Access) and `_shared/subroutines/connectors/browser-automation.md` for pages that need a browser.
4. Record every source tried as a `sources_tried` row: `source`, `url`, `result` (`found`, `none` or `blocked`) and a `reason`.
5. For each usable quote, record one entry: `quote` copied word for word, the https `source_url` it came from, `context` (who said it, where, about what), `retrieved` date, `source_tag` (`client`, `competitor` or `market`) and `bucket` (`pains`, `desired_outcomes`, `tried_before`, `triggers` or `objections`).
6. Never paraphrase, merge or infer a quote. A competitor or market quote keeps its tag and never stands for the client's own outcomes.
7. Write the draft in the voc-mining "Research file format" to `voc-research-draft.md` in the directory of `outputs.log_path`, with `built` set to today and `route: default`. When nothing usable was found, write empty `entries` with every source tried and its reason.

## Output

Return the draft path, the number of entries per `source_tag` and `bucket`, and the sources tried with their results.
