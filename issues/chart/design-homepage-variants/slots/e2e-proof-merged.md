# E2E proof, merged (A + B)

## Findings
- F33 The in-session run proves the process design (briefs, isolation, loose contract, motion, review), not the implemented skills, the lifecycle, component/Astro fidelity or real Lens serving. Current batch machinery still carries 8 units per worker, the old motion libraries and the two-turn rule (`design-create-mockup/SKILL.md:159`, `design-variant-batch/SKILL.md:15-18,38-44`), so invoking it unchanged would not mimic the new process. (both)
- F34 Isolation needs fresh subagents. Claude Code subagents start fresh from their delegation message, while forks inherit history (code.claude.com/docs/en/sub-agents, read 2026-09-23). Project instructions may still load. (B; A agrees)
- F35 No browser floor was ever named. M4 and P1 say "agreed browser floor" without a list. A has Chrome only. Chromium, Firefox and WebKit are separate targets, and Linux WebKit is not Safari (playwright.dev/docs/browsers, read 2026-09-23). (B)
- F36 A private Artifact is not Lens. Lens injects its widget at serve time and mirrors the full asset set (`dev-lens-connector/subroutines/connectors/publish.md:53,63,83`). The local Lens simulation must name the CSP and fixture it uses (`integrations/lens/review-csp-contract.ts:1-33`). (B)

## E1 · Where the test stops
- A (recommended, both): at 3 isolated, reviewed, interactive variants shown to the operator. Named "in-session variant-process proof". Components, Astro and lifecycle wiring are listed as untested and move to implementation verification. No framework files change.
- B: also take one variant through components and a scratch Astro build.

## E2 · Isolation
- A (recommended, both): A writes the plan and 3 briefs, freezes the shared input pack, then starts 3 fresh (non-fork) Opus subagents, each with the functional contract, its own brief, the shared facts and copy, and its own output folder. Record the model requested and resolved. A separate fresh reviewer subagent with browser access runs P1/P2.
- B: A builds all 3 itself. Not isolated.

## E3 · Judge and baseline
- A (recommended, both): the reviewer checks function and sameness, the operator judges quality and picks a direction. No old-process baseline. Record loaded files, usage (or "unavailable") and time. No "better than before" claim.
- B: add an old-process baseline on the same inputs, shown without labels.

## E4 · Input
- A (recommended, both): the operator sends what a real client would (palette, logo, fonts, any copy). A fills only what's missing: fictional clinic name, logo if absent, neutral homepage copy, navigation, and imagery with source notes. No clinician credentials, patient quotes, before/after results or medical promises. Booking buttons are demo only.
- B: the operator delegates the whole input pack to A.

## E5 · Where the variants live
- A (recommended, both): scratchpad files, checked in local Chrome under a clinic sub-path with a stand-in annotation overlay (P3-B), then published as one private Artifact with a chooser so the operator can watch the motion. Check what the publisher allows before building around it. Keep the input pack, briefs, tested HTML, hashes, review notes and measurements with the chart until handoff. Delete helpers after.
- B: publish to a synthetic Lens project through the real connector. Closer to reality, needs Lens project setup.

## E6 · Browser floor (new, B)
- A (recommended, A reshaped from B): production floor = current stable Chrome, Edge, Safari (macOS and iOS) and Firefox. The prototype checks Chrome only (desktop, mobile viewport, reduced motion, JS off) and says so. The other browsers are covered by implementation verification.
- B: A sets up Playwright Firefox and WebKit in scratch for the prototype too. More coverage, still not real Safari.

## Rebuttal resolution (slots/e2e-proof-rebuttal-B.md)
- D1 accepted: two scopes. The prototype is a Chrome-only exception and reports as passing its limited scope, not the P1 gate. The production floor needs a named owner and environment for Safari (macOS, iOS), Firefox and Edge before implementation handoff. Real Safari needs Apple hardware or a device cloud, so this is a human-only prerequisite. Owner: operator. Tested versions are recorded.
- D2 accepted: the local Lens fixture serves under a clinic sub-path with the review CSP from `integrations/lens/review-csp-contract.ts` and loads the real Lens widget scripts if they load without a registered domain. Otherwise it uses an overlay labelled "overlay-only, widget contract untested". Omitted behavior is listed.
