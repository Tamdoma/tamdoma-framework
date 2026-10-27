# Where outline variety comes from

## Question

Q1. What gives each site its own page outlines (home, about, contact, topic hub and every other kind) so sites in one network stop sharing section order and heading formulas (#398, #408, #409)?

Options: 1a one network-wide editorial pass inside the existing ordered prep phase, before briefs, writing a persisted per-site, per-kind direction artifact; 1b drop fixed orders and let each page session choose; 1c code-drawn outline variants.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- Fixed part orders: `write-satellite-content/subroutines/targeted/page-kind-home.md:19-26`, `page-kind-about.md:21-27`, `page-kind-contact.md:17-22`, `page-kind-topic_hub.md:19-24`. (A,B)
- Prep is `ordered-only` (`write-satellite-content/SKILL.md:103`), runs `prepare-briefs.ts` then authors chrome per site (`phases/prep.md:34,46`); briefs are written per site independently (`prepare-briefs.ts:673`), batches site-grouped (`:309,:928`). No step compares all sites' editorial choices. (B, rebuttal)
- Research: better-than-training, inspected code above, 2026-10-26: parallel sessions with the same prompt converge (#398 heading formulas are the recorded case); the design chart reached the same finding for looks (`issues/chart/satellite-generated-design/forks/variety-scope.md`). Changed: options were built around one network-wide view.
- B first proposed extending prep without a new pass, then corrected itself: a shared plan artifact written before briefs is needed (map-rebuttal-B.md K1). Script proves coverage and literal non-duplication only; semantic distinctness is judged by the copy check (copy-check fork).

## Taken

A's pick under autopilot, 2026-10-26: 1a. One network-wide editorial pass runs inside the existing prep phase before `prepare-briefs.ts`. It sees every site (read-only peers as context) and writes a persisted artifact giving each affected site a reader purpose and, per page kind it uses, an ordered list of section intents plus the required facts each page must still carry. Briefs and repair inputs carry the site's direction. A script checks schema, coverage of every used kind and that no two sites share a kind's section sequence literally. No new runner. Reason: one view of the whole network is the only option that spreads parallel writers; it reuses the ordered prep phase. Rejected: 1b (sessions converge, #398); 1c (a catalog, against the operator lock on predictable patterns). Consultant dissent: none after rebuttal (B,A).

Binding: what stays mandatory (A,B): supplied-fact limits, child coverage, attribution, client-link placement and sentinels. Fixed order, mandatory glossary, closing heading and sitemap presentation order go. Hubs say how children differ using supplied facts only, never invented summaries or dates. Existing snapshots stay authoritative: only new writes and operator-named rewrites use the pass (P4).
