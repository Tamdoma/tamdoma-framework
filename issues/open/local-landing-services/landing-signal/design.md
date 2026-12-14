# Design: landing-signal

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

### Landing mark (forks/landing-mark.md)

#### Taken

A's pick under full autopilot, 2026-12-14, not operator words: a. `landing` counts only in the wireframe parse list, the index carries the real class, `readMarks` refuses `landing` outside a local city service read, the office home read keeps `competitor`. Decided by the lock (merge bands stay competitor-only; service pages learn from all page-1 results) and the walk's proven shape. Rejected: b breaks the lock and feeds home-page titles into suggestions; c drops pages the decision says service pages learn from.

### landing_services (forks/landing-services.md)

#### Taken

A's pick, 2026-12-14: a. `landingServices` bands page-1 landing counts with the merge settings, `plan-pages.ts` prints the rows, the IA model lists every landing-band service and any accepted model-band service (reason under Handoff Notes Decisions) on each `gbp_landing_page` entry, `check-page-plan` refuses `LANDING_SERVICES_MISMATCH`. Decided by the decision text (banded like merges) and the existing merge pattern. Rejected: b cannot judge the model band; c hides the model choice from the plan check.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

This leaf's reading: proofs take the first form of the proof-order line; each criterion's named kept test gets a step only under the keep rule; recorded runs keep output through `akrogon run-check`; no live or paid call inside the leaf; no new test file unless no kept test reaches the boundary.

Decision items this leaf does not own: see the issue index; item 3 bullet 1 (name refusal) landed on main through one-office-local; item 5 is client records context.

## Leaf architecture

Owned: `.claude/skills/arch-create-ia/scripts/{ia-plan.ts,plan-pages.ts}`, `SKILL.md` (selection keys, check codes), `kit/contracts.md` (plan entry row), `subroutines/detection/competitors.md`, `subroutines/mapping/local-pages.md`; `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts`.

Interfaces: `MARK_CLASSES` adds `landing`; `readMarks(file, current, kind)`; `landingServices(inputs): {office, service, read, landing, band}[]`; `PLAN_ENTRY_SHAPE.landing_services?: string[]`; problem code `LANDING_SERVICES_MISMATCH`. `StampedEntry` must expose `landing_services` for services-section's carry script.

Consumers of changed state: `readMarks` callers (`readInputs`, `buildParseList`); `title-suggestions.md` on a read with zero competitor marks (Open for the plan: confirm it gives no title there, since more reads become thin).

Exclusions: merge bands, thin rule and title rule unchanged (decision: merge bands stay competitor-only). The services section, its links and component belong to services-section and services-directory.
