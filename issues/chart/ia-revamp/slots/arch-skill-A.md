# Page architecture, representative keyword, competition-data skill: slot A, 2026-11-15

## Q1. Representative keyword
1. Candidates per service: the service name from the business records and its GBP category label, plus close variants Google Ads reports for that seed in the office area. Today's commands (`integrations/dataforseo/commands/`: business-info, content-parsing, doctor, locations, serp) have no keyword-ideas call; the new thin `search-volume` command takes a fixed list, so candidates come from records + the model's variants, capped (E10 cap ~25 per office).
2. Pick: the highest Ads volume in the office area among candidates whose located searches share competitors (E9 test decides "same service"). P17: bare terms carry the volume in Buffalo (bed bug exterminator 390, rodent control 260); "<service> buffalo ny" is 10-30 or null. So the target phrase is the bare highest-volume variant; the city goes in title and H1 on single-location sites (Local Search Forum and Whitespark threads; Search Engine Land local landing page guide).
3. Browser overlap search: the operator asked for the service+city search. Open point for the E3 test: run each phrase bare and with "<city> <state>" from the uule location and see whether bare located searches return local organics in a real browser (P18 non-local bare results were poisoned DataForSEO answers, never checked in a browser).
4. Ads nulls: null is "not reported", never zero (P17 limits). A null service keeps its page (E7).

## Q2. Single location
5. Navigation service pages are the city service pages: one page per service, target the bare phrase, city in title/H1. No separate SERVICE-LOCATION page for the office city: it would compete with the nav page for the same phrase (existing Keyword Duplicate Check would refuse two rows with one phrase). Town pages and town+service pages only per E12/E13.

## Q3. Multi-location
6. Offices in different cities: nav service pages stay bare (no city) and act as the hub for that service; each office's location page is its GBP landing page with the service topics as locks (page-plan 2a). Location-service pages per office only where E13 passes (volume + results distinct from the office's location page). Search Engine Land (multi-location structure, 2026) and the Moz Q&A consensus: fewest pages, service and location pages support each other.
7. Offices in one metro: one city search space, so one set of service pages; offices differ by location page only; no per-office service pages (they would share one SERP).
8. Rule that covers both: a phrase+location pair is owned by one page; the duplicate check extended with location keeps that true.

## Q4. Skill
9. Name `arch-discover-competition` (prefix and verb follow `arch-discover-providers`, a research skill that reads outside sources and freezes observations). `context: fork`, `model: claude-haiku-5-5` (17 skills already pin a non-default model in frontmatter), tools Read, Write, Bash plus the claude-in-chrome tools.
10. Hook: `pretool-personal-browser.ts` denies any call with an agentId; `hook-logger.ts` already parses `agentType`. Allow exactly this skill's agent type.
11. Subroutines: `discovery/build-phrases` (script from records), `discovery/read-serps` (Haiku, fixed JS, one tab, stop on CAPTCHA), `discovery/read-volume` (Bash: `search-volume` command), kits per scope like `arch-create-ia/kit/process-{local,national,ecommerce}.md`.
12. The smart-model step: Haiku must not judge, so competitor marking and the overlap count run in IA (opus) from the saved files: IA's new counting script plus the model's competitor marks. No second smart skill.
13. Dispatch: a blueprint phase before IA, like other discovery skills; the orchestrator dispatches, never does the work. Outputs saved under the business folder research area, frozen with dates, reused on reruns.

## Q5. Risks
14. A skill pinned to Haiku cannot be repaired by itself when Google changes the page; the fixed JS fails loudly (empty list) and halts, never guesses.
15. Hook allowance by agent type must be proven: one real dispatch shows the type string the hook sees.
