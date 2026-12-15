# Design: services-directory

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

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

This leaf's reading: proofs take the first form of the proof-order line; each criterion's named kept test gets a step only under the keep rule; recorded runs keep output through `akrogon run-check`; no live or paid call inside the leaf; no new test file unless no kept test reaches the boundary.

Decision items this leaf does not own: see the issue index; item 3 bullet 1 (name refusal) landed on main through one-office-local; item 5 is client records context.

## Leaf architecture

Owned: `.claude/skills/design-create-components/{libraries/canonical-sections/services-directory.md,kit/contracts.md,scripts/verify-local-business-coverage.ts,subroutines/build/component-construction.md,kit/fixtures/local-business-coverage/}`, `.claude/skills/design-create-compositions/kit/contracts.md`, the canonical id lists in `design-create-components/SKILL.md`, `design-create-components/subroutines/analysis/gap-analysis.md` and `docs/llm-context.md`, and one step in `.claude/hooks/tests/extract-template-family-spine.test.ts` if needed (criterion 2).

Consumes from services-section: the `services-grid` row and copy form (group headings, featured line).

Evidence: the walk's `services-directory.md` in the Yale Pest working tree (read only).

Exclusions: EmDash conversion (`generate-emdash-block-map.ts` drops `child-listing` hrefs under a locked text-only carve-out): the component is done for the static build only, and the loss on a converted site is certain (forks/emdash-links.md, Tamdoma/tamdoma-framework#1064).
