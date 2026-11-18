# Brief: page architecture, representative keyword, and the competition-data skill, slot B

You are slot B on chart `ia-revamp`, fork page-selection. Independent notes; you do not see other slots.

## Read
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/page-selection.md` (Carries, Findings, Taken; the last Taken entries hold the operator's newest answers).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/page-plan.md` (Taken) and `forks/locations.md` (open, single vs multi-location).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/combo-merged.md`, `browser-read-merged.md`, `browser-read-measurements.md`.
- Framework source under `/home/ivan/Work/infra/tamdoma/framework/.claude/`: `skills/arch-create-ia/` (SKILL.md, `subroutines/mapping/plb-locations.md` PLB-1..PLB-3 and Keyword Assignment, `kit/process-local.md`, `kit/contracts.md` URL Rule), `skills/meta-create-skill/`, `skills/_template/`, skills that pin `model:` in frontmatter, `hooks/pretool/pretool-personal-browser.ts`, `hooks/infrastructure/hook-logger.ts` (agentType), `integrations/dataforseo/commands/`, `workflow/orchestrator.md` and whatever else you need. Outside sources for practitioner evidence.

## What is decided so far (summary; the fork file is the record)
- Every offered service gets a page by default; two services merge when their located searches share 3+ competitor pages in the top 10 (top weighted), 0-1 separate, 2 the smart model decides, thin results keep the page; numbers in one settings file (E7, E9).
- Only real competitors count; the smart model marks them once per client (E8).
- Town pages only when the town search shows different competitors than the office city; town+service pages only with reported volume and results distinct from the town page; each office searches from its own location (E12-E14).
- Search result lists: a `claude-haiku-5-5` agent reading Google in the operator's Chrome via claude-in-chrome, extract only; the browser hook lets one named agent type through (E1, E5 O1). Automated searching accepted with stop limits (E6). DataForSEO for volume (new thin `search-volume` command), `business-info`, and `content-parsing` for competitor pages in wireframing (E11, E16).
- Today's IA (plb-locations): bare service pages `[service name]` in navigation, location pages `[business type] in [city]`, SERVICE-LOCATION `[service] [city]` only for "important services".

## Operator words (verbatim)
- E10: "we need to find the highest search Volume, but I agree. We need to have the service city search, do some research about this: What's the most representative keyword for every service? Keep in mind, I don't know how the new architecture will look like because up until now we've had main service pages that are in the navigation and they only target the service without the actual area. And then every individual location would have its own location service page. What is the best way to approach this? What did we decide so far? For example, if we have one location business, then it's obviously good to have the pages in the navigation to be location service pages. But if we have multiple locations businesses, how would that look like? Consult with all consultants about this."
- E15: "No, even the browsing session has to be a skill. In fact, what I would do is I would create a skill called something like extract competition data, something similar to that, that is according to the framework rules. And then I would create different subroutines specifically for different website types, etc. And data for SEO would probably be a script or something. Figure it out, but it shouldn't be done by the orchestrator, no way."
- E6: "we need to automate this. This isn't doing anything bad, just automating repeated process that a human would have to do anyways"
- Standing: "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." / "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns." / "Slot D is the most creative model, so put a little bit more weight into its decisions." / URL structure is out of scope ("ignore the URL structure").

## Questions
1. Representative keyword: for each service, how is its target phrase chosen (highest volume among which candidates, where the candidates come from, bare vs "<service> <city>" vs "near me", how Google Ads volume nulls are handled), and which phrase is searched in the browser for the overlap test. Cite practitioner sources.
2. Page architecture, single location: are the navigation service pages the city-targeted pages (one page per service, target "<service> <city>")? What changes from today's PLB rules?
3. Page architecture, multi-location: what are the navigation service pages, what do they target, and how do they relate to each office's location page and location-service pages, without two pages competing for one phrase? Cover offices in different cities and offices in one metro. Cite practitioner sources (e.g. Sterling Sky, Whitespark, BrightLocal, Local Search Forum threads) and Google's doorway policy.
4. The competition-data skill: name, frontmatter (context, model, tools), how it runs Haiku in Chrome under the hook's one-agent-type allowance, subroutines per website type (local, national, e-commerce) and per step (phrases, located search read, competitor marking by the smart model, volume script, saved outputs), which existing scripts/commands it calls, who dispatches it and when (not the orchestrator doing the work itself), where outputs are saved and who reads them (IA's counting script, wireframing). Name the existing framework pattern each part follows, with file paths. Say where the smart-model competitor marking runs if the skill itself runs on Haiku.
5. What could break or invite trouble later in your answers to 2-4, and the smallest check before handoff.

## Rules
- Do not propose bypassing CAPTCHAs or bot detection, including rotating IPs, proxies, VPNs or fingerprint spoofing. Blocked stays blocked.
- Make no paid API calls and no browser calls. Never open any env file other than `.env.example`. Do not read files inside ~/.config/google-chrome.
- Keep it under 900 words. Number your points so they can be cited.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once this session. Changed or compacted content stays readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/arch-skill-B.md`.
2. Then run once: `hc send t1tm "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/arch-skill-B.md"`

## Addendum (operator, verbatim, sent after this brief)
- "you can consult with consultants for stuff I challenged you with. You can always challenge me back." / "but you must have good arguments."
- So: where you think an operator answer (E6, E10, E15 or any Taken line) is wrong, say so under a heading "Challenges", with the argument and its source. No challenge without a concrete reason.
