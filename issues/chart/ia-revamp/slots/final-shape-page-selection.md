# Proposed final shape: page-selection, 2026-11-15

Every line below is an operator-taken decision (fork forks/page-selection.md, Taken). Check for a concrete defect only: a contradiction between lines, a line that cannot be built inside framework patterns, or a missing piece an implementer would have to guess. "agree" is a full answer.

## Pages
S1. Every service the client offers gets its own page by default; zero or unreported volume never removes a page (E7).
S2. Each service's head term is the highest-volume term in the office area among candidates naming that service (records, GBP category, operator aliases; IA applies the fence, not Haiku); ties and nulls go to the record name; the broad business-type term belongs to the homepage / GBP landing page (E10a).
S3. Two services merge when their located reads share 3+ real-competitor pages in the top 10 (top weighted); 0-1 stay separate; 2 the smart model decides and records why; fewer than 3 competitors on the page is inconclusive and keeps both pages. Numbers live in one settings file with sources. The higher-volume term owns the merged page (E9, E11).
S4. Only real competitors count; directories, marketplaces, Reddit, BBB and national lists are reported but not counted; the smart model marks competitors once per client (E8).
S5. Single location: menu service pages are the city service pages; no second office-city service page; homepage is the GBP landing page (E18).
S6. Multi-location: menu service pages are city-neutral hubs linking to each office's version. Every office keeps its own location page (GBP landing page). Each office city gets one full set of city service pages, volume or not, listing every office in that city; offices in different towns get their own sets. Two services merge only when every city's read agrees (E19).
S7. Town pages (no office there) only when the town read shows different competitors than the office city read; town+service pages only with reported volume and results distinct from the town page; hidden-address offices go to the locations fork (E12, E13).
S8. National: bare solution term and "[solution] for [industry]", country volume, read at the country; list-heavy results send the term to content (E17a). E-commerce: category = product type, product = item + spec, guide = buyer question; category only when its read shows listing pages distinct from its products; read category and guide terms only (E17b).

## Reading Google
S9. A `claude-haiku-5-5` agent reads Google in the operator's Chrome via claude-in-chrome, extract only, one tab, one search at a time, about 25 searches per office at most, saved and reused, stop at the first CAPTCHA or unusual-traffic page with no retry (E1, E6).
S10. Each read: bare head term, place-name `uule` for the office city ("City,State,Country"), `pws=0`, `hl`/`gl`; the reader saves Google's footer location line with each list and the script rejects a list whose place is not the target city (E10b, P29).
S11. The browser hook `pretool-personal-browser.ts` allows exactly the competition skill's agent type; that needs the first agent definition under `.claude/agents/` named in the skill's `agent:` field; orchestrator Browser Access Tier 4 names the exception (E5 O1, E15d).

## Skill and data
S12. New skill `arch-extract-competition-data`, `context: fork`, `model: claude-haiku-5-5`, its own blueprint phase between `info-gathering-research` and `information-architecture`; the orchestrator only dispatches it (E15a).
S13. Routes local / national / e-commerce; per-route phrase subroutine; shared subroutines: volume (new thin DataForSEO `search-volume` command, Bash), located read, save and check, targeted change; location is a field in the phrase file (E15c).
S14. Outputs: fixed files in the architecture output folder, date inside each file; IA's counting script reads them (E15a).
S15. Competitor marking (and page-kind marking for national/e-commerce) runs in `arch-create-ia` as its first step, on the smart model, from the saved reads; a skill pins one model and cannot dispatch another (E15b).
S16. Competitor page content: wireframing's existing research step via DataForSEO `content-parsing`; blocked pages stay blocked (E16).
S17. Profile facts: DataForSEO `business-info` (business-facts fork).

## Proofs before handoff
S18. E3: Haiku runs the fixed brief on 3 phrases, pass 7 of 8 vs saved runs; one real skill dispatch shows the hook's `agentType`; phrase scripts on one fixture per route count searches against the limit; one national and one e-commerce batch confirm output shape.
