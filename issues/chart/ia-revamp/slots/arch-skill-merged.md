# Architecture, representative keyword, competition-data skill: merged, 2026-11-15

Sources: slots/arch-skill-{A,B,C,D}.md. Tags name the slots that wrote the line.

## Q1. Representative keyword
- Candidates per service from the records: service name, matched GBP category, operator aliases (A,B,C,D); plus model variants (A,C), old-site H1s and competitor titles (C), accepted customer wording (B).
- Fence: candidates must name the service itself, never something broader ("pest control" for a bed bug page) or another intent (B,C).
- Pick: highest Ads volume of the bare term in the office area (A,C,D). B: highest volume that represents the page's intent. Ties within about 2x (Ads buckets) go to competitor title usage, then the record name (C).
- Null = not reported; all-null keeps the record name, logged (A,B,C,D). "Near me" never a target (B,C,D).
- Browser overlap search: "<head term> <office city> <ST>" from the office (C,D; B keeps the city phrase as the local probe). A: test bare vs city phrase in the E3 run.
- Sources: Hardwick, Ahrefs keyword clustering 2023-10-31 and local keyword research 2021-05-18 (C,D); BrightLocal on "near me" (B); Google Ads historical metrics (B).

## Q2. Single location
- Navigation service pages are the city service pages: one per service, "<head term> <city>" (B,C,D). A: target the bare head term with the city in title/H1 (same page, different keyword cell).
- No separate SERVICE-LOCATION page for the office city; it would compete (A,B,C,D). Homepage stays the GBP landing page (B,C,D; Rule, Sterling Sky 2023-02-13).
- Changes: plb-locations Keyword Assignment and process-local PLB-5 get the "[service] [city]" form; PLB-3's "important services" ask is replaced by E12-E14 (C,D).

## Q3. Multi-location
- One set of navigation service pages per service targeting the bare head term, written as hubs linking to each office (A,B,C,D).
- Each office city has a location page "<business type> <city>" as its GBP landing page (B,C,D).
- Offices in one city share one city page (B,D; Hawkins, Sterling Sky 2025-03-31: "If you create a second Charlotte page, Google likely won't rank it."). C: offices in one metro share one search area; a city-service page is built once, owned by the office in that city. A: one set of service pages in one metro.
- "<service> <city>" is owned by the location-service page when one exists, else by the city's location page (D). Location-service pages only where E13 passes (A,B,C,D).
- Navigation pages are shared, so two services merge only when every city's read says merge (D). Different metros with different head terms: the hub takes the largest area's term, the rest as secondaries (C).
- Doorway policy cited (B,C,D).

## Q4. Skill
- Name `arch-extract-competition-data` (B,C,D); A `arch-discover-competition`.
- Model: Haiku-pinned skill; competitor marking runs in `arch-create-ia` (smart model) as a new first step from the saved reads (A,C,D). B: Opus skill that owns phrases and marking and dispatches one named Haiku Chrome-reader agent. D C2: a skill pins one model; a forked skill cannot invoke `Skill` (`workflow/skill-shape-contract.md`).
- Hook: allow one agent type through `pretool-personal-browser.ts`; needs the first real agent definition under `.claude/agents/` named in the skill's `agent:` field; orchestrator Browser Access Tier 4 names the exception (B,C,D). Proof: one real dispatch shows the hook's `agentType` (A,B,D).
- Dispatch: a blueprint phase after `info-gathering-research`, before `information-architecture` (`workspaces/website/blueprints/local-business-website.md`), like the VOC phase; orchestrator dispatches, does no work (A,B,C,D).
- Subroutines: phrases (script) -> volume (Bash `search-volume`) -> located read (Haiku, one tab, stop on first block) -> save/check outputs (A,C,D); plus `targeted/apply-change`, required for arch- artifact skills (D).
- Website types: `default` route only now, national/e-commerce route added after E17 (D, B local only); one core with scope settings, split only where a step differs (C).
- Outputs: dated folder beside the IA deliverable, read by IA's counting script and by wireframing for `content-parsing` URLs (B,C,D).

## Challenges to operator answers
- E6 (B): Google's spam policy forbids automated queries without permission; prefer a permitted source or human-collected results.
- E9 (B): treat 3+/0-1 as prompts to the model, not fixed merges.
- E10 (C, D C3): "highest volume" means the bare term in the office area, among candidates that name the service itself.
- E13 (C): reported volume on "<service> <city>" almost never passes (P17: 10-30 or null); require it on the bare head term in that office area plus the distinct-results test.
- E15 (C): one core subroutine set plus settings, not copies per website type; (D C2) one skill holds one model, so marking runs in IA.

## Where slots differ
1. Single-location keyword cell: "<head> <city>" (B,C,D) vs bare head with city in title (A).
2. Skill model: Haiku skill + marking in IA (A,C,D) vs Opus skill dispatching a Haiku agent (B).
3. Website-type subroutines: one core (C), default route now (D), per-type (operator).
