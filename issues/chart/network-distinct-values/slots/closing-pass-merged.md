# Merged notes: closing-pass

Merged 2026-11-10 by A from slots/closing-pass-A.md and slots/closing-pass-B.md. Tags name the slots that hold a point. A tag cites only a line that slot wrote. A's notes were written after B's were read, so A is not blind on this fork.

Picks: 1a, 2a, 3a, 4a, 5a (A,B).

## Q1. Host

- 1a (A,B). The shared build entry `render-sites.ts` `renderSites`, before rendering and before any build write, beside the existing `assertBodyBindings` refusal. Reason: the blueprint allows direct entry at `network-build`, so only the build boundary cannot be skipped. Cost: a late failure stops the build and the owner's step is re-entered by hand. The inventory is read again at every build.
- The comparison covers the whole network even when a subset of sites is built. Targets choose what is built, not what is compared (A,B).
- Direct build, subset build and `--dev-source` all pass through it and are tested (B, R1).
- The gate sits before `recordPrepassFailure`, the upgrade intent, `ensureNetworkAssignments` and `renderSiteRecorded` (B, R2).
- No reusable "clean" token or cache. Recollect at each build entry (B, R3).
- The design step's network check (`check-site-design.ts --network`) keeps giving feedback inside the design round, on the shared collector, in place of `checkNetworkPackageSentences`. It never claims the network clean (A,B).
- 1b rejected (A,B): skippable by direct build entry. 1c rejected (A,B): a new phase, and the build still needs the refusal.

## Q2. Route to the owner

- 2a (A,B). The refusal names both sites, the text, the writable site, the source file and field, the owner kind and the existing route. A missing required input is a separate input failure. Nothing dispatches automatically.
- One authored field shown on many pages is one finding, with its output places as context (B, R5).
- After a repair the run goes forward through validation, build and review again. Existing body, photo and build hashes catch stale artifacts (B, R6).
- 2b rejected (A,B): a router needs dispatch state across content, placement and design lanes.
- Routes by the runbook's rework table (`satellite-network/runbook.md` :63-:71): copy at `content-review`, photos at `network-photo-gate`, design at `network-homepage-design` (A).

## Q3. Which side

- 3a (A,B). Today every writable carrier of a repeated string gets the finding (`verify-network.ts` `repeatFindings`, `headingRepeatFindings`). Peers, plan-owned and renderer-fixed text never do.
- The report is recomputed before each new repair. One rewrite followed by a clean comparison is enough (B, R7, Q8). A agrees.
- 3b rejected (A,B): config order gives no better claim to the text and changes today's floor.

## Q4. Allowed repeats

- 4a (A,B). Existing marks only, each tied to its own source and field: supplied facts, quotations, bound claims and topic passages, section-root titles. Home display fields carry `claims`. Meta descriptions, alt text and package literals carry no marks today and get no exemption (A,B).
- A mark exempts the exact matched unit only, never a larger sentence that contains it (B, R10). Invalid evidence stays a failure, never an exemption (B, R11).
- 4b rejected (A,B): per-source lists let copy exempt itself.

## Q5. Live site with no update cycle

- 5a (A,B). The repair decision is local to this rule and does not change `affectedSites` for planning, updates or builds (B, R13). Repair needs both a writer-owned field and a writable site (B, R14).

## Where the slots differ, or only one slot wrote

D1. Early check compares every source that exists (A). Required sources decide what fails when missing. Present sources are always compared. Then entry at `content-review` after a late body, meta, chrome or display finding re-runs content verify, which finds the same repeat and writes today's repair briefs. No new route. B asked which exact invocation each report names (B, Q7) and did not state this.

D2. Package findings need a request before entry (A). `design-satellite-homepage/SKILL.md` Phase lane: when prep emits no handoff at entry the phase closes straight to `network-build` (step 7), and the network check runs only after a design dispatch (step 5). So entry at `network-homepage-design` after a build refusal would do nothing. A's proposal: the build refusal writes `05-design-system/design-review-request.json` for package-owned findings on writable sites, with the writer `check-site-design.ts` uses today (`mergeReviewRequest`). It writes nothing else. B's R2 says a failing gate leaves site sources, build outputs and receipts unchanged. A repair request is none of those, as content verify's repair briefs are not.

D3. Alt findings (A): no request file exists. The report names the site, the `photos.json` entry and the text, and the route is `network-photo-gate` with a placements reply.

D4. States (A): read-only peers are `live`, `handed_off`, `tearing_down`. Left out: `archived`, `aborted`. Every other state follows `affectedSites`. A site open in an update cycle stays writable as today. This answers B's Q10: the rule changes only the no-cycle fallback.

D5. A network built before the rule lands (A,B as a question). Entry at `review-prep` never runs the comparison (B, Q6). A's proposal: no new mechanism, the handoff note tells the operator to enter such a network once at `network-build`. It goes to the operator as a question. B: name the prerequisite, do not turn review-prep into another closing pass in this leaf.

D6. Free observations (A, 2026-11-10). All 45 frozen bundles under `dev-render-satellite/renderers/` carry `RAW_HTML_IN_PAGE` (`grep -L` gives 0). Limit: code presence, not a halt on every tag. The five package stylesheets in the repo hold no `content` declaration. Limit: no real client network here. A's reading: the collector relies on the render refusal for raw HTML and reads no raw HTML. The package check refuses letters in a CSS `content` value in the stylesheet, `<style>` blocks and style attributes, and keeps glyphs, `counter()` and `attr()`.

D7. Split. Both slots cut two leaves in order: L1 the inventory and exact floor at content verify, L2 the build refusal and the design check on the shared collector (A,B). B's done-criteria C1-C10 are in slots/closing-pass-B.md. A adds to L2: the CSS refusal (D6) and the request for package findings (D2).

## Open questions

- Which existing data ties a mark to a meta description. A and B both read: none today, so no exemption (A,B).
