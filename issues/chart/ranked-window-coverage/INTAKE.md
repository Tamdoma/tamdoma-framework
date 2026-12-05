# Intake: ranked-window-coverage

## Scope

Second chart of the 2026-12-03 door session (Full autopilot), split from the shared opening map in issues/chart/walk-exits/slots/map-merged.md (A's resolution in walk-exits/CHART.md `## Map`). Destination repo: framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1008
- Operator: 2026-12-03 chart-issues door message (switch-on)

## Source: operator 2026-12-03 chart-issues door message

I just pulled a new set of issues. Consolidate all of them and turn them into charts. use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective. Full autopilot mode.

## Source: Tamdoma/tamdoma-framework#1008

# Satellite rank-placement pages after the first in a city get a ranked window that excludes a mid-rank client, so the client link falls into the method paragraph (2 of 3 rank sites)

Source: Tamdoma/tamdoma-framework#1008
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1008

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

Network `maintenancebar-seattle-wa-2026-12` (satellite-network-v2, 10 sites, renderer 1.19.0, release f9f72311).

## Observation
Three review sites (site-3, site-6, site-10) have rank placement on a top-N page in one city order (Seattle). The client is rank 4 of 11 by Google rating. Only site-3's planned page got a window that prints rank 4 (4-8). The site-6 and site-10 planned pages got 7-11, so the client is not in their printed lists, and the branded client link sits in the ranking-method paragraph. Every gate passed. The operator flagged it at the human gate.

## Location
`.claude/skills/_shared/libraries/ranked-window.ts` (`assignRankedWindows`: `fixedCovers` and the single `coverTarget`), called from `write-satellite-content/scripts/prepare-briefs.ts` and `verify-network.ts`. Pinned by `ranked-window.test.ts` ("one covering planned page", "A fixed peer covering the client leaves no cover for planned pages").

## Reproduction
1. Use a network with 3 or more rank-placement review sites that share one city order, with the client at a mid rank (here 4 of 11).
2. Run content-prep. `link-rank-windows.json` gives a covering window to the first planned page only.
Seen once.

## Expected behavior
Not provided. The operator expected every rank-placement page to print the client inside its ranked list.

## Urgency
On this network, 2 of 3 rank links sat in prose. Workaround: a local edit to ranked-window.ts that gives each planned page its own covering window with an unused opening run. Then the two briefs' windows were set by hand and the content-verify repair lane, photo gate, build and review were rerun. The local edit now blocks framework:update.

## Suspected cause
The #558 fix covers the client once per order group. `coverTarget` takes the first planned page, and a fixed peer that already covers the client blocks covers for every planned page. A client at rank 1 has only one distinct covering window. A mid-rank client has several (starts 1-4 here), but the code uses only one.

Related reports: #558, #544

## Agent findings

- Shared map (walk-exits/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md): A, B and C agree on the design. Drop the single `coverTarget` and the `fixedCovers` gate in `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows` (`:76-91`). Every unfixed planned page gets a covering window, with an unused opening first and a repeat when none is left (signpost 2a). Fixed (shipped) windows and the checker's prose branch for stored windows stay (signpost 5a).
- Fact pass 2026-12-03: for one order group with n=11 and client rank 4, the candidate order gives 7-11, 8-11, 9-11 to non-cover pages (`ranked-window.ts:62-70`). The report's "two pages got 7-11" was not reproduced exactly, but the defect class stands: only one planned page is ever covered (`:87-91`). Fixed-window handling differs between callers (`prepare-briefs.ts:846` vs `verify-network.ts:548`). A planned page with a fixed window that misses the client gets no cover (`:89`).
- Carried (walk-exits CHART.md `## Map`): #1008 makes no claim about framework:update overwriting the consumer's local edit without a run (B, R6). `ranked-window.test.ts:45-72` ("one covering planned page", client at rank 1 only) pins the defect as a false expectation.
