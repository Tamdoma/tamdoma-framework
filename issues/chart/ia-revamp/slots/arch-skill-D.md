# Architecture, representative keyword, competition-data skill: slot D

2026-11-15. No paid call, no browser call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`.

## 1. Representative keyword

- 1.1 Each service gets one head term. Candidates come from the records: the service name, its matched GBP category, any alias the operator gave.
- 1.2 The script picks the candidate with the highest volume as a bare term, measured at the office's area. Tools show bare terms country-wide: "the estimates are for the entire country", and Keyword Planner with a location gives "implicit local keywords in your area" (Hardwick, Ahrefs, 2021-05-18).
- 1.3 Do not pick by "<service> <city>" volume. Those numbers are small and often null (my reading, unsourced).
- 1.4 Null means no evidence, not zero. On null or a tie the records' service name stays.
- 1.5 "near me" is never a target. Its results depend on where the searcher stands (my reasoning).
- 1.6 The browser searches "<head term> <city>" for the overlap test. So volume runs before the browser read.

## 2. Single location

- 2.1 Yes. Navigation service pages target "<head term> <city>". The homepage targets "<business type> <city>" and is the GBP landing page: "For local businesses with one location, your GBP landing page may be the homepage." (Rule, Sterling Sky, 2023-02-13).
- 2.2 Changes to `R/skills/arch-create-ia/subroutines/mapping/plb-locations.md`, Keyword Assignment, and `kit/process-local.md`, PLB-5: the service formula becomes `[service] [city]`. SERVICE-LOCATION pages for the office city stop existing, because the service page owns that phrase. PLB-3 "competitive markets" is replaced by E12-E14.

## 3. Multi-location

- 3.1 Count distinct office cities, not offices. Offices in one city share one city page: "add the second location to your existing location page", "If you create a second Charlotte page, Google likely won't rank it." (Hawkins, Sterling Sky, 2025-03-31). All offices in one city means the single-location shape (2.1).
- 3.2 Different cities: navigation service pages stay one per service and target the bare head term. Each city gets a location page targeting "<business type> <city>", the GBP landing page: "you will need a dedicated city page or a city-specific service page for each GBP location" (Rule, same source).
- 3.3 One owner per phrase. "<service> <city>" belongs to the location-service page when one exists, otherwise to the city's location page, which lists services and links to the navigation pages. The existing `KEYWORD_DUPLICATE` check enforces it.
- 3.4 Location-service pages are off by default and pass the E14 test per city. Google's doorway policy names pages aimed at cities that funnel users to one page (spam policies, Doorway abuse, summarised). Ahrefs: "there's usually no need to repeat the entire process above for each location."
- 3.5 Navigation pages are shared, so two services merge only when every city's read says merge.

## 4. The skill

- 4.1 Name `arch-extract-competition-data`, workspace architecture.
- 4.2 Frontmatter: `context: fork`, `model: claude-haiku-5-5`, tools Read, Write, Bash plus the claude-in-chrome tools, `argument-kind: handoff`. Shape copied from `R/skills/write-research-voc/SKILL.md`.
- 4.3 Dispatch: one new blueprint phase after `info-gathering-research` and before `information-architecture` (`R/workspaces/website/blueprints/local-business-website.md`). The orchestrator dispatches it like the VOC phase.
- 4.4 Routes: `default` only, as in `arch-create-ia`. National and e-commerce add a route and a `phrases/` subroutine after E17.
- 4.5 Subroutines, two segments each (`R/workflow/skill-shape-contract.md`):
  1. `phrases/local`: script builds candidates and city phrases from the records.
  2. `volume/search-volume`: one Bash call, `bun run integration dataforseo search-volume --input ... --out ... --max-cost ...`, then the script picks head terms. Pattern: `R/skills/dev-build-astro/subroutines/prep/forms-provision.md`.
  3. `serp/read-located`: Haiku reads each phrase in Chrome, one tab, in order, and saves raw lists. First block stops the run.
  4. `finalize/save-outputs`: script checks every phrase has a list or a recorded stop.
  5. `targeted/apply-change`, required for `arch-` artifact skills.
- 4.6 Outputs go to the architecture output folder beside the IA plan, as `_section-research.yaml` sits in the wireframe folder. The business write gate is not involved.
- 4.7 Competitor marking runs in IA, which is already on the smart model. New first subroutine `detection/competitors` writes the marks file. IA's counting script and wireframing read it.

## Challenges

- C1 (E5 O1): the hook has no agent-type allowance today. It denies every call with an agent id (`R/hooks/pretool/pretool-personal-browser.ts`). `R/agents/` holds only a template. The allowance therefore needs the first real agent definition, named in the skill's `agent:` field, and `R/workflow/orchestrator.md` Browser Access, Tier 4, must name the exception.
- C2 (E15): one skill cannot hold both models. The model is pinned per skill, and "a forked skill cannot invoke `Skill`" (`skill-shape-contract.md`, leaf-executor rule). Hence 4.7.
- C3 (E10): "highest volume" should mean the bare term at the office's area, not the service-city phrase (1.2, 1.3).

## 5. Risks and smallest checks

- 5.1 Unknown: whether a forked skill's `agent_type` equals its `agent:` value. Check: run the E3 three-phrase test as the forked skill and read `agentType` in the hook log.
- 5.2 This is the first Haiku pin and the first claude-in-chrome skill. Run `bun run hooks:verify` after adding it.
- 5.3 An office with a hidden address has no city (Sanborn). It falls to the open locations fork.
- 5.4 Free check: run the phrase script on the fixture as is and with all offices set to one city. Confirm the two page shapes and zero duplicate phrase owners.

## Sources

- https://ahrefs.com/blog/local-keyword-research/
- https://www.sterlingsky.ca/google-business-profile-landing-pages/
- https://www.sterlingsky.ca/expand-in-a-large-city-without-hurting-seo/
- https://developers.google.com/search/docs/essentials/spam-policies
