# Design: walk-batch-mode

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

### Walk batch mode (forks/walk-batch-mode.md)

#### Taken

A's pick, 2026-12-14: b. Every batch handoff batch-lane writes, create, rewrite, fit and repair, takes mode, blueprint and phase from its parent phase handoff; a walk parent is drafted direct, so its children are direct. Decided by the deciding check. Cost: subcommand signatures and the lines in workflow/orchestrator/parallel.md that show them. Rejected: a fails in the Ansonia state; c rests on a false premise; d removes the stale-handoff guard.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

This leaf's reading: proofs take the first form of the proof-order line; each criterion's named kept test gets a step only under the keep rule; recorded runs keep output through `akrogon run-check`; no live or paid call inside the leaf; no new test file unless no kept test reaches the boundary.

Decision items this leaf does not own: see the issue index; item 3 bullet 1 (name refusal) landed on main through one-office-local; item 5 is client records context.

## Leaf architecture

Owned: `.claude/skills/_shared/scripts/{batch-lane.ts,batch-size-fit.ts,repairs-envelope.ts}`, `admin-mini-blueprint/SKILL.md` Walk rules sentence on prep, and every text that prints the subcommands (`workflow/orchestrator/parallel.md`, the skill texts, test callers and fixtures; one grep lists them). A changed text read by a recording under `workflow/scripts/recordings/` follows the re-record rule.

Interface: the `<phase>` argument becomes the parent handoff path (repair already takes `<gate-handoff>`); the plan fixes the exact form. `batchHandoffJson` takes mode, blueprint and phase from that handoff.

Consumers: `validate-phase-sequence.ts` (unchanged: a direct request with no blueprint or phase resolves outside-blueprint in blueprint state, `resolveMissingCanonicalBlueprint` and the skill resolution); `advance-phase.ts --manifest` (a direct batch advances nothing, which the walk runbook's own steps cover); `repairs-envelope.ts` requires a blueprint today (changed by this leaf for a direct parent). Open for the plan: the other readers of a handoff's `phase` or `blueprint` (`hooks/infrastructure/handoff-route.ts`, `walk-receipt.ts`, `verification-gates.ts`, `step-baseline.ts`, `handoff-resolver.ts`, `skills/_shared/scripts/inject-context.ts`) each accept a direct batch handoff.

Exclusions: the hook is not relaxed.
