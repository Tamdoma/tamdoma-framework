# Design: mobile-reads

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

### Mobile reads (forks/mobile-reads.md)

#### Taken

A's pick under full autopilot, 2026-12-14, not operator words. The reader navigates its tab to a google.com marker URL and runs `emulate-mobile.ts --marker <text>`, which starts `mobile-hold.ts` detached: it reads Chrome's `DevToolsActivePort`, opens the browser websocket, requires exactly one page target whose URL holds the marker, attaches flattened, sets iPhone 16 metrics (393x852, dpr 3, mobile), the iPhone user agent and touch, prints `ready <targetId>`, and exits on detach, socket close or a 4 h cap. The page scripts read titles from `#rso a [role=heading]`, the place from the short ` - ` line of `#sfooter` (polled up to 5 s after load), and `w: innerWidth` on script 1; save refuses `NOT_MOBILE` when `w` is missing or over 500 and drops page-2 links already on page 1 (page 2 loads by URL, `start=10`). The agent def, SKILL.md, read-google.md and the orchestrator browser paragraph name the helper as the one allowed browser-settings change and `DevToolsActivePort` as the one profile file read. Decided by the decision text (item 1 names these helpers) and proofs 3-4. Rejected: main-session prep (cannot name the reader's tab), HTTP discovery (empty in toggle mode, proof 3), blepsis or browser-automation (another profile, proofs 1-2), the chrome-cdp skill's script (not in the framework), clicking Next.

Earlier note (2026-11-28, superseded by proof 4): the chart waited on the Allow click to prove the attach.

Proof 5 observed 2026-12-14T17:27Z (N12 supplied): the page scripts read titles, `w` 393 and the footer line on a real iPhone-emulated Google page, pages 1 and 2. The wait on N12 is cleared.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

This leaf's reading: proofs take the first form of the proof-order line; each criterion's named kept test gets a step only under the keep rule; recorded runs keep output through `akrogon run-check`; no live or paid call inside the leaf; no new test file unless no kept test reaches the boundary.

Decision items this leaf does not own: see the issue index; item 3 bullet 1 (name refusal) landed on main through one-office-local; item 5 is client records context.

## Leaf architecture

Owned: `.claude/skills/arch-extract-competition-data/scripts/{emulate-mobile.ts,mobile-hold.ts,serp-js.ts,competition-reads.ts,save-page.ts}`, `subroutines/search/read-google.md`, `SKILL.md`, `.claude/agents/arch-competition-reader/agent.md`, the Browser Access paragraph of `.claude/workflow/orchestrator.md`.

Interfaces: `emulate-mobile.ts --marker <url-text>` prints `mobile: iPhone 16 on <targetId>` or exits 1 with `emulate-mobile: <CODE>: <detail>` (`CDP_UNAVAILABLE`, `TAB_NOT_FOUND`, `CDP_FAILED`). Raw page line shape gains optional numeric `w`; `PageOutcome` gains a desktop outcome; new code `NOT_MOBILE`. The marker is a real google.com page (the user-agent override fails on about:blank, proof 1); the walk used `https://www.google.com/robots.txt#tamdoma-mobile-read`. Every page script becomes an awaited async IIFE because the footer line fills after load.

Evidence of a working build: the Yale Pest working tree at `/home/ivan/Work/personal/Net Reach Consulting/Yale Pest` holds the walk's two helpers and its diff of these files (read only, never edit or run there); its base is an older release, so each piece is checked against main.

Consumers of changed state: `pageOutcome` callers in `save-page.ts`; `parseRaw` and `RAW_SHAPE` in `competition-reads.ts`; replay of committed reads in `ia-spine.test.ts` (the saved-read shape stays unchanged, so fixtures stay valid). `ia-spine.test.ts` runs the js lines through `runPageScript` (a `vm` context answering only `#footcnt`) and builds raw lines with `rawPage`: both change with this leaf (criterion 2).

Exclusions: the reader stays on claude-in-chrome; no hook enforces the exception (instruction text, as the decision asks); no change to the read plan, pauses or CAPTCHA stop.
