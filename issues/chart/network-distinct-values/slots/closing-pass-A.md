# Slot A: closing-pass fork notes

Written 2026-11-10 by A, HEAD d41fd0ce3f. Order note: B's notes arrived while A's fact agents were still running, and A read them before writing these. These notes are not blind. Each point is A's own position with A's own check. (A) means A read or ran it. (agent) means a read-only fact agent returned it and A spot-checked the cited line.

Picks: 1a, 2a, 3a, 4a, 5a.

## Q1. Host

Pick 1a. The build entry `render-sites.ts` `renderSites` (:592) is the one function every build goes through, and it already refuses stale bodies before any write (`assertBodyBindings`, :608-:617, A). The complete comparison goes beside that refusal. The blueprint lets a run enter straight at `network-build` (`satellite-network-v2.md` :11, A), so a check that lives only in the design step can be skipped.

One collector, three callers:
- content verify (early, repairs with today's units),
- the design step's network check `check-site-design.ts --network`, where it replaces `checkNetworkPackageSentences` and keeps writing design-review requests inside the design round (A read `design-satellite-homepage/SKILL.md` Phase lane step 5),
- the build entry (the only caller that may say "network clean").

The build compares the whole network even when it builds a subset of sites. `renderSites` takes `siteIds ?? affectedSites(...)` as targets (:600, A). Targets choose what is built, not what is compared.

Rejected: 1b can be skipped by direct build entry. 1c adds a phase and the build still needs the refusal.

## Q2. Route to the owner

Pick 2a. Rework in this framework is blueprint entry, by the runbook table (`satellite-network/runbook.md` :63-:71, A): copy defects enter at `content-review`, photo defects at `network-photo-gate`, design defects at `network-homepage-design`. The build refusal names, per finding, both sites, the text, the source file and field, and the entry phase from that table.

Two facts decide whether each entry can consume the finding without a new router:

- Body, meta, chrome and display findings: entry at `content-review` runs content verify again. If the early check compares every source that exists at that moment, not only the sources required at that stage, it finds the same repeat and writes today's repair briefs (page, chrome, display units, `verify-network.ts` `repairBrief`). Required sources decide what fails when missing. Present sources are always compared. Cost: a full content-review pass for one late repeat.
- Package findings: entry at `network-homepage-design` does nothing when prep emits no handoff. The Phase lane closes straight to `network-build` (SKILL.md step 7, A), and the network check runs only after a design dispatch (step 5). So the request must exist before entry. A's view: the build refusal writes the same `05-design-system/design-review-request.json` that `check-site-design.ts` writes today (`mergeReviewRequest`, :140-:151, A) for package-owned findings on writable sites. That is the existing consumer contract, like the repair briefs content verify writes. It writes nothing else.
- Alt findings: entry at `network-photo-gate` with a placements reply. No request file exists for alt. The report names the site, the `photos.json` entry and the text.

Rejected: 2b needs dispatch state across three lanes.

## Q3. Which side

Pick 3a. Today both writable carriers get the finding (`repeatFindings`, `headingRepeatFindings`, B's reading, agent confirms the group rule at `verify-network.ts` :1738-:1806). Keep it. Cost: at content verify both sides get a paid repair where one would do. Not changed here, because it is today's behavior and no report asked for it.

## Q4. Allowed repeats

Pick 4a. Marks today (agent, `verify-network.ts` `collectPageCopy` :1583-:1641): section-root titles, the page title, supplied facts from config, evidence quotations, topic-binding passages, claim-binding claims, and the page's own headings. Sentences use all marks. Headings use only section-root titles.

For the new sources: home display fields carry `claims` (`home-display-contract.ts` :9-:15, agent). Meta descriptions, alt text and package literals carry no marks, so they get no exemption. A whole meta description or a 4-word alt text equal on two sites is copy, not a fact.

## Q5. Live site with no cycle

Pick 5a, stated by state. Read-only peers: `live`, `handed_off`, `tearing_down`. Left out: `archived`, `aborted`. Every other state follows `affectedSites` as today. A site that is open in an update cycle stays writable as today. This rule changes only the no-cycle fallback, where `affectedSites` returns every config site without looking at state (`update-cycle.ts` :135-:141, agent).

## Free observations run by A, 2026-11-10

- O1. Raw HTML. Command: `ls .claude/skills/dev-render-satellite/renderers | wc -l` gives 45. `grep -L RAW_HTML_IN_PAGE .claude/skills/dev-render-satellite/renderers/*/render.js | wc -l` gives 0. Every frozen bundle carries the refusal code. A site with no pin renders with bundle 1.16.0 (agent, `render-sites.ts` `resolveRendererVersion`). Limit: this shows the code is present in each bundle, not that each bundle halts on every raw tag.
- O2. CSS words. Command: `grep -cE '(^|[^-])content\s*:'` over the five package stylesheets in the repo (two under `dev-render-satellite/test/fixtures/renderer-expectations/seed-pins/`, three under `satellite-network/test/fixture-network/homepage-chain/site-packages/`) gives 0 for each. The glyph `content` rules found by the agent sit in the renderer's own output stylesheet, not in a package. Limit: no real client network is on this machine.

## Questions the fork does not ask

- A network that was built before the rule lands and enters at `review-prep` is never compared. Under text-check 4a it should be. A's view: no new mechanism. The handoff note tells the operator to enter such a network once at `network-build`. Operator question.

## Split

Two leaves in one issue, in order.

- L1 `text-inventory`: the collector with source entries (file, field, role, owner kind), used by content verify in place of the three readers. Meta descriptions, inline code text, state-based peers, input failure on an unreadable required peer surface.
- L2 `closing-pass`: the build refusal over the complete network, the design step's network check on the same collector, late sources (display, alt, package headings, attributes, logo text), the refusal of words in package CSS `content`, the design-review request for package findings. Depends on L1's collector.
