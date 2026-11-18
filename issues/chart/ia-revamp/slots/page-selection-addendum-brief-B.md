# Brief: page-selection addendum, slot B

You are slot B on chart `ia-revamp`. This follows your notes at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/page-selection-B.md`.

New operator words (verbatim, 2026-11-15):
- On A's claim that local results "move a lot between runs": "please double check this claim, this can't be true. It's probably something else. Check with consultants as well. The local SEO pages don't move that drastically hour to hour unless it's a couple of spots move, etc or if there's a big algo update going on."
- "Yes, But the mice and rodents is just an example. We're trying to extrapolate this into a rule. Do you understand that? Don't get bogged down into details about the specific case that we are testing it on."
- "Yeah, and this can generally be like three pages that are the same across the two search results. And the higher they are to the top, the better the evidence. Something like that."
- "This is not a rule. You can debate this and even do research together with the consultants on what constitutes a SERP that is best served by one page. I mean two SERPs."

New data: the section "Correction after the brief" and the P24 line at the end of `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/page-selection-measurements.md`. P22 is void, so any part of your notes that rests on P22 counts must be re-argued. Raw answers: P22 `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457/scratchpad/bi-proof/serp-city/out/`, P23 `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457/scratchpad/bi-proof/serp-resolve/out/`, P24 `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457/scratchpad/bi-proof/serp-city2/out/` (DataForSEO JSON; organic items carry `url`, `breadcrumb`, `title`, `rank_group`; `result[0].datetime` and `check_url` give time and the searched Google URL).

Tasks (rule level, not the test case):
1. Check A's diagnosis from the raw files: was P22 a bad response, real ranking movement, or something else? One short paragraph with the evidence.
2. Research what makes two SERPs best served by one page, practitioners first (named people or teams with a track record, then tool documentation, then studies). Cover what the evidence says about: how many shared results, whether position should weight the evidence, how to treat directories, social posts and aggregators that show up for every local query, whether the local pack counts, how many results to compare, and what to do when a low-volume phrase returns a generic answer. Say how the same test applies to geo pages and location-service pages. Name the conditions that flip the advice.
3. Say how the measurement can be shown to be trustworthy before the rule rests on it, for example comparing an answer with its `check_url` in a real browser, or repeat runs. Name the smallest check.
4. State your revised pick for Q1 to Q3 only where it changes, with the existing framework pattern each technical part reuses (path plus section or function). Operator instructions in force (verbatim): "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." / "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns."

Make no paid API calls. Never open any env file other than `.env.example`. Keep it under 900 words. Tag each source with tier, URL and date.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once this session. Changed or compacted content stays readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/page-selection-addendum-B.md`.
2. Then run: `hc send t1tm "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/page-selection-addendum-B.md"`
