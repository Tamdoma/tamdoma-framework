# Design: services-section

## Binding decisions, verbatim

### Seed decision #936 (forks/seed-936.md)

#### Taken

#### Operator decision (Ivan Juras, 2026-11-27)

The Ansonia walk (homepage term "pest control", office Ansonia CT) proved these locally. They are canon. Charting adds nothing of its own.

##### 1. Mobile competition reads
- Every Google read runs as an emulated iPhone 16 (DevTools device mode, set through the skill's own `emulate-mobile.ts` / `mobile-hold.ts` helpers). Resizing the window is not enough.
- The save step refuses a page that is not mobile (`NOT_MOBILE`, page width over 500 or missing). Page-2 results already on page 1 are dropped at save.
- The agent def, SKILL.md, read-google.md and the orchestrator exception name this helper as the one allowed browser-settings change.

##### 2. Local landing and home pages always have a services section
- For local businesses (PLB/SAB), the location page and the plain local home page are a table of contents. They ALWAYS carry a services section linking every service to its service page, or to the location-service page when one exists for that location.
- Group the services by category (from the services record's category headings), but still link each service page individually.
- Landing signal: when page-1 competitors for a local city service read rank their location or home page (mark class `landing`), that service is listed in `landing_services` on the gbp_landing page-plan entry (banded like merges: 3+ landing, 2 model, else keep). Those services render as featured cards (icon, name, one line). The rest render as plain links.
- Links are built by script (`carry-wireframe-briefs.ts`), not written by the agent. The gate `SERVICES_SECTION_MISSING` refuses a local landing/home wireframe without the section. A `services-links` check in `check-writing-pages.ts` confirms every link is in the copy.
- Service pages still learn from all page-1 results, including competitors' home and location pages. The landing signal adds to the location page and takes nothing from the service page.
- New component `comp-section-services-directory` (bound to the `child-listing` shape role): an H3 per group, featured cards in a 1/2/3-column grid, the plain links as pills.

##### 3. Keyword research input
- plan-keywords refuses bad service names (characters DataForSEO rejects such as `(` and `,`, or bold bullets with inline descriptions read as names) before any paid call, naming the line. It never strips them silently.
- A homepage-only walk needs a scope that does not require volume for every offering.

##### 4. Walk friction
- `batch-lane.ts create` must write handoffs a mini-blueprint walk accepts. Today it writes blueprint-mode handoffs with a phase, which the phase-sequence hook blocks during walks.
- The local-area gate requires `locations/<office>/geo-areas.md`, but the office town list sat in `locations/ansonia.md`. Either read it from there or ask for the file at intake, not at finalize.

##### 5. Trust guarantee wording
- When the records disagree on guarantees, the operator chose: "if pests return we come back to assess and re-treat as needed" on protection plans and termite work. No blanket guarantee and no time-limited guarantee unless the client confirms one.

Not in scope: changing merge bands (they stay competitor-only).
Done when: a fresh local walk produces a location/home wireframe with the grouped services section, featured cards for landing services, script-built links that pass the services-links check, and mobile reads saved with no manual handoff edits.


seed decision from Tamdoma/tamdoma-framework#936, taken at import on 2026-11-28, not asked, decided by ivanjuras

### Services section (forks/services-section.md)

#### Taken

A's pick, 2026-12-14: a. `services-grid`; gate `SERVICES_SECTION_MISSING` on local-route stems holding a `gbp_landing_page` or `home` page; carry writes one `section: services-grid` row per service route with `group` and `featured: true`; copy `[name](href)` plain, `[name](href): one line` featured; `services-links` checks same hrefs, same order, a line exactly on featured rows; `comp-section-services-directory` binds `child-listing`, an item with `content` is a card, and the component picks each card's icon from the design system's icon set (no data field). Decided by evidence (the id and its item form already exist) and removing over adding. Rejected: b one more pattern and build mapping; c operator-only table form.

Correction 2026-12-14 (A, leaf-review-1 F19): no icon set exists in the framework (search of skills for an icon library found none). The card icon is one inline service icon defined in the canonical section, the same on every featured card; no icon data field is added. Rejected: a per-service icon field (the decision names no source for it).

### Categories (forks/categories.md)

#### Taken

A's pick, 2026-12-14: a. A service's category is the `## ` heading above its bullet (leading number and trailing parenthesis stripped), carried by the existing parser; no heading means no group and one flat list; ungrouped rows beside grouped ones come last under "More services". Decided by the decision text ("category headings") and one parser for one file. Rejected: b duplicates the parser; c a record format the decision does not name.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

This leaf's reading: proofs take the first form of the proof-order line; each criterion's named kept test gets a step only under the keep rule; recorded runs keep output through `akrogon run-check`; no live or paid call inside the leaf; no new test file unless no kept test reaches the boundary.

Decision items this leaf does not own: see the issue index; item 3 bullet 1 (name refusal) landed on main through one-office-local; item 5 is client records context.

## Leaf architecture

Owned: `.claude/skills/arch-create-wireframe/{scripts/verify-section-traceability.ts,kit/contracts.md,libraries/section-patterns.md,subroutines/finalize/pool-stems.md,subroutines/finalize/section-traceability.md}`; `.claude/skills/write-content/{scripts/carry-wireframe-briefs.ts,kit/contracts.md,subroutines/prep/extract-unit-specs.md}`; `.claude/skills/test-verify/{scripts/check-writing-pages.ts,subroutines/verify/content-writing-coverage.md}`; the offering parser in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (heading on each offering only).

Consumes from landing-signal: `landing_services` on the stamped `gbp_landing_page` entry.

Interfaces: link row `{to_route, href, anchor_text, keyword, section: services-grid, group?, featured?: true}`; check name `services-links`; gate code `SERVICES_SECTION_MISSING`.

Consumers of changed state: the build already parses the `[x](y): desc` item form of `services-grid` (`dev-build-astro/scripts/lib/page-data/derive.ts`); the `child-links` path in the carry script keeps working. This leaf owns the category from the parser to the carry script, including an optional `category` on each `phrases.yaml` service (the phrases service shape in `keyword-research.ts`, written by `buildPhrases`) and any stamp step that carries it to the page plan; the plan picks between that and reading the business folder, never guessing it from `record_paths`. homepage-keyword-route is blocked by this leaf because it writes the same service entries.

Exclusions: the component is services-directory's; EmDash conversion drops `child-listing` hrefs (forks/emdash-links.md), static build only. `keyword-research.ts` is also edited by geo-areas-halt (`officeTowns` only, no logic dependency) and homepage-keyword-route (after this leaf). `arch-research-keywords/SKILL.md` is shared by section; `extract-unit-specs.md` lines that print `batch-lane.ts` belong to walk-batch-mode.
