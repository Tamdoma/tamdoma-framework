# Page architecture and the competition-data skill: slot C

## Q1. Representative keyword

1. Candidates per service per office area, about 6: record name, GBP service and category names, old-site H1s, competitor titles from the previous read, smart-model variants (plural, exterminator/control/removal). The smart model writes them into the job file. None may name something broader than the service (point 15).
2. Representative = highest-volume **bare** candidate in the office area (one `search-volume` task per area, P17), the cluster-head method: one head term per page by demand (Hardwick, Ahrefs, 2023-10-31, ahrefs.com/blog/keyword-clustering; Keyword Insights docs, read 2026-11-15). Ads numbers are buckets: a lead under about 2x is a tie, broken by competitor title usage, then the record name. Null means not reported; all-null keeps the record name, reason logged.
3. The browser searches "<representative> <office city> <ST>" from the office, because bare phrases do not localize organic results (P18-P20). "Near me" is read only for demand sizing; no page targets the literal words.

## Q2. Single location

4. Yes: the navigation service pages **are** the location-service pages, one per service, target "<representative> <office city>". A separate bare page would compete for the same intent. Practitioners agree: "a service page for each major service with a keyword focus like 'service in location'" (Rule, Sterling Sky, 2024-01-09, sterlingsky.ca/how-to-create-unique-and-helpful-service-area-pages-for-local-businesses); dedicated service pages and geographic keyword relevance are Whitespark's local organic factors 1 and 2 (2026, read 2026-11-15).
5. Changes: `plb-locations.md` Keyword Assignment gives single-location service pages the "[service] [city]" form; PLB-3's Ask is deleted; extra town pages come only from the E12 test. Template type stays SERVICE, since page-plan role `core_service_page` carries the meaning. Homepage stays the GBP landing page.

## Q3. Multi-location

6. One set of navigation service pages targeting the **bare** representative, written as hubs: the service, proof, links into each office's pages. They own bare and "near me" intent. Each office keeps its GBP landing page ("[business type] in [city]"). Location-service pages exist only where E13's evidence passes, target "<service> <that city>", and link up to the office page and the hub. Three distinct target strings, enforced by the existing keyword duplicate check.
7. Offices in one metro (Buffalo, Niagara Falls, Sanborn) share one area for volume, representative and overlap; each keeps its landing page, and a city-service page is built once, owned by the office in that city. Separate metros get separate reads; differing representatives make the hub target the largest area's phrase, the rest " / " secondaries in its keyword cell.
8. Not everywhere-combos: Sterling Sky warns city-service pages can cannibalize and are not needed for every city (Findings); the Local Search Forum advises comprehensive city pages for important cities only, found by internal links (ElizabethRule, 2024-04-08, localsearchforum.com/threads/61322); Google's doorway policy names pages "targeted at specific regions or cities that funnel users to one page" (spam policies, read 2026-11-15). The E13 gate keeps this out of doorway shape.

## Q4. The skill

9. `arch-extract-competition-data`, from `.claude/skills/_template/` via `meta-create-skill`. Frontmatter as in `arch-create-ia/SKILL.md`: `context: fork`, `model: claude-haiku-5-5`, `effort: low`, `argument-kind: handoff`, `agent: competition-extractor`, `allowed-tools` limited to Read, Write, Bash and the claude-in-chrome MCP tools.
10. Hook: `pretool-personal-browser.ts` allows exactly that agent type (payload already parses it: `hook-logger.ts`, `hookStdinData`), backed by one agent definition from `.claude/agents/_template/agent.md`. All other subagents stay denied (E5 O1).
11. Subroutines, one core: `phrases/build-job` (script; calls `bun run integration dataforseo search-volume` per area), `read/located-search` (Haiku Chrome read, fixed JS, raw JSON), `output/save-reads` (dated files, execution log). Scope differences (phrase form, office lists) live in handoff inputs plus the E9 settings file (point 17). The blueprint dispatches by handoff before IA; the orchestrator reads nothing itself (E15). Outputs sit in a dated competition folder beside the IA deliverable, read by IA's counting script (pattern `check-keyword-duplicates.ts`) and by wireframing for `content-parsing` URLs (E16).
12. **Competitor marking runs in `arch-create-ia`** (smart-model pinned), first mapping step, once per client. A Haiku-pinned skill cannot host the smart step; marks are written beside the reads for wireframing.

## Q5. Breaks and smallest check

13. The bare hub can collide by intent if its copy repeats city claims. Guard: city-neutral hub copy as a `plb-locations.md` contract line. Single-location city pages under-serve surrounding towns until the E12 test runs.
14. Smallest check: full chain once on Buffalo (3 offices, one metro) and once on a synthetic two-metro case; script-verifies one representative per service, no phrase with two owners, the E3 3-phrase browser bar, and IA completing from saved files with Chrome closed.

## Challenges

15. **E10 needs a specificity fence before volume.** Unfenced, "pest control" out-volumes "bed bug exterminator", the service page drifts onto the location page's phrase, and the site cannibalizes itself (the acne example in the Sterling Sky piece). Candidates must name the service itself; volume chooses only among those.
16. **E13's reported-volume requirement will almost never pass.** P17 measured "<service> buffalo ny" at 10-30 or null for head services in a real metro; requiring reported volume on the city phrase quietly deletes the page type being tested. Require it on the **bare representative in that office area**, plus the distinct-SERP test.
17. **E15's per-website-type subroutines should be one core plus settings.** Locate, search, extract and save do not change by scope; phrase form does. Three copies are three places for the next Google layout change to rot, and E17 (national/e-commerce reuse) is unanswered, so two copies would be speculative. Split subroutines only where a step genuinely differs.
