# Intake: local-landing-services

## Scope

Local landing and home pages carry a script-built grouped services section with a landing signal, competition reads run mobile, keyword input refuses bad names, and a local walk runs with no manual handoff edits (#936, operator decision).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#936
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#936

# Ansonia homepage walk: local landing/home pages have no services section for services Google ranks them for, mobile reads, and walk friction in keywords, batch-lane and geo-areas

Source: Tamdoma/tamdoma-framework#936
URL: https://github.com/Tamdoma/tamdoma-framework/issues/936

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-27)

The Ansonia walk (homepage term "pest control", office Ansonia CT) proved these locally. They are canon. Charting adds nothing of its own.

### 1. Mobile competition reads
- Every Google read runs as an emulated iPhone 16 (DevTools device mode, set through the skill's own `emulate-mobile.ts` / `mobile-hold.ts` helpers). Resizing the window is not enough.
- The save step refuses a page that is not mobile (`NOT_MOBILE`, page width over 500 or missing). Page-2 results already on page 1 are dropped at save.
- The agent def, SKILL.md, read-google.md and the orchestrator exception name this helper as the one allowed browser-settings change.

### 2. Local landing and home pages always have a services section
- For local businesses (PLB/SAB), the location page and the plain local home page are a table of contents. They ALWAYS carry a services section linking every service to its service page, or to the location-service page when one exists for that location.
- Group the services by category (from the services record's category headings), but still link each service page individually.
- Landing signal: when page-1 competitors for a local city service read rank their location or home page (mark class `landing`), that service is listed in `landing_services` on the gbp_landing page-plan entry (banded like merges: 3+ landing, 2 model, else keep). Those services render as featured cards (icon, name, one line). The rest render as plain links.
- Links are built by script (`carry-wireframe-briefs.ts`), not written by the agent. The gate `SERVICES_SECTION_MISSING` refuses a local landing/home wireframe without the section. A `services-links` check in `check-writing-pages.ts` confirms every link is in the copy.
- Service pages still learn from all page-1 results, including competitors' home and location pages. The landing signal adds to the location page and takes nothing from the service page.
- New component `comp-section-services-directory` (bound to the `child-listing` shape role): an H3 per group, featured cards in a 1/2/3-column grid, the plain links as pills.

### 3. Keyword research input
- plan-keywords refuses bad service names (characters DataForSEO rejects such as `(` and `,`, or bold bullets with inline descriptions read as names) before any paid call, naming the line. It never strips them silently.
- A homepage-only walk needs a scope that does not require volume for every offering.

### 4. Walk friction
- `batch-lane.ts create` must write handoffs a mini-blueprint walk accepts. Today it writes blueprint-mode handoffs with a phase, which the phase-sequence hook blocks during walks.
- The local-area gate requires `locations/<office>/geo-areas.md`, but the office town list sat in `locations/ansonia.md`. Either read it from there or ask for the file at intake, not at finalize.

### 5. Trust guarantee wording
- When the records disagree on guarantees, the operator chose: "if pests return we come back to assess and re-treat as needed" on protection plans and termite work. No blanket guarantee and no time-limited guarantee unless the client confirms one.

Not in scope: changing merge bands (they stay competitor-only).
Done when: a fresh local walk produces a location/home wireframe with the grouped services section, featured cards for landing services, script-built links that pass the services-links check, and mobile reads saved with no manual handoff edits.

## Observation

Example SERP: "raccoon removal ansonia" (mobile) shows competitors' general pest control or location pages, not dedicated raccoon pages. On the Ansonia walk, 70 results were marked `landing` across 10 service reads. Nine services were featured (snakes, ants, stinging insects, spiders, crickets, ticks, centipedes, cockroaches, woodchucks). Raccoon stayed plain because dedicated pages win there.

Before the local fix the framework had no signal for this and no rule that the location page lists every service. The client page buried 12 equal service cards at section 4.

Walk friction seen: two keyword halts on services-file formatting (each fixed by a record amend), batch handoffs blocked by phase-sequence (hand-edited to direct mode), finalize `SOURCE_UNRESOLVED` for a missing geo-areas.md, and the finalize r2 log written under `.spec/architecture/logs` instead of the workspace.

## Location

Consumer Tamdoma/yale-pest-control, mini-blueprint walk via admin-mini-blueprint. Local uncommitted framework edits (evidence, not upstream):
- arch-extract-competition-data: `scripts/emulate-mobile.ts`, `scripts/mobile-hold.ts`, `scripts/serp-js.ts`, `scripts/competition-reads.ts`, `scripts/save-page.ts`, `subroutines/search/read-google.md`, `SKILL.md`. Also `.claude/agents/arch-competition-reader/agent.md` and `.claude/workflow/orchestrator.md`.
- arch-create-ia: `scripts/ia-plan.ts` (landing class, `landingServices()`, `LANDING_SERVICES_MISMATCH`), `scripts/plan-pages.ts`, `SKILL.md`, `kit/contracts.md`, `subroutines/detection/competitors.md`, `subroutines/mapping/local-pages.md`.
- arch-create-wireframe: `scripts/wireframe-evidence.ts`, `scripts/verify-section-traceability.ts` (`SERVICES_SECTION_MISSING`), `kit/contracts.md`, `libraries/section-patterns.md`, `subroutines/finalize/pool-stems.md`, `subroutines/finalize/section-traceability.md`.
- arch-research-keywords: `scripts/keyword-research.ts` (`offeringCategories`).
- write-content: `scripts/carry-wireframe-briefs.ts` (`serviceRows`), `kit/contracts.md`, `subroutines/prep/extract-unit-specs.md`.
- design-create-components: `libraries/canonical-sections/services-directory.md`, `kit/contracts.md`, `scripts/verify-local-business-coverage.ts`, local-business-coverage fixtures. design-create-compositions: `kit/contracts.md`.
- test-verify: `scripts/check-writing-pages.ts` (`services-links`).
- Tests: `.claude/hooks/tests/ia-spine.test.ts`, `extract-template-family-spine.test.ts`, `check-writing-pages.test.ts`.

## Reproduction

Run a local walk for a term where competitors' general or location pages rank for a service (e.g. "raccoon removal ansonia" on mobile). Before the local edits: no services section is required on the location/home wireframe, and no landing signal exists. Frequency: every local site.

## Expected behavior

As in the operator decision.

## Urgency

Local SEO gap on every local site: services Google ranks location pages for are not on those pages. Workaround: the local edits listed above, which a framework update will overwrite.

## Suspected cause

Agent view. The IA marks only competitor / non-competitor classes, so a competitor's home or location page ranking for a service read is never used for the location page. The location/home wireframe has no required services section and no script-built links (#711 added opt-in child links via `tree_parent`, not an always-on grouped services list). `batch-lane.ts` writes blueprint-mode handoffs because it was built for blueprint lanes only.
Files read: the local edits listed above, `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/pretool` phase-sequence hook.
Not inspected: upstream versions after release f928c7e88. The local edits were not run on a second site.
Related reports: Tamdoma/tamdoma-framework#711 (closed; opt-in child links, different mechanism), #797 (closed; geo page stems), #710 (closed; geo-areas source per office). Searched with: "landing services section", "mobile emulation reads", "iPhone competition", "batch-lane walk", "plan-keywords characters", "geo-areas.md" (state all, limit 5-8). No covering report found.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md. 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).

## Source: operator door message 2026-12-01 (switch-on)

Reply to A's plan (A1 look at report-owner-sweep and local-landing-services and resume or end each; A2 close the no-owner reports that are already fixed or duplicates with the reason; A3 chart what is left with #953-#956; A4 commit the akrogon chart folder; consultants B t4mt and C t4mv kept), verbatim:

"go, autopilot, full automated mode."

Earlier in the same conversation, verbatim: "We need a pipeline that removes the human from the loop as much as possible. But at the same time, it needs to be elegant and clear without cramming on more unnecessary code. If anything, we should remove redundant code."

## Source: operator, door message 2026-12-05 (semi-autopilot)

"when this is done, let's continue charting everything that I owe you from yesterday and before. This time semi-autopilot mode, I only want to focus on singposts, but make them detailed and precise, so I contribute to the pathway of all forks." and, after the handed list was shown, "ok, conitnue"

## Source: operator door message 2026-12-13 (needs answers, 2026-12-13T08:35:30Z)

n1 - done | n2 - https://tamdoma.ai | n6 - no, make it an option still. We can choose between the two | n3 yes | n4a | n4b | n7 yes |

## Source: operator door message 2026-12-14 (needs answers and continue)

a1 allow in chrome | a2 you do it yourself | a3 I put them all in the .env (both primeindexer and monkeyindexer | o2

ok, go

## Source: operator door message 2026-12-14 (N12 supplied)

allowed debugging in chrome, continue

jsut make sure to use workspace 6 in omarchy in the background

## Source: operator door message 2026-12-14 (watcher)

ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent.
